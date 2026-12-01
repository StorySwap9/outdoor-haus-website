import { articleSections, imageSection } from "@/lib/journal/article-layout";
import Image from "next/image";
import Link from "next/link";
import { readingMinutes, services, type Article, type GalleryImage } from "@/lib/journal/schema";

export function articleHref(slug: string) {
  return `/journal/${slug}`;
}

export function coverHref(cover: string) {
  return `/api/journal/covers/${cover}`;
}

export function JournalCover({ article, hero = false }: { article: Article; hero?: boolean }) {
  if (!article.cover) return null;
  return <Figure id={article.cover} alt={article.coverAlt} caption={hero ? article.coverCaption : ""} hero={hero} />;
}

function Figure({ id, alt, caption, hero = false, uncropped = false }: {
  id: string; alt: string; caption?: string; hero?: boolean; uncropped?: boolean;
}) {
  return (
    <figure>
      <div className={`relative overflow-hidden bg-charcoal/5 ${hero ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
        <picture>
          <source media="(max-width: 640px)" srcSet={`${coverHref(id)}?size=small`} />
          <Image fill unoptimized src={coverHref(id)} alt={alt} className={uncropped ? "object-contain" : "object-cover"}
            loading={hero ? "eager" : "lazy"} />
        </picture>
      </div>
      {caption && <figcaption className="mt-2 text-sm leading-relaxed">{caption}</figcaption>}
    </figure>
  );
}

function Gallery({ images }: { images: GalleryImage[] }) {
  const stages = [["before", "Before"], ["after", "After"], ["gallery", "More images"]] as const;
  return (
    <div className="mt-12 grid gap-8 md:grid-cols-2">
      {stages.map(([stage, label]) => {
        const entries = images.filter((image) => image.stage === stage);
        if (!entries.length) return null;
        return (
          <section key={stage} className={stage === "gallery" ? "md:col-span-2" : undefined}>
            <h2 className="mb-4 font-serif text-3xl">{label}</h2>
            <div className={stage === "gallery" ? "grid gap-5 sm:grid-cols-2" : "grid gap-5"}>
              {entries.map((image) => <Figure key={image.id} id={image.id} alt={image.alt} caption={image.caption} uncropped />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function linkedText(text: string) {
  return text.split(/(\[[^\]\n]+\]\(\/services\/[a-z-]+\))/g).map((part, index) => {
    const match = /^\[([^\]]+)\]\(\/services\/([a-z-]+)\)$/.exec(part);
    return match && Object.hasOwn(services, match[2])
      ? <Link key={index} href={`/services/${match[2]}`} className="underline underline-offset-4">{match[1]}</Link>
      : part;
  });
}

export function JournalCard({ article }: { article: Article }) {
  const fallback = article.gallery?.find((image) => image.stage === "gallery") ?? article.gallery?.[0];
  return (
    <article className="border-t border-charcoal/25 pt-4">
      <Link className="group block" href={articleHref(article.slug)}>
        {article.cover ? <JournalCover article={article} /> : fallback && (
          <Figure id={fallback.id} alt={fallback.alt} />
        )}
        <p className="mt-4 text-sm text-charcoal/80">{article.category} · {readingMinutes(article.body)} min read</p>
        <h3 className="mt-2 font-serif text-3xl leading-tight group-hover:underline">{article.title}</h3>
      </Link>
      <p className="mt-3 leading-relaxed text-charcoal/85">{article.excerpt}</p>
    </article>
  );
}

export function JournalStory({ article, publicView = false }: { article: Article; publicView?: boolean }) {
  const sections = articleSections(article.body);
  const headings = sections.map((section) => section.heading).filter(Boolean);
  const images = (article.gallery ?? []).map((image) => ({ image, section: imageSection(article, image, headings) }));
  const remaining = images.filter(({ section }) => !section).map(({ image }) => image);
  const shown = new Set<string>();
  const publicationDate = article.firstPublishedAt ?? article.publicationDate;
  const published = publicationDate && new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long", timeZone: "Asia/Dubai",
  }).format(new Date(publicationDate));

  return (
    <article className="mx-auto max-w-5xl px-6 py-12 md:py-20"
      data-journal-slug={publicView ? article.slug : undefined}
      data-journal-category={publicView ? article.category : undefined}>
      <header className="mb-10 max-w-3xl">
        <p className="text-sm tracking-wider text-charcoal/80">{article.category} · {readingMinutes(article.body)} min read</p>
        <h1 className="mt-4 font-serif text-5xl leading-[0.98] text-balance sm:text-6xl md:text-7xl">{article.title}</h1>
        <p className="mt-5 text-lg leading-relaxed">{article.excerpt}</p>
        <p className="mt-4 text-sm">{article.author}{published && <> · <time dateTime={publicationDate ?? undefined}>{published}</time></>}</p>
      </header>
      <JournalCover article={article} hero />
      <div className="mx-auto mt-10 max-w-2xl space-y-5 text-[1.05rem] leading-relaxed">
        {sections.map(({ heading, paragraphs }, index) => {
          const figures = heading && !shown.has(heading) ? images.filter((entry) => entry.section === heading) : [];
          shown.add(heading);
          return (
            <div key={index} className={heading ? "space-y-4 pt-4" : "space-y-4"}>
              {heading && <h2 className="font-serif text-3xl leading-tight">{heading}</h2>}
              {paragraphs.map((paragraph, index) => <p key={index} className="whitespace-pre-line">{linkedText(paragraph)}</p>)}
              {figures.map(({ image }) => (
                <div key={image.id} className="pt-2">
                  <Figure id={image.id} alt={image.alt} caption={image.caption} uncropped />
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {remaining.length > 0 && <Gallery images={remaining} />}
    </article>
  );
}
