import { Resend } from "resend";
import { escapeHtml } from "@/lib/enquiry-email";
import type { EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { contactMethodLabel, summarizeKitchen } from "@/lib/kitchen-configuration";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import type { NewKitchenPhoto } from "@/lib/kitchen-store";

const detailRows = [
  ["Name", "name"],
  ["Mobile", "phone"],
  ["Email", "email"],
  ["Villa community or location", "location"],
  ["Available outdoor space", "space"],
  ["Preferred contact", "contactMethod"],
] as const;

function display(value: string) {
  return value.trim().length > 0 ? value : "Not specified";
}

export function renderKitchenEnquiryEmail(
  enquiry: KitchenEnquiryInput,
  reference: string,
  photoCount: number,
) {
  const configuration = summarizeKitchen(enquiry);
  const rows = [
    ...detailRows.map(([label, key]) => {
      const raw = key === "contactMethod" ? contactMethodLabel(enquiry.contactMethod) : String(enquiry[key]);
      return [label, display(raw)] as const;
    }),
    ...configuration.map((line) => [line.label, display(line.value)] as const),
    ["Site photographs", photoCount > 0 ? String(photoCount) : "None attached"] as const,
    ["Reference", reference] as const,
  ];

  const htmlRows = rows
    .map(([label, value]) => {
      const safe = escapeHtml(value).replaceAll("\n", "<br />");
      return `<tr><th align="left" style="padding:12px 16px 12px 0;font-family:Georgia,serif;font-size:16px;font-weight:500;color:#3A3A3A;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</th><td style="padding:12px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#3A3A3A;">${safe}</td></tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;background:#EFE7DB;color:#3A3A3A;"><div style="max-width:640px;margin:0 auto;padding:32px 24px;"><p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#6F7B63;">Outdoor Haus</p><h1 style="margin:0 0 24px;font-family:Georgia,serif;font-size:32px;font-weight:500;color:#3A3A3A;">Outdoor kitchen quotation</h1><table role="presentation" style="width:100%;border-collapse:collapse;">${htmlRows}</table></div></body></html>`;

  const text = ["Outdoor Haus outdoor kitchen quotation", "", ...rows.map(([label, value]) => `${label}: ${value}`)].join(
    "\n",
  );

  return {
    subject: `Outdoor kitchen quotation ${reference}`.slice(0, 140),
    html,
    text,
  };
}

type SendResult = {
  data: { id: string } | null;
  error: { message: string; name: string; statusCode: number | null } | null;
};

export type KitchenMailClient = {
  emails: {
    send: (payload: {
      from: string;
      to: string;
      replyTo: string;
      subject: string;
      html: string;
      text: string;
      attachments?: { filename: string; content: Buffer }[];
    }) => Promise<SendResult>;
  };
};

function diagnostic(message: string, secret: string) {
  const redacted = secret ? message.split(secret).join("[redacted]") : message;
  return redacted.slice(0, 300);
}

export async function sendKitchenEnquiryEmail(
  enquiry: KitchenEnquiryInput,
  reference: string,
  photos: NewKitchenPhoto[],
  config: EnquiryMailConfig,
  client?: KitchenMailClient,
) {
  const resend = client ?? new Resend(config.apiKey);
  const message = renderKitchenEnquiryEmail(enquiry, reference, photos.length);
  const attachments = photos.map((photo, index) => ({
    filename: `site-photograph-${index + 1}.${photo.contentType === "image/png" ? "png" : photo.contentType === "image/webp" ? "webp" : "jpg"}`,
    content: Buffer.from(photo.bytes),
  }));
  const { data, error } = await resend.emails.send({
    from: config.from,
    to: config.to,
    replyTo: enquiry.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
    ...(attachments.length > 0 ? { attachments } : {}),
  });

  if (error || !data?.id) {
    console.error("[kitchen-enquiry] delivery_failed", {
      name: error?.name ?? "missing_id",
      statusCode: error?.statusCode ?? null,
      message: diagnostic(error?.message ?? "Resend did not return an email id.", config.apiKey),
    });
    return { ok: false as const };
  }

  return { ok: true as const, id: data.id };
}
