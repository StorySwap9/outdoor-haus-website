import { z } from "zod";

export const defaultCategories = [
  "Cost & Pricing Guides", "Pergolas & Shade Structures", "Outdoor Kitchens",
  "Design Inspiration", "Technical Guides", "Completed Projects",
];

export const services = {
  pergolas: "Pergolas",
  "outdoor-kitchens": "Outdoor kitchens",
  landscaping: "Landscaping",
  "outdoor-tiling": "Outdoor tiling",
};

export const slugSchema = z.string().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const categorySchema = z.string().trim().min(2).max(64).regex(/^[\p{L}\p{N} &’'()-]+$/u);
const optionalText = (max: number) => z.string().trim().max(max).default("");
const canonicalSchema = z.string().max(300).url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password && !url.hash;
}).or(z.literal(""));

export const articleInput = z.strictObject({
  title: z.string().trim().min(3).max(140),
  slug: slugSchema,
  excerpt: z.string().trim().min(10).max(320),
  body: z.string().trim().min(20).max(24_000),
  category: categorySchema,
  author: z.string().trim().min(2).max(80).default("Outdoor Haus"),
  coverAlt: optionalText(160),
  coverCaption: optionalText(240),
  seoTitle: optionalText(75),
  metaDescription: optionalText(180),
  canonical: canonicalSchema.default(""),
  primaryKeyword: optionalText(100),
  secondaryKeywords: z.array(z.string().trim().min(1).max(100)).max(12).default([]),
  service: z.enum(["pergolas", "outdoor-kitchens", "landscaping", "outdoor-tiling"]).optional(),
  featured: z.boolean().default(false),
  editorialNotes: optionalText(4000),
});

export type ArticleInput = z.infer<typeof articleInput>;
export const galleryDetail = z.object({
  alt: z.string().trim().min(1).max(160),
  caption: optionalText(240),
  stage: z.enum(["gallery", "before", "after"]),
  position: z.coerce.number().int().min(1).max(12),
  section: z.string().trim().max(240).optional(),
});

export type GalleryImage = z.infer<typeof galleryDetail> & { id: string };

export type Article = ArticleInput & {
  id: string;
  revision: number;
  updatedAt: string;
  publicationDate: string | null;
  firstPublishedAt?: string | null;
  status: "draft" | "scheduled" | "published";
  cover: string | null;
  coverInBlob?: boolean;
  gallery?: GalleryImage[];
  redirects: string[];
  wasPublic: boolean;
};

export function isPublic(article: Article, now = Date.now()) {
  return article.status !== "draft" && article.publicationDate !== null &&
    Date.parse(article.publicationDate) <= now;
}

export function readingMinutes(body: string) {
  return Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 220));
}
