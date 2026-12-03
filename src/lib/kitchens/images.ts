import type { Configuration } from "./configuration";

export const views = { perspective: "Perspective", elevation: "Front elevation", plan: "Plan" };
export type View = keyof typeof views;
export type Variant = Pick<Configuration, "model" | "cabinet" | "countertop" | "equipment" | "orientation">;
type ImageKey = `${Variant["model"]}/${Variant["cabinet"]}/${Variant["countertop"]}/${Variant["equipment"]}/${Variant["orientation"]}/${View}`;
export type ApprovedImage = { src: string; alt: string; width: number; height: number };
export const approvedImages: Partial<Record<ImageKey, ApprovedImage>> = {};
export const approvedGallery: Partial<Record<Variant["model"], readonly ApprovedImage[]>> = {};
export const approvedCollectionHero: ApprovedImage | undefined = undefined;

export function findImage(value: Variant, view: View, manifest = approvedImages) {
  const { model, cabinet, countertop, equipment, orientation } = value;
  const exact = manifest[`${model}/${cabinet}/${countertop}/${equipment}/${orientation}/${view}`];
  if (exact) return { asset: exact, differences: [] };
  const references = Object.entries(manifest).flatMap(([key, asset]) => {
    const [assetModel, assetCabinet, assetCountertop, assetEquipment, assetOrientation, assetView] = key.split("/");
    if (assetModel !== model || assetView !== view || !asset) return [];
    const differences = [
      assetCabinet !== cabinet && "cabinet finish",
      assetCountertop !== countertop && "countertop finish",
      assetEquipment !== equipment && "BBQ equipment",
      assetOrientation !== orientation && "orientation",
    ].filter(Boolean);
    return [{ asset, differences }];
  });
  return references.sort((a, b) => a.differences.length - b.differences.length)[0];
}
