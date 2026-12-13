import { describe, expect, it, vi } from "vitest";
import { escapeHtml, renderEnquiryEmail, sendEnquiryEmail } from "@/lib/enquiry-email";
import { enquirySchema } from "@/lib/enquiry-schema";
import { readEnquiryMailConfig } from "@/lib/enquiry-mail-config";

const enquiry = enquirySchema.parse({
  name: "Amina <script>",
  phone: "+971501234567",
  email: "amina@example.com",
  location: 'Villa "12"',
  service: "Outdoor Kitchen & BBQ",
  budget: "Under 15,000 AED",
  timeline: "Flexible",
  description: "Line one\n<img src=x onerror=alert(1)>",
  oh_hp: "",
});

describe("enquiry email", () => {
  it("escapes user content in the HTML body", () => {
    const message = renderEnquiryEmail(enquiry);
    expect(message.html).toContain(escapeHtml("Amina <script>"));
    expect(message.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(message.html).toContain("Villa &quot;12&quot;");
    expect(message.html).not.toContain("<script>");
    expect(message.html).not.toContain("<img");
    expect(message.text).toContain("Amina <script>");
    expect(message.subject).not.toMatch(/[\r\n]/);
  });

  it("sets replyTo and returns success only when Resend provides an id", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const result = await sendEnquiryEmail(enquiry, mailConfig(), { emails: { send } });

    expect(result).toEqual({ ok: true, id: "email_123" });
    expect(send.mock.calls[0]?.[0]).toMatchObject({
      replyTo: "amina@example.com",
      to: "studio@example.com",
      from: "Outdoor Haus <enquiries@example.com>",
    });
  });

  it("omits replyTo when the customer leaves email blank", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_456" }, error: null }));
    const withoutEmail = enquirySchema.parse({ ...enquiry, email: "" });
    await sendEnquiryEmail(withoutEmail, mailConfig(), { emails: { send } });
    expect(send.mock.calls[0]?.[0].replyTo).toBeUndefined();
  });

  it("does not report success when Resend rejects the message", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const send = vi.fn(
      async (): Promise<{
        data: { id: string } | null;
        error: { message: string; name: string; statusCode: number | null } | null;
      }> => ({
        data: null,
        error: {
          name: "validation_error",
          message: "Invalid from address. Key re_test_key_not_real was not used.",
          statusCode: 422,
        },
      }),
    );

    const result = await sendEnquiryEmail(enquiry, mailConfig(), { emails: { send } });
    expect(result).toEqual({ ok: false });
    const logged = JSON.stringify(errorSpy.mock.calls);
    expect(logged).not.toContain("re_test_key_not_real");
    errorSpy.mockRestore();
  });
});

describe("readEnquiryMailConfig", () => {
  it("returns null when any delivery setting is missing", () => {
    expect(
      readEnquiryMailConfig({
        RESEND_API_KEY: "re_test_key_not_real",
        ENQUIRY_TO_EMAIL: "studio@example.com",
      }),
    ).toBeNull();
  });

  it("reads a complete configuration", () => {
    expect(readEnquiryMailConfig(mailEnv())).toEqual(mailConfig());
  });
});

function mailConfig() {
  return {
    apiKey: "re_test_key_not_real",
    to: "studio@example.com",
    from: "Outdoor Haus <enquiries@example.com>",
  };
}

function mailEnv(): NodeJS.ProcessEnv {
  return mailConfigToEnv(mailConfig());
}

function mailConfigToEnv(config: { apiKey: string; to: string; from: string }): NodeJS.ProcessEnv {
  return {
    RESEND_API_KEY: config.apiKey,
    ENQUIRY_TO_EMAIL: config.to,
    ENQUIRY_FROM_EMAIL: config.from,
  };
}
