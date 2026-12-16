import { notificationLabel } from "@/lib/kitchen-notifications";
import { Suspense } from "react";
import Link from "next/link";
import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { JournalSessionButton } from "@/app/admin/journal/session-buttons";
import { currentAdmin } from "@/lib/admin-guard";
import { leadStatusLabel } from "@/lib/enquiry-status";
import { listKitchenEnquiries } from "@/lib/kitchen-store";

const dateFormat = new Intl.DateTimeFormat("en-AE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dubai",
});

export default function AdminEnquiriesPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-16 text-base text-charcoal">Loading enquiries.</p>}>
      <AdminEnquiryList />
    </Suspense>
  );
}

async function AdminEnquiryList() {
  const admin = await currentAdmin();

  if (!admin.configured) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
        <EnquiryAdminNav current="kitchens" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          The admin dashboard is unavailable until GitHub sign-in is configured for this deployment.
        </p>
      </section>
    );
  }

  if (!admin.authenticated) {
    return (
      <section className="mx-auto max-w-md px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
        <EnquiryAdminNav current="kitchens" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Sign in with an approved GitHub account to read Outdoor Kitchen Collection quotation requests.
        </p>
        <div className="mt-8">
          <JournalSessionButton returnPath="/admin/enquiries" appearance="enquiry" />
        </div>
      </section>
    );
  }

  let enquiries;
  try {
    enquiries = await listKitchenEnquiries();
  } catch {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
        <EnquiryAdminNav current="kitchens" />
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Kitchen enquiry storage is not available for this deployment.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-6 py-16 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.22em] text-charcoal uppercase">Outdoor Kitchen Collection</p>
          <h1 className="mt-3 font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
        </div>
        <JournalSessionButton signedIn returnPath="/admin/enquiries" appearance="enquiry" />
      </div>
      <EnquiryAdminNav current="kitchens" />
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal">
        Outdoor Kitchen Collection quotation requests are listed here. General consultations stay on their own list.
      </p>
      {enquiries.length === 0 ? (
        <p className="mt-10 text-base text-charcoal">No outdoor kitchen enquiries yet.</p>
      ) : (
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-left">
            <caption className="sr-only">Outdoor kitchen quotation requests</caption>
            <thead>
              <tr className="border-b border-charcoal/15">
                {["Reference", "Received", "Customer", "Kitchen", "Status", "Email notification"].map((heading) => (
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
                    <Link href={`/admin/enquiries/${enquiry.id}`} className="underline underline-offset-4">
                      {enquiry.reference}
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-base text-charcoal">{dateFormat.format(new Date(enquiry.createdAt))}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">{enquiry.name}</td>
                  <td className="py-4 pr-4 text-base text-charcoal">
                    {enquiry.modelName} ({enquiry.modelCode})
                  </td>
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
