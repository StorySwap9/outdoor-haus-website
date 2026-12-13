import { describe, expect, it, vi } from "vitest";
import { handleEnquiry } from "@/app/api/enquiry/route";
import type { EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import type { Enquiry } from "@/lib/enquiry-schema";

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
  service: "Full Outdoor Transformation",
  budget: "Not sure yet",
  timeline: "As soon as possible",
  description: "A garden room beside the house.",
  oh_hp: "",
};

describe("POST /api/enquiry", () => {
  it("returns success only after the mailer accepts the enquiry", async () => {
    const send = vi.fn(async (enquiry: Enquiry) => {
      expect(enquiry.email).toBe("amina@example.com");
      return { ok: true as const, id: "email_123" };
    });
    const response = await handleEnquiry(jsonRequest(valid), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });

    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true });
    expect(send).toHaveBeenCalledOnce();
    expect(JSON.stringify(body)).not.toContain(mail.apiKey);
  });

  it("keeps a delivery failure opaque and does not expose the API key", async () => {
    const response = await handleEnquiry(jsonRequest(valid), {
      rateLimit: async () => ({ ok: true }),
      send: async () => ({ ok: false as const }),
      mailConfig: mail,
    });
    const body = await response.text();
    expect(response.status).toBe(502);
    expect(body).toContain("delivery");
    expect(body).not.toContain(mail.apiKey);
    expect(body).not.toContain("re_");
  });

  it("reports that email delivery is not configured", async () => {
    const send = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await handleEnquiry(jsonRequest(valid), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: null,
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: "not_configured", detail: "email" });
    expect(send).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it("rejects invalid data without sending mail", async () => {
    const send = vi.fn();
    const response = await handleEnquiry(jsonRequest({ ...valid, email: "nope" }), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    const body = await response.json();
    expect(response.status).toBe(400);
    expect(body.error).toBe("validation");
    expect(body.fields.email).toBeTruthy();
    expect(send).not.toHaveBeenCalled();
  });

  it("drops honeypot submissions before email delivery", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const send = vi.fn();
    const response = await handleEnquiry(jsonRequest({ ...valid, oh_hp: "https://spam.test" }), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    expect(response.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("rejects oversized requests", async () => {
    const response = await handleEnquiry(jsonRequest("x".repeat(12_001)), {
      rateLimit: async () => ({ ok: true }),
      mailConfig: mail,
    });
    expect(response.status).toBe(413);
  });

  it("rate limits before sending", async () => {
    const send = vi.fn();
    const response = await handleEnquiry(jsonRequest(valid), {
      rateLimit: async () => ({ ok: false, reason: "limited", retryAfter: 600 }),
      send,
      mailConfig: mail,
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("600");
    expect(send).not.toHaveBeenCalled();
  });

  it("accepts an enquiry without an email address", async () => {
    const send = vi.fn(async () => ({ ok: true as const, id: "email_124" }));
    const withoutEmail = { ...valid, email: "" };
    const response = await handleEnquiry(jsonRequest(withoutEmail), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    expect(response.status).toBe(200);
    expect(send.mock.calls[0]?.[0].email).toBe("");
  });

  it("attaches a sniffed photograph and rejects a file that is not an image", async () => {
    const send = vi.fn(async () => ({ ok: true as const, id: "email_125" }));
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const accepted = await handleEnquiry(photoRequest(new File([jpeg], "terrace.txt", { type: "text/plain" })), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    expect(accepted.status).toBe(200);
    const attachments = send.mock.calls[0]?.[3];
    expect(attachments).toHaveLength(1);
    expect(attachments?.[0].filename).toBe("site-photograph-1.jpg");
    expect(JSON.stringify(await accepted.json())).not.toContain("terrace");

    const rejected = await handleEnquiry(photoRequest(new File([Uint8Array.from([1, 2, 3, 4])], "notes.txt")), {
      rateLimit: async () => ({ ok: true }),
      send,
      mailConfig: mail,
    });
    expect(rejected.status).toBe(400);
    expect((await rejected.json()).fields.photos).toMatch(/JPEG/);
  });

  it("rejects a non-JSON content type", async () => {
    const request = new Request("http://localhost/api/enquiry", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    const response = await handleEnquiry(request, { mailConfig: mail });
    expect(response.status).toBe(415);
  });
});

function photoRequest(file: File) {
  const form = new FormData();
  form.set("name", valid.name);
  form.set("phone", valid.phone);
  form.set("email", "");
  form.set("location", valid.location);
  form.set("service", valid.service);
  form.set("oh_hp", "");
  form.append("photos", file);
  return new Request("http://localhost/api/enquiry", { method: "POST", body: form });
}

function jsonRequest(body: unknown) {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost/api/enquiry", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": String(new TextEncoder().encode(text).byteLength),
    },
    body: text,
  });
}
