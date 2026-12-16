export const kitchenModelIds = ["essential", "signature", "entertainer"] as const;
export const cabinetFinishIds = ["signature-olive", "desert-sand", "charcoal"] as const;
export const countertopFinishIds = ["limestone", "travertine", "dark-stone"] as const;
export const equipmentIds = ["standard", "professional", "reserve"] as const;
export const orientationIds = ["standard", "mirrored"] as const;
export const modificationIds = [
  "customDimensions",
  "additionalDrawers",
  "additionalCabinets",
  "additionalShelves",
  "alternativeAppliances",
  "removeAppliances",
  "additionalPreparationSpace",
  "mirroredLayout",
  "other",
] as const;
export const contactMethodIds = ["email", "phone", "whatsapp"] as const;

export type KitchenModelId = (typeof kitchenModelIds)[number];
export type CabinetFinishId = (typeof cabinetFinishIds)[number];
export type CountertopFinishId = (typeof countertopFinishIds)[number];
export type EquipmentId = (typeof equipmentIds)[number];
export type OrientationId = (typeof orientationIds)[number];
export type ModificationId = (typeof modificationIds)[number];
export type ContactMethodId = (typeof contactMethodIds)[number];
export type ModuleRole =
  | "prep"
  | "sink"
  | "drawers"
  | "storage"
  | "bbq"
  | "kamado"
  | "fridge"
  | "pizza"
  | "pizza-prep";
export type ModuleBase = "cabinet" | "fridge" | "bbq-housing" | "lowered";

export type KitchenModule = {
  id: string;
  label: string;
  role: ModuleRole;
  /** Millimetres along the run. */
  span: number;
  /** x follows the main facade. y continues the return toward the back. */
  axis: "x" | "y";
  base: ModuleBase;
  counterHeight?: number;
};

export type KitchenModel = {
  id: KitchenModelId;
  code: string;
  name: string;
  tagline: string;
  description: string;
  configuration: "Linear" | "L-shaped";
  footprint: { length: number; depth: number };
  cabinetDepth: number;
  counterHeight: number;
  included: readonly string[];
  upgrades: readonly string[];
  modules: readonly KitchenModule[];
  seoTitle: string;
  descriptionMeta: string;
};

export const cabinetFinishes = [
  { id: "signature-olive", name: "Signature Olive", swatch: "#6F7B63" },
  { id: "desert-sand", name: "Desert Sand", swatch: "#C6B497" },
  { id: "charcoal", name: "Charcoal", swatch: "#3A3A3A" },
] as const;

export const countertopFinishes = [
  { id: "limestone", name: "Limestone Effect", swatch: "#E4DCCF" },
  { id: "travertine", name: "Travertine Effect", swatch: "#CDB89A" },
  { id: "dark-stone", name: "Dark Stone", swatch: "#3F3D3A" },
] as const;

export const barbecueEquipment = [
  {
    id: "standard",
    tier: "Standard",
    sku: "BI32PSS",
    name: "Napoleon 500 Series 32-inch",
  },
  {
    id: "professional",
    tier: "Professional",
    sku: "BIG32RBPSS-1",
    name: "Napoleon 700 Series 32-inch Stainless Steel",
  },
  {
    id: "reserve",
    tier: "Reserve",
    sku: "BIG32RBPMK-1",
    name: "Napoleon 700 Series 32-inch Matte Black",
  },
] as const;

export const kitchenModifications = [
  { id: "customDimensions", label: "Custom dimensions" },
  { id: "additionalDrawers", label: "Additional drawers" },
  { id: "additionalCabinets", label: "Additional cabinets" },
  { id: "additionalShelves", label: "Additional shelves" },
  { id: "alternativeAppliances", label: "Alternative appliances" },
  { id: "removeAppliances", label: "Removal of selected appliances" },
  { id: "additionalPreparationSpace", label: "Additional preparation space" },
  { id: "mirroredLayout", label: "Request a mirrored layout",
    description: "A mirrored layout can be accommodated to suit your outdoor space, subject to design and technical review." },
  { id: "other", label: "Other requirements" },
] as const;

export const preferredContactMethods = [
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "whatsapp", label: "WhatsApp" },
] as const;

export const constructionFeatures = [
  "Powder-coated aluminum cabinetry",
  "Rounded end panels",
  "Recessed integrated handles",
  "Outdoor-rated sintered stone countertops",
  "Recessed plinth",
  "Integrated front ventilation",
  "Discreet engraved OH monogram",
  "Manufacturer-compliant thermal protection and stainless steel BBQ housing where required",
] as const;

