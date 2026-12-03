import { Resend } from "resend";
import type { Enquiry } from "@/lib/enquiry-schema";
import type { EnquiryMailConfig } from "@/lib/enquiry-mail-config";

const rows = [
  ["Name", "name"],
  ["Phone", "phone"],
  ["Email", "email"],
  ["Dubai project location", "location"],
  ["Service", "service"],
  ["Budget", "budget"],
  ["Preferred timeline", "timeline"],
  ["Project description", "description"],
] as const;

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function singleLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}

function display(value: string) {
  return value.trim().length > 0 ? value : "Not specified";
}

type EnquiryEmailDetails = { title: string; rows: readonly (readonly [string, string])[] };

export function renderEnquiryEmail(enquiry: Enquiry, details?: EnquiryEmailDetails) {
  const title = details?.title ?? "Consultation enquiry";
  const entries = [...rows.filter(([, key]) => !details || !["service", "budget", "timeline"].includes(key))
    .map(([label, key]) => [label, enquiry[key]] as const), ...(details?.rows ?? [])];
  const htmlRows = entries
    .map(([label, value]) => {
      const safe = escapeHtml(display(value)).replaceAll("\n", "<br />");
      return `<tr><th align="left" style="padding:12px 16px 12px 0;font-family:Georgia,serif;font-size:16px;font-weight:500;color:#3A3A3A;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</th><td style="padding:12px 0;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#3A3A3A;">${safe}</td></tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html><html lang="en"><body style="margin:0;background:#EFE7DB;color:#3A3A3A;"><div style="max-width:640px;margin:0 auto;padding:32px 24px;"><p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#6F7B63;">Outdoor Haus</p><h1 style="margin:0 0 24px;font-family:Georgia,serif;font-size:32px;font-weight:500;color:#3A3A3A;">${escapeHtml(title)}</h1><table role="presentation" style="width:100%;border-collapse:collapse;">${htmlRows}</table></div></body></html>`;

  const text = [
    details ? `Outdoor Haus · ${title}` : "Outdoor Haus consultation enquiry",
    "",
    ...entries.map(([label, value]) => `${label}: ${display(value)}`),
  ].join("\n");

  return {
    subject: `${title} from ${singleLine(enquiry.name)}`.slice(0, 140),
    html,
    text,
  };
}

type SendResult = {
  data: { id: string } | null;
  error: { message: string; name: string; statusCode: number | null } | null;
};

export type EnquiryMailClient = {
  emails: {
    send: (payload: {
      from: string;
      to: string;
      replyTo: string;
      subject: string;
      html: string;
      text: string;
    }) => Promise<SendResult>;
  };
};

function diagnostic(message: string, secret: string) {
  const redacted = secret ? message.split(secret).join("[redacted]") : message;
  return redacted.slice(0, 300);
}

export async function sendEnquiryEmail(
  enquiry: Enquiry,
  config: EnquiryMailConfig,
  client?: EnquiryMailClient,
  details?: EnquiryEmailDetails,
) {
  const resend = client ?? new Resend(config.apiKey);
  const message = renderEnquiryEmail(enquiry, details);
  const { data, error } = await resend.emails.send({
    from: config.from,
    to: config.to,
    replyTo: enquiry.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });

  if (error || !data?.id) {
    console.error("[enquiry] delivery_failed", {
      name: error?.name ?? "missing_id",
      statusCode: error?.statusCode ?? null,
      message: diagnostic(error?.message ?? "Resend did not return an email id.", config.apiKey),
    });
    return { ok: false as const };
  }

  return { ok: true as const, id: data.id };
}
