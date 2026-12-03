import { describe, expect, it } from "vitest";
import { resolveKitchenVisual, type KitchenPhotograph } from "@/lib/kitchen-visual";

const selection = {
  model: "essential" as const,
  cabinet: "signature-olive" as const,
  countertop: "limestone" as const,
  equipment: "reserve" as const,
  orientation: "mirrored" as const,
};

describe("kitchen image manifest", () => {
  it("uses a schematic when no approved photograph exists", () => {
    const visual = resolveKitchenVisual(selection, "perspective", []);
    expect(visual.kind).toBe("schematic");
    expect(visual.exact).toBe(false);
    expect(visual.notice).toMatch(/not a photograph of the stone/i);
    expect(visual.notice).toMatch(/not drawn as a different appliance/i);
  });

  it("does not mirror a photograph or claim a different barbecue series is shown", () => {
    const standard: KitchenPhotograph = {
      ...selection,
      orientation: "standard",
      equipment: "standard",
      view: "elevation",
      src: "/kitchens/essential/signature-olive/limestone/standard/standard/elevation.jpg",
    };
    const differentSeries: KitchenPhotograph = {
      ...selection,
      equipment: "standard",
      view: "elevation",
      src: "/kitchens/essential/signature-olive/limestone/standard/mirrored/elevation.jpg",
    };

    expect(resolveKitchenVisual(selection, "elevation", [standard]).kind).toBe("schematic");
    const illustrative = resolveKitchenVisual(selection, "elevation", [differentSeries]);
    expect(illustrative.kind).toBe("photograph");
    if (illustrative.kind === "photograph") {
      expect(illustrative.exact).toBe(false);
      expect(illustrative.notice).toMatch(/Napoleon 500 Series/i);
    }
  });

  it("marks a complete match as the approved photograph", () => {
    const exact: KitchenPhotograph = {
      ...selection,
      view: "plan",
      src: "/kitchens/essential/signature-olive/limestone/reserve/mirrored/plan.jpg",
    };
    const visual = resolveKitchenVisual(selection, "plan", [exact]);
    expect(visual).toMatchObject({ kind: "photograph", exact: true, src: exact.src });
  });
});
