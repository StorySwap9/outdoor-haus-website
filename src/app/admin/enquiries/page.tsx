import { notificationLabel } from "@/lib/kitchen-notifications";
import { Suspense } from "react";
import Link from "next/link";
import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { currentAdmin } from "@/lib/admin-guard";
import { leadStatusLabel } from "@/lib/enquiry-status";
import { listKitchenEnquiries } from "@/lib/kitchen-store";

const dateFormat = new Intl.DateTimeFormat("en-AE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dubai",
});

export default function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-6 py-16 text-base text-charcoal">Loading enquiries.</p>}>
      <AdminEnquiryList searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminEnquiryList({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const admin = await currentAdmin();
  const query = await searchParams;

  if (!admin.configured) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-16 md:px-10">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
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
        <h1 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Kitchen enquiries</h1>
        <p className="mt-4 text-base leading-relaxed text-charcoal">
          Sign in to read Outdoor Kitchen Collection quotation requests.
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
        <form method="post" action="/api/admin/session">
          <input type="hidden" name="intent" value="logout" />
          <button type="submit" className="inline-flex h-11 items-center border border-charcoal px-4 text-sm text-charcoal">
            Sign out
          </button>
        </form>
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
