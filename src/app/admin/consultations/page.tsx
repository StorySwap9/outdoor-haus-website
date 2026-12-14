import { notificationLabel } from "@/lib/kitchen-notifications";
import { Suspense } from "react";
import Link from "next/link";
import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { currentAdmin } from "@/lib/admin-guard";
import { consultationStorageMode, listConsultationEnquiries } from "@/lib/consultation-store";
import { leadStatusLabel } from "@/lib/enquiry-status";

const dateFormat = new Intl.DateTimeFormat("en-AE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dubai",
});

export const instant = false;

export default function AdminConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-16 text-base text-charcoal">Loading consultations.</p>}>
      <AdminConsultationList searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminConsultationList({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const admin = await currentAdmin();
  const query = await searchParams;

  if (!admin.configured) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          The enquiry dashboard is unavailable until KITCHEN_ADMIN_TOKEN is set to a random value of at least 16
          characters.
        </p>
      </section>
    );
  }

  if (!admin.authenticated) {
    return (
      <section className="mx-auto max-w-md px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Sign in to read general consultation enquiries.
        </p>
        {query.error ? (
          <p role="alert" className="mt-4 text-base text-charcoal">
            That token was not accepted.
          </p>
        ) : null}
        <form method="post" action="/api/admin/session" className="mt-8">
          <label htmlFor="admin-token" className="text-sm text-charcoal">
            Access token
          </label>
          <input
            id="admin-token"
            name="token"
            type="password"
            autoComplete="current-password"
            required
            className="mt-2 h-12 w-full border border-charcoal/20 bg-sand px-3 text-base text-charcoal"
          />
          <button type="submit" className="mt-6 inline-flex h-12 items-center bg-charcoal px-6 text-sm tracking-wide text-sand">
            Sign in
          </button>
        </form>
      </section>
    );
  }

  const mode = consultationStorageMode();
  if (mode === "disabled") {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        <EnquiryAdminNav current="consultations" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Persistent consultation storage is turned off. New general consultations still arrive by email. Saved
          consultations appear here after CONSULTATION_STORAGE_ENABLED is set to true.
        </p>
      </section>
    );
  }

  if (mode === "unconfigured") {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        <EnquiryAdminNav current="consultations" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Persistent consultation storage is enabled, but the shared enquiry store is not configured. New consultations
          are not being accepted, and email-only delivery is not being used as a fallback.
        </p>
      </section>
    );
  }

  let enquiries;
  try {
    enquiries = await listConsultationEnquiries();
  } catch {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        <EnquiryAdminNav current="consultations" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Consultation storage is not available for this deployment.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-16 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.22em] text-charcoal uppercase">Outdoor Haus</p>
          <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-charcoal">General consultations</h1>
        </div>
        <form method="post" action="/api/admin/session">
          <input type="hidden" name="intent" value="logout" />
          <button type="submit" className="inline-flex h-11 items-center border border-charcoal px-4 text-sm text-charcoal">
            Sign out
          </button>
        </form>
      </div>
      <EnquiryAdminNav current="consultations" />
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal">
        Website consultation requests are listed here. Kitchen quotation requests stay on their own list.
      </p>
      {enquiries.length === 0 ? (
        <p className="mt-10 text-base text-charcoal">No general consultations yet.</p>
      ) : (
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left">
            <caption className="sr-only">General consultation requests</caption>
            <thead>
              <tr className="border-b border-charcoal/15">
                {["Reference", "Received", "Customer", "Service", "Status", "Email notification"].map((heading) => (
                  <th key={heading} scope="col" className="py-3 pr-4 text-sm font-medium text-charcoal">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {enquiries.map((enquiry) => (
                <tr key={enquiry.id} className="border-b border-charcoal/10">
                  <td className="py-4 pr-4 text-base text-charcoal">
                    <Link href={`/admin/consultations/${enquiry.id}`} className="underline underline-offset-4">
                      {enquiry.reference}
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-base text-charcoal">{dateFormat.format(new Date(enquiry.createdAt))}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">{enquiry.name}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">{enquiry.service || "Not specified"}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">{leadStatusLabel[enquiry.status]}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">{notificationLabel[enquiry.notificationStatus]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
