import { notFound } from "next/navigation";
import { KitchenViewEvent } from "@/components/kitchens/analytics";
import { container, KitchenActions, KitchenCards, KitchenImage, sectionHeading } from "@/components/kitchens/ui";
import { site } from "@/config/site";
import { collectionPath, construction, dimensions, dimensionsNote, kitchens } from "@/lib/kitchens/catalog";
import { defaultConfiguration } from "@/lib/kitchens/configuration";
import { approvedGallery, findImage } from "@/lib/kitchens/images";
import { JsonLd, KitchenBreadcrumbs, kitchenMetadata } from "@/lib/kitchens/seo";

export function generateStaticParams() {
  return kitchens.length ? kitchens.map(({ id }) => ({ model: id })) : [{ model: "unavailable" }];
}

type Props = { params: Promise<{ model: string }> };

async function getKitchen(params: Props["params"]) {
  const { model } = await params;
  const kitchen = kitchens.find((product) => product.id === model);
  if (!kitchen) notFound();
  return kitchen;
}

export async function generateMetadata({ params }: Props) {
  const model = await getKitchen(params);
  return kitchenMetadata(`${model.name} · ${model.number} Outdoor Kitchen`, model.description,
    `${collectionPath}/${model.id}`, findImage(defaultConfiguration(model.id), "perspective")?.asset);
}

export default async function ModelPage({ params }: Props) {
  const model = await getKitchen(params);
  const configuration = defaultConfiguration(model.id);
  const hero = findImage(configuration, "perspective");
  const groups = [["Included equipment", model.equipment], ["Standard features", [...model.features, ...construction]],
    ["Available upgrades", [...model.accessories.map((item) => `${item}, subject to dimensional coordination`),
      "Alternative finishes, appliances and layout changes by quotation"]]] as const;
  return <>
    <KitchenViewEvent event="view_kitchen_model" />
    <div className={container}><KitchenBreadcrumbs current={{ name: model.name, path: `${collectionPath}/${model.id}` }} /></div>
    <KitchenImage asset={hero?.asset} hero />
    <section className={`${container} grid gap-8 py-14 md:grid-cols-2 md:py-20`}>
      <div><p className="text-xs tracking-widest">{model.number} · {model.layout}</p>
        <h1 className="mt-3 font-serif text-6xl leading-none md:text-7xl">{model.name}</h1>
        <p className="mt-4 font-serif text-2xl">{model.tagline}</p>
      </div>
      <div className="space-y-4"><p>{model.description}</p><p className="font-medium">{dimensions(model)}</p>
        <p className="text-sm">{dimensionsNote}</p><KitchenActions model={model.id} />
      </div>
      {hero?.differences.length ? <p className="text-sm">Illustrative reference. The image differs in {hero.differences.join(", ")}.</p> : null}
    </section>
    <section className={`${container} grid gap-8 border-y border-charcoal/20 py-12 md:grid-cols-3`}>
      {groups.map(([label, items]) => <div key={label}><h2 className="font-serif text-3xl">{label}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ul>
      </div>)}
    </section>
    <section className={`${container} py-14`}>
      <h2 className={sectionHeading}>Gallery and schematics</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-2">{approvedGallery[model.id]?.map((asset) =>
        <KitchenImage key={asset.src} asset={asset} />)}{(["plan", "elevation"] as const).map((view) => {
        const reference = findImage(configuration, view);
        const label = view === "plan" ? "Plan view" : "Front elevation";
        return <figure key={view}><KitchenImage asset={reference?.asset} label={`Approved ${label.toLowerCase()} unavailable`} />
          <figcaption className="mt-2 text-sm">{label}{reference?.differences.length ? ` · Illustrative reference, differs in ${reference.differences.join(", ")}` : ""}</figcaption>
        </figure>;
      })}</div>
    </section>
    <section className={`${container} pb-16`}>
      <h2 className={`${sectionHeading} mb-6`}>Related kitchens</h2>
      <KitchenCards models={kitchens.filter(({ id }) => id !== model.id).map(({ id }) => id)} />
    </section>
    <JsonLd data={{ "@type": "Product", name: model.name, model: model.number, sku: model.number,
      brand: { "@type": "Brand", name: site.name }, description: model.description,
      ...(hero ? { image: new URL(hero.asset.src, site.url).href } : {}) }} />
  </>;
}
