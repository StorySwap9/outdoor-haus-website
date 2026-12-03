export const collectionPath = "/outdoor-kitchens";
export const modelIds = ["essential", "signature", "entertainer"] as const;
export type ModelId = typeof modelIds[number];

type Kitchen = {
  id: ModelId;
  number: string;
  name: string;
  tagline: string;
  description: string;
  layout: "Linear" | "L-shaped";
  length: number;
  returnLength?: number;
  depth: number;
  height: number;
  equipment: readonly string[];
  features: readonly string[];
  accessories: readonly string[];
  available: boolean;
  pricing: { visible: boolean; aed?: number };
};

const bbq = "Napoleon built-in 32-inch BBQ";
const sink = "Integrated sink and brushed brass mixer";
const fridge = "Outdoor-rated refrigerator";
const kamado = "Ceramic kamado grill";
const storage = ["Drawers", "Concealed storage"] as const;
const common = { depth: 750, height: 920, available: true, pricing: { visible: false } } as const;

export const catalog: Record<ModelId, Kitchen> = {
  essential: {
    ...common, id: "essential", number: "OH–K01", name: "The Essential",
    tagline: "Everyday outdoor cooking, beautifully considered.",
    description: "A compact linear outdoor kitchen with dedicated room for preparation, grilling and clean-up.",
    layout: "Linear", length: 2400,
    equipment: [bbq, sink],
    features: [...storage, "Preparation countertop"],
    accessories: [fridge],
  },
  signature: {
    ...common, id: "signature", number: "OH–K02", name: "The Signature",
    tagline: "A more complete outdoor cooking experience.",
    description: "A longer linear kitchen with two ways to cook, chilled storage and a generous stretch of worktop.",
    layout: "Linear", length: 3600,
    equipment: [bbq, kamado, fridge, sink],
    features: [...storage, "Extended preparation countertop"],
    accessories: ["Pizza oven"],
  },
  entertainer: {
    ...common, id: "entertainer", number: "OH–K03", name: "The Entertainer",
    tagline: "Made for cooking, gathering and entertaining.",
    description: "An L-shaped kitchen with separate areas for grilling, pizza preparation and serving guests.",
    layout: "L-shaped", length: 4200, returnLength: 3000,
    equipment: [bbq, "Ooni Koda 16 pizza oven at the internal corner",
      "Ceramic kamado at the end of the return on a dedicated lowered support",
      "Outdoor-rated refrigerator below the preparation countertop", sink],
    features: [...storage, "Generous preparation and serving surfaces", "Dedicated pizza preparation station"],
    accessories: [],
  },
};

export const kitchens = modelIds.map((id) => catalog[id]).filter((model) => model.available);
export const dimensionsNote = "All dimensions are nominal and subject to final engineering and appliance installation requirements.";
export const equipmentNote = "BBQ selections are proposed and subject to supplier availability and technical approval.";
export const construction = [
  "Powder-coated aluminum cabinetry", "Rounded end panels", "Recessed integrated handles",
  "Outdoor-rated sintered stone countertops", "Recessed plinth", "Integrated front ventilation",
  "Discreet engraved OH monogram", "Manufacturer-compliant thermal protection and stainless steel BBQ housing where required",
];

const mm = new Intl.NumberFormat("en-AE");
export function dimensions(model: Kitchen) {
  return model.returnLength
    ? `${mm.format(model.length)} × ${mm.format(model.returnLength)} mm footprint · ${model.depth} mm cabinet depth · ${model.height} mm countertop height`
    : `${mm.format(model.length)} × ${model.depth} × ${model.height} mm`;
}

export const cabinetIds = ["olive", "sand", "charcoal"] as const;
export const countertopIds = ["limestone", "travertine", "dark"] as const;
export const equipmentIds = ["standard", "professional", "reserve"] as const;
export const orientationIds = ["standard", "mirrored"] as const;
export const cabinets = { olive: "Signature Olive", sand: "Desert Sand", charcoal: "Charcoal" };
export const countertops = { limestone: "Limestone Effect", travertine: "Travertine Effect", dark: "Dark Stone" };
export const equipment = {
  standard: "Standard · Napoleon 500 Series 32-inch",
  professional: "Professional · Napoleon 700 Series 32-inch Stainless Steel",
  reserve: "Reserve · Napoleon 700 Series 32-inch Matte Black",
};
export const orientations = { standard: "Standard", mirrored: "Mirrored" };
export const modifications = ["Custom dimensions", "Additional drawers", "Additional cabinets", "Additional shelves",
  "Alternative appliances", "Removal of selected appliances", "Other modifications"] as const;
