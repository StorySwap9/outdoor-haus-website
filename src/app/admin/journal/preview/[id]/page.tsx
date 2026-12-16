import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { JournalSessionButton } from "@/app/admin/journal/session-buttons";
import { isJournalAdmin } from "@/lib/journal/auth";
import { readJournal } from "@/lib/journal/store";
import { JournalStory } from "@/components/journal";

export const metadata: Metadata = { title: "Private article preview", robots: { index: false, follow: false } };

export const instant = false;

export default async function PreviewPage({ params }: PageProps<"/admin/journal/preview/[id]">) {
  if (!await isJournalAdmin()) redirect("/admin/journal");
  const { id } = await params;
  const { articles } = await readJournal();
  const article = articles.find((entry) => entry.id === id);
  if (!article) notFound();
  return (
    <main id="main">
      <div className="mx-auto max-w-4xl px-6 pt-8">
        <EnquiryAdminNav current="journal" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <Link className="underline" href={`/admin/journal?edit=${article.id}#editor`}>Back to editor</Link>
          <JournalSessionButton signedIn returnPath="/admin/journal" />
        </div>
        <p>Private preview</p>
      </div>
      <JournalStory article={article} />
    </main>
  );
}
