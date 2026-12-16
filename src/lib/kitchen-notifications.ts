import { readEnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { sendKitchenEnquiryEmail } from "@/lib/kitchen-enquiry-email";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import {
  claimKitchenNotification,
  finishKitchenNotification,
  getKitchenEnquiry,
  readKitchenPhoto,
  type NewKitchenPhoto,
} from "@/lib/kitchen-store";

const retryDelays = [60_000, 300_000, 1_800_000, 7_200_000];

export async function deliverKitchenNotification(
  id?: string,
  { send = sendKitchenEnquiryEmail, now = Date.now, env = process.env }: {
    send?: typeof sendKitchenEnquiryEmail;
    now?: () => number;
    env?: NodeJS.ProcessEnv;
  } = {},
) {
  const time = now();
  const claim = await claimKitchenNotification(env, {
    now: time,
    onlyId: id,
    leaseMs: 60_000,
    maxAttempts: retryDelays.length,
    oldest: time - 23 * 3_600_000,
  });
  if (!claim) return false;

  let providerId = "";
  try {
    const config = readEnquiryMailConfig();
    const record = await getKitchenEnquiry(claim.enquiryId, env);
    if (config && record && claim.payload) {
      const enquiry = JSON.parse(claim.payload) as KitchenEnquiryInput;
      const photos: NewKitchenPhoto[] = [];
      for (const photo of record.photos) {
        const file = await readKitchenPhoto(record.id, photo.id, env);
        if (!file) throw new Error("photo_missing");
        photos.push({ bytes: file.bytes, contentType: photo.contentType as NewKitchenPhoto["contentType"] });
      }
      const result = await send(enquiry, record.reference, photos, config, undefined, claim.enquiryId);
      if (result.ok) providerId = result.id;
    }
  } catch {
    console.error("[kitchen-enquiry] notification_failed");
  }

  const delay = retryDelays[claim.attempts - 1];
  const status = providerId ? "sent" : delay ? "retrying" : "failed";
  await finishKitchenNotification(env, {
    enquiryId: claim.enquiryId,
    token: claim.token,
    status,
    dueAt: now() + (delay ?? 0),
    providerId,
    clearPayload: status !== "retrying",
  });
  return true;
}

export const notificationLabel = {
  pending: "Pending",
  retrying: "Delivery failed · retry scheduled",
  failed: "Delivery failed · follow up from admin",
  sent: "Accepted by email provider",
  unknown: "Unavailable for earlier enquiries",
} as const;
