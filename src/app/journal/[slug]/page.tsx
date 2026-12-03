import { kitchenCollectionEnabled } from "@/config/kitchen-collection";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { EnquiryForm } from "@/components/enquiry-form";
import { articleHref, JournalCard, JournalStory } from "@/components/journal";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getWhatsAppHref, site } from "@/config/site";
import { articleImageHref, articleImagePaths, primaryArticleImage } from "@/lib/journal/article-layout";
import { services, slugSchema } from "@/lib/journal/schema";
import { publicJournal } from "@/lib/journal/store";

// Resolve article visibility and redirects before sending the document.
export const instant = false;

async function findArticle(params: PageProps<"/journal/[slug]">["params"]) {
  const { slug } = await params;
  if (!slugSchema.safeParse(slug).success) notFound();
  const { articles } = await publicJournal();
  const article = articles.find((entry) => entry.slug === slug || entry.redirects.includes(slug));
  if (!article) notFound();
  if (article.slug !== slug) permanentRedirect(articleHref(article.slug));
  return { article, articles };
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const { article } = await findArticle(params);
  const title = article.seoTitle || article.title;
  const description = article.metaDescription || article.excerpt;
  const url = article.canonical || `${site.url}${articleHref(article.slug)}`;
  const image = primaryArticleImage(article);
  const socialImage = image && { url: articleImageHref(image.id), alt: image.alt };
  return {
    title, description, alternates: { canonical: url },
    robots: { index: true, follow: true, googleBot: { "max-image-preview": "large" } },
    openGraph: {
      siteName: site.name, locale: "en_AE",
      type: "article", title, description, url,
      publishedTime: article.firstPublishedAt ?? article.publicationDate ?? undefined,
      modifiedTime: article.updatedAt,
      images: socialImage ? [socialImage] : undefined,
    },
    twitter: {
      card: socialImage ? "summary_large_image" : "summary",
      title, description, images: socialImage ? [socialImage] : undefined,
    },
  };
}

async function ArticlePageContent({ params }: PageProps<"/journal/[slug]">) {
  const { article, articles } = await findArticle(params);
  const href = articleHref(article.slug);
  const canonical = article.canonical || `${site.url}${href}`;
  const related = articles.filter((entry) => entry.id !== article.id)
    .toSorted((a, b) => Number(!!article.service && b.service === article.service) - Number(!!article.service && a.service === article.service)
      || Number(b.category === article.category) - Number(a.category === article.category)
      || (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "")).slice(0, 3);
  const topic = article.service ? services[article.service].toLowerCase() : "outdoor design";
  const whatsapp = getWhatsAppHref(`Hello Outdoor Haus, I read “${article.title}”. I’d like advice on ${topic} for my Dubai home. What should I prepare for a consultation?`);
  const breadcrumbs = [
    { name: "Home", item: site.url }, { name: "Journal", item: `${site.url}/journal` },
    { name: article.title, item: canonical },
  ];
  const images = articleImagePaths(article).map((path) => `${site.url}${path}`);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [{
      "@type": "BlogPosting", headline: article.title, description: article.excerpt,
      datePublished: article.firstPublishedAt ?? article.publicationDate, dateModified: article.updatedAt,
      mainEntityOfPage: canonical, url: canonical, articleSection: article.category,
      author: { "@type": article.author === site.name ? "Organization" : "Person", name: article.author },
      publisher: { "@type": "Organization", name: site.name, url: site.url },
      image: images.length ? images : undefined,
    }, {
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({ "@type": "ListItem", position: index + 1, ...item })),
    }],
  };
  return (
    <>
      <nav aria-label="Breadcrumb" className="mx-auto max-w-5xl px-6 pt-8 text-sm">
        <ol className="flex flex-wrap gap-2">
          <li><Link className="underline" href="/">Home</Link></li>
          <li><span aria-hidden="true">/ </span><Link className="underline" href="/journal">Journal</Link></li>
          <li aria-current="page"><span aria-hidden="true">/ </span>{article.title}</li>
        </ol>
      </nav>
      <JournalStory article={article} publicView />
      <section className="bg-charcoal py-12 text-sand">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="font-serif text-4xl">Discuss your outdoor project</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            <a className="border px-4 py-2" href="#journal-enquiry">Request a Consultation</a>
            {whatsapp && <a className="border px-4 py-2" href={whatsapp} target="_blank" rel="noopener noreferrer">Ask about {topic} on WhatsApp</a>}
            {article.service === "outdoor-kitchens" && kitchenCollectionEnabled() && <Link className="border px-4 py-2" href="/outdoor-kitchens">Kitchen Collection</Link>}
            {article.service && <Link className="border px-4 py-2" href={`/services/${article.service}`}>{services[article.service]}</Link>}
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 pt-14">
          <h2 className="mb-5 font-serif text-4xl">Related articles</h2>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{related.map((entry) => <JournalCard key={entry.id} article={entry} />)}</div>
        </section>
      )}
      <section id="journal-enquiry" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-14">
        <h2 className="mb-5 font-serif text-4xl">Send an enquiry</h2>
        <EnquiryForm />
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c") }} />
    </>
  );
}

export default async function JournalArticlePage(props: PageProps<"/journal/[slug]">) {
  const content = await ArticlePageContent(props);
  return (
    <>
      <SiteHeader />
      <main id="main">{content}</main>
      <SiteFooter />
    </>
  );
}
