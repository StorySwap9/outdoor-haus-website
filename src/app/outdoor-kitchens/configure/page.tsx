import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/kitchens/breadcrumbs";
import { KitchenConfigurator } from "@/components/kitchens/kitchen-configurator";
import { KitchenShell } from "@/components/kitchens/kitchen-shell";
import { site } from "@/config/site";
import { barbecueEquipment, countertopFinishes } from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { approvedApplianceThumbnail, approvedCountertopTexture, kitchenSocialImage, listKitchenPhotographs } from "@/lib/kitchen-images";

import { readKitchenLink } from "@/lib/kitchen-configuration";

type KitchenQuery = Record<string, string | string[] | undefined>;

const path = "/outdoor-kitchens/configure";
const title = "Configure Your Outdoor Kitchen";
const description =
  "Configure an aluminum outdoor kitchen for a Dubai villa. Choose the model, finishes and barbecue, then request a quotation.";

export const instant = false;

const socialImage = isKitchenCollectionEnabled() ? kitchenSocialImage("entertainer") : undefined;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  twitter: { card: "summary_large_image", title: `${title} | Outdoor Haus`, description: description, images: socialImage ? [socialImage] : [] },
  openGraph: {
    images: socialImage ? [socialImage] : [],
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
  const initial = readKitchenLink(query);
  const startAtQuote = query.step === "quote";
  const photographs = listKitchenPhotographs();
  const appliances = Object.fromEntries(barbecueEquipment.map(({ id }) => [id, approvedApplianceThumbnail(id)]));
  const textures = Object.fromEntries(countertopFinishes.map(({ id }) => [id, approvedCountertopTexture(id)]));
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
    <KitchenShell dockMobileWhatsApp reserveMobileQuoteBar>
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/outdoor-kitchens", label: "Kitchen Collection" },
          { label: "Configure" },
        ]}
      />
      <section aria-labelledby="configure-heading" className="mx-auto max-w-[94rem] px-5 pb-24 pt-8 md:px-10 lg:pb-14 lg:pr-24">
        <p className="text-xs tracking-[0.28em] text-charcoal uppercase">Kitchen Collection</p>
        <h1 id="configure-heading" className="mt-4 max-w-3xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-6xl">
          Configure your kitchen.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">Choose the finishes and equipment that suit the way you cook.</p>
        <div className="mt-7">
          <KitchenConfigurator
            key={JSON.stringify([initial, startAtQuote])}
            initial={initial}
            startAtQuote={startAtQuote}
            appliances={appliances}
            textures={textures}
            photographs={photographs}
          />
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}
