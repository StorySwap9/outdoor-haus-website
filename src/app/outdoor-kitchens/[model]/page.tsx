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
  dimensionNote,
  equipmentNote,
  getKitchenModel,
  kitchenModels,
  nominalDimensionCopy,
  type KitchenModelId,
} from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { listKitchenPhotographs } from "@/lib/kitchen-images";

type PageProps = { params: Promise<{ model: string }> };

export function generateStaticParams() {
  return kitchenModels.map((model) => ({ model: model.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { model: modelId } = await params;
  const model = getKitchenModel(modelId);
  if (!model || !isKitchenCollectionEnabled()) return {};
  const path = `/outdoor-kitchens/${model.id}`;
  return {
    title: model.seoTitle,
    description: model.descriptionMeta,
    alternates: { canonical: path },
    openGraph: {
      title: `${model.seoTitle} | Outdoor Haus`,
      description: model.descriptionMeta,
      url: path,
      locale: "en_AE",
      type: "website",
    },
  };
}

export default async function KitchenModelPage({ params }: PageProps) {
  if (!isKitchenCollectionEnabled()) notFound();
  const { model: modelId } = await params;
  const model = getKitchenModel(modelId);
  if (!model) notFound();
  const dimensions = nominalDimensionCopy(model);
  const photographs = listKitchenPhotographs();
  const related = kitchenModels.filter((item) => item.id !== model.id);
  const path = `/outdoor-kitchens/${model.id}`;
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${model.name} (${model.code})`,
    sku: model.code,
    description: model.description,
    brand: { "@type": "Brand", name: site.name },
    category: "Outdoor kitchen",
    url: `${site.url}${path}`,
    additionalProperty: [
      { "@type": "PropertyValue", name: "Configuration", value: model.configuration },
      { "@type": "PropertyValue", name: "Nominal dimensions", value: dimensions.primary },
    ],
  };
  const crumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      { "@type": "ListItem", position: 2, name: "Kitchen Collection", item: `${site.url}/outdoor-kitchens` },
      { "@type": "ListItem", position: 3, name: model.name, item: `${site.url}${path}` },
    ],
  };

  return (
    <KitchenShell>
      <TrackKitchenView event="view_kitchen_model" model={model.id as KitchenModelId} />
      <section aria-labelledby="model-heading">
        <div className="border-b border-charcoal/10 px-6 py-8 md:px-10">
          <div className="mx-auto max-w-7xl">
            <KitchenGallery
              selection={{
                model: model.id,
                cabinet: "signature-olive",
                countertop: "limestone",
                equipment: "standard",
                orientation: "standard",
              }}
              photographs={photographs}
              mode="stack"
            />
          </div>
        </div>
        <Breadcrumbs
          items={[
            { href: "/", label: "Home" },
            { href: "/outdoor-kitchens", label: "Kitchen Collection" },
            { label: model.name },
          ]}
        />
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <p className="text-sm tracking-[0.18em] text-charcoal uppercase">{model.code}</p>
          <h1 id="model-heading" className="mt-4 max-w-4xl font-serif text-4xl font-medium tracking-tight text-charcoal md:text-6xl">
            {model.name}
          </h1>
          <p className="mt-4 font-serif text-2xl text-charcoal">{model.tagline}</p>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-charcoal md:text-lg">{model.description}</p>
          <p className="mt-6 text-base text-charcoal">{dimensions.primary}</p>
          {dimensions.details.map((detail) => (
            <p key={detail} className="mt-2 text-base text-charcoal">
              {detail}
            </p>
          ))}
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-charcoal">{dimensionNote}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href={`/outdoor-kitchens/configure?model=${model.id}`} className="inline-flex h-12 items-center justify-center bg-charcoal px-6 text-sm tracking-wide text-sand">
              Configure Your Kitchen
            </Link>
            <Link href={`/outdoor-kitchens/configure?model=${model.id}&step=quote`} className="inline-flex h-12 items-center justify-center border border-charcoal px-6 text-sm text-charcoal">
              Request a Quote
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="included-heading" className="border-t border-charcoal/10">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 md:px-10 md:py-24">
          <div>
            <h2 id="included-heading" className="font-serif text-4xl font-medium tracking-tight text-charcoal">
              Included equipment
            </h2>
            <ul className="mt-6 space-y-3">
              {model.included.map((item) => (
                <li key={item} className="text-base leading-relaxed text-charcoal">
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-base leading-relaxed text-charcoal">{equipmentNote}</p>
          </div>
          <div>
            <h2 className="font-serif text-4xl font-medium tracking-tight text-charcoal">Standard features</h2>
            <ul className="mt-6 space-y-3">
              {constructionFeatures.map((item) => (
                <li key={item} className="text-base leading-relaxed text-charcoal">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="upgrades-heading" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="upgrades-heading" className="font-serif text-4xl font-medium tracking-tight text-charcoal">
            Available upgrades
          </h2>
          <ul className="mt-6 max-w-2xl space-y-3">
            {model.upgrades.map((item) => (
              <li key={item} className="text-base leading-relaxed text-charcoal">
                {item}
              </li>
            ))}
            <li className="text-base leading-relaxed text-charcoal">
              Cabinet finish, countertop effect, barbecue series, and mirrored orientation through the configurator.
            </li>
          </ul>
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-charcoal">
            The plan, front elevation, and perspective above are schematics of this model in Signature Olive. A mirrored
            layout is available in the configurator.{" "}
            <Link href="/services/outdoor-kitchens" className="underline decoration-charcoal/40 underline-offset-4">
              Outdoor kitchen design
            </Link>{" "}
            describes how a kitchen is planned with the rest of the terrace.
          </p>
        </div>
      </section>

      <section aria-labelledby="related-kitchens" className="border-t border-charcoal/10">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-10 md:py-24">
          <h2 id="related-kitchens" className="font-serif text-4xl font-medium tracking-tight text-charcoal">
            Related kitchens
          </h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-2">
            {related.map((item) => (
              <li key={item.id} className="border-t border-charcoal/10 pt-6">
                <Link href={`/outdoor-kitchens/${item.id}`} className="font-serif text-3xl text-charcoal underline-offset-4 hover:underline">
                  {item.name}
                </Link>
                <p className="mt-3 text-base leading-relaxed text-charcoal">{item.tagline}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}
