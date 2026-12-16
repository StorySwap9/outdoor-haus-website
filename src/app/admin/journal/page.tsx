import { EnquiryAdminNav } from "@/app/admin/enquiry-nav";
import { articleSections, imageSection } from "@/lib/journal/article-layout";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { isJournalAdmin } from "@/lib/journal/auth";
import { isPublic, services, type Article } from "@/lib/journal/schema";
import { readJournal } from "@/lib/journal/store";
import { JournalImageInput } from "./journal-image-input";
import { applyPergolaDraftRevision, changeCategory, importDraft, importStarterDrafts, saveArticle, saveGalleryImage } from "./actions";
import { JournalSessionButton } from "./session-buttons";

export const metadata: Metadata = {
  title: "Journal administration",
  robots: { index: false, follow: false },
};

const control = "mt-1 w-full border border-charcoal/30 bg-white/40 px-3 py-2";
const button = "border border-charcoal px-4 py-2 text-sm";
const textFields = [
  ["title", "Title", 140], ["slug", "URL slug", 100], ["author", "Author", 80],
  ["coverAlt", "Cover alt text", 160], ["coverCaption", "Cover caption", 240], ["seoTitle", "SEO title", 75],
  ["metaDescription", "Meta description", 180], ["canonical", "Canonical URL", 300],
  ["primaryKeyword", "Primary keyword", 100],
] as const;

function dubaiInput(value: string | null | undefined) {
  return value ? new Date(Date.parse(value) + 4 * 60 * 60 * 1_000).toISOString().slice(0, 16) : "";
}

function ArticleForm({ article, categories }: { article?: Article; categories: string[] }) {
  return (
    <form action={saveArticle} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={article?.id ?? ""} />
      <input type="hidden" name="revision" value={article?.revision ?? ""} />
      {textFields.map(([key, label, max]) => (
        <label key={key}>{label}
          <input className={control} name={key} maxLength={max}
            defaultValue={article?.[key] ?? (key === "author" ? "Outdoor Haus" : "")}
            required={key === "title" || key === "slug" || key === "author"}
            pattern={key === "slug" ? "[a-z0-9]+(-[a-z0-9]+)*" : undefined} />
        </label>
      ))}
      <label>Category
        <select className={control} name="category" defaultValue={article?.category} required>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label>Related service
        <select className={control} name="service" defaultValue={article?.service ?? ""}>
          <option value="">None</option>
          {Object.entries(services).map(([slug, title]) => <option key={slug} value={slug}>{title}</option>)}
        </select>
      </label>
      <label className="sm:col-span-2">Secondary keywords (comma separated)
        <input className={control} name="secondaryKeywords" defaultValue={article?.secondaryKeywords.join(", ")} />
      </label>
      <label className="sm:col-span-2">Excerpt
        <textarea className={control} name="excerpt" defaultValue={article?.excerpt} maxLength={320} required rows={2} />
      </label>
      <label className="sm:col-span-2">Article body
        <span className="block text-sm">Use ## for section headings and a blank line between paragraphs. Link to a service with [label](/services/pergolas).</span>
        <textarea className={control} name="body" defaultValue={article?.body} maxLength={24000} required rows={14} />
      </label>
      <label className="sm:col-span-2">Private editorial notes
        <textarea className={control} name="editorialNotes" defaultValue={article?.editorialNotes} maxLength={4000} rows={3} />
      </label>
      {article?.cover && (
        <div className="sm:col-span-2">
          <Image src={`/api/journal/covers/${article.cover}`} alt={article.coverAlt} width={220} height={140}
            unoptimized className="h-auto w-48" />
          <label><input type="checkbox" name="removeCover" /> Remove current cover</label>
        </div>
      )}
      <label>Upload cover (JPEG, PNG or WebP, up to 15 MB)
        <JournalImageInput className={control} name="cover" />
      </label>
      <label>Schedule for (Dubai time)
        <input className={control} type="datetime-local" name="publicationDate" defaultValue={dubaiInput(article?.publicationDate)} />
      </label>
      <label className="sm:col-span-2"><input type="checkbox" name="featured" defaultChecked={article?.featured} /> Feature on the Journal landing page</label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button className={button} name="intent" value="draft">{article?.status !== "draft" && article ? "Unpublish to draft" : "Save draft"}</button>
        <button className={button} name="intent" value="schedule">Approve and schedule</button>
        <button className={`${button} bg-sage text-white`} name="intent" value="publish">Approve and publish</button>
        {article && <Link className={button} href={`/admin/journal/preview/${article.id}`}>Preview saved article</Link>}
      </div>
    </form>
  );
}

