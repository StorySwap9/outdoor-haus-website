import type { MetadataRoute } from "next";
import { publishedCaseStudies } from "@/content/case-studies";
import { site } from "@/config/site";
import { kitchenModels } from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { articleImagePaths } from "@/lib/journal/article-layout";
import { publicJournal } from "@/lib/journal/store";

export function sitemapEntries(collectionPublic: boolean): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    {
      url: site.url,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${site.url}/services/pergolas`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site.url}/services/outdoor-kitchens`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site.url}/services/landscaping`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site.url}/services/outdoor-tiling`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site.url}/contact`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...publishedCaseStudies.map((study) => ({
      url: `${site.url}/projects/${study.slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];

  if (!collectionPublic) return pages;

  pages.push(
    { url: `${site.url}/outdoor-kitchens`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${site.url}/outdoor-kitchens/configure`, changeFrequency: "monthly", priority: 0.6 },
    ...kitchenModels.map((model) => ({
      url: `${site.url}/outdoor-kitchens/${model.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  );
  return pages;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { articles } = await publicJournal().catch(() => ({ articles: [] }));
  return [
    ...sitemapEntries(isKitchenCollectionEnabled()),
    { url: `${site.url}/journal` },
    ...articles.filter((article) => !article.canonical || article.canonical === `${site.url}/journal/${article.slug}`)
      .map((article) => ({
        url: `${site.url}/journal/${article.slug}`,
        lastModified: article.updatedAt,
        images: articleImagePaths(article).map((path) => `${site.url}${path}`),
      })),
  ];
}
