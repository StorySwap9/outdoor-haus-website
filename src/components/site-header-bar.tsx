import { SiteHeader } from "@/components/site-header";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";

export function SiteHeaderBar() {
  return <SiteHeader showKitchenCollection={isKitchenCollectionEnabled()} />;
}
