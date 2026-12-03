import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { kitchenCollectionEnabled } from "@/config/kitchen-collection";

export default function CollectionLayout({ children }: { children: React.ReactNode }) {
  if (!kitchenCollectionEnabled()) notFound();
  return <><SiteHeader /><main id="main" className="grow">{children}</main><SiteFooter /></>;
}
