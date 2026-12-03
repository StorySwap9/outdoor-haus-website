import { KitchenViewEvent } from "@/components/kitchens/analytics";
import { container, KitchenActions, KitchenCards, KitchenImage, sectionHeading } from "@/components/kitchens/ui";
import { construction, dimensions, dimensionsNote, kitchens } from "@/lib/kitchens/catalog";
import { approvedCollectionHero } from "@/lib/kitchens/images";
import { JsonLd, KitchenBreadcrumbs, kitchenMetadata } from "@/lib/kitchens/seo";
import { site } from "@/config/site";

export const metadata = kitchenMetadata("Outdoor Kitchen Collection in Dubai",
  "Explore three aluminum outdoor kitchens designed for villas in Dubai and across the UAE. Compare layouts, finishes and appliances, and request a quote.", undefined, approvedCollectionHero);

const questions = [
  ["Can I change the dimensions or appliances?", "Yes. Include the changes in your quotation request. The studio will review the site dimensions and appliance installation requirements before confirming what can be built."],
  ["Can I mirror the layout?", "Yes. Choose Mirrored in the configurator and the studio will review service connections and clearances for the site."],
  ["How do I get a price?", "Send your preferred configuration with your site dimensions and any photographs. The studio will contact you to discuss the scope and prepare a quotation."],
];

export default function CollectionPage() {
  const comparison = [
    ["Layout", ...kitchens.map((model) => model.layout)],
    ["Nominal dimensions", ...kitchens.map(dimensions)],
    ["Equipment included", ...kitchens.map((model) => model.equipment.join(" · "))],
    ["Optional accessories", ...kitchens.map((model) => model.accessories.join(", ") || "By request")],
  ];
  return <>
    <KitchenViewEvent event="view_kitchen_collection" />
    <div className={container}><KitchenBreadcrumbs /></div>
    <KitchenImage asset={approvedCollectionHero} hero />
    <section className={`${container} py-14 md:py-20`}>
      <p className="text-xs uppercase tracking-[0.2em]">The Kitchen Collection</p>
      <h1 className="mt-3 font-serif text-5xl leading-none md:text-7xl">Designed for life outdoors.</h1>
      <p className="mt-6 max-w-xl leading-relaxed">Three aluminum outdoor kitchens for Dubai and the UAE. Choose a compact grilling station, a longer linear kitchen or an L-shaped layout with room to cook and serve.</p>
      <div className="mt-8"><KitchenActions /></div>
    </section>
    <section className={`${container} pb-16`}>
      <h2 className={`${sectionHeading} mb-7`}>Find your layout</h2>
      <KitchenCards models={kitchens.map(({ id }) => id)} />
    </section>
    <section className="bg-[#e5ddcf] py-14">
      <div className={container}>
        <h2 className={sectionHeading}>Compare the collection</h2>
        <div role="region" aria-label="Kitchen comparison" tabIndex={0} className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[630px] text-left text-sm">
            <thead><tr><th scope="col" className="p-3">Specification</th>{kitchens.map((model) => <th key={model.id} scope="col" className="p-3">{model.name}</th>)}</tr></thead>
            <tbody>{comparison.map(([label, ...values]) => <tr key={label} className="border-t border-charcoal/25">
              <th scope="row" className="p-3 align-top font-medium">{label}</th>
              {values.map((value, index) => <td key={kitchens[index].id} className="p-3 align-top">{value}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="mt-5 text-sm">{dimensionsNote}</p>
      </div>
    </section>
    <section className={`${container} grid gap-10 py-16 md:grid-cols-2`}>
      <div><h2 className={sectionHeading}>Materials and craftsmanship</h2>
        <ul className="mt-5 list-disc space-y-2 pl-5">{construction.map((item) => <li key={item}>{item}</li>)}</ul>
      </div>
      <div><h2 className={sectionHeading}>Make it yours</h2>
        <p className="mt-5 leading-relaxed">Select your cabinet finish, sintered stone countertop, BBQ and orientation. Tell us about any changes to dimensions, storage or appliances when you request a quote for your custom BBQ kitchen in Dubai.</p>
      </div>
    </section>
    <section className={`${container} border-t border-charcoal/20 py-16`}>
      <h2 className={`${sectionHeading} mb-6`}>Frequently asked questions</h2>
      {questions.map(([question, answer]) => <details key={question} className="border-b border-charcoal/20 py-4">
        <summary className="cursor-pointer font-medium">{question}</summary><p className="mt-3 max-w-prose">{answer}</p>
      </details>)}
      <div className="mt-8"><KitchenActions /></div>
    </section>
    <JsonLd data={{ "@type": "CollectionPage", name: "Outdoor Haus Kitchen Collection",
      mainEntity: { "@type": "ItemList", itemListElement: kitchens.map((model, i) => ({
        "@type": "ListItem", position: i + 1, name: model.name, url: `${site.url}/outdoor-kitchens/${model.id}`,
      })) } }} />
  </>;
}
