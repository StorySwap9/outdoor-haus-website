import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/kitchens/breadcrumbs";
import { KitchenConfigurator } from "@/components/kitchens/kitchen-configurator";
import { KitchenShell } from "@/components/kitchens/kitchen-shell";
import { site } from "@/config/site";
import { cabinetFinishes, countertopFinishes, dimensionNote, finishById, kitchenModelIds, type KitchenModelId } from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { listKitchenPhotographs } from "@/lib/kitchen-images";

type KitchenQuery = { model?: string; step?: string; cabinet?: string; countertop?: string };

const path = "/outdoor-kitchens/configure";
const title = "Configure Your Outdoor Kitchen";
const description =
  "Configure an aluminum outdoor kitchen for a Dubai villa. Choose the model, finishes, barbecue, and orientation, then request a quotation.";

export const instant = false;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title} | Outdoor Haus`,
    description,
    url: path,
    locale: "en_AE",
    type: "website",
  },
};

export default function ConfigureKitchenPage({
  searchParams,
}: {
  searchParams: Promise<KitchenQuery>;
}) {
  return (
    <Suspense
      fallback={<p className="mx-auto max-w-7xl px-6 py-16 text-base text-charcoal">Loading the configurator.</p>}
    >
      <ConfigureKitchen searchParams={searchParams} />
    </Suspense>
  );
}

async function ConfigureKitchen({
  searchParams,
}: {
  searchParams: Promise<KitchenQuery>;
}) {
  if (!isKitchenCollectionEnabled()) notFound();
  const query = await searchParams;
  const initialModel = kitchenModelIds.includes(query.model as KitchenModelId) ? (query.model as KitchenModelId) : null;
  const initialCabinet = finishById(cabinetFinishes, typeof query.cabinet === "string" ? query.cabinet : "")?.id;
  const initialCountertop = finishById(countertopFinishes, typeof query.countertop === "string" ? query.countertop : "")?.id;
  const startAtQuote = query.step === "quote";
  const photographs = listKitchenPhotographs();
  const crumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      { "@type": "ListItem", position: 2, name: "Kitchen Collection", item: `${site.url}/outdoor-kitchens` },
      { "@type": "ListItem", position: 3, name: "Configure", item: `${site.url}${path}` },
    ],
  };

  return (
    <KitchenShell>
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/outdoor-kitchens", label: "Kitchen Collection" },
          { label: "Configure" },
        ]}
      />
      <section aria-labelledby="configure-heading" className="mx-auto max-w-7xl px-6 py-12 md:px-10 md:py-16">
        <p className="text-xs tracking-[0.28em] text-charcoal uppercase">Kitchen Collection</p>
        <h1 id="configure-heading" className="mt-4 max-w-3xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-6xl">
          Configure your kitchen.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{dimensionNote}</p>
        <div className="mt-12">
          <KitchenConfigurator
            key={JSON.stringify([initialModel, initialCabinet, initialCountertop, startAtQuote])}
            initialModel={initialModel}
            initialCabinet={initialCabinet}
            initialCountertop={initialCountertop}
            startAtQuote={startAtQuote}
            photographs={photographs}
          />
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}
