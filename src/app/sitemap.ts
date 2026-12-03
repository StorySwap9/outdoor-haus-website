import type { MetadataRoute } from "next";
import { kitchenCollectionEnabled } from "@/config/kitchen-collection";
import { collectionPath, kitchens } from "@/lib/kitchens/catalog";
import { site } from "@/config/site";
import { articleImagePaths } from "@/lib/journal/article-layout";
import { publicJournal } from "@/lib/journal/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { articles } = await publicJournal();
  return [
    ...(kitchenCollectionEnabled() ? [collectionPath, ...kitchens.map(({ id }) => `${collectionPath}/${id}`), `${collectionPath}/configure`].map((path) => ({ url: `${site.url}${path}` })) : []),
    { url: `${site.url}/journal` },
    ...articles.filter((article) => !article.canonical || article.canonical === `${site.url}/journal/${article.slug}`)
      .map((article) => ({
        url: `${site.url}/journal/${article.slug}`,
        lastModified: article.updatedAt,
        images: articleImagePaths(article).map((path) => `${site.url}${path}`),
      })),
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
  ];
}
