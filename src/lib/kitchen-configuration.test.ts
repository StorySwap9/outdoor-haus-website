import { describe, expect, it } from "vitest";
import { kitchenSharePath, kitchenWhatsAppHref, parseKitchenConfiguration, readKitchenLink, summarizeKitchen } from "@/lib/kitchen-configuration";

const configuration = {
  model: "signature" as const,
  cabinet: "charcoal" as const,
  countertop: "dark-stone" as const,
  equipment: "professional" as const,
  orientation: "standard" as const,
  modifications: ["customDimensions" as const],
  requirements: "Keep the kamado at the right-hand end.",
};

describe("kitchen configuration", () => {
  it("summarises the selection without contact details", () => {
    const lines = summarizeKitchen(configuration);
    const text = lines.map((line) => `${line.label}: ${line.value}`).join("\n");
    expect(text).toContain("The Signature (OH–K02)");
    expect(text).toContain("3,600 × 750 × 920 mm");
    expect(text).toContain("Charcoal");
    expect(text).toContain("Dark Stone");
    expect(text).toContain("Napoleon 700 Series 32-inch Stainless Steel");
    expect(text).toContain("Custom dimensions");
    expect(text).not.toMatch(/@|971/);
    const href = kitchenWhatsAppHref(lines);
    expect(href).toContain("wa.me/971585758644");
    expect(decodeURIComponent(href.replaceAll("+", " "))).toContain("The Signature");
    expect(href).not.toMatch(/amina@|%40/);
  });

  it("shares only catalog selections and ignores invalid and private query fields", () => {
    const url = new URL(kitchenSharePath(configuration), "https://outdoorhaus.ae");
    const parsed = readKitchenLink(Object.fromEntries(url.searchParams));
    expect(parsed).toEqual({
      model: configuration.model, cabinet: configuration.cabinet, countertop: configuration.countertop,
      equipment: configuration.equipment, orientation: configuration.orientation, modifications: configuration.modifications,
    });
    expect(url.href).not.toContain("kamado");
    expect(readKitchenLink({ model: "invalid", requirements: "private", cabinet: ["charcoal"], modifications: "unknown" })).toEqual({});
    expect(readKitchenLink({ modifications: "" })).toEqual({ modifications: [] });
  });

  it("keeps a legacy mirrored request while restoring the standard preview and sharing the request", () => {
    const legacy = { ...configuration, orientation: "mirrored" as const };
    const restored = parseKitchenConfiguration(legacy);
    expect(restored).toMatchObject({ orientation: "standard", modifications: ["customDimensions", "mirroredLayout"] });
    expect(summarizeKitchen(legacy)).toContainEqual({
      label: "Requested modifications", value: "Custom dimensions, Request a mirrored layout",
    });
    const share = new URL(kitchenSharePath(legacy), "https://outdoorhaus.ae");
    expect(share.searchParams.get("orientation")).toBe("standard");
    expect(share.searchParams.get("modifications")).toBe("customDimensions,mirroredLayout");
  });

  it("rejects a stored configuration that is not in the catalog", () => {
    expect(parseKitchenConfiguration({ ...configuration, model: "deluxe" })).toBeNull();
    expect(parseKitchenConfiguration(configuration)?.model).toBe("signature");
  });
});
