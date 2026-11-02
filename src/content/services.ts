import type { Metadata } from "next";
import { site } from "@/config/site";

export type ServiceConsideration = {
  title: string;
  body: string;
};

export type ServicePageContent = {
  path: string;
  seoTitle: string;
  description: string;
  eyebrow: string;
  heading: string;
  lead: string;
  body: string;
  image: string;
  fallback: string;
  imageAlt: string;
  imageClassName: string;
  supportingImage: string;
  supportingFallback: string;
  supportingAlt: string;
  supportingClassName: string;
  studyHeading: string;
  imageNote: string;
  considerations: readonly ServiceConsideration[];
  linkLabel: string;
  linkText: string;
};

export const pergolaService = {
  path: "/services/pergolas",
  seoTitle: "Pergola Design & Installation in Dubai",
  description:
    "Shade structures for Dubai villas, designed and built with the house: structure, finishes, roofing, and lighting considered together.",
  eyebrow: "Pergolas",
  heading: "Pergola design and installation in Dubai.",
  lead: "A pergola earns its place when it tempers the sun for the hours a terrace is actually used, and when its proportions belong to the villa beside it.",
  body: "Outdoor Haus designs and builds the frame as part of the outdoor room. Columns, beams, roof, and light are decided with the kitchen, the paving, and the garden, rather than set down as a separate product.",
  image: "/images/services/pergolas.jpg",
  fallback: "/placeholders/service-pergolas.png",
  imageAlt:
    "Design concept of a black steel pergola with a timber ceiling over a dining table and lounge, with a lawn in the foreground.",
  imageClassName: "object-center",
  supportingImage: "/images/projects/pergola-lounge.png",
  supportingFallback: "/placeholders/study-03.png",
  supportingAlt:
    "Design concept of a lounge and round fire pit under a timber pergola, with lanterns and an olive tree.",
  supportingClassName: "object-center",
  studyHeading: "Shade drawn with the house.",
  imageNote:
    "These images are design concepts of a pergola, shown for illustration and not a completed installation.",
  considerations: [
    {
      title: "Shade",
      body: "The cover is placed for the table, the lounge, and the kitchen, following how the sun moves across that particular terrace.",
    },
    {
      title: "Architectural integration",
      body: "Beam depth, column line, and height are drawn against the villa facade so the structure reads as part of the house.",
    },
    {
      title: "Structure",
      body: "Span, posts, and fixings are resolved with the existing levels and the load the roof has to carry.",
    },
    {
      title: "Finishes",
      body: "Timber, steel, or a combination is chosen for the climate, for touch, and for how it meets the architecture already there.",
    },
    {
      title: "Roofing",
      body: "Open slats, a solid cover, or a mix is decided with the light you want to keep and the shelter you need.",
    },
    {
      title: "Lighting",
      body: "Evening light is planned with the frame, so the terrace does not depend on fittings added after the build.",
    },
    {
      title: "Dubai villa conditions",
      body: "Heat, dust, and wind are part of the detailing. The design is made for a garden that lives outdoors all year.",
    },
  ],
  linkLabel: "Pergolas",
  linkText: "Shade designed with the house, proportioned to the terrace it covers.",
} as const satisfies ServicePageContent;