export const dimensionNote =
  "All dimensions are nominal and subject to final engineering and appliance installation requirements.";

export const equipmentNote =
  "These are proposed equipment selections and remain subject to supplier availability and technical approval.";

export const customizationNote =
  "Further changes are collected as quotation requests. They are not automatically validated as fabrication configurations.";

const linearDepth = 750;
const counterHeight = 920;

export const kitchenModels: readonly KitchenModel[] = [
  {
    id: "essential",
    code: "OH–K01",
    name: "The Essential",
    tagline: "Everyday outdoor cooking, beautifully considered.",
    description:
      "A linear kitchen for a Dubai terrace: a preparation counter, an integrated sink, drawers, concealed storage, and a built-in barbecue in one run of powder-coated aluminum.",
    configuration: "Linear",
    footprint: { length: 2400, depth: linearDepth },
    cabinetDepth: linearDepth,
    counterHeight,
    included: [
      "Napoleon built-in 32-inch BBQ",
      "Integrated sink and brushed brass mixer",
      "Drawers",
      "Concealed storage",
      "Preparation countertop",
    ],
    upgrades: ["Optional outdoor refrigerator, subject to dimensional coordination"],
    modules: [
      { id: "prep", label: "Preparation", role: "prep", span: 560, axis: "x", base: "cabinet" },
      { id: "sink", label: "Sink", role: "sink", span: 480, axis: "x", base: "cabinet" },
      { id: "drawers", label: "Drawers", role: "drawers", span: 420, axis: "x", base: "cabinet" },
      { id: "bbq", label: "Barbecue", role: "bbq", span: 940, axis: "x", base: "bbq-housing" },
    ],
    seoTitle: "The Essential Outdoor Kitchen, OH–K01",
    descriptionMeta:
      "The Essential, OH–K01, is a linear aluminum outdoor kitchen for Dubai. Nominal size 2,400 × 750 × 920 mm, with a Napoleon 32-inch barbecue, sink, and storage. Request a quotation.",
  },
  {
    id: "signature",
    code: "OH–K02",
    name: "The Signature",
    tagline: "A more complete outdoor cooking experience.",
    description:
      "A longer linear kitchen with an extended preparation counter, a ceramic kamado, and an outdoor-rated refrigerator beside the built-in barbecue, sink, and concealed storage.",
    configuration: "Linear",
    footprint: { length: 3600, depth: linearDepth },
    cabinetDepth: linearDepth,
    counterHeight,
    included: [
      "Napoleon built-in 32-inch BBQ",
      "Ceramic kamado grill",
      "Outdoor-rated refrigerator",
      "Integrated sink and brushed brass mixer",
      "Drawers and concealed storage",
      "Extended preparation countertop",
    ],
    upgrades: ["Optional pizza oven, subject to dimensional coordination"],
    modules: [
      { id: "prep", label: "Preparation", role: "prep", span: 700, axis: "x", base: "cabinet" },
      { id: "sink", label: "Sink", role: "sink", span: 480, axis: "x", base: "cabinet" },
      { id: "drawers", label: "Drawers", role: "drawers", span: 420, axis: "x", base: "cabinet" },
      { id: "bbq", label: "Barbecue", role: "bbq", span: 900, axis: "x", base: "bbq-housing" },
      { id: "kamado", label: "Kamado", role: "kamado", span: 550, axis: "x", base: "cabinet" },
      { id: "fridge", label: "Refrigerator", role: "fridge", span: 550, axis: "x", base: "fridge" },
    ],
    seoTitle: "The Signature Outdoor Kitchen, OH–K02",
    descriptionMeta:
      "The Signature, OH–K02, is a linear aluminum outdoor kitchen in Dubai. Nominal size 3,600 × 750 × 920 mm, with a barbecue, kamado, refrigerator, and extended preparation counter.",
  },
  {
    id: "entertainer",
    code: "OH–K03",
    name: "The Entertainer",
    tagline: "Made for cooking, gathering and entertaining.",
    description:
      "An L-shaped kitchen for cooking and gathering. The main run holds preparation, the sink, refrigeration, and the barbecue. An Ooni Koda 16 sits at the internal corner, with a dedicated pizza preparation station, and a ceramic kamado closes the return on a lowered support.",
    configuration: "L-shaped",
    footprint: { length: 4200, depth: 3000 },
    cabinetDepth: linearDepth,
    counterHeight,
    included: [
      "Napoleon built-in 32-inch BBQ",
      "Ooni Koda 16 pizza oven at the internal corner",
      "Ceramic kamado on a dedicated lowered support at the end of the return",
      "Outdoor-rated refrigerator below the preparation countertop",
      "Integrated sink and brushed brass mixer",
      "Dedicated pizza preparation station",
      "Generous food preparation and serving surfaces",
      "Drawers and concealed storage",
    ],
    upgrades: ["Barbecue series selection through the configurator"],
    modules: [
      { id: "prep", label: "Preparation", role: "prep", span: 950, axis: "x", base: "fridge" },
      { id: "sink", label: "Sink", role: "sink", span: 550, axis: "x", base: "cabinet" },
      { id: "drawers", label: "Drawers", role: "drawers", span: 450, axis: "x", base: "cabinet" },
      { id: "bbq", label: "Barbecue", role: "bbq", span: 950, axis: "x", base: "bbq-housing" },
      { id: "pizza-prep", label: "Pizza preparation", role: "pizza-prep", span: 550, axis: "x", base: "cabinet" },
      { id: "pizza", label: "Pizza oven", role: "pizza", span: 750, axis: "x", base: "cabinet" },
      { id: "return-storage", label: "Storage", role: "storage", span: 750, axis: "y", base: "cabinet" },
      { id: "return-prep", label: "Serving", role: "prep", span: 750, axis: "y", base: "cabinet" },
      {
        id: "kamado",
        label: "Kamado",
        role: "kamado",
        span: 750,
        axis: "y",
        base: "lowered",
        counterHeight: 640,
      },
    ],
    seoTitle: "The Entertainer Outdoor Kitchen, OH–K03",
    descriptionMeta:
      "The Entertainer, OH–K03, is an L-shaped aluminum outdoor kitchen for Dubai. Nominal footprint 4,200 × 3,000 mm, with a barbecue, Ooni Koda 16, kamado, and refrigerator.",
  },
];

