import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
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
