import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { JournalCard } from "@/components/journal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { publicJournal } from "@/lib/journal/store";

const description = "Outdoor Haus guides to planning pergolas, outdoor kitchens, and gardens for Dubai homes.";

export const metadata: Metadata = {
  title: "Journal",
  description,
  alternates: { canonical: "/journal" },
  openGraph: { title: "Outdoor Haus Journal", description, url: "/journal", type: "website" },
};

async function JournalIndex({ searchParams }: { searchParams: PageProps<"/journal">["searchParams"] }) {
  const query = await searchParams;
  const journal = await publicJournal();
  const category = typeof query.category === "string" && journal.categories.includes(query.category) ? query.category : "";
  const articles = journal.articles.filter((article) => !category || article.category === category)
    .toSorted((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));
  const featured = category ? [] : articles.filter((article) => article.featured);
  const other = articles.filter((article) => !featured.includes(article));

  return (
    <>
      <nav aria-label="Journal categories" className="mb-12 flex flex-wrap gap-2">
        {["", ...journal.categories].map((value) => (
          <Link className={`border border-charcoal/30 px-3 py-2 text-sm ${category === value ? "bg-charcoal text-sand" : "hover:bg-charcoal/10"}`}
            key={value} href={value ? { pathname: "/journal", query: { category: value } } : "/journal"}
            aria-current={category === value ? "page" : undefined}>{value || "All articles"}</Link>
        ))}
      </nav>
      {featured.length > 0 && (
        <section className="mb-14">
          <h2 className="mb-5 font-serif text-4xl">Featured articles</h2>
          <div className="grid gap-8 sm:grid-cols-2">{featured.map((article) => <JournalCard key={article.id} article={article} />)}</div>
        </section>
      )}
      {other.length > 0 && (
        <section>
          <h2 className="mb-5 font-serif text-4xl">{category || "Latest articles"}</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{other.map((article) => <JournalCard key={article.id} article={article} />)}</div>
        </section>
      )}
      {!articles.length && <p>No articles have been published{category ? " in this category" : ""} yet.</p>}
    </>
  );
}

export default function JournalPage({ searchParams }: PageProps<"/journal">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-7xl px-6 py-14 md:py-24">
        <header className="mb-10 max-w-2xl">
          <p className="text-xs tracking-[0.22em] uppercase">Outdoor Haus</p>
          <h1 className="mt-3 font-serif text-6xl md:text-8xl">Journal</h1>
          <p className="mt-4 text-lg">{description}</p>
        </header>
        <Suspense fallback={<p>Loading articles…</p>}><JournalIndex searchParams={searchParams} /></Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
