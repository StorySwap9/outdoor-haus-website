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

  it("prefers the selected cabinet finish in perspective and labels only the other differences", () => {
    const sand: KitchenPhotograph = {
      ...selection, cabinet: "desert-sand", countertop: "limestone", equipment: "standard", view: "perspective",
      orientation: "standard", src: "/kitchens/cabinet-finishes/OH-K01-essential-sand.webp",
    };
    const olive: KitchenPhotograph = {
      ...sand, cabinet: "signature-olive", equipment: "reserve", countertop: "dark-stone",
      src: "/kitchens/essential/signature-olive/dark-stone/reserve/standard/perspective.webp",
    };
    const requested = { ...sand, equipment: "reserve", countertop: "dark-stone" } as const;
    const visual = resolveKitchenVisual(requested, "perspective", [olive, sand]);
    expect(visual).toMatchObject({ kind: "photograph", src: sand.src, exact: false });
    expect(visual.notice).toContain("Limestone Effect");
    expect(visual.notice).toContain("Napoleon 500 Series");
    expect(visual.notice).not.toContain("cabinet finish");

    const fallback = resolveKitchenVisual(requested, "perspective", [olive]);
    expect(fallback.notice).toContain("Signature Olive cabinet finish");
  });

  it("discloses the standard BBQ reference on the configurator without claiming an equipment match", () => {
    const standard: KitchenPhotograph = {
      ...selection, orientation: "standard", equipment: "standard", view: "perspective",
      src: "/kitchens/cabinet-finishes/OH-K01-essential-olive-limestone.webp",
    };
    const chosen = { ...standard, equipment: "reserve" } as const;
    const visual = resolveKitchenVisual(chosen, "perspective", [standard], true);
    expect(visual).toMatchObject({
      kind: "photograph", exact: false,
      standardBBQNote: "Kitchen shown with standard BBQ. Your selected equipment will be included in your quotation.",
    });
    expect(visual.alt).toContain("Napoleon 500 Series");
    expect(visual.notice).not.toContain("Napoleon 500 Series");
    expect(resolveKitchenVisual(standard, "perspective", [standard], true)).not.toHaveProperty("standardBBQNote", expect.any(String));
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
