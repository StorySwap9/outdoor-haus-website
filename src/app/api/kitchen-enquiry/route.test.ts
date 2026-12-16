import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleKitchenEnquiry } from "@/app/api/kitchen-enquiry/route";
import { renderKitchenEnquiryEmail } from "@/lib/kitchen-enquiry-email";
import { deliverKitchenNotification } from "@/lib/kitchen-notifications";
import { createKitchenTestEnv, getKitchenEnquiry, listKitchenEnquiries, readKitchenPhoto, saveKitchenEnquiry } from "@/lib/kitchen-store";

function requestFor(fields: Record<string, string>, files: File[] = [], key = randomUUID()) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  for (const file of files) form.append("photographs", file);
  return new Request("https://outdoorhaus.ae/api/kitchen-enquiry", {
    method: "POST", body: form, headers: { "idempotency-key": key },
  });
}

const fields = {
  name: "Amina Hassan",
  phone: "+971 50 123 4567",
  email: "amina@example.com",
  location: "Arabian Ranches",
  space: "6 m by 4 m",
  requirements: "A door on the left.",
  contactMethod: "email",
  model: "essential",
  cabinet: "signature-olive",
  countertop: "limestone",
  equipment: "standard",
  orientation: "standard",
  oh_hp: "",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

function setup() {
  const env = createKitchenTestEnv();
  const schedule = vi.fn();
  const handle = (request: Request) => handleKitchenEnquiry(request, {
    flagEnabled: true,
    rateLimit: async () => ({ ok: true }),
    save: (input, photos, _, submission) => saveKitchenEnquiry(input, photos, env, submission),
    schedule,
  });
  return { env, handle, schedule };
}

describe("POST /api/kitchen-enquiry", () => {
  it("does not confirm a quote when blob authentication fails", async () => {
    const response = await handleKitchenEnquiry(requestFor(fields), {
      flagEnabled: true,
      rateLimit: async () => ({ ok: true }),
      save: async () => { throw new Error("enquiry_blob_auth_unavailable"); },
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: "unavailable" });
  });

  it("commits the enquiry and photo even when scheduling fails and email is unconfigured", async () => {
    const { env, handle, schedule } = setup();
    schedule.mockImplementation(() => { throw new Error("scheduler unavailable"); });
    vi.stubEnv("RESEND_API_KEY", "");
    const fixture = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#EFE7DB" } }).png().toBuffer();
    const png = new File([new Uint8Array(fixture)], "terrace.png", { type: "image/png" });
    const response = await handle(requestFor({ ...fields, orientation: "mirrored" }, [png]));
    expect(response.status).toBe(200);
    const [saved] = await listKitchenEnquiries(env);
    expect(await response.json()).toEqual({ ok: true, reference: saved.reference });
    expect(saved.modifications).toEqual(["Request a mirrored layout"]);
    expect(saved.leadSource).toBe("outdoor-kitchen-collection");
    expect(saved.quotationReference).toBeNull();
    expect(saved.photos[0].contentType).toBe("image/webp");
    expect((await readKitchenPhoto(saved.id, saved.photos[0].id, env))?.bytes.byteLength).toBeGreaterThan(0);
    await deliverKitchenNotification(saved.id, { env });
    expect((await getKitchenEnquiry(saved.id, env))?.notificationStatus).toBe("retrying");
    expect((await getKitchenEnquiry(saved.id, env))?.photos).toHaveLength(1);
  });

  it("reuses the record for simultaneous retries and accepts a separate submission of the same details", async () => {
    const { env, handle } = setup();
    const key = randomUUID();
    const [first, second] = await Promise.all([handle(requestFor(fields, [], key)), handle(requestFor(fields, [], key))]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await first.json()).toEqual(await second.json());
    expect(await listKitchenEnquiries(env)).toHaveLength(1);
    expect((await handle(requestFor({ ...fields, requirements: "Different" }, [], key))).status).toBe(409);
    expect((await handle(requestFor(fields))).status).toBe(200);
    expect(await listKitchenEnquiries(env)).toHaveLength(2);
  });

  it("retries with one provider key, prevents concurrent sends and records provider acceptance", async () => {
    const { env, handle } = setup();
    vi.stubEnv("RESEND_API_KEY", "synthetic-key");
    vi.stubEnv("ENQUIRY_FROM_EMAIL", "test@example.com");
    vi.stubEnv("ENQUIRY_TO_EMAIL", "test@example.com");
    await handle(requestFor({ ...fields, orientation: "mirrored" }));
    const [{ id, reference }] = await listKitchenEnquiries(env);
    let time = Date.now();
    const send = vi.fn<typeof import("@/lib/kitchen-enquiry-email").sendKitchenEnquiryEmail>()
      .mockRejectedValueOnce(new Error("timed out"))
      .mockResolvedValueOnce({ ok: true, id: "synthetic-provider-id" });
    const options = { env, now: () => time, send };
    await Promise.all([deliverKitchenNotification(id, options), deliverKitchenNotification(id, options)]);
    expect(send).toHaveBeenCalledTimes(1);
    expect((await getKitchenEnquiry(id, env))?.notificationStatus).toBe("retrying");
    expect(await deliverKitchenNotification(id, options)).toBe(false);
    time += 60_000;
    await deliverKitchenNotification(id, options);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls.map((call) => call[5])).toEqual([id, id]);
    expect(renderKitchenEnquiryEmail(send.mock.calls[0][0], reference, 0).text).toContain("Request a mirrored layout");
    expect((await getKitchenEnquiry(id, env))?.notificationStatus).toBe("sent");
    expect(await deliverKitchenNotification(id, options)).toBe(false);
  });

  it("keeps the enquiry when all notification attempts fail", async () => {
    const { env, handle } = setup();
    vi.stubEnv("RESEND_API_KEY", "");
    await handle(requestFor(fields));
    const [{ id }] = await listKitchenEnquiries(env);
    let time = Date.now();
    for (const delay of [0, 60_000, 300_000, 1_800_000, 7_200_000]) {
      time += delay;
      expect(await deliverKitchenNotification(id, { env, now: () => time })).toBe(true);
    }
    expect((await getKitchenEnquiry(id, env))?.notificationStatus).toBe("failed");
    expect(await deliverKitchenNotification(id, { env, now: () => time })).toBe(false);
  });

  it("rejects a photograph that only has a valid file signature", async () => {
    const { env, handle } = setup();
    const truncated = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "broken.png");
    expect((await handle(requestFor(fields, [truncated]))).status).toBe(400);
    expect(await listKitchenEnquiries(env)).toHaveLength(0);
  });

  it("does not accept a quotation while the collection is unpublished", async () => {
    const response = await handleKitchenEnquiry(requestFor(fields), { flagEnabled: false });
    expect(response.status).toBe(404);
  });
});