export const outdoorKitchenService = {
  path: "/services/outdoor-kitchens",
  seoTitle: "Outdoor Kitchen Design & Build in Dubai",
  description:
    "Bespoke outdoor kitchens for Dubai villa terraces, with the BBQ, countertops, storage, and utilities planned as one room.",
  eyebrow: "Outdoor kitchens",
  heading: "Outdoor kitchen design and build in Dubai.",
  lead: "An outdoor kitchen works when the counter, the grill, and the storage are one room with the terrace, not a run of cabinets placed against a wall.",
  body: "The layout follows how the household cooks and gathers. Materials are chosen for sun and heat, and the routes for water, power, and gas are agreed before construction begins.",
  image: "/images/services/outdoor-kitchens.jpg",
  fallback: "/placeholders/service-kitchens.png",
  imageAlt:
    "Design concept of a stone outdoor kitchen island with four woven stools, a built-in grill, and a slatted timber wall beside a pool.",
  imageClassName: "object-center",
  supportingImage: "/images/projects/kitchen-pergola.jpg",
  supportingFallback: "/placeholders/study-01.png",
  supportingAlt:
    "Design concept of an outdoor kitchen and dining table under a timber pergola, beside a pool.",
  supportingClassName: "object-center",
  studyHeading: "The terrace, arranged for cooking.",
  imageNote:
    "These images are design concepts of an outdoor kitchen, shown for illustration and not a completed installation.",
  considerations: [
    {
      title: "Layout",
      body: "Preparation, cooking, and serving are arranged for the way that terrace is used, including how people stand and sit around it.",
    },
    {
      title: "BBQ integration",
      body: "The grill, the counter depth, and the clearance around the fire are drawn together, so the appliance is not an afterthought.",
    },
    {
      title: "Countertops",
      body: "Stone or another surface is chosen for heat, for daily use, and for the character of the house.",
    },
    {
      title: "Storage",
      body: "Closed storage keeps what should not sit in the sun out of sight, and within reach of the counter.",
    },
    {
      title: "Weather-resistant materials",
      body: "Finishes are selected to live outdoors. The kitchen should not pretend to be interior cabinetry moved into the garden.",
    },
    {
      title: "Utilities",
      body: "Water, power, and gas are planned with the layout. Their routes are settled before the build, not improvised on site.",
    },
  ],
  linkLabel: "Outdoor kitchens",
  linkText: "Cooking, storage, and the grill planned as one outdoor room.",
} as const satisfies ServicePageContent;

export const landscapingService = {
  path: "/services/landscaping",
  seoTitle: "Villa Garden Landscaping & Renovation in Dubai",
  description:
    "Villa garden renovations in Dubai: porcelain paving, planters, planting, decking, lighting, and irrigation, drawn as one outdoor space.",
  eyebrow: "Landscaping",
  heading: "Villa garden landscaping and renovation in Dubai.",
  lead: "A garden renovation is the ground the rest of the outdoor room stands on. Paving, planting, levels, and light need a calm order before a pergola or kitchen can belong there.",
  body: "Outdoor Haus treats the garden as architecture. Paths, terraces, and green are arranged together, and coordinated with shade and the kitchen when those are part of the same work.",
  image: "/images/services/landscaping.jpg",
  fallback: "/placeholders/service-landscape.png",
  imageAlt:
    "Design concept of a garden with a lawn, stone paths, raised planters, olive trees, and a fire seat at the far end.",
  imageClassName: "object-[55%_center]",
  supportingImage: "/images/projects/garden-courtyard.jpg",
  supportingFallback: "/placeholders/study-02.png",
  supportingAlt:
    "Design concept of a garden courtyard with a stone path, two fountains, olive trees, and planted beds.",
  supportingClassName: "object-center",
  studyHeading: "The garden, given a calm order.",
  imageNote:
    "These images are design concepts of a villa garden, shown for illustration and not a completed renovation.",
  considerations: [
    {
      title: "Renovation",
      body: "The first decisions are what stays, what changes level, and how the garden meets the house and the existing architecture.",
    },
    {
      title: "Porcelain paving",
      body: "Large-format paving is used where a terrace needs a clean, durable ground that can take sun and daily use.",
    },
    {
      title: "Planters",
      body: "Built edges hold planting and give the outdoor room a clear boundary, instead of pots scattered after the fact.",
    },
    {
      title: "Planting",
      body: "Species and placement follow the light on the site, and the irrigation they will actually receive.",
    },
    {
      title: "Decking",
      body: "Timber or another deck surface is used where a change of ground is the right edge between house and garden.",
    },
    {
      title: "Lighting",
      body: "Paths, trees, and places to sit are lit as part of the plan, so the garden remains readable after dark.",
    },
    {
      title: "Irrigation",
      body: "Water is drawn with the planting. It is not added once the paving is already finished.",
    },
    {
      title: "A coordinated outdoor space",
      body: "Kitchen, shade, and garden are considered as one composition when they share the same villa.",
    },
  ],
  linkLabel: "Landscaping",
  linkText: "Paving, planting, and levels arranged so the garden has a calm order.",
} as const satisfies ServicePageContent;

export const servicePages = [pergolaService, outdoorKitchenService, landscapingService] as const;

export function serviceMetadata(page: ServicePageContent): Metadata {
  const title = `${page.seoTitle} | ${site.name}`;

  return {
    title: page.seoTitle,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      title,
      description: page.description,
      url: page.path,
      locale: "en_AE",
      type: "website",
      siteName: site.name,
    },
    twitter: {
      card: "summary",
      title,
      description: page.description,
    },
  };
}
