import Link from "next/link";
import { isJournalAdmin } from "@/lib/journal/auth";
import { listKitchenEnquiries } from "@/lib/kitchens/store";

export default async function EnquiriesAdminPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  if (!await isJournalAdmin()) return null;
  const query = (await searchParams).page ?? "";
  const page = /^\d{1,5}$/.test(query) ? Math.max(1, Number(query)) : 1;
  let records: Awaited<ReturnType<typeof listKitchenEnquiries>>;
  try { records = await listKitchenEnquiries((page - 1) * 25); }
  catch { return <p role="status">Enquiry storage is unavailable.</p>; }
  return <section aria-labelledby="category">
    <h2 className="font-serif text-3xl" id="category">Outdoor Kitchen Collection</h2>
    {!records.length && <p className="mt-5">No enquiries on this page.</p>}
    <ul className="mt-4 divide-y divide-charcoal/25">{records.map((entry) => entry && <li key={entry.record.reference} className="py-4">
      <Link className="font-medium underline" href={`/admin/enquiries/${entry.record.reference}`}>{entry.record.reference}</Link>
      <p className="mt-1 break-words">{entry.record.name} · {entry.record.summary[0]?.[1]} · {entry.status}</p>
      <time className="text-sm" dateTime={entry.record.submittedAt}>{new Date(entry.record.submittedAt).toLocaleDateString("en-AE", { timeZone: "Asia/Dubai" })}</time>
    </li>)}</ul>
    <nav className="mt-6 flex gap-5" aria-label="Enquiry pages">
      {page > 1 && <Link className="underline" href={`?page=${page - 1}`}>Previous page</Link>}
      {records.length === 25 && <Link className="underline" href={`?page=${page + 1}`}>Next page</Link>}
    </nav>
  </section>;
}
