import Image from "next/image";
import Link from "next/link";
import type { ApprovedImage } from "@/lib/kitchens/images";
import { catalog, collectionPath, dimensions, type ModelId } from "@/lib/kitchens/catalog";
import type { Configuration } from "@/lib/kitchens/configuration";
import { configurationRows, defaultConfiguration } from "@/lib/kitchens/configuration";
import { findImage } from "@/lib/kitchens/images";

export const container = "mx-auto w-full max-w-7xl px-6 md:px-10";
export const button = "inline-flex min-h-12 items-center justify-center border border-charcoal bg-charcoal px-5 py-2 text-sm text-sand transition-colors hover:bg-charcoal/85";
export const outline = "inline-flex min-h-12 items-center justify-center border border-charcoal/50 px-5 py-2 text-sm transition-colors hover:bg-charcoal/10";
export const sectionHeading = "font-serif text-4xl leading-tight md:text-5xl";

export function KitchenImage({ asset, label, hero = false }: { asset?: ApprovedImage; label?: string; hero?: boolean }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-[#dfd9cb] ${hero ? "aspect-[5/3] max-h-[34rem] md:aspect-[5/2]" : "aspect-[4/3]"}`}>
      {asset ? <Image src={asset.src} alt={asset.alt} fill preload={hero}
        sizes={hero ? "100vw" : "(min-width: 1024px) 50vw, 100vw"} className={hero ? "object-cover" : "object-contain"} />
        : <p className="px-6 text-center text-sm">{label ?? "Approved render unavailable"}</p>}
    </div>
  );
}

export function KitchenCards({ models }: { models: ModelId[] }) {
  return <div className="grid gap-8 md:grid-cols-3">{models.map((id) => {
    const model = catalog[id];
    const reference = findImage(defaultConfiguration(id), "perspective");
    return <article key={id} className="border-b border-charcoal/25 pb-6">
      <Link href={`${collectionPath}/${id}`} className="block hover:underline">
        <KitchenImage asset={reference?.asset} />
        {!!reference?.differences.length && <p className="mt-2 text-sm">Illustrative reference. Differs in {reference.differences.join(", ")}.</p>}
        <p className="mt-4 text-xs tracking-widest">{model.number}</p>
        <h3 className="mt-1 font-serif text-3xl">{model.name}</h3>
      </Link>
      <p className="mt-2">{model.tagline}</p>
      <p className="mt-3 text-sm">{dimensions(model)}</p>
      <p className="mt-2 text-sm">{model.equipment.join(" · ")}</p>
    </article>;
  })}</div>;
}

export function KitchenActions({ model }: { model?: ModelId }) {
  const href = `${collectionPath}/configure${model ? `?model=${model}` : ""}`;
  return <div className="flex flex-wrap gap-3">
    <Link href={href} className={button}>Configure Your Kitchen</Link>
    <Link href={`${href}#quotation`} className={outline}>Request a Quote</Link>
  </div>;
}

export function KitchenSummary({ value }: { value: Configuration }) {
  return <SummaryRows rows={configurationRows(value)} />;
}

export function SummaryRows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return <dl className="divide-y divide-charcoal/15 text-sm">{rows.map(([key, value]) =>
    <div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-3 py-2.5">
      <dt className="font-medium">{key}</dt><dd className="whitespace-pre-wrap break-words">{value}</dd>
    </div>)}</dl>;
}
