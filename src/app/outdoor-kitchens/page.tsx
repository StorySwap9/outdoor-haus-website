import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/kitchens/breadcrumbs";
import { KitchenRender } from "@/components/kitchens/kitchen-render";
import { KitchenShell } from "@/components/kitchens/kitchen-shell";
import { TrackKitchenView } from "@/components/kitchens/track-kitchen";
import { site } from "@/config/site";
import {
  barbecueEquipment,
  cabinetFinishes,
  countertopFinishes,
  kitchenCollection,
  kitchenModels,
  nominalDimensionCopy,
  type KitchenModel,
  type KitchenModelId,
} from "@/content/kitchens";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { approvedApplianceThumbnail, kitchenSocialImage, listKitchenPhotographs } from "@/lib/kitchen-images";
import { resolveKitchenVisual } from "@/lib/kitchen-visual";

const breadcrumbs = [
  { href: "/", label: "Home" },
  { label: "Kitchen Collection" },
];

const socialImage = isKitchenCollectionEnabled() ? kitchenSocialImage("entertainer") : undefined;

export const metadata: Metadata = {
  title: kitchenCollection.title,
  description: kitchenCollection.description,
  alternates: { canonical: kitchenCollection.path },
  twitter: { card: "summary_large_image", title: `${kitchenCollection.title} | Outdoor Haus`, description: kitchenCollection.description, images: socialImage ? [socialImage] : [] },
  openGraph: {
    images: socialImage ? [socialImage] : [],
    title: `${kitchenCollection.title} | Outdoor Haus`,
    description: kitchenCollection.description,
    url: kitchenCollection.path,
    locale: "en_AE",
    type: "website",
  },
};

const container = "mx-auto max-w-[88rem] px-5 sm:px-8 lg:px-14";
const eyebrow = "text-[0.68rem] font-medium uppercase tracking-[0.22em]";
const heading = "font-serif text-[clamp(2.75rem,5vw,5rem)] leading-[0.92] tracking-tight";
const primary = "inline-flex min-h-12 items-center justify-center gap-5 bg-charcoal px-5 text-sm font-medium text-sand transition-colors hover:bg-[#4d5646] motion-reduce:transition-none";
const secondary = "inline-flex min-h-12 items-center gap-2 px-1 text-sm font-medium underline decoration-charcoal/40 underline-offset-4 hover:decoration-charcoal";
const configure = "/outdoor-kitchens/configure";

function equipmentStatus(model: KitchenModel, role: "bbq" | "kamado" | "fridge" | "pizza" | "sink", upgrade?: string) {
  const included = model.modules.some((module) => module.role === role || (role === "fridge" && module.base === "fridge"));
  if (included) return <><span aria-hidden="true" className="font-semibold text-[#4d5946]">✓</span><span className="sr-only">Included</span></>;
  if (upgrade && model.upgrades.some((item) => item.toLowerCase().includes(upgrade))) return <span className="text-charcoal">Optional</span>;
  return <><span aria-hidden="true">—</span><span className="sr-only">Unavailable as standard or as a listed option</span></>;
}

const comparison = [
  ["Layout", (model: KitchenModel) => model.configuration],
  ["Size", (model: KitchenModel) => nominalDimensionCopy(model).primary],
  ["Napoleon BBQ", (model: KitchenModel) => equipmentStatus(model, "bbq")],
  ["Sink & mixer", (model: KitchenModel) => equipmentStatus(model, "sink")],
  ["Kamado", (model: KitchenModel) => equipmentStatus(model, "kamado")],
  ["Refrigerator", (model: KitchenModel) => equipmentStatus(model, "fridge", "refrigerator")],
  ["Pizza oven", (model: KitchenModel) => equipmentStatus(model, "pizza", "pizza oven")],
] as const;

