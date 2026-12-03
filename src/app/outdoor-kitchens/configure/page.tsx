import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Configurator } from "@/components/kitchens/configurator";
import { container } from "@/components/kitchens/ui";
import { collectionPath, kitchens } from "@/lib/kitchens/catalog";
import { KitchenBreadcrumbs, kitchenMetadata } from "@/lib/kitchens/seo";

const path = `${collectionPath}/configure`;
export const metadata = kitchenMetadata("Configure Your Outdoor Kitchen",
  "Choose an Outdoor Haus kitchen, select finishes and BBQ equipment, and send your configuration for a custom quotation.", path);

type Props = { searchParams: Promise<{ model?: string | string[] }> };

async function SelectedConfigurator({ searchParams }: Props) {
  if (!kitchens.length) notFound();
  const { model } = await searchParams;
  return <Configurator key={typeof model === "string" ? model : undefined} initialModel={kitchens.find(({ id }) => id === model)?.id} />;
}

export default function ConfigurePage({ searchParams }: Props) {
  return <div className={container}>
    <KitchenBreadcrumbs current={{ name: "Configure", path }} />
    <h1 className="mb-6 mt-4 font-serif text-5xl leading-none md:text-7xl">Configure your kitchen</h1>
    <Suspense fallback={<p className="py-8">Loading configurator…</p>}><SelectedConfigurator searchParams={searchParams} /></Suspense>
  </div>;
}
