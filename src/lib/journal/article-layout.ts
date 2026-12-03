import type { Article, GalleryImage } from "./schema";

export function articleSections(body: string) {
  return body.replaceAll("\r\n", "\n").split(/\n(?=## )/).map((part) => {
    const lines = part.trim().split("\n");
    const heading = lines[0].startsWith("## ") ? lines.shift()!.slice(3).trim() : "";
    const paragraphs = lines.join("\n").trim().split(/\n\s*\n/).filter(Boolean);
    return { heading, paragraphs };
  });
}

export function imageSection(article: Article, image: GalleryImage, headings: readonly string[]) {
  if (image.stage !== "gallery") return "";
  // The existing pergola comparison already has these two images in that order.
  const comparison = ["When a fixed pergola makes sense", "When motorized louvers earn their place"];
  const existing = article.slug === "motorized-vs-fixed-aluminium-pergolas"
    ? comparison[image.position - 1] : "";
  const section = image.section ?? existing;
  return section && headings.includes(section) ? section : "";
}

export function articleImageHref(id: string) {
  return `/api/journal/covers/${id}`;
}

export function primaryArticleImage(article: Article) {
  if (article.cover) return { id: article.cover, alt: article.coverAlt };
  return article.gallery?.find((image) => image.stage === "gallery") ?? article.gallery?.[0];
}

export function articleImagePaths(article: Article) {
  const ids = [article.cover, ...(article.gallery ?? []).map((image) => image.id)];
  return [...new Set(ids.filter((id): id is string => !!id))].map(articleImageHref);
}
