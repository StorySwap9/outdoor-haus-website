import { createHash } from "node:crypto";
import { after } from "next/server";
import sharp from "sharp";
import { kitchenCollectionEnabled } from "@/config/kitchen-collection";
import { sendEnquiryEmail } from "@/lib/enquiry-email";
import { readEnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { enquiryFieldErrors, isHoneypotSubmission } from "@/lib/enquiry-schema";
import { limitEnquiry } from "@/lib/rate-limit";
import { configurationRows, photoBytes, photoLimit, photoTypes, quoteSchema } from "./configuration";
import { saveKitchenEnquiry, type KitchenEnquiry } from "./store";

const maxBody = 3_650_000;

function json(status: number, body: unknown, headers?: HeadersInit) {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

async function boundedForm(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBody || !request.body) return null;
  const reader = request.body.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBody) { await reader.cancel(); return null; }
    parts.push(new Uint8Array(value));
  }
  return new Response(new Blob(parts), { headers: request.headers }).formData();
}

async function optimizePhoto(file: File) {
  const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000, failOn: "warning" });
  const metadata = await source.metadata();
  if (file.size > photoBytes || !photoTypes.includes(file.type) ||
    !["jpeg", "png", "webp"].includes(metadata.format) || (metadata.pages ?? 1) > 1) throw new Error("Invalid photo");
  const photo = await source.rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76 }).toBuffer();
  if (photo.length > 400_000) throw new Error("Photo too large after optimization");
  return photo;
}

export async function handleKitchenQuote(request: Request) {
  if (!kitchenCollectionEnabled()) return json(404, { ok: false, error: "not_found" });
  const limit = await limitEnquiry(request);
  if (!limit.ok) return limit.reason === "limited"
    ? json(429, { ok: false, error: "rate_limited" }, { "retry-after": String(limit.retryAfter) })
    : json(503, { ok: false, error: "unavailable" });

  let form: FormData | null;
  let payload: unknown;
  try {
    form = await boundedForm(request);
    if (!form) return json(413, { ok: false, error: "too_large" });
    const raw = form.get("quote");
    if (typeof raw !== "string" || form.getAll("quote").length !== 1 || raw.length > 12_000) throw new Error("Invalid quote");
    payload = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "invalid_form" });
  }

  const parsed = quoteSchema.safeParse(payload);
  if (!parsed.success) return json(400, { ok: false, error: "validation", fields: enquiryFieldErrors(parsed.error) });
  const { requestId, name, phone, email, location, space, preferredContact, description, configuration } = parsed.data;
  const reference = `OHK-${requestId.replaceAll("-", "").toLowerCase()}`;
  if (isHoneypotSubmission(payload)) return json(200, { ok: true, reference });

  const photos = form.getAll("photos");
  let encoded: Buffer[];
  try {
    if (photos.length > photoLimit || photos.some((file) => typeof file === "string" || !file.size || file.size > photoBytes)) {
      throw new Error("Invalid photo count or size");
    }
    encoded = await Promise.all((photos as File[]).map(optimizePhoto));
  } catch {
    return json(400, { ok: false, error: "validation", fields: {
      photos: "Choose up to three static JPEG, PNG or WebP files under 1.2 MB and 25 megapixels each.",
    } });
  }

  const summary = configurationRows(configuration);
  const inputs = { name, phone, email, location, space, preferredContact, description, configuration };
  const record: KitchenEnquiry = { ...inputs, reference, summary, photoCount: encoded.length, submittedAt: new Date().toISOString() };
  const hash = createHash("sha256").update(JSON.stringify(inputs));
  for (const photo of encoded) hash.update(createHash("sha256").update(photo).digest());
  let saved: number;
  try {
    saved = await saveKitchenEnquiry(record, encoded, hash.digest("hex"));
  } catch {
    console.error("[kitchen enquiry] storage unavailable");
    return json(503, { ok: false, error: "unavailable" });
  }
  if (saved < 0) return json(409, { ok: false, error: "conflict" });
  const mail = readEnquiryMailConfig();
  if (saved === 1 && mail) after(async () => {
    try {
      const result = await sendEnquiryEmail({ name, phone, email, location, service: "", budget: "", timeline: "", oh_hp: "",
        description }, mail, undefined, {
        title: "Outdoor Kitchen Collection",
        rows: [["Reference", reference], ["Available outdoor space", space], ["Preferred contact", preferredContact],
          ["Site photographs", `${encoded.length} in the enquiries dashboard`], ...summary],
      });
      if (!result.ok) console.warn("[kitchen enquiry] notification failed", { reference });
    } catch { console.warn("[kitchen enquiry] notification failed", { reference }); }
  });
  return json(200, { ok: true, reference });
}
