import { sendEnquiryEmail, type EnquiryMailClient } from "@/lib/enquiry-email";
import { readEnquiryMailConfig, type EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { attachmentsFromFiles, MAX_ENQUIRY_UPLOAD_BYTES, type EnquiryAttachment } from "@/lib/enquiry-photos";
import { enquiryFieldErrors, enquirySchema, isHoneypotSubmission, type Enquiry } from "@/lib/enquiry-schema";
import { limitEnquiry, type RateLimitResult } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 12_000;

type EnquiryDeps = {
  rateLimit: (request: Request) => Promise<RateLimitResult>;
  send: (
    enquiry: Enquiry,
    config: EnquiryMailConfig,
    client?: EnquiryMailClient,
    attachments?: readonly EnquiryAttachment[],
  ) => Promise<{ ok: true; id: string } | { ok: false }>;
  mailConfig: EnquiryMailConfig | null;
};

function json(status: number, body: unknown, headers?: HeadersInit) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      ...headers,
    },
  });
}

export async function POST(request: Request) {
  return handleEnquiry(request);
}

export async function handleEnquiry(request: Request, deps: Partial<EnquiryDeps> = {}) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("multipart/form-data")) {
    return handleMultipartEnquiry(request, deps);
  }
  if (!contentType.toLowerCase().includes("application/json")) {
    return json(415, { ok: false, error: "unsupported_type" });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "too_large" });
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "too_large" });
  }

  const limited = await limitedResponse(request, deps);
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = JSON.parse(text) as unknown;
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  if (isHoneypotSubmission(payload)) {
    console.warn("[enquiry] honeypot");
    return json(200, { ok: true });
  }

  const parsed = enquirySchema.safeParse(payload);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", fields: enquiryFieldErrors(parsed.error) });
  }

  return deliverEnquiry(parsed.data, deps);
}

async function handleMultipartEnquiry(request: Request, deps: Partial<EnquiryDeps>) {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_ENQUIRY_UPLOAD_BYTES) {
    return json(413, { ok: false, error: "too_large" });
  }

  const limited = await limitedResponse(request, deps);
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { ok: false, error: "invalid_form" });
  }

  const payload = {
    name: field(form, "name"),
    phone: field(form, "phone"),
    email: field(form, "email"),
    location: field(form, "location"),
    service: field(form, "service"),
    budget: field(form, "budget"),
    timeline: field(form, "timeline"),
    description: field(form, "description"),
    oh_hp: field(form, "oh_hp"),
  };

  if (isHoneypotSubmission(payload)) {
    console.warn("[enquiry] honeypot");
    return json(200, { ok: true });
  }

  const parsed = enquirySchema.safeParse(payload);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", fields: enquiryFieldErrors(parsed.error) });
  }

  const files = form.getAll("photos").filter((item): item is File => item instanceof File);
  const attachments = await attachmentsFromFiles(files);
  if (typeof attachments === "string") {
    return json(400, { ok: false, error: "validation", fields: { photos: attachments } });
  }

  return deliverEnquiry(parsed.data, deps, attachments);
}

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

async function limitedResponse(request: Request, deps: Partial<EnquiryDeps>) {
  const rateLimit = await (deps.rateLimit ?? limitEnquiry)(request);
  if (rateLimit.ok) return null;
  if (rateLimit.reason === "limited") {
    return json(429, { ok: false, error: "rate_limited" }, { "retry-after": String(rateLimit.retryAfter) });
  }
  if (rateLimit.reason === "unconfigured") {
    return json(503, { ok: false, error: "not_configured", detail: "rate_limit" });
  }
  return json(503, { ok: false, error: "unavailable" });
}

async function deliverEnquiry(
  enquiry: Enquiry,
  deps: Partial<EnquiryDeps>,
  attachments?: readonly EnquiryAttachment[],
) {
  const mailConfig = Object.prototype.hasOwnProperty.call(deps, "mailConfig")
    ? (deps.mailConfig ?? null)
    : readEnquiryMailConfig();

  if (!mailConfig) {
    console.error("[enquiry] email_not_configured");
    return json(503, { ok: false, error: "not_configured", detail: "email" });
  }

  const result = await (deps.send ?? sendEnquiryEmail)(enquiry, mailConfig, undefined, attachments);
  if (!result.ok) {
    return json(502, { ok: false, error: "delivery" });
  }

  return json(200, { ok: true });
}
