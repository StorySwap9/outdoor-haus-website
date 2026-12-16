import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as updateConsultation } from "@/app/api/admin/consultations/[id]/route";
import { GET as readPhoto } from "@/app/api/admin/consultations/[id]/photos/[photoId]/route";
import { handleEnquiry } from "@/app/api/enquiry/route";

const adminSession = vi.hoisted(() => ({ allowed: false }));

vi.mock("@/lib/journal/auth", () => ({
  isJournalAdmin: async () => adminSession.allowed,
}));
import { inspectConsultationCredentials } from "@/lib/consultation-credentials";
import { deliverConsultationNotification } from "@/lib/consultation-notifications";
import { consultationStorageMode, getConsultationEnquiry, listConsultationEnquiries, readConsultationPhoto } from "@/lib/consultation-store";
import type { EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { MAX_ENQUIRY_UPLOAD_BYTES } from "@/lib/enquiry-photos";
import { createKitchenTestEnv, listKitchenEnquiries, saveKitchenEnquiry } from "@/lib/kitchen-store";
import { readBoundedBody } from "@/lib/read-bounded-body";
import { uploadsDiscardedAfterSave } from "@/lib/kitchen-store-redis";
import { deliverDueNotifications } from "@/lib/notification-worker";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";

const mail: EnquiryMailConfig = {
  apiKey: "re_test_key_not_real",
  to: "studio@example.com",
  from: "Outdoor Haus <enquiries@example.com>",
};

const valid = {
  name: "Amina Hassan",
  phone: "+971 50 123 4567",
  email: "amina@example.com",
  location: "Jumeirah",
  service: "Pergola & Shading",
  budget: "Not sure yet",
  timeline: "",
  description: "Shade beside the house.",
  oh_hp: "",
};

const kitchen = {
  name: "Amina Hassan",
  phone: "+971 50 123 4567",
  email: "amina@example.com",
  location: "Arabian Ranches",
  space: "6 m by 4 m",
  requirements: "Leave room for a door.",
  contactMethod: "whatsapp",
  model: "signature",
  cabinet: "signature-olive",
  countertop: "limestone",
  equipment: "standard",
  orientation: "standard",
  modifications: [],
  oh_hp: "",
} satisfies KitchenEnquiryInput;

afterEach(() => {
  adminSession.allowed = false;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("persistent consultations", () => {
  it("saves before notification and keeps working while the collection is unpublished", async () => {
    const env = enableStorage();
    vi.stubEnv("KITCHEN_COLLECTION_ENABLED", "false");
    const schedule = vi.fn();
    const response = await handleEnquiry(jsonRequest(valid, randomUUID()), {
      rateLimit: async () => ({ ok: true }),
      schedule,
      mailConfig: null,
    });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.reference).toMatch(/^OHC-/);
    expect(JSON.stringify(body)).not.toContain(valid.email);
    expect(JSON.stringify(body)).not.toContain(valid.phone);
    const [saved] = await listConsultationEnquiries(env);
    expect(saved.leadSource).toBe("website-consultation");
    expect(saved.category).toBe("general-consultation");
    expect(saved.service).toBe("Pergola & Shading");
    expect(saved.budget).toBe("Not sure yet");
    expect(saved.quotationReference).toBeNull();
    expect(saved.attribution.landingPath).toBe("/contact");
    expect(saved.notificationStatus).toBe("pending");
    expect(schedule).toHaveBeenCalledWith(saved.id);
    expect(await listKitchenEnquiries(env)).toHaveLength(0);
  });

  it("reuses one record for simultaneous retries and rejects a changed payload", async () => {
    const env = enableStorage();
    const key = randomUUID();
    const [first, second] = await Promise.all([
      handleEnquiry(jsonRequest(valid, key), { rateLimit: async () => ({ ok: true }), schedule: vi.fn() }),
      handleEnquiry(jsonRequest(valid, key), { rateLimit: async () => ({ ok: true }), schedule: vi.fn() }),
    ]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await first.json()).toEqual(await second.json());
    expect(await listConsultationEnquiries(env)).toHaveLength(1);
    const conflict = await handleEnquiry(jsonRequest({ ...valid, description: "A different terrace." }, key), {
      rateLimit: async () => ({ ok: true }),
      schedule: vi.fn(),
    });
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).ok).toBe(false);
    expect(await listConsultationEnquiries(env)).toHaveLength(1);
  });

  it("does not confirm a submission when storage fails", async () => {
    enableStorage();
    const send = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleEnquiry(jsonRequest(valid, randomUUID()), {
      rateLimit: async () => ({ ok: true }),
      send,
      save: async () => {
        throw new Error("consultation_storage_unavailable");
      },
    });
    const text = await response.text();
    expect(response.status).toBe(503);
    expect(text).toContain("unavailable");
    expect(text).not.toContain("\"ok\":true");
    expect(text).not.toContain(valid.name);
    expect(send).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("reports missing credentials and does not fall back to email", async () => {
    vi.stubEnv("CONSULTATION_STORAGE_ENABLED", "true");
    vi.stubEnv("KITCHEN_REDIS_REST_URL", "http://insecure.example");
    vi.stubEnv("KITCHEN_REDIS_REST_TOKEN", "short-token");
    vi.stubEnv("KITCHEN_BLOB_READ_WRITE_TOKEN_STORE_ID", "");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_journalstore_secretvalue");
    const send = vi.fn(async () => ({ ok: true as const, id: "email_should_not_send" }));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleEnquiry(jsonRequest(valid, randomUUID()), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    const text = await response.text();
    expect(response.status).toBe(503);
    expect(text).toContain("storage");
    expect(text).not.toContain("short-token");
    expect(text).not.toContain("insecure.example");
    expect(send).not.toHaveBeenCalled();
    expect(JSON.stringify(errorSpy.mock.calls)).toContain("invalid_redis_url");
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("short-token");
    expect(inspectConsultationCredentials().problems).toContain("missing_blob_store_id");
    errorSpy.mockRestore();
  });

  it("does not confirm an enquiry when blob authentication fails", async () => {
    enableStorage();
    const send = vi.fn(async () => ({ ok: true as const, id: "email_should_not_send" }));
    const response = await handleEnquiry(jsonRequest(valid, randomUUID()), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
      save: async () => { throw new Error("enquiry_blob_auth_unavailable"); },
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: "unavailable" });
    expect(send).not.toHaveBeenCalled();
  });

  it("keeps the legacy email path while persistent storage is disabled", async () => {
    vi.stubEnv("CONSULTATION_STORAGE_ENABLED", "false");
    const send = vi.fn(async () => ({ ok: true as const, id: "email_126" }));
    const response = await handleEnquiry(jsonRequest(valid), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(send).toHaveBeenCalledOnce();
    expect(consultationStorageMode()).toBe("disabled");
  });

  it("stores a private re-encoded photograph and hides it from anonymous requests", async () => {
    const env = enableStorage();
    const fixture = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#EFE7DB" } }).png().toBuffer();
    const response = await handleEnquiry(photoRequest(new File([new Uint8Array(fixture)], "terrace.png", { type: "image/png" })), {
      rateLimit: async () => ({ ok: true }),
      schedule: vi.fn(),
    });
    expect(response.status).toBe(200);
    const saved = (await listConsultationEnquiries(env))[0];
    expect(saved.photos[0]?.contentType).toBe("image/webp");
    expect(saved.photos[0]?.pathname.startsWith("consultations/")).toBe(true);
    const anonymous = await readPhoto(new Request("http://localhost/photo"), {
      params: Promise.resolve({ id: saved.id, photoId: saved.photos[0].id }),
    });
    expect(anonymous.status).toBe(401);
    expect(anonymous.headers.get("cache-control")).toContain("no-store");
    const legacy = await readPhoto(new Request("http://localhost/photo", { headers: { cookie: "oh_admin=v1.9999999999999.forged" } }), {
      params: Promise.resolve({ id: saved.id, photoId: saved.photos[0].id }),
    });
    expect(legacy.status).toBe(401);
    adminSession.allowed = true;
    const opened = await readPhoto(new Request("http://localhost/photo"), {
      params: Promise.resolve({ id: saved.id, photoId: saved.photos[0].id }),
    });
    expect(opened.status).toBe(200);
    expect(opened.headers.get("content-type")).toBe("image/webp");
    expect(opened.headers.get("cache-control")).toContain("private");
    expect((await opened.arrayBuffer()).byteLength).toBeGreaterThan(0);

    const broken = await handleEnquiry(photoRequest(new File([Uint8Array.from([1, 2, 3, 4])], "notes.txt")), {
      rateLimit: async () => ({ ok: true }),
      schedule: vi.fn(),
    });
    expect(broken.status).toBe(400);
    const oversized = await readBoundedBody(new Request("http://localhost/api/enquiry", {
      method: "POST",
      headers: { "content-type": "multipart/form-data; boundary=bound" },
      body: new Uint8Array(MAX_ENQUIRY_UPLOAD_BYTES + 1),
    }), MAX_ENQUIRY_UPLOAD_BYTES);
    expect(oversized).toBe("too_large");
  });

  it("records follow-up notes for a signed-in administrator only", async () => {
    const env = enableStorage();
    await handleEnquiry(jsonRequest(valid, randomUUID()), { rateLimit: async () => ({ ok: true }), schedule: vi.fn() });
    const saved = (await listConsultationEnquiries(env))[0];
    const denied = await updateConsultation(noteRequest(saved.id), { params: Promise.resolve({ id: saved.id }) });
    expect(denied.status).toBe(401);
    expect(denied.headers.get("cache-control")).toContain("no-store");
    adminSession.allowed = true;
    const crossOrigin = await updateConsultation(noteRequest(saved.id, "https://evil.example"), { params: Promise.resolve({ id: saved.id }) });
    expect(crossOrigin.status).toBe(401);
    const savedNotes = await updateConsultation(noteRequest(saved.id), { params: Promise.resolve({ id: saved.id }) });
    expect(savedNotes.status).toBe(303);
    expect(savedNotes.headers.get("cache-control")).toContain("no-store");
    const updated = await getConsultationEnquiry(saved.id, env);
    expect(updated?.status).toBe("in_review");
    expect(updated?.notes).toBe("Call tomorrow morning.");
    expect(updated?.followUps[0]).toEqual(expect.objectContaining({ status: "in_review", notes: "Call tomorrow morning." }));
  });

  it("retries a failed email without losing the saved consultation", async () => {
    const env = enableStorage();
    vi.stubEnv("RESEND_API_KEY", "synthetic-key");
    vi.stubEnv("ENQUIRY_FROM_EMAIL", "test@example.com");
    vi.stubEnv("ENQUIRY_TO_EMAIL", "test@example.com");
    await handleEnquiry(jsonRequest(valid, randomUUID()), { rateLimit: async () => ({ ok: true }), schedule: vi.fn() });
    const saved = (await listConsultationEnquiries(env))[0];
    let time = Date.now();
    const send = vi.fn<typeof import("@/lib/enquiry-email").sendEnquiryEmail>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, id: "synthetic-provider-id" });
    const options = { env, now: () => time, send };
    await Promise.all([
      deliverConsultationNotification(saved.id, options),
      deliverConsultationNotification(saved.id, options),
    ]);
    expect(send).toHaveBeenCalledTimes(1);
    expect((await getConsultationEnquiry(saved.id, env))?.notificationStatus).toBe("retrying");
    time += 60_000;
    await deliverConsultationNotification(saved.id, options);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls.map((call) => call[4])).toEqual([saved.id, saved.id]);
    expect((await getConsultationEnquiry(saved.id, env))?.notificationStatus).toBe("sent");
    expect((await readConsultationPhoto(saved.id, "missing", env))).toBeNull();
  });

  it("does not let either notification queue take every worker slot", async () => {
    const env = enableStorage();
    for (let index = 0; index < 3; index += 1) {
      await saveKitchenEnquiry(kitchen, [], env, {
        key: randomUUID(),
        fingerprint: `kitchen-${index}`,
        landingPath: "/outdoor-kitchens",
      });
      await handleEnquiry(jsonRequest({ ...valid, description: `Project ${index}` }, randomUUID()), {
        rateLimit: async () => ({ ok: true }),
        schedule: vi.fn(),
      });
    }
    const first = await deliverDueNotifications(env);
    expect(first.processed).toBe(3);
    expect(first.kitchen).toBeGreaterThan(0);
    expect(first.consultation).toBeGreaterThan(0);
    expect(uploadsDiscardedAfterSave("created")).toBe(false);
    expect(uploadsDiscardedAfterSave("exists")).toBe(true);
    expect(uploadsDiscardedAfterSave("conflict")).toBe(true);
  });
});

