import { notificationLabel } from "@/lib/kitchen-notifications";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { JournalSessionButton } from "@/app/admin/journal/session-buttons";
import { currentAdmin } from "@/lib/admin-guard";
import { getConsultationEnquiry } from "@/lib/consultation-store";
import { leadStatusLabel, type LeadStatus } from "@/lib/enquiry-status";

const dateFormat = new Intl.DateTimeFormat("en-AE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dubai",
});

export const instant = false;

export default function AdminConsultationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-16 text-base text-charcoal">Loading consultation.</p>}>
      <AdminConsultationDetail params={params} />
    </Suspense>
  );
}

function display(value: string) {
  return value.trim() ? value : "Not specified";
}

async function AdminConsultationDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await currentAdmin();
  if (!admin.configured || !admin.authenticated) notFound();
  const { id } = await params;
  let enquiry;
  try {
    enquiry = await getConsultationEnquiry(id);
  } catch {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Consultation</h1>
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Consultation storage is not available for this deployment.
        </p>
      </section>
    );
  }
  if (!enquiry) notFound();

  const rows = [
    ["Category", "General consultation"],
    ["Reference", enquiry.reference],
    ["Email notification", notificationLabel[enquiry.notificationStatus]],
    ["Received", dateFormat.format(new Date(enquiry.createdAt))],
    ["Name", enquiry.name],
    ["Mobile", enquiry.phone],
    ["Email", enquiry.email || "Not specified"],
    ["Community or location", enquiry.location],
    ["Requested service", display(enquiry.service)],
    ["Budget", display(enquiry.budget)],
    ["Preferred timeline", display(enquiry.timeline)],
    ["Project description", display(enquiry.description)],
    ["Lead source", "Website consultation"],
    ["Landing page", enquiry.attribution.landingPath ?? "Not recorded"],
    ["Lead status", leadStatusLabel[enquiry.status]],
    ["Quotation reference", enquiry.quotationReference ?? "Not issued"],
  ];

  return (
    <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <EnquiryAdminNav current="consultations" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal" />
        <JournalSessionButton signedIn returnPath="/admin/consultations" appearance="enquiry" />
      </div>
      <p className="mt-6 text-sm text-charcoal">
        <Link href="/admin/consultations" className="underline underline-offset-4">
          General consultations
        </Link>
      </p>
      <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-charcoal">{enquiry.reference}</h1>
      <dl className="mt-8 divide-y divide-charcoal/10 border-y border-charcoal/10">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr]">
            <dt className="text-sm text-charcoal">{label}</dt>
            <dd className="text-base leading-relaxed whitespace-pre-wrap text-charcoal">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 font-serif text-3xl font-medium text-charcoal">Site photographs</h2>
      {enquiry.photos.length === 0 ? (
        <p className="mt-4 text-base text-charcoal">No photographs were attached.</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2">
          {enquiry.photos.map((photo, index) => (
            <li key={photo.id}>
              {/* Authenticated files are served by the admin route, outside next/image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/admin/consultations/${enquiry.id}/photos/${photo.id}`}
                alt={`Site photograph ${index + 1} uploaded with this consultation`}
                width={640}
                height={480}
                className="h-auto w-full border border-charcoal/10"
              />
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-12 font-serif text-3xl font-medium text-charcoal">Status and notes</h2>
      <form method="post" action={`/api/admin/consultations/${enquiry.id}`} className="mt-6">
        <label htmlFor="consultation-status" className="text-sm text-charcoal">
          Lead status
        </label>
        <select
          id="consultation-status"
          name="status"
          defaultValue={enquiry.status}
          className="mt-2 h-12 w-full border border-charcoal/20 bg-sand px-3 text-base text-charcoal"
        >
          {(Object.keys(leadStatusLabel) as LeadStatus[]).map((status) => (
            <option key={status} value={status}>
              {leadStatusLabel[status]}
            </option>
          ))}
        </select>
        <label htmlFor="consultation-notes" className="mt-6 block text-sm text-charcoal">
          Follow-up notes
        </label>
        <textarea
          id="consultation-notes"
          name="notes"
          rows={6}
          maxLength={4000}
          defaultValue={enquiry.notes}
          className="mt-2 w-full border border-charcoal/20 bg-sand px-3 py-3 text-base text-charcoal"
        />
        <button type="submit" className="mt-6 inline-flex h-12 items-center bg-charcoal px-6 text-sm tracking-wide text-sand">
          Save
        </button>
      </form>
      {enquiry.followUps.length > 0 ? (
        <div className="mt-10">
          <h2 className="font-serif text-3xl font-medium text-charcoal">Follow-up history</h2>
          <ol className="mt-4 divide-y divide-charcoal/10 border-y border-charcoal/10">
            {enquiry.followUps.map((entry) => (
              <li key={`${entry.at}-${entry.status ?? ""}-${entry.notes ?? ""}`} className="py-4">
                <p className="text-sm text-charcoal">{dateFormat.format(new Date(entry.at))}</p>
                <p className="mt-1 text-base text-charcoal">
                  {entry.status ? leadStatusLabel[entry.status] : "Note"}
                  {entry.notes ? ` · ${entry.notes}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
