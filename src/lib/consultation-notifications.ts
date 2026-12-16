import { readEnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { sendEnquiryEmail } from "@/lib/enquiry-email";
import type { EnquiryAttachment } from "@/lib/enquiry-photos";
import type { Enquiry } from "@/lib/enquiry-schema";
import { consultationStorageMode } from "@/lib/consultation-store";
import {
  claimConsultationNotification,
  finishConsultationNotification,
  getConsultationEnquiry,
  readConsultationPhoto,
} from "@/lib/consultation-store";

const retryDelays = [60_000, 300_000, 1_800_000, 7_200_000];

export async function deliverConsultationNotification(
  id?: string,
  { send = sendEnquiryEmail, now = Date.now, env = process.env }: {
    send?: typeof sendEnquiryEmail;
    now?: () => number;
    env?: NodeJS.ProcessEnv;
  } = {},
) {
  const mode = consultationStorageMode(env);
  if (mode === "disabled") return false;
  if (mode === "unconfigured") {
    console.error("[consultation] storage_not_configured");
    return false;
  }

  const time = now();
  const claim = await claimConsultationNotification(env, {
    now: time,
    onlyId: id,
    leaseMs: 60_000,
    maxAttempts: retryDelays.length,
    oldest: time - 23 * 3_600_000,
  });
  if (!claim) return false;

  let providerId = "";
  try {
    const config = readEnquiryMailConfig({ ...process.env, ...env });
    const record = await getConsultationEnquiry(claim.enquiryId, env);
    if (config && record && claim.payload) {
      const enquiry = JSON.parse(claim.payload) as Enquiry;
      const attachments: EnquiryAttachment[] = [];
      for (const [index, photo] of record.photos.entries()) {
        const file = await readConsultationPhoto(record.id, photo.id, env);
        if (!file) throw new Error("photo_missing");
        attachments.push({
          filename: `site-photograph-${index + 1}.webp`,
          contentType: "image/webp",
          content: Buffer.from(file.bytes),
        });
      }
      const result = await send(enquiry, config, undefined, attachments, claim.enquiryId);
      if (result.ok) providerId = result.id;
    }
  } catch {
    console.error("[consultation] notification_failed");
  }

  const delay = retryDelays[claim.attempts - 1];
  const status = providerId ? "sent" : delay ? "retrying" : "failed";
  await finishConsultationNotification(env, {
    enquiryId: claim.enquiryId,
    token: claim.token,
    status,
    dueAt: now() + (delay ?? 0),
    providerId,
    clearPayload: status !== "retrying",
  });
  return true;
}
