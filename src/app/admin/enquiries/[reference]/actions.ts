"use server";

import { redirect } from "next/navigation";
import { isJournalAdmin } from "@/lib/journal/auth";
import { referencePattern, statuses, updateKitchenEnquiry } from "@/lib/kitchens/store";

export async function saveEnquiryReview(reference: string, form: FormData) {
  if (!await isJournalAdmin() || !referencePattern.test(reference)) return;
  const status = statuses.find((entry) => entry === form.get("status"));
  const notes = form.get("notes");
  if (!status || typeof notes !== "string" || notes.length > 4000) return;
  let saved = false;
  try { saved = await updateKitchenEnquiry(reference, status, notes.trim()); }
  catch { console.error("[kitchen enquiry] review update failed"); }
  redirect(`/admin/enquiries/${reference}?saved=${saved ? "yes" : "no"}`);
}
