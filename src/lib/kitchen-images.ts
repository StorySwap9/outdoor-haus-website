import fs from "node:fs";
import path from "node:path";
import manifest from "@/content/kitchen-render-manifest.json";
import {
  barbecueEquipment,
  type EquipmentId,
  type KitchenModelId,
  type CountertopFinishId,
  cabinetFinishes,
  countertopFinishes,
  kitchenModelIds,
  orientationIds,
} from "@/content/kitchens";
import { kitchenViews, type KitchenPhotograph } from "@/lib/kitchen-visual";

const extensionType = {
  jpg: true,
  jpeg: true,
  png: true,
  webp: true,
} as const;

const manifestModels = { "OH-K01": "essential", "OH-K02": "signature", "OH-K03": "entertainer" } as const;
const manifestCabinets = { olive: "signature-olive", sand: "desert-sand", charcoal: "charcoal" } as const;

function listMaterialPerspectives(publicRoot: string): KitchenPhotograph[] {
  return manifest.flatMap(({ model, cabinet, countertop, file, status }) => {
    if (!Object.hasOwn(manifestModels, model) || !Object.hasOwn(manifestCabinets, cabinet)) return [];
    const modelId = manifestModels[model as keyof typeof manifestModels];
    const cabinetId = manifestCabinets[cabinet as keyof typeof manifestCabinets];
    const countertopId = countertopFinishes.find(({ id }) => id === countertop)?.id;
    if (!countertopId || file !== `${model}-${modelId}-${cabinet}-${countertopId}.webp`) return [];
    if (!fs.existsSync(/*turbopackIgnore: true*/ path.join(publicRoot, "cabinet-finishes", file))) return [];

    return [{
      model: modelId, cabinet: cabinetId, countertop: countertopId,
      equipment: "standard", orientation: "standard", view: "perspective",
      src: `/kitchens/cabinet-finishes/${file}`, reviewRequired: status === "review-required",
    }];
  });
}

/**
 * Approved photographs live at:
 * public/kitchens/{model}/{cabinet}/{countertop}/{equipment}/{orientation}/{view}.jpg
 * A file is used only when every folder matches a catalog id. No other image is treated as a product photograph.
 */
export function listKitchenPhotographs(publicRoot = path.join(process.cwd(), "public", "kitchens")): KitchenPhotograph[] {
  if (!fs.existsSync(/*turbopackIgnore: true*/ publicRoot)) return [];
  const photographs: KitchenPhotograph[] = listMaterialPerspectives(publicRoot);

  const walk = (directory: string) => {
    for (const entry of fs.readdirSync(/*turbopackIgnore: true*/ directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      const relative = path.relative(publicRoot, fullPath).split(path.sep);
      if (relative.length !== 6) continue;
      const [model, cabinet, countertop, equipment, orientation, file] = relative;
      const extension = file.slice(file.lastIndexOf(".") + 1).toLowerCase();
      const view = file.slice(0, file.lastIndexOf("."));
      if (!(extension in extensionType)) continue;
      if (!kitchenModelIds.includes(model as (typeof kitchenModelIds)[number])) continue;
      if (!cabinetFinishes.some((item) => item.id === cabinet)) continue;
      if (!countertopFinishes.some((item) => item.id === countertop)) continue;
      if (!barbecueEquipment.some((item) => item.id === equipment)) continue;
      if (!orientationIds.includes(orientation as (typeof orientationIds)[number])) continue;
      if (!kitchenViews.includes(view as (typeof kitchenViews)[number])) continue;
      photographs.push({
        model: model as KitchenPhotograph["model"],
        cabinet: cabinet as KitchenPhotograph["cabinet"],
        countertop: countertop as KitchenPhotograph["countertop"],
        equipment: equipment as KitchenPhotograph["equipment"],
        orientation: orientation as KitchenPhotograph["orientation"],
        view: view as KitchenPhotograph["view"],
        src: `/kitchens/${relative.join("/")}`,
      });
    }
  };

  walk(publicRoot);
  return photographs;
}


// Add approved manufacturer thumbnails as bbq-{equipmentId}.webp in this directory.
export function approvedApplianceThumbnail(equipment: EquipmentId) {
  const src = `/kitchens/appliances/bbq-${equipment}.webp`;
  const file = path.join(process.cwd(), "public", src.slice(1));
  return fs.existsSync(/*turbopackIgnore: true*/ file) ? src : null;
}


export function approvedCountertopTexture(finish: CountertopFinishId) {
  const src = `/kitchens/materials/${finish}.webp`;
  return fs.existsSync(/*turbopackIgnore: true*/ path.join(process.cwd(), "public", src.slice(1))) ? src : null;
}

export function kitchenSocialImage(model: KitchenModelId) {
  const photo = listMaterialPerspectives(path.join(process.cwd(), "public", "kitchens"))
    .find((item) => item.model === model && item.cabinet === "signature-olive" && item.countertop === "limestone");
  return photo?.src;
}
