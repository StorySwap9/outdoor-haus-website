import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { isJournalAdmin } from "@/lib/journal/auth";
import { JournalSessionButton } from "../journal/session-buttons";

export const metadata: Metadata = { title: "Enquiries admin", robots: { index: false, follow: false } };

async function AuthorizedEnquiries({ children }: { children: React.ReactNode }) {
  const authorized = await isJournalAdmin();
  return authorized ? <>
      <nav aria-label="Admin" className="my-5 flex flex-wrap items-center gap-4">
        <Link className="underline" href="/admin/enquiries">Enquiries</Link>
        <Link className="underline" href="/admin/journal">Journal admin</Link>
        <JournalSessionButton signedIn callbackUrl="/admin/enquiries" />
      </nav>{children}
    </> : <div className="mt-5">
      <p className="mb-4">Sign in with an authorized GitHub account.</p>
      <JournalSessionButton callbackUrl="/admin/enquiries" />
    </div>;
}

export default function EnquiriesAdminLayout({ children }: { children: React.ReactNode }) {
  return <main id="main" className="mx-auto w-full max-w-6xl grow px-6 py-10">
    <h1 className="font-serif text-5xl">Enquiries</h1>
    <Suspense fallback={<p className="mt-5">Loading enquiries…</p>}>
      <AuthorizedEnquiries>{children}</AuthorizedEnquiries>
    </Suspense>
  </main>;
}
