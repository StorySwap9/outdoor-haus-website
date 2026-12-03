import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { kitchenModels } from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";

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

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(isKitchenCollectionEnabled());
}
