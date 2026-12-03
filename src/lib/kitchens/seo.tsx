import type { Metadata } from "next";
import Link from "next/link";
import { kitchenCollectionEnabled } from "@/config/kitchen-collection";
import { site } from "@/config/site";
import { collectionPath } from "./catalog";
import type { ApprovedImage } from "./images";

export function kitchenMetadata(title: string, description: string, path = collectionPath, image?: ApprovedImage): Metadata {
  const enabled = kitchenCollectionEnabled();
  return {
    title, description,
    robots: { index: enabled, follow: enabled },
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website", siteName: site.name, locale: "en_AE",
      ...(image ? { images: [{ url: image.src, alt: image.alt, width: image.width, height: image.height }] } : {}) },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll("<", "\\u003c"),
  }} />;
}

export function KitchenBreadcrumbs({ current }: { current?: { name: string; path: string } }) {
  const items = [{ name: "Home", path: "/" }, { name: "Kitchen Collection", path: collectionPath }, ...(current ? [current] : [])];
  return <nav aria-label="Breadcrumbs" className="py-5 text-sm">
    <ol className="flex flex-wrap gap-2">{items.map(({ name, path }, i) => <li key={path} className="flex gap-2">
      {i > 0 && <span aria-hidden="true">/</span>}
      {i === items.length - 1 ? <span aria-current="page">{name}</span> : <Link href={path} className="underline underline-offset-4">{name}</Link>}
    </li>)}</ol>
    <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: items.map(({ name, path }, i) => ({
      "@type": "ListItem", position: i + 1, name, item: new URL(path, site.url).href,
    })) }} />
  </nav>;
}
