import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";

export function robotsPolicy(collectionPublic: boolean): MetadataRoute.Robots {
  const disallow = ["/api/", "/admin/"];
  if (!collectionPublic) disallow.push("/outdoor-kitchens");

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/journal/covers/"],
      disallow,
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}

export default function robots(): MetadataRoute.Robots {
  return robotsPolicy(isKitchenCollectionEnabled());
}