export const kitchenCollection = {
  path: "/outdoor-kitchens",
  title: "Outdoor Kitchen Collection in Dubai",
  description:
    "Aluminum outdoor kitchens for Dubai villas. Compare The Essential, The Signature, and The Entertainer, then configure a custom BBQ kitchen and request a quotation.",
  heading: "The art of cooking outdoors.",
  introduction:
    "Three considered designs. A curated selection of finishes. A simpler way to create your outdoor kitchen.",
  pricingVisible: false,
  faqs: [
    {
      question: "Are these completed installations?",
      answer:
        "The images are design renders. We confirm the layout and details with you before your kitchen is built.",
    },
    {
      question: "Can the dimensions change?",
      answer:
        "Yes. Tell us the size of your terrace when you request a quote. We’ll review the fit and appliance requirements with you.",
    },
    {
      question: "How much does an outdoor kitchen cost?",
      answer:
        "Pricing depends on your chosen kitchen, finishes, equipment and site requirements. Personalize your preferred design using our online configurator, and we’ll prepare a tailored quotation for your outdoor space.",
    },
    {
      question: "Are the appliances confirmed?",
      answer:
        "We confirm availability, clearances and manufacturer installation requirements before finalising your appliance selection.",
    },
    {
      question: "Where is the collection offered?",
      answer:
        "We design and build outdoor kitchens for homes in Dubai.",
    },
  ],
} as const;

const millimetres = new Intl.NumberFormat("en-GB");

export function formatMillimetres(value: number) {
  return millimetres.format(value);
}

export function getKitchenModel(id: string) {
  return kitchenModels.find((model) => model.id === id) ?? null;
}

export function nominalDimensionCopy(model: KitchenModel) {
  const length = formatMillimetres(model.footprint.length);
  const footprintDepth = formatMillimetres(model.footprint.depth);
  const cabinet = formatMillimetres(model.cabinetDepth);
  const height = formatMillimetres(model.counterHeight);

  if (model.configuration === "Linear") {
    return {
      primary: `${length} × ${cabinet} × ${height} mm`,
      details: [] as string[],
    };
  }

  return {
    primary: `${length} × ${footprintDepth} mm`,
    details: [`Standard cabinet depth: ${cabinet} mm.`, `Standard countertop height: ${height} mm.`],
  };
}

export function finishById<T extends { id: string }>(items: readonly T[], id: string) {
  return items.find((item) => item.id === id) ?? null;
}

export function modificationLabels(ids: readonly string[]) {
  return kitchenModifications.filter((item) => ids.includes(item.id)).map((item) => item.label);
}
