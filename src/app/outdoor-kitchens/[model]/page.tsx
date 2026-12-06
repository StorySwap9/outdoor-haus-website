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

} from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { kitchenSocialImage, listKitchenPhotographs } from "@/lib/kitchen-images";
import { defaultKitchenConfiguration } from "@/lib/kitchen-configuration";
import { resolveKitchenVisual } from "@/lib/kitchen-visual";
import { KitchenRender } from "@/components/kitchens/kitchen-render";

type PageProps = { params: Promise<{ model: string }> };

export function generateStaticParams() {
  return kitchenModels.map((model) => ({ model: model.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { model: modelId } = await params;
  const model = getKitchenModel(modelId);
  if (!model || !isKitchenCollectionEnabled()) return {};
  const path = `/outdoor-kitchens/${model.id}`;
  const image = kitchenSocialImage(model.id);
  return {
    title: model.seoTitle,
    description: model.descriptionMeta,
    alternates: { canonical: path },
    twitter: { card: "summary_large_image", title: `${model.seoTitle} | Outdoor Haus`, description: model.descriptionMeta, images: image ? [image] : [] },
    openGraph: {
      images: image ? [image] : [],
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
  const selection = { ...defaultKitchenConfiguration, model: model.id };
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
    image: [kitchenSocialImage(model.id)].filter(Boolean).map((src) => `${site.url}${src}`),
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

  const configure = `/outdoor-kitchens/configure?model=${model.id}`;
  const equipment = model.included.filter((item) => /bbq|sink|kamado|refrigerator|pizza oven/i.test(item));
  const container = "mx-auto max-w-[88rem] px-5 sm:px-8 lg:px-14";
  const mainButton = "inline-flex min-h-12 items-center justify-center bg-charcoal px-5 py-2 text-center text-sm font-medium text-sand hover:bg-[#4d5646]";
  const lineButton = "inline-flex min-h-12 items-center border border-charcoal/45 px-5 py-2 text-center text-sm hover:border-charcoal";

  return (
    <KitchenShell dockMobileWhatsApp>
      <TrackKitchenView event="view_kitchen_model" model={model.id} />
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/outdoor-kitchens", label: "Kitchen Collection" }, { label: model.name }]} />
      <section aria-labelledby="model-heading" className={`${container} grid gap-6 pb-12 pt-7 lg:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)] lg:items-center lg:gap-9 lg:pb-16`}>
        <div className="min-w-0 lg:order-2">
          <p className="text-xs uppercase tracking-[0.22em]">{model.code} · {model.configuration}</p>
          <h1 id="model-heading" className="mt-3 font-serif text-[clamp(3.25rem,5.5vw,6.5rem)] leading-[0.88] tracking-tight">{model.name}</h1>
          <p className="mt-4 text-lg leading-snug">{model.tagline}</p>
          <p className="mt-4 text-sm">Nominal {model.configuration === "L-shaped" ? "footprint" : "size"} · {dimensions.primary}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={configure} className={mainButton}>Personalize Your Kitchen</Link>
            <Link href={`${configure}&step=quote`} className={lineButton}>Request a Quote</Link>
          </div>
        </div>
        <div className="min-w-0 lg:order-1"><KitchenGallery selection={selection} photographs={photographs} /></div>
      </section>
      <section aria-labelledby="equipment-heading" className="bg-[#e5ddcf] py-10 lg:py-14">
        <div className={container}>
          <h2 id="equipment-heading" className="font-serif text-4xl tracking-tight lg:text-5xl">Ready to cook.</h2>
          <ul className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {equipment.map((item) => <li key={item} className="border-t border-charcoal/20 pt-3 text-sm leading-relaxed">
              <EquipmentIcon name={item} /><p className="mt-2">{item}</p>
            </li>)}
          </ul>
          <p className="mt-5 max-w-2xl text-xs leading-relaxed">{equipmentNote}</p>
        </div>
      </section>
      <section className={`${container} grid gap-8 py-10 md:grid-cols-2 lg:gap-14 lg:py-14`}>
        <div>
          <h2 className="font-serif text-4xl tracking-tight">Materials &amp; construction.</h2>
          <ul className="mt-4 grid gap-y-2 text-sm leading-relaxed sm:grid-cols-2 sm:gap-x-5">
            {constructionFeatures.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>
        </div>
        <div>
          <h2 className="font-serif text-4xl tracking-tight">Make it yours.</h2>
          <p className="mt-4 text-sm leading-relaxed">Choose a cabinet finish, countertop and barbecue. Request a mirrored layout or other changes when you ask for a quote.</p>
          <ul className="mt-3 grid gap-2 text-sm">{model.upgrades.map((item) => <li key={item}>{item}</li>)}</ul>
          {dimensions.details.length > 0 && <p className="mt-4 text-sm">{dimensions.details.join(" ")}</p>}
          <p className="mt-3 text-xs leading-relaxed">{dimensionNote}</p>
        </div>
      </section>
      <section aria-labelledby="related-kitchens" className="border-t border-charcoal/15 py-10 lg:py-14">
        <div className={container}>
          <h2 id="related-kitchens" className="font-serif text-4xl tracking-tight">Explore the collection.</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            {related.map((item) => {
              const visual = resolveKitchenVisual({ ...selection, model: item.id }, "perspective", photographs);
              return <Link key={item.id} href={`/outdoor-kitchens/${item.id}`} className="group">
                {visual.kind === "photograph" && visual.exact && <KitchenRender src={visual.src} alt={visual.alt} sizes="(min-width: 640px) 50vw, 100vw" />}
                <span className="mt-2 block font-serif text-3xl group-hover:underline">{item.name}</span>
                <span className="text-sm">{item.tagline}</span>
              </Link>;
            })}
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(product) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}

function EquipmentIcon({ name }: { name: string }) {
  const value = name.toLowerCase();
  const path = value.includes("sink") ? "M3 14h18l-2 5H5z M12 14V7a3 3 0 0 1 6 0v2"
    : value.includes("refrigerator") ? "M6 3h12v18H6z M6 10h12 M9 6v2 M9 13v3"
    : value.includes("kamado") ? "M5 15h14 M6 15c0-8 3-10 6-10s6 2 6 10v3H6z M8 18l-1 3m9-3 1 3 M11 3h2"
    : value.includes("pizza") ? "M3 18h18v-3a9 9 0 0 0-18 0z M7 18v-3a5 5 0 0 1 10 0v3"
    : "M4 11c0-4 3-6 8-6s8 2 8 6v5H4z M4 12h16 M7 16v3m10-3v3 M10 9h4";
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}
