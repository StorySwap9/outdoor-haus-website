import { adminJson, adminRedirect, sameOrigin, sessionFromRequest } from "@/lib/admin-guard";
import { updateConsultationEnquiry } from "@/lib/consultation-store";
import { leadStatuses, type LeadStatus } from "@/lib/enquiry-status";

const statuses = new Set<string>(leadStatuses);
const multilineControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request) || !await sessionFromRequest(request)) {
    return adminJson({ ok: false, error: "unauthorized" }, 401);
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return adminJson({ ok: false, error: "not_found" }, 404);
  }

  const form = await request.formData();
  const status = String(form.get("status") ?? "");
  const notes = String(form.get("notes") ?? "").replace(/\r\n/g, "\n");
  if (!statuses.has(status) || notes.length > 4000 || multilineControl.test(notes)) {
    return adminJson({ ok: false, error: "validation" }, 400);
  }

  let saved = false;
  try {
    saved = await updateConsultationEnquiry(id, { status: status as LeadStatus, notes: notes.trim() });
  } catch {
    console.error("[consultation] admin_update_failed");
    return adminJson({ ok: false, error: "unavailable" }, 503);
  }
  if (!saved) return adminJson({ ok: false, error: "not_found" }, 404);
  return adminRedirect(new URL(`/admin/consultations/${id}`, request.url));
}
