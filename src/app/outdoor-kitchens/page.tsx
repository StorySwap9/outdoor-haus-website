import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/kitchens/breadcrumbs";
import { KitchenGallery } from "@/components/kitchens/kitchen-gallery";
import { KitchenShell } from "@/components/kitchens/kitchen-shell";
import { TrackKitchenView } from "@/components/kitchens/track-kitchen";
import { site } from "@/config/site";
import {
  constructionFeatures,
  customizationNote,
  dimensionNote,
  kitchenCollection,
  kitchenModels,
  nominalDimensionCopy,
  type KitchenModel,
} from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { listKitchenPhotographs } from "@/lib/kitchen-images";
import { resolveKitchenVisual } from "@/lib/kitchen-visual";

const breadcrumbs = [
  { href: "/", label: "Home" },
  { label: "Kitchen Collection" },
];

export const metadata: Metadata = {
  title: kitchenCollection.title,
  description: kitchenCollection.description,
  alternates: { canonical: kitchenCollection.path },
  openGraph: {
    title: `${kitchenCollection.title} | Outdoor Haus`,
    description: kitchenCollection.description,
    url: kitchenCollection.path,
    locale: "en_AE",
    type: "website",
  },
};

export default function KitchenCollectionPage() {
  if (!isKitchenCollectionEnabled()) notFound();
  const photographs = listKitchenPhotographs();
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Outdoor Haus Kitchen Collection",
    itemListElement: kitchenModels.map((model, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${site.url}/outdoor-kitchens/${model.id}`,
      name: `${model.name} ${model.code}`,
    })),
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: kitchenCollection.faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  const crumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      { "@type": "ListItem", position: 2, name: "Kitchen Collection", item: `${site.url}${kitchenCollection.path}` },
    ],
  };

  return (
    <KitchenShell>
      <TrackKitchenView event="view_kitchen_collection" />
      <section aria-labelledby="collection-heading" className="bg-sand">
        <div className="border-b border-charcoal/10 px-6 py-8 md:px-10">
          <div className="mx-auto max-w-7xl">
            <KitchenGallery
              selection={{
                model: "signature",
                cabinet: "signature-olive",
                countertop: "limestone",
                equipment: "standard",
                orientation: "standard",
              }}
              photographs={photographs}
              mode="tabs"
            />
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <p className="flex items-center gap-3 text-xs tracking-[0.28em] text-charcoal uppercase">
            <span className="h-px w-8 bg-sage" aria-hidden="true" />
            Kitchen Collection
          </p>
          <h1
            id="collection-heading"
            className="mt-5 max-w-4xl font-serif text-4xl leading-tight font-medium tracking-tight text-balance text-charcoal md:text-6xl"
          >
            {kitchenCollection.heading}
          </h1>
          {kitchenCollection.introduction.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
              {paragraph}
            </p>
          ))}
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href="/outdoor-kitchens/configure" className="inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand">
              Configure Your Kitchen
            </Link>
            <Link href="/outdoor-kitchens/configure?step=quote" className="inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm text-charcoal">
              Request a Quote
            </Link>
          </div>
        </div>
      </section>

      <Breadcrumbs items={breadcrumbs} />

      <section aria-labelledby="models-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="models-heading" className="font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl">
            Three kitchens.
          </h2>
          <ul className="mt-12 grid gap-12 lg:grid-cols-3">
            {kitchenModels.map((model) => {
              const dimensions = nominalDimensionCopy(model);
              const visual = resolveKitchenVisual({
                model: model.id,
                cabinet: "signature-olive",
                countertop: "limestone",
                equipment: "standard",
                orientation: "standard",
              }, "perspective", photographs);
              return (
                <li key={model.id} className="border-t border-charcoal/10 pt-6">
                  {visual.kind === "photograph" && visual.exact && (
                    <div className="relative mb-6 aspect-video bg-sand">
                      <Image src={visual.src} alt={visual.alt} fill sizes="(min-width: 1024px) 31vw, 100vw" className="object-contain" />
                    </div>
                  )}
                  <p className="text-sm tracking-[0.18em] text-charcoal uppercase">{model.code}</p>
                  <h3 className="mt-3 font-serif text-3xl font-medium tracking-tight text-charcoal">
                    <Link href={`/outdoor-kitchens/${model.id}`} className="underline-offset-4 hover:underline">
                      {model.name}
                    </Link>
                  </h3>
                  <p className="mt-3 font-serif text-xl text-charcoal">{model.tagline}</p>
                  <p className="mt-4 text-base leading-relaxed text-charcoal">{dimensions.primary}</p>
                  <ul className="mt-4 space-y-2">
                    {model.included.slice(0, 4).map((feature) => (
                      <li key={feature} className="text-base leading-relaxed text-charcoal">
                        {feature}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
          <p className="mt-10 max-w-2xl text-base leading-relaxed text-charcoal">{dimensionNote}</p>
        </div>
      </section>

      <section aria-labelledby="comparison-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="comparison-heading" className="font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl">
            Side by side.
          </h2>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <caption className="sr-only">Comparison of the three outdoor kitchens</caption>
              <thead>
                <tr className="border-b border-charcoal/15">
                  <th scope="col" className="py-3 pr-4 text-sm font-medium text-charcoal">
                    Specification
                  </th>
                  {kitchenModels.map((model) => (
                    <th key={model.id} scope="col" className="py-3 pr-4 text-base font-medium text-charcoal">
                      {model.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Model", (model: KitchenModel) => model.code],
                    ["Configuration", (model: KitchenModel) => model.configuration],
                    ["Nominal dimensions", (model: KitchenModel) => nominalDimensionCopy(model).primary],
                    ["Included equipment", (model: KitchenModel) => model.included.join("; ")],
                    ["Available upgrades", (model: KitchenModel) => model.upgrades.join("; ")],
                  ] as const
                ).map(([label, value]) => (
                  <tr key={label} className="border-b border-charcoal/10 align-top">
                    <th scope="row" className="py-4 pr-4 text-sm font-medium text-charcoal">
                      {label}
                    </th>
                    {kitchenModels.map((model) => (
                      <td key={model.id} className="py-4 pr-4 text-base leading-relaxed text-charcoal">
                        {value(model)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section aria-labelledby="craft-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="craft-heading" className="max-w-3xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl">
            Material and craftsmanship.
          </h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {constructionFeatures.map((feature) => (
              <li key={feature} className="border-t border-charcoal/10 pt-4 text-base leading-relaxed text-charcoal">
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="custom-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="custom-heading" className="max-w-3xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl">
            What can be requested.
          </h2>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{customizationNote}</p>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">
            The configurator records the model, cabinet finish, countertop, barbecue series, orientation, and any
            request for different dimensions, drawers, cabinets, shelves, or appliances. Outdoor Haus reviews the
            terrace before a quotation.
          </p>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="faq-heading" className="font-serif text-4xl font-medium tracking-tight text-charcoal md:text-5xl">
            Questions.
          </h2>
          <div className="mt-8 max-w-3xl">
            {kitchenCollection.faqs.map((item) => (
              <details key={item.question} className="border-t border-charcoal/10 py-5">
                <summary className="cursor-pointer font-serif text-2xl text-charcoal">{item.question}</summary>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-charcoal">{item.answer}</p>
              </details>
            ))}
          </div>
          <div className="mt-12 flex flex-col gap-3 sm:flex-row">
            <Link href="/outdoor-kitchens/configure" className="inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand">
              Configure Your Kitchen
            </Link>
            <Link href="/outdoor-kitchens/configure?step=quote" className="inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm text-charcoal">
              Request a Quote
            </Link>
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}
