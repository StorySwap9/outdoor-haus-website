import { NextResponse } from "next/server";
import { sameOrigin, sessionFromRequest } from "@/lib/admin-guard";
import { updateConsultationEnquiry } from "@/lib/consultation-store";
import { leadStatuses, type LeadStatus } from "@/lib/enquiry-status";

const statuses = new Set<string>(leadStatuses);
const multilineControl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request) || !sessionFromRequest(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const form = await request.formData();
  const status = String(form.get("status") ?? "");
  const notes = String(form.get("notes") ?? "").replace(/\r\n/g, "\n");
  if (!statuses.has(status) || notes.length > 4000 || multilineControl.test(notes)) {
    return NextResponse.json({ ok: false, error: "validation" }, { status: 400 });
  }

  let saved = false;
  try {
    saved = await updateConsultationEnquiry(id, { status: status as LeadStatus, notes: notes.trim() });
  } catch {
    console.error("[consultation] admin_update_failed");
    return NextResponse.json({ ok: false, error: "unavailable" }, { status: 503 });
  }
  if (!saved) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  return NextResponse.redirect(new URL(`/admin/consultations/${id}`, request.url), 303);
}
