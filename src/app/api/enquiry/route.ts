import { createHash } from "node:crypto";
import { after } from "next/server";
import { inspectConsultationCredentials } from "@/lib/consultation-credentials";
import { isConsultationStorageEnabled } from "@/lib/consultation-flag";
import { deliverConsultationNotification } from "@/lib/consultation-notifications";
import { consultationPhotosFromFiles } from "@/lib/consultation-photos";
import { consultationLandingPath } from "@/lib/consultation-record";
import { consultationStorageMode, saveConsultationEnquiry } from "@/lib/consultation-store";
import { sendEnquiryEmail, type EnquiryMailClient } from "@/lib/enquiry-email";
import { readEnquiryMailConfig, type EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { attachmentsFromFiles, MAX_ENQUIRY_UPLOAD_BYTES, type EnquiryAttachment } from "@/lib/enquiry-photos";
import { enquiryFieldErrors, enquirySchema, isHoneypotSubmission, type Enquiry } from "@/lib/enquiry-schema";
import type { NewKitchenPhoto } from "@/lib/kitchen-record";
import { KitchenSubmissionConflict } from "@/lib/kitchen-store";
import { limitEnquiry, type RateLimitResult } from "@/lib/rate-limit";
import { readBoundedBody } from "@/lib/read-bounded-body";

const MAX_BODY_BYTES = 12_000;
const submissionKeyPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

type EnquiryDeps = {
  rateLimit: (request: Request) => Promise<RateLimitResult>;
  send: (
    enquiry: Enquiry,
    config: EnquiryMailConfig,
    client?: EnquiryMailClient,
    attachments?: readonly EnquiryAttachment[],
  ) => Promise<{ ok: true; id: string } | { ok: false }>;
  mailConfig: EnquiryMailConfig | null;
  storageEnabled?: boolean;
  save: typeof saveConsultationEnquiry;
  schedule: (id: string) => void;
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
  const storageEnabled = deps.storageEnabled ?? isConsultationStorageEnabled();
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("multipart/form-data")) {
    return handleMultipartEnquiry(request, deps, storageEnabled);
  }
  if (!contentType.toLowerCase().includes("application/json")) {
    return json(415, { ok: false, error: "unsupported_type" });
  }

  const body = await readBoundedBody(request, MAX_BODY_BYTES);
  if (body === "too_large") return json(413, { ok: false, error: "too_large" });
  if (body === "invalid") return json(400, { ok: false, error: "invalid_json" });

  const limited = await limitedResponse(request, deps);
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = JSON.parse(new TextDecoder().decode(body)) as unknown;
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

  if (storageEnabled) return persistConsultation(request, parsed.data, [], [], deps);
  return deliverEnquiry(parsed.data, deps);
}

async function handleMultipartEnquiry(request: Request, deps: Partial<EnquiryDeps>, storageEnabled: boolean) {
  const body = await readBoundedBody(request, MAX_ENQUIRY_UPLOAD_BYTES);
  if (body === "too_large") return json(413, { ok: false, error: "too_large" });
  if (body === "invalid") return json(400, { ok: false, error: "invalid_form" });

  const limited = await limitedResponse(request, deps);
  if (limited) return limited;

  const contentType = request.headers.get("content-type") ?? "";
  let form: FormData;
  try {
    form = await new Response(body, { headers: { "content-type": contentType } }).formData();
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
  if (storageEnabled) {
    const prepared = await consultationPhotosFromFiles(files);
    if ("error" in prepared) {
      return json(400, { ok: false, error: "validation", fields: { photos: prepared.error } });
    }
    return persistConsultation(request, parsed.data, prepared.photos, prepared.hashes, deps);
  }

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
  const rateLimit = await (deps.rateLimit ?? ((next: Request) => limitEnquiry(next, fetch, process.env, "consultation")))(request);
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

async function persistConsultation(
  request: Request,
  enquiry: Enquiry,
  photos: NewKitchenPhoto[],
  hashes: Uint8Array[],
  deps: Partial<EnquiryDeps>,
) {
  if (consultationStorageMode() === "unconfigured") {
    console.error("[consultation] storage_not_configured", { problems: inspectConsultationCredentials().problems });
    return json(503, { ok: false, error: "not_configured", detail: "storage" });
  }

  const key = request.headers.get("idempotency-key") ?? "";
  if (!submissionKeyPattern.test(key)) return json(400, { ok: false, error: "invalid_submission_key" });

  const fingerprint = createHash("sha256");
  fingerprint.update(JSON.stringify(enquiry));
  for (const bytes of hashes) fingerprint.update(createHash("sha256").update(bytes).digest());

  let saved: { id: string; reference: string };
  try {
    saved = await (deps.save ?? saveConsultationEnquiry)(enquiry, photos, process.env, {
      key,
      fingerprint: fingerprint.digest("hex"),
      landingPath: consultationLandingPath(request.headers.get("x-oh-path")),
    });
  } catch (error) {
    if (error instanceof KitchenSubmissionConflict) return json(409, { ok: false, error: "submission_conflict" });
    if (error instanceof Error && error.message === "consultation_storage_not_configured") {
      console.error("[consultation] storage_not_configured", { problems: inspectConsultationCredentials().problems });
      return json(503, { ok: false, error: "not_configured", detail: "storage" });
    }
    console.error("[consultation] store_failed");
    return json(503, { ok: false, error: "unavailable" });
  }

  try {
    const schedule = deps.schedule ?? ((id: string) => after(() => deliverConsultationNotification(id)));
    schedule(saved.id);
  } catch {
    console.error("[consultation] notification_schedule_failed");
  }
  return json(200, { ok: true, reference: saved.reference });
}