function GalleryEditor({ article }: { article: Article }) {
  if (article.status !== "draft") return <p className="mt-6">Return this article to draft to edit its gallery.</p>;
  const gallery = article.gallery ?? [];
  const headings = [...new Set(articleSections(article.body).map(({ heading }) => heading).filter((heading) => heading && heading.length <= 240))];
  return (
    <section className="mt-8 space-y-4" aria-labelledby="gallery-heading">
      <h3 id="gallery-heading" className="font-serif text-3xl">Article gallery</h3>
      <p className="text-sm">Choose a section to place a Gallery image inside the article. Before and After images stay in the project comparison.</p>
      {[...gallery, ...(gallery.length < 12 ? [null] : [])].map((image) => (
        <form action={saveGalleryImage} key={image?.id ?? "new"} className="grid gap-3 border-t border-charcoal/20 pt-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={article.id} />
          <input type="hidden" name="revision" value={article.revision} />
          <input type="hidden" name="imageId" value={image?.id ?? ""} />
          {image && <Image src={`/api/journal/covers/${image.id}?size=small`} alt={image.alt} width={200} height={140} unoptimized className="h-auto w-48 sm:col-span-2" />}
          <label>Alt text<input className={control} name="alt" required maxLength={160} defaultValue={image?.alt} /></label>
          <label>Caption<input className={control} name="caption" maxLength={240} defaultValue={image?.caption} /></label>
          <label>Image label
            <select className={control} name="stage" defaultValue={image?.stage ?? "gallery"}>
              <option value="gallery">Gallery</option><option value="before">Before</option><option value="after">After</option>
            </select>
          </label>
          <label>Place after section
            <select className={control} name="section" defaultValue={image ? imageSection(article, image, headings) : ""}>
              <option value="">End of article</option>
              {headings.map((heading) => <option key={heading}>{heading}</option>)}
            </select>
          </label>
          <label>Position<input className={control} name="position" type="number" min={1} max={12} required defaultValue={image?.position ?? gallery.length + 1} /></label>
          <label>{image ? "Replace image" : "New image"}
            <JournalImageInput className={control} name="image" required={!image} />
          </label>
          <div className="flex items-end gap-2">
            <button className={button}>{image ? "Save image" : "Add image"}</button>
            {image && <button className={button} name="intent" value="remove" formNoValidate>Remove image</button>}
          </div>
        </form>
      ))}
    </section>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin/journal">["searchParams"] }) {
  if (!await isJournalAdmin()) {
    return <div className="space-y-4"><p>Sign in with an approved GitHub account.</p><JournalSessionButton /></div>;
  }

  const query = await searchParams;
  let journal;
  try {
    journal = await readJournal();
  } catch {
    return <div className="space-y-4"><p>Journal storage is unavailable. Check your Upstash configuration.</p><JournalSessionButton signedIn /></div>;
  }
  const article = journal.articles.find((entry) => entry.id === query.edit);

  return (
    <div className="space-y-14">
      <JournalSessionButton signedIn />
      {typeof query.error === "string" && <p role="alert" className="border border-red-800 p-3 text-red-800">{query.error}</p>}
      {typeof query.notice === "string" && <p role="status" className="border border-sage p-3">{query.notice}</p>}
      <section>
        <h2 className="mb-4 font-serif text-3xl">Articles</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="underline" href="/admin/journal">Create an article</Link>
          <form action={importStarterDrafts}>
            <button className={button}>Import 5 starter drafts</button>
          </form>
        </div>
        <ul className="mt-4 divide-y divide-charcoal/20">
          {journal.articles.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((entry) => (
            <li className="flex flex-wrap justify-between gap-2 py-2" key={entry.id}>
              <Link href={`/admin/journal?edit=${entry.id}#editor`} className="underline">{entry.title}</Link>
              <span>{isPublic(entry) ? "Published" : entry.status === "scheduled" ? "Scheduled" : "Draft"}{entry.publicationDate ? ` · ${dubaiInput(entry.publicationDate).replace("T", " ")} Dubai` : ""}</span>
            </li>
          ))}
        </ul>
      </section>
      <section id="editor" className="scroll-mt-24">
        <h2 className="mb-4 font-serif text-3xl">{article ? `Edit ${article.title}` : "New article"}</h2>
        {article && <p className="mb-4 text-sm">Updated {dubaiInput(article.updatedAt).replace("T", " ")} Dubai</p>}
        {article?.status === "draft" && article.slug === "motorized-vs-fixed-aluminium-pergolas"
          && article.title === "Motorized vs Fixed Aluminium Pergolas" && (
          <form action={applyPergolaDraftRevision} className="mb-5">
            <input type="hidden" name="id" value={article.id} />
            <input type="hidden" name="revision" value={article.revision} />
            <button className={button}>Apply revised Outdoor Haus copy</button>
          </form>
        )}
        <ArticleForm key={article?.id ?? "new"} article={article} categories={journal.categories} />
        {article && <GalleryEditor article={article} />}
        {article && (
          <details className="mt-4">
            <summary className="cursor-pointer underline">Delete this article</summary>
            <p className="my-2">This removes the article and its cover permanently.</p>
            <form action={saveArticle}>
              <input type="hidden" name="id" value={article.id} />
              <input type="hidden" name="revision" value={article.revision} />
              <button className={button} name="intent" value="delete">Confirm deletion</button>
            </form>
          </details>
        )}
      </section>
      <section>
        <h2 className="mb-4 font-serif text-3xl">Import JSON drafts</h2>
        <form action={importDraft} className="space-y-3">
          <label>Article object or array of up to 10 articles
            <textarea className={control} name="json" rows={6} required maxLength={160000} />
          </label>
          <button className={button}>Import as drafts</button>
        </form>
      </section>
      <section>
        <h2 className="mb-4 font-serif text-3xl">Categories</h2>
        {[...journal.categories, ""].map((category) => (
          <form action={changeCategory} key={category} className="mb-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="current" value={category} />
            <label className="min-w-52 flex-1">{category ? "Category name" : "New category"}
              <input className={control} name="name" defaultValue={category} maxLength={64} required />
            </label>
            <button className={button} name="intent" value="save">{category ? "Rename" : "Add"}</button>
            {category && <button className={button} name="intent" value="delete" formNoValidate>Delete</button>}
          </form>
        ))}
      </section>
    </div>
  );
}

export default function AdminJournalPage({ searchParams }: PageProps<"/admin/journal">) {
  return (
    <main id="main" className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="font-serif text-5xl">Manage the Journal</h1>
      <EnquiryAdminNav current="journal" className="mt-6 mb-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal" />
      <Suspense fallback={<p>Loading journal administration…</p>}><Dashboard searchParams={searchParams} /></Suspense>
    </main>
  );
}
