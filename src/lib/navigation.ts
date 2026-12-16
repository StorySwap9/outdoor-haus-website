import { navigation } from "@/config/site";

export type SiteNavItem = {
  href: string;
  id: string;
  label: string;
  footerLabel?: string;
};

const kitchenCollection = {
  href: "/outdoor-kitchens",
  id: "nav-kitchen-collection",
  label: "Kitchen Collection",
  footerLabel: "Kitchen Collection",
} as const satisfies SiteNavItem;

export function siteNavigation(showKitchenCollection: boolean): SiteNavItem[] {
  const items: SiteNavItem[] = navigation.map((item) => ({
    href: item.href,
    id: item.id,
    label: item.label,
    ...("footerLabel" in item ? { footerLabel: item.footerLabel } : {}),
  }));

  if (!showKitchenCollection) return items;

  const kitchens = items.findIndex((item) => item.id === "nav-kitchens");
  items.splice(kitchens + 1, 0, kitchenCollection);
  return items;
}
