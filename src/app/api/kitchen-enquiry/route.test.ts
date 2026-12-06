import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { handleKitchenEnquiry } from "@/app/api/kitchen-enquiry/route";
import type { EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { renderKitchenEnquiryEmail } from "@/lib/kitchen-enquiry-email";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";

const mail: EnquiryMailConfig = {
  apiKey: "re_test_key_not_real",
  to: "studio@example.com",
  from: "Outdoor Haus <enquiries@example.com>",
};

function requestFor(fields: Record<string, string>, files: File[] = []) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  for (const file of files) form.append("photographs", file);
  return new Request("https://outdoorhaus.ae/api/kitchen-enquiry", { method: "POST", body: form });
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

describe("POST /api/kitchen-enquiry", () => {
  it("stores the quotation, emails it, and returns only the reference", async () => {
    const fixture = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#EFE7DB" } }).png().toBuffer();
    const png = new File([new Uint8Array(fixture)], "terrace.png", {
      type: "image/png",
    });
    const save = vi.fn((_enquiry: KitchenEnquiryInput, photos: { bytes: Uint8Array }[]) => {
      expect(photos).toHaveLength(1);
      return { id: "11111111-1111-1111-1111-111111111111", reference: "OHK-261203-AB12" };
    });
    const send = vi.fn(async () => ({ ok: true as const, id: "email_1" }));
    const response = await handleKitchenEnquiry(requestFor(fields, [png]), {
      flagEnabled: true,
      rateLimit: async () => ({ ok: true }),
      mailConfig: mail,
      save,
      send,
      remove: vi.fn(),
    });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true, reference: "OHK-261203-AB12" });
    expect(JSON.stringify(body)).not.toContain("amina@");
    expect(JSON.stringify(body)).not.toContain(mail.apiKey);
    expect(send).toHaveBeenCalledOnce();
  });

  it("converts a legacy mirrored submission into a customization request and includes it in the email", async () => {
    const save = vi.fn(() => ({ id: "11111111-1111-1111-1111-111111111111", reference: "OHK-TEST" }));
    const send = vi.fn(async (quote: KitchenEnquiryInput) => {
      expect(renderKitchenEnquiryEmail(quote, "OHK-TEST", 0).text).toContain("Requested modifications: Request a mirrored layout");
      return { ok: true as const, id: "test" };
    });
    const response = await handleKitchenEnquiry(requestFor({ ...fields, orientation: "mirrored" }), {
      flagEnabled: true, rateLimit: async () => ({ ok: true }), mailConfig: mail, save, send,
    });
    expect(response.status).toBe(200);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      orientation: "standard", modifications: ["mirroredLayout"],
    }), []);
  });

  it("rejects a photograph that only has a valid file signature", async () => {
    const truncated = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "broken.png");
    const save = vi.fn();
    const response = await handleKitchenEnquiry(requestFor(fields, [truncated]), {
      flagEnabled: true, rateLimit: async () => ({ ok: true }), save,
    });
    expect(response.status).toBe(400);
    expect(save).not.toHaveBeenCalled();
  });

  it("does not accept a quotation while the collection is unpublished", async () => {
    const send = vi.fn();
    const response = await handleKitchenEnquiry(requestFor(fields), {
      flagEnabled: false,
      rateLimit: async () => ({ ok: true }),
      mailConfig: mail,
      send,
      save: vi.fn(),
      remove: vi.fn(),
    });
    expect(response.status).toBe(404);
    expect(send).not.toHaveBeenCalled();
  });

  it("removes a stored enquiry when email delivery fails", async () => {
    const remove = vi.fn();
    const response = await handleKitchenEnquiry(requestFor(fields), {
      flagEnabled: true,
      rateLimit: async () => ({ ok: true }),
      mailConfig: mail,
      save: () => ({ id: "11111111-1111-1111-1111-111111111111", reference: "OHK-261203-AB12" }),
      send: async () => ({ ok: false as const }),
      remove,
    });
    expect(response.status).toBe(502);
    expect(remove).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111");
  });
});
