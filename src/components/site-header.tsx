import { kitchenCollectionEnabled } from "@/config/kitchen-collection";
import { SiteHeaderClient } from "./site-header-client";

export function SiteHeader() {
  return <SiteHeaderClient collectionEnabled={kitchenCollectionEnabled()} />;
}