export default function KitchenCollectionPage() {
  if (!isKitchenCollectionEnabled()) notFound();
  const photographs = listKitchenPhotographs();
  function standardRender(model: KitchenModelId) {
    const visual = resolveKitchenVisual({
      model,
      cabinet: "signature-olive",
      countertop: "limestone",
      equipment: "standard",
      orientation: "standard",
    }, "perspective", photographs);
    return visual.kind === "photograph" && visual.exact ? visual : null;
  }
  const hero = standardRender("entertainer");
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
    <KitchenShell dockMobileWhatsApp>
      <TrackKitchenView event="view_kitchen_collection" />
      <section aria-labelledby="collection-heading" className="relative bg-[#2e3029] text-[#fff6e9]">
        {hero && <div className="relative aspect-[2/1] lg:absolute lg:inset-0 lg:aspect-auto">
          <Image src={hero.src} alt={hero.alt} fill preload sizes="100vw" className="object-contain object-center" />
          <div aria-hidden="true" className="absolute inset-0 hidden bg-[linear-gradient(115deg,rgba(15,16,12,0.74)_0%,rgba(15,16,12,0.56)_49%,transparent_80%)] lg:block" />
        </div>}
        <div className={`${container} relative pb-9 pt-7 lg:min-h-[clamp(32rem,50vw,52rem)] lg:pb-16 lg:pt-[clamp(3.5rem,5vw,6rem)]`}>
          <p className={eyebrow}>Outdoor Haus Kitchen Collection</p>
          <h1 id="collection-heading" className="mt-3 max-w-3xl text-balance font-serif text-[clamp(3.125rem,7.5vw,7.5rem)] leading-[0.86] tracking-tight">
            {kitchenCollection.heading}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base">{kitchenCollection.introduction}</p>
          <a href="#models-heading" className="mt-6 inline-flex min-h-12 items-center gap-7 bg-sand px-5 text-sm font-medium text-charcoal transition-colors hover:bg-white focus-visible:outline-white motion-reduce:transition-none">
            Explore the Collection <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section aria-labelledby="approach-heading" className={`${container} border-b border-charcoal/10 py-10 lg:py-14`}>
        <p className={eyebrow}>A more considered approach</p>
        <h2 id="approach-heading" className={`${heading} mt-3 max-w-4xl text-balance`}>Outdoor kitchens, simplified.</h2>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed sm:text-base">We’ve taken the complexity out of designing an outdoor kitchen, without compromising on design or individuality.</p>
        <ol className="mt-8 grid gap-8 border-t border-charcoal/15 pt-6 sm:grid-cols-3 sm:gap-10">
          <li>
            <h3 className="font-serif text-2xl tracking-tight">01 — Choose.</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed">Select one of three curated kitchen designs.</p>
          </li>
          <li>
            <h3 className="font-serif text-2xl tracking-tight">02 — Personalize.</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed">Explore finishes, countertops and equipment.</p>
          </li>
          <li>
            <h3 className="font-serif text-2xl tracking-tight">03 — Make it yours.</h3>
            <p className="mt-2 max-w-xs text-sm leading-relaxed">Request a tailored quote. We’ll refine the details, manufacture and install.</p>
          </li>
        </ol>
      </section>

      <Breadcrumbs items={breadcrumbs} />

      <section aria-labelledby="models-heading" className={`${container} pb-14 pt-7 lg:pb-20 lg:pt-10`}>
        <h2 id="models-heading" tabIndex={-1} className={heading}>Find your outdoor kitchen.</h2>
        <ul className="mt-7 grid gap-9 lg:mt-9 lg:gap-9">
          {kitchenModels.map((model, index) => {
            const visual = standardRender(model.id);
            const modelPath = `${kitchenCollection.path}/${model.id}`;
            return (
              <li key={model.id} className={`grid overflow-hidden bg-[#e5ddcf] ${index % 2 ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]" : "lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]"}`}>
                <Link href={modelPath} aria-label={`View ${model.name}`} className={`block self-center overflow-hidden focus-visible:outline-offset-[-4px] ${index % 2 ? "lg:col-start-2 lg:row-start-1" : ""}`}>
                  {visual ? <KitchenRender src={visual.src} alt={visual.alt} sizes="(min-width: 1024px) 65vw, 100vw" />
                    : <div className="grid aspect-[2/1] place-items-center bg-sand text-sm">Render coming soon</div>}
                </Link>
                <div className={`flex flex-col justify-center p-6 sm:p-9 xl:p-12 ${index % 2 ? "lg:col-start-1 lg:row-start-1" : ""}`}>
                  <p className={eyebrow}>{model.code} <span aria-hidden="true">·</span> {model.configuration}</p>
                  <h3 className="mt-2 font-serif text-[clamp(2.5rem,4.4vw,4.75rem)] leading-[0.92] tracking-tight">{model.name}</h3>
                  <p className="mt-3 max-w-[20rem] text-sm leading-relaxed sm:text-base">{model.tagline}</p>
                  <p className="mt-2 text-sm">Nominal {model.configuration === "L-shaped" ? "footprint" : "size"} · {nominalDimensionCopy(model).primary}</p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link href={`${configure}?model=${model.id}`} aria-label={`Personalize ${model.name}`} className={primary}>Personalize <span aria-hidden="true">↗</span></Link>
                    <Link href={modelPath} aria-label={`Discover ${model.name}`} className={secondary}>Discover <span aria-hidden="true">↗</span></Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="comparison-heading" className="bg-[#e5ddcf] py-11 lg:py-16">
        <div className={container}>
          <h2 id="comparison-heading" className={heading}>Side by side.</h2>
          <table className="mt-6 w-full table-fixed border-collapse text-left text-xs sm:text-sm">
            <caption className="sr-only">Dimensions and equipment by kitchen model</caption>
            <thead><tr className="border-b border-charcoal/35">
              <th scope="col" className="w-[28%] py-3 pr-1 font-medium">Specification</th>
              {kitchenModels.map((model) => <th key={model.id} scope="col" className="py-3 pl-2 font-medium">
                <span className="hidden sm:inline">{model.name}</span>
                <span className="sm:hidden">{model.name.replace(/^The /, "")}</span>
              </th>)}
            </tr></thead>
            <tbody>{comparison.map(([label, value]) => <tr key={label} className="border-b border-charcoal/20 align-top">
              <th scope="row" className="py-2.5 pr-1 font-medium">{label}</th>
              {kitchenModels.map((model) => <td key={model.id} className="py-2.5 pl-2">{value(model)}</td>)}
            </tr>)}</tbody>
            <tfoot><tr>
              <td />
              {kitchenModels.map((model) => <td key={model.id} className="pl-2">
                <Link href={`${configure}?model=${model.id}`} aria-label={`Personalize ${model.name} from comparison`}
                  className="inline-flex min-h-11 items-center font-medium underline decoration-charcoal/45 underline-offset-4 hover:decoration-charcoal">
                  Personalize
                </Link>
              </td>)}
            </tr></tfoot>
          </table>
          <p className="mt-4 max-w-2xl text-xs leading-relaxed sm:text-sm">✓ Included. Optional equipment and final dimensions are confirmed after a site review.</p>
        </div>
      </section>

      <section aria-labelledby="craft-heading" className={`${container} grid gap-6 py-12 lg:grid-cols-[0.68fr_1.5fr] lg:items-center lg:gap-12 lg:py-20`}>
        <div>
          <p className={eyebrow}>Materials &amp; craftsmanship</p>
          <h2 id="craft-heading" className={`${heading} mt-3`}>Made for the outdoors.</h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed sm:text-base">Powder-coated aluminum meets outdoor-rated sintered stone. Rounded cabinets and recessed handles let the materials do the talking.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          {([
            ["Sintered stone & brushed brass", "Sintered stone worktop and brushed brass mixer", "object-[8%_50%] [transform-origin:18%_51%]"],
            ["Rounded cabinetry & engraved monogram", "Rounded olive cabinet end and engraved Outdoor Haus monogram", "object-[100%_60%] [transform-origin:99%_69%]"],
          ] as const).map(([title, alt, framing]) => <figure key={title}>
            <div className="relative aspect-[4/5] overflow-hidden bg-[#e5ddcf]">
              {hero ? <Image src={hero.src} alt={alt} fill sizes="(min-width: 1024px) 42vw, 75vw"
                className={`scale-[1.65] object-cover ${framing}`} />
                : <p className="grid h-full place-items-center p-3 text-center text-xs">Detail image coming soon</p>}
            </div>
            <figcaption className="mt-2 font-serif text-xl sm:text-2xl">{title}</figcaption>
          </figure>)}
        </div>
      </section>

      <section aria-labelledby="custom-heading" className="bg-[#40473b] py-12 text-[#fff6e9] lg:py-16">
        <div className={container}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <h2 id="custom-heading" className={`${heading} max-w-3xl text-balance`}>Your kitchen. Without the guesswork.</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base">Explore 27 kitchen and finish combinations. Compare materials, select your equipment and visualize your outdoor kitchen before requesting a personalized quote.</p>
            </div>
            <Link href={configure} className="inline-flex min-h-12 items-center gap-6 bg-sand px-5 text-sm font-medium text-charcoal transition-colors hover:bg-white focus-visible:outline-white motion-reduce:transition-none">
              Personalize your kitchen <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="mt-8 grid gap-x-8 gap-y-6 lg:grid-cols-3">
            {([
              ["Cabinet colours", "cabinet", cabinetFinishes],
              ["Countertop finishes", "countertop", countertopFinishes],
            ] as const).map(([label, parameter, finishes]) => <div key={label}>
              <h3 className="font-serif text-2xl">{label}</h3>
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {finishes.map((finish) => <li key={finish.id} className="text-xs leading-snug">
                  <Link href={`${configure}?${parameter}=${finish.id}`} aria-label={`Personalize with ${finish.name}`}
                    className="group block min-h-11 focus-visible:outline-white">
                    <div aria-hidden="true" className="mb-2 aspect-[5/3] border border-sand/25 transition-colors group-hover:border-sand motion-reduce:transition-none"
                      style={{ backgroundColor: finish.swatch }} />
                    <span className="underline decoration-sand/50 underline-offset-2 group-hover:decoration-sand">{finish.name}</span>
                  </Link>
                </li>)}
              </ul>
            </div>)}
            <div>
              <h3 className="font-serif text-2xl">Barbecue options</h3>
              <ul className="mt-3 grid grid-cols-3 gap-2">
                {barbecueEquipment.map((item) => {
                  const thumbnail = approvedApplianceThumbnail(item.id);
                  return <li key={item.id} className="text-xs leading-snug">
                    <div className={`relative mb-2 grid aspect-[5/3] place-items-center border border-sand/25 text-xs font-medium ${item.id === "reserve" ? "bg-charcoal text-sand" : "bg-[#d4d0c5] text-charcoal"}`}>
                      {thumbnail ? <Image src={thumbnail} alt={item.name} fill sizes="(min-width: 1024px) 12vw, 33vw" className="object-contain" />
                        : item.id === "standard" ? "500 Series" : "700 Series"}
                    </div>
                    {item.tier}{!thumbnail && <span className="sr-only"> · {item.name}</span>}
                  </li>;
                })}
              </ul>
            </div>
          </div>
          <p className="mt-5 text-xs text-sand">Swatches are indicative. Final finishes and appliance availability are confirmed with your quotation.</p>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className={`${container} grid gap-7 py-12 lg:grid-cols-[1fr_1.4fr] lg:py-16`}>
        <div>
          <h2 id="faq-heading" className={heading}>Questions.</h2>
          <Link href={`${configure}?step=quote`} className={`${primary} mt-5`}>Request a Quote <span aria-hidden="true">↗</span></Link>
        </div>
        <div>
          {kitchenCollection.faqs.map((item) => (
            <details key={item.question} className="border-t border-charcoal/20 py-3 last:border-b">
              <summary className="cursor-pointer font-serif text-xl sm:text-2xl">{item.question}</summary>
              <p className="mt-2 max-w-prose text-sm leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <section aria-labelledby="closing-heading" className="border-t border-charcoal/15 bg-[#e5ddcf] py-12 text-center lg:py-16">
        <div className={container}>
          <h2 id="closing-heading" className={`${heading} mx-auto max-w-4xl text-balance`}>Good food. Great company. Beautifully outdoors.</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3">
            <Link href={configure} className={primary}>Personalize Your Kitchen <span aria-hidden="true">↗</span></Link>
            <Link href="/contact" className={secondary}>Request a Consultation</Link>
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumb) }} />
    </KitchenShell>
  );
}
