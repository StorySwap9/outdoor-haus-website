import { whatsAppHrefFor, contact } from "@/config/site";
import {
  barbecueEquipment,
  cabinetFinishes,
  countertopFinishes,
  finishById,
  getKitchenModel,
  kitchenModifications,
  modificationLabels,
  nominalDimensionCopy,
  preferredContactMethods,
  type CabinetFinishId,
  type ContactMethodId,
  type CountertopFinishId,
  type EquipmentId,
  type KitchenModelId,
  type ModificationId,
  type OrientationId,
  cabinetFinishIds,
  countertopFinishIds,
  equipmentIds,
  kitchenModelIds,
  modificationIds,
  orientationIds,
} from "@/content/kitchens";

export const KITCHEN_CONFIG_STORAGE_KEY = "outdoor-haus-kitchen-config";

export type KitchenConfiguration = {
  model: KitchenModelId;
  cabinet: CabinetFinishId;
  countertop: CountertopFinishId;
  equipment: EquipmentId;
  orientation: OrientationId;
  modifications: ModificationId[];
  requirements: string;
};

export const defaultKitchenConfiguration: KitchenConfiguration = {
  model: "essential",
  cabinet: "signature-olive",
  countertop: "limestone",
  equipment: "standard",
  orientation: "standard",
  modifications: [],
  requirements: "",
};

function isListed<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && values.includes(value as T);
}

export function standardKitchenLayout(orientation: OrientationId, modifications: readonly ModificationId[]) {
  const requests = new Set(modifications);
  if (orientation === "mirrored") requests.add("mirroredLayout");
  return { orientation: "standard" as const, modifications: [...requests] };
}

export function parseKitchenConfiguration(input: unknown): KitchenConfiguration | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const value = input as Record<string, unknown>;
  if (!isListed(kitchenModelIds, value.model)) return null;
  if (!isListed(cabinetFinishIds, value.cabinet)) return null;
  if (!isListed(countertopFinishIds, value.countertop)) return null;
  if (!isListed(equipmentIds, value.equipment)) return null;
  if (!isListed(orientationIds, value.orientation)) return null;
  if (!Array.isArray(value.modifications) || value.modifications.length > modificationIds.length) return null;
  if (!value.modifications.every((item) => isListed(modificationIds, item))) return null;
  if (typeof value.requirements !== "string" || value.requirements.length > 2000) return null;
  return {
    model: value.model,
    cabinet: value.cabinet,
    countertop: value.countertop,
    equipment: value.equipment,
    ...standardKitchenLayout(value.orientation, value.modifications),
    requirements: value.requirements,
  };
}

export type SummaryLine = { label: string; value: string };

export function summarizeKitchen(config: KitchenConfiguration): SummaryLine[] {
  const model = getKitchenModel(config.model);
  const cabinet = finishById(cabinetFinishes, config.cabinet);
  const countertop = finishById(countertopFinishes, config.countertop);
  const equipment = finishById(barbecueEquipment, config.equipment);
  const dimensions = model ? nominalDimensionCopy(model).primary : "Nominal dimensions to be confirmed";
  const requested = modificationLabels(standardKitchenLayout(config.orientation, config.modifications).modifications);

  return [
    { label: "Model", value: model ? `${model.name} (${model.code})` : config.model },
    { label: "Nominal dimensions", value: dimensions },
    { label: "Cabinet finish", value: cabinet?.name ?? config.cabinet },
    { label: "Countertop finish", value: countertop?.name ?? config.countertop },
    { label: "BBQ equipment", value: equipment?.name ?? config.equipment },
    { label: "Requested modifications", value: requested.length > 0 ? requested.join(", ") : "None requested" },
    {
      label: "Additional requirements",
      value: config.requirements.trim() || "None stated",
    },
  ];
}

export function contactMethodLabel(id: ContactMethodId) {
  return preferredContactMethods.find((item) => item.id === id)?.label ?? id;
}

export function kitchenWhatsAppHref(lines: readonly SummaryLine[]) {
  const body = [
    "Hello Outdoor Haus, I would like a quotation for an outdoor kitchen.",
    "",
    ...lines.map((line) => `${line.label}: ${line.value}`),
  ].join("\n");
  const clipped = body.length > 1400 ? `${body.slice(0, 1400)}…` : body;
  const digits = contact.whatsappNumber.replace(/\D/g, "");
  const href = whatsAppHrefFor(digits);
  if (!href) return null;
  const url = new URL(href);
  url.searchParams.set("text", clipped);
  return url.toString();
}

export function modificationCatalog() {
  return kitchenModifications;
}


export function readKitchenLink(query: Record<string, string | string[] | undefined>): Partial<KitchenConfiguration> {
  const modifications = typeof query.modifications === "string" && query.modifications ? query.modifications.split(",") : [];
  return {
    ...(isListed(kitchenModelIds, query.model) ? { model: query.model } : {}),
    ...(isListed(cabinetFinishIds, query.cabinet) ? { cabinet: query.cabinet } : {}),
    ...(isListed(countertopFinishIds, query.countertop) ? { countertop: query.countertop } : {}),
    ...(isListed(equipmentIds, query.equipment) ? { equipment: query.equipment } : {}),
    ...(isListed(orientationIds, query.orientation) ? { orientation: query.orientation } : {}),
    ...(query.modifications === "" || (modifications.length > 0 && modifications.length <= modificationIds.length &&
      modifications.every((id) => isListed(modificationIds, id))) ? { modifications: [...new Set(modifications)] as ModificationId[] } : {}),
  };
}

export function kitchenSharePath(config: KitchenConfiguration) {
  const { model, cabinet, countertop, equipment } = config;
  const { orientation, modifications } = standardKitchenLayout(config.orientation, config.modifications);
  const query = new URLSearchParams({ model, cabinet, countertop, equipment, orientation, modifications: modifications.join(",") });
  return `/outdoor-kitchens/configure?${query}`;
}