function enableStorage() {
  const created = createKitchenTestEnv();
  const env = { ...created, CONSULTATION_STORAGE_ENABLED: "true" } as NodeJS.ProcessEnv;
  vi.stubEnv("KITCHEN_STORE_NAMESPACE", String(created.KITCHEN_STORE_NAMESPACE));
  vi.stubEnv("CONSULTATION_STORAGE_ENABLED", "true");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("ENQUIRY_FROM_EMAIL", "");
  vi.stubEnv("ENQUIRY_TO_EMAIL", "");
  return env;
}

function jsonRequest(body: unknown, key?: string) {
  const text = JSON.stringify(body);
  return new Request("http://localhost/api/enquiry", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": String(new TextEncoder().encode(text).byteLength),
      "x-oh-path": "/contact",
      ...(key ? { "idempotency-key": key } : {}),
    },
    body: text,
  });
}

function photoRequest(file: File) {
  const form = new FormData();
  form.set("name", valid.name);
  form.set("phone", valid.phone);
  form.set("email", valid.email);
  form.set("location", valid.location);
  form.set("service", valid.service);
  form.set("budget", valid.budget);
  form.set("description", valid.description);
  form.set("oh_hp", "");
  form.append("photos", file);
  return new Request("http://localhost/api/enquiry", {
    method: "POST",
    headers: {
      "idempotency-key": randomUUID(),
      "x-oh-path": "/contact",
    },
    body: form,
  });
}

function noteRequest(id: string, origin = "http://localhost") {
  const form = new FormData();
  form.set("status", "in_review");
  form.set("notes", "Call tomorrow morning.");
  const headers = new Headers();
  if (origin) headers.set("origin", origin);
  return new Request(`http://localhost/api/admin/consultations/${id}`, {
    method: "POST",
    headers,
    body: form,
  });
}
