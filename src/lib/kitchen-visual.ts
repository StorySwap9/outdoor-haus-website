import {
  barbecueEquipment,
  cabinetFinishes,
  countertopFinishes,
  getKitchenModel,
  type CabinetFinishId,
  type CountertopFinishId,
  type EquipmentId,
  type KitchenModelId,
  type OrientationId,
} from "@/content/kitchens";

export const kitchenViews = ["perspective", "elevation", "plan"] as const;
export type KitchenView = (typeof kitchenViews)[number];

export type KitchenPhotograph = {
  model: KitchenModelId;
  cabinet: CabinetFinishId;
  countertop: CountertopFinishId;
  equipment: EquipmentId;
  orientation: OrientationId;
  view: KitchenView;
  src: string;
  reviewRequired?: boolean;
};

export type KitchenSelection = {
  model: KitchenModelId;
  cabinet: CabinetFinishId;
  countertop: CountertopFinishId;
  equipment: EquipmentId;
  orientation: OrientationId;
};

export type KitchenVisual =
  | { kind: "photograph"; src: string; exact: boolean; alt: string; notice: string; standardBBQNote?: string }
  | { kind: "schematic"; exact: false; alt: string; notice: string };

const schematicNotice =
  "Illustrative schematic. Approved photography of this combination is not available. The cabinet color follows the selected finish. The countertop tone is a diagram of the selected effect, not a photograph of the stone. The barbecue position is shown; the selected series is not drawn as a different appliance.";

function nameOf(items: readonly { id: string; name: string }[], id: string) {
  return items.find((item) => item.id === id)?.name ?? id;
}

export function resolveKitchenVisual(
  selection: KitchenSelection,
  view: KitchenView,
  photographs: readonly KitchenPhotograph[] = [],
  separateStandardBBQNote = false,
): KitchenVisual {
  const model = getKitchenModel(selection.model);
  const modelName = model ? `${model.name}, ${model.code}` : selection.model;
  const cabinetName = nameOf(cabinetFinishes, selection.cabinet);
  const countertopName = nameOf(countertopFinishes, selection.countertop);
  const equipmentName = nameOf(barbecueEquipment, selection.equipment);
  const viewLabel = view === "elevation" ? "front elevation" : view === "plan" ? "plan" : "perspective";

  const candidates = photographs.filter(
    (photo) => photo.model === selection.model && photo.view === view && photo.orientation === selection.orientation,
  );
  const ranked = candidates
    .map((photo) => ({
      photo,
      score:
        Number(photo.cabinet === selection.cabinet) * (view === "perspective" ? 3 : 1) +
        Number(photo.countertop === selection.countertop) +
        Number(photo.equipment === selection.equipment),
    }))
    .sort((left, right) => right.score - left.score);
  const best = ranked[0];

  if (!best) {
    return {
      kind: "schematic",
      exact: false,
      alt: `Schematic ${viewLabel} of ${modelName} with ${cabinetName} cabinetry. The drawing shows the nominal layout, not a photograph.`,
      notice: schematicNotice,
    };
  }

  const differences: string[] = [];
  if (best.photo.cabinet !== selection.cabinet) {
    differences.push(`a ${nameOf(cabinetFinishes, best.photo.cabinet)} cabinet finish`);
  }
  if (best.photo.countertop !== selection.countertop) {
    differences.push(`a ${nameOf(countertopFinishes, best.photo.countertop)} countertop`);
  }
  const standardBBQNote = separateStandardBBQNote && best.photo.equipment === "standard" && selection.equipment !== "standard"
    ? "Kitchen shown with standard BBQ. Your selected equipment will be included in your quotation."
    : undefined;
  if (best.photo.equipment !== selection.equipment && !standardBBQNote) {
    differences.push(`${nameOf(barbecueEquipment, best.photo.equipment)}`);
  }

  if (differences.length === 0) {
    return {
      kind: "photograph",
      src: best.photo.src,
      exact: !standardBBQNote,
      standardBBQNote,
      alt: `Reference image of ${modelName} in ${cabinetName}, with a ${countertopName} countertop and ${standardBBQNote ? nameOf(barbecueEquipment, "standard") : equipmentName}, ${selection.orientation} orientation, ${viewLabel}.`,
      notice: best.photo.reviewRequired ? "Reference render for this configuration, pending final review."
        : standardBBQNote ? "Reference render for the selected materials."
          : "Approved reference image for this model, finish, countertop, equipment, and orientation.",
    };
  }

  const notice = `Illustrative reference image. It shows ${differences.join(", ")} rather than the current selection.`;
  return {
    kind: "photograph",
    src: best.photo.src,
    exact: false,
    standardBBQNote,
    alt: `${notice} ${modelName}, ${viewLabel}.`,
    notice,
  };
}
