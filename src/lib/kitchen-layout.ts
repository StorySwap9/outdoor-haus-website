import { getKitchenModel, type KitchenModel, type ModuleBase, type ModuleRole, type OrientationId } from "@/content/kitchens";

export type PlacedModule = {
  id: string;
  label: string;
  role: ModuleRole;
  base: ModuleBase;
  x: number;
  y: number;
  w: number;
  d: number;
  counterHeight: number;
};

export type KitchenPlacement = {
  modules: PlacedModule[];
  width: number;
  depth: number;
  counterHeight: number;
};

export function placeKitchen(model: KitchenModel, orientation: OrientationId): KitchenPlacement {
  const placed: PlacedModule[] = [];
  let cursorX = 0;
  let cursorY = 0;
  let returnX = 0;

  for (const part of model.modules) {
    const counterHeight = part.counterHeight ?? model.counterHeight;
    if (part.axis === "x") {
      placed.push({
        id: part.id,
        label: part.label,
        role: part.role,
        base: part.base,
        x: cursorX,
        y: 0,
        w: part.span,
        d: model.cabinetDepth,
        counterHeight,
      });
      cursorX += part.span;
      returnX = cursorX - model.cabinetDepth;
      continue;
    }

    if (cursorY === 0) cursorY = model.cabinetDepth;
    placed.push({
      id: part.id,
      label: part.label,
      role: part.role,
      base: part.base,
      x: returnX,
      y: cursorY,
      w: model.cabinetDepth,
      d: part.span,
      counterHeight,
    });
    cursorY += part.span;
  }

  const width = Math.max(model.footprint.length, ...placed.map((item) => item.x + item.w));
  const depth = Math.max(model.footprint.depth, ...placed.map((item) => item.y + item.d));
  const modules =
    orientation === "mirrored"
      ? placed.map((item) => ({ ...item, x: width - item.x - item.w }))
      : placed;

  return { modules, width, depth, counterHeight: model.counterHeight };
}

export function placeKitchenById(modelId: string, orientation: OrientationId) {
  const model = getKitchenModel(modelId);
  if (!model) return null;
  return placeKitchen(model, orientation);
}
