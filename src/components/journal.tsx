import Image from "next/image";
import Link from "next/link";
import { readingMinutes, type Article } from "@/lib/journal/schema";

export function articleHref(slug: string) {
  return `/journal/${slug}`;
}

export function coverHref(cover: string) {
  return `/api/journal/covers/${cover}`;
}

export function JournalCover({ article, hero = false }: { article: Article; hero?: boolean }) {
  if (!article.cover) return null;
  return (
    <div className={`relative overflow-hidden bg-charcoal/5 ${hero ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
      <picture>
        <source media="(max-width: 640px)" srcSet={`${coverHref(article.cover)}?size=small`} />
        <Image fill unoptimized src={coverHref(article.cover)} alt={article.coverAlt} className="object-cover"
          loading={hero ? "eager" : "lazy"} />
      </picture>
    </div>
  );
}

export function JournalCard({ article }: { article: Article }) {
  return (
    <article className="border-t border-charcoal/25 pt-4">
      <Link className="group block" href={articleHref(article.slug)}>
        <JournalCover article={article} />
        <p className="mt-4 text-sm text-charcoal/80">{article.category} · {readingMinutes(article.body)} min read</p>
        <h3 className="mt-2 font-serif text-3xl leading-tight group-hover:underline">{article.title}</h3>
      </Link>
      <p className="mt-3 leading-relaxed text-charcoal/85">{article.excerpt}</p>
    </article>
  );
}

export function JournalStory({ article, publicView = false }: { article: Article; publicView?: boolean }) {
  const sections = article.body.replaceAll("\r\n", "\n").split(/\n(?=## )/).flatMap((part) => part.trim().split(/\n\s*\n/));
  const published = article.publicationDate && new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long", timeZone: "Asia/Dubai",
  }).format(new Date(article.publicationDate));

  return (
    <article className="mx-auto max-w-5xl px-6 py-12 md:py-20"
      data-journal-slug={publicView ? article.slug : undefined}
      data-journal-category={publicView ? article.category : undefined}>
      <header className="mb-10 max-w-3xl">
        <p className="text-sm tracking-wider text-charcoal/80">{article.category} · {readingMinutes(article.body)} min read</p>
        <h1 className="mt-4 font-serif text-5xl leading-[0.98] text-balance sm:text-6xl md:text-7xl">{article.title}</h1>
        <p className="mt-5 text-lg leading-relaxed">{article.excerpt}</p>
        <p className="mt-4 text-sm">{article.author}{published && <> · <time dateTime={article.publicationDate ?? undefined}>{published}</time></>}</p>
      </header>
      <JournalCover article={article} hero />
      <div className="mx-auto mt-10 max-w-2xl space-y-5 text-[1.05rem] leading-relaxed">
        {sections.map((section, index) => {
          if (section.startsWith("## ")) {
            const [heading, ...lines] = section.split("\n");
            return (
              <div key={index} className="space-y-3 pt-4">
                <h2 className="font-serif text-3xl leading-tight">{heading.slice(3)}</h2>
                {lines.length > 0 && <p className="whitespace-pre-line">{lines.join("\n")}</p>}
              </div>
            );
          }
          return <p key={index} className="whitespace-pre-line">{section}</p>;
        })}
      </div>
    </article>
  );
}
