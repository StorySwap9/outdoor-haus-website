import Image from "next/image";
import { notFound } from "next/navigation";
import { outline, SummaryRows } from "@/components/kitchens/ui";
import { isJournalAdmin } from "@/lib/journal/auth";
import { readKitchenEnquiry, statuses } from "@/lib/kitchens/store";
import { saveEnquiryReview } from "./actions";

export default async function AdminEnquiryPage({ params, searchParams }: {
  params: Promise<{ reference: string }>; searchParams: Promise<{ saved?: string }>;
}) {
  if (!await isJournalAdmin()) return null;
  const { reference } = await params;
  let data: Awaited<ReturnType<typeof readKitchenEnquiry>>;
  try { data = await readKitchenEnquiry(reference); }
  catch { return <p role="status">Enquiry storage is unavailable.</p>; }
  if (!data) notFound();
  const { record, status, notes } = data;
  const { saved } = await searchParams;
  return <div className="grid gap-8 md:grid-cols-2">
    <section>
      <p className="text-sm">Outdoor Kitchen Collection</p>
      <h2 className="mb-4 break-all font-serif text-4xl">{record.reference}</h2>
      <SummaryRows rows={[
        ["Customer name", record.name], ["Mobile number", record.phone], ["Email", record.email],
        ["Location", record.location], ["Preferred contact", record.preferredContact], ["Available space", record.space],
        ["Site requirements", record.description || "None"],
        ["Submitted (Dubai)", new Date(record.submittedAt).toLocaleString("en-AE", { timeZone: "Asia/Dubai" })],
        ...record.summary,
      ]} />
    </section>
    <div>
      <form className="space-y-4 border border-charcoal/30 p-4" action={saveEnquiryReview.bind(null, reference)}>
        {saved && <p role="status">{saved === "yes" ? "Enquiry updated." : "The update failed. Please try again."}</p>}
        <label className="block">Enquiry status<select className="block w-full border p-2" name="status" defaultValue={status}>
          {statuses.map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label className="block">Internal notes<textarea className="block w-full border p-2" name="notes" defaultValue={notes} maxLength={4000} rows={5} /></label>
        <button className={outline}>Save enquiry</button>
      </form>
      <h3 className="mt-6 font-serif text-3xl">Site photographs</h3>
      {record.photoCount === 0 && <p className="mt-2">No photos uploaded.</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{Array.from({ length: record.photoCount }, (_, i) => {
        const src = `/api/admin/enquiries/${reference}/photos/${i}`;
        return <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/3] border">
          <Image src={src} alt={`Customer site photograph ${i + 1}`} fill unoptimized className="object-contain" />
        </a>;
      })}</div>
    </div>
  </div>;
}
