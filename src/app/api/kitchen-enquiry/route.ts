import sharp from "sharp";
import { isHoneypotSubmission } from "@/lib/enquiry-schema";
import { readEnquiryMailConfig, type EnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { sendKitchenEnquiryEmail, type KitchenMailClient } from "@/lib/kitchen-enquiry-email";
import {
  kitchenEnquiryFieldErrors,
  kitchenEnquirySchema,
  MAX_KITCHEN_PHOTO_BYTES,
  MAX_KITCHEN_PHOTOS,
  sniffImageType,
  type KitchenEnquiryInput,
} from "@/lib/kitchen-enquiry-schema";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { deleteKitchenEnquiry, saveKitchenEnquiry, type NewKitchenPhoto } from "@/lib/kitchen-store";
import { limitEnquiry, type RateLimitResult } from "@/lib/rate-limit";

type KitchenEnquiryDeps = {
  flagEnabled?: boolean;
  rateLimit: (request: Request) => Promise<RateLimitResult>;
  mailConfig: EnquiryMailConfig | null;
  send: (
    enquiry: KitchenEnquiryInput,
    reference: string,
    photos: NewKitchenPhoto[],
    config: EnquiryMailConfig,
    client?: KitchenMailClient,
  ) => Promise<{ ok: true; id: string } | { ok: false }>;
  save: (enquiry: KitchenEnquiryInput, photos: NewKitchenPhoto[]) => { id: string; reference: string };
  remove: (id: string) => void;
};

function json(status: number, body: unknown, headers?: HeadersInit) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store", ...headers },
  });
}

function fieldList(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value : "";
}

export async function POST(request: Request) {
  return handleKitchenEnquiry(request);
}

export async function handleKitchenEnquiry(request: Request, deps: Partial<KitchenEnquiryDeps> = {}) {
  const enabled = deps.flagEnabled ?? isKitchenCollectionEnabled();
  if (!enabled) return json(404, { ok: false, error: "not_found" });

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return json(415, { ok: false, error: "unsupported_type" });
  }

  const rateLimit = await (deps.rateLimit ?? limitEnquiry)(request);
  if (!rateLimit.ok) {
    if (rateLimit.reason === "limited") {
      return json(429, { ok: false, error: "rate_limited" }, { "retry-after": String(rateLimit.retryAfter) });
    }
    if (rateLimit.reason === "unconfigured") {
      return json(503, { ok: false, error: "not_configured", detail: "rate_limit" });
    }
    return json(503, { ok: false, error: "unavailable" });
  }

  const limit = MAX_KITCHEN_PHOTOS * MAX_KITCHEN_PHOTO_BYTES + 64_000;
  if (Number(request.headers.get("content-length")) > limit) return json(413, { ok: false, error: "too_large" });

  let form: FormData;
  try {
    const reader = request.body?.getReader();
    if (!reader) return json(400, { ok: false, error: "invalid_body" });
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (received > limit) {
        await reader.cancel();
        return json(413, { ok: false, error: "too_large" });
      }
      parts.push(new Uint8Array(value));
    }
    form = await new Response(new Blob(parts), { headers: { "content-type": contentType } }).formData();
  } catch {
    return json(400, { ok: false, error: "invalid_body" });
  }

  const modifications = form
    .getAll("modifications")
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  const payload = {
    name: fieldList(form.get("name")),
    phone: fieldList(form.get("phone")),
    email: fieldList(form.get("email")),
    location: fieldList(form.get("location")),
    space: fieldList(form.get("space")),
    requirements: fieldList(form.get("requirements")),
    contactMethod: fieldList(form.get("contactMethod")),
    model: fieldList(form.get("model")),
    cabinet: fieldList(form.get("cabinet")),
    countertop: fieldList(form.get("countertop")),
    equipment: fieldList(form.get("equipment")),
    orientation: fieldList(form.get("orientation")),
    modifications,
    oh_hp: fieldList(form.get("oh_hp")),
  };

  if (isHoneypotSubmission(payload)) {
    console.warn("[kitchen-enquiry] honeypot");
    return json(200, { ok: true });
  }

  const parsed = kitchenEnquirySchema.safeParse(payload);
  if (!parsed.success) {
    return json(400, { ok: false, error: "validation", fields: kitchenEnquiryFieldErrors(parsed.error) });
  }

  const files = form.getAll("photographs").filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > MAX_KITCHEN_PHOTOS) {
    return json(400, { ok: false, error: "validation", fields: { photographs: "Attach up to 4 photographs." } });
  }

  const photos: NewKitchenPhoto[] = [];
  for (const file of files) {
    if (file.size > MAX_KITCHEN_PHOTO_BYTES) {
      return json(400, {
        ok: false,
        error: "validation",
        fields: { photographs: "Each photograph must be 900 KB or smaller." },
      });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffImageType(bytes);
    if (!contentType) {
      return json(400, {
        ok: false,
        error: "validation",
        fields: { photographs: "Use JPEG, PNG, or WebP photographs." },
      });
    }
    try {
      const source = sharp(bytes, { limitInputPixels: 25_000_000, failOn: "warning" });
      const metadata = await source.metadata();
      if ((metadata.pages ?? 1) !== 1) throw new Error("Animated image");
      const smaller = await source.rotate().resize({
        width: 1600, height: 1600, fit: "inside", withoutEnlargement: true,
      }).webp({ quality: 78 }).toBuffer();
      photos.push({ bytes: smaller, contentType: "image/webp" });
    } catch {
      return json(400, { ok: false, error: "validation", fields: {
        photographs: "Choose a readable JPEG, PNG, or WebP photograph up to 25 megapixels.",
      } });
    }
  }

  const mailConfig = Object.prototype.hasOwnProperty.call(deps, "mailConfig")
    ? (deps.mailConfig ?? null)
    : readEnquiryMailConfig();
  if (!mailConfig) {
    console.error("[kitchen-enquiry] email_not_configured");
    return json(503, { ok: false, error: "not_configured", detail: "email" });
  }

  let saved: { id: string; reference: string };
  try {
    saved = (deps.save ?? saveKitchenEnquiry)(parsed.data, photos);
  } catch (error) {
    console.error("[kitchen-enquiry] store_failed", error instanceof Error ? error.name : "error");
    return json(503, { ok: false, error: "unavailable" });
  }

  const result = await (deps.send ?? sendKitchenEnquiryEmail)(parsed.data, saved.reference, photos, mailConfig);
  if (!result.ok) {
    try {
      (deps.remove ?? deleteKitchenEnquiry)(saved.id);
    } catch (error) {
      console.error("[kitchen-enquiry] cleanup_failed", error instanceof Error ? error.name : "error");
    }
    return json(502, { ok: false, error: "delivery" });
  }

  return json(200, { ok: true, reference: saved.reference });
}
