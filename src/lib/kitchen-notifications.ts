import { randomUUID } from "node:crypto";
import { readEnquiryMailConfig } from "@/lib/enquiry-mail-config";
import { sendKitchenEnquiryEmail } from "@/lib/kitchen-enquiry-email";
import type { KitchenEnquiryInput } from "@/lib/kitchen-enquiry-schema";
import { openKitchenDatabase, type NewKitchenPhoto } from "@/lib/kitchen-store";

const retryDelays = [60_000, 300_000, 1_800_000, 7_200_000];
const leaseDuration = 60_000;

export async function deliverKitchenNotification(
  id?: string,
  { send = sendKitchenEnquiryEmail, now = Date.now, directory }: {
    send?: typeof sendKitchenEnquiryEmail;
    now?: () => number;
    directory?: string;
  } = {},
) {
  const { database } = openKitchenDatabase(directory);
  try {
    const time = now();
    // An expired last lease is terminal. Older uncertain sends fall outside the provider's deduplication window.
    database.prepare(
      `UPDATE kitchen_enquiry_notifications SET status = 'failed', lease_token = NULL, payload = NULL
       WHERE status IN ('pending', 'retrying') AND due_at <= ?
       AND (attempts > ? OR first_attempt_at <= ?)`,
    ).run(time, retryDelays.length, time - 23 * 3_600_000);
    const token = randomUUID();
    const job = database.prepare(
      `UPDATE kitchen_enquiry_notifications
       SET attempts = attempts + 1, due_at = ?, lease_token = ?, first_attempt_at = COALESCE(first_attempt_at, ?)
       WHERE enquiry_id = (
         SELECT enquiry_id FROM kitchen_enquiry_notifications
         WHERE status IN ('pending', 'retrying') AND due_at <= ?
         AND (? IS NULL OR enquiry_id = ?) ORDER BY due_at LIMIT 1
       )
       RETURNING enquiry_id, attempts, payload`,
    ).get(time + leaseDuration, token, time, time, id ?? null, id ?? null);
    if (!job) return false;

    const enquiryId = String(job.enquiry_id);
    let providerId: string | null = null;
    try {
      const config = readEnquiryMailConfig();
      if (config) {
        const enquiry = JSON.parse(String(job.payload)) as KitchenEnquiryInput;
        const row = database.prepare("SELECT reference FROM kitchen_enquiries WHERE id = ?").get(enquiryId);
        const photos = database.prepare(
          "SELECT image_bytes AS bytes, content_type AS contentType FROM kitchen_enquiry_photos WHERE enquiry_id = ? ORDER BY id",
        ).all(enquiryId) as unknown as NewKitchenPhoto[];
        const result = await send(enquiry, String(row?.reference), photos, config, undefined, enquiryId);
        if (result.ok) providerId = result.id;
      }
    } catch {
      console.error("[kitchen-enquiry] notification_failed");
    }

    const delay = retryDelays[Number(job.attempts) - 1];
    const status = providerId ? "sent" : delay ? "retrying" : "failed";
    database.prepare(
      `UPDATE kitchen_enquiry_notifications
       SET status = ?, due_at = ?, lease_token = NULL, provider_id = ?, payload = CASE WHEN ? THEN NULL ELSE payload END
       WHERE enquiry_id = ? AND lease_token = ?`,
    ).run(status, now() + (delay ?? 0), providerId, status === "retrying" ? 0 : 1, enquiryId, token);
    return true;
  } finally {
    database.close();
  }
}

export const notificationLabel = {
  pending: "Pending",
  retrying: "Delivery failed · retry scheduled",
  failed: "Delivery failed · follow up from admin",
  sent: "Accepted by email provider",
  unknown: "Unavailable for earlier enquiries",
} as const;
