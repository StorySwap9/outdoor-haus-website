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
