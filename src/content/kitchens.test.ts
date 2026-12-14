import { describe, expect, it } from "vitest";
import { constructionFeatures, dimensionNote, kitchenCollection, kitchenModels, nominalDimensionCopy } from "@/content/kitchens";
import { placeKitchen } from "@/lib/kitchen-layout";
import { isKitchenCollectionEnabled } from "@/lib/kitchen-flag";
import { robotsPolicy } from "@/app/robots";
import { sitemapEntries } from "@/app/sitemap";

describe("kitchen catalog", () => {
  it("publishes three models with consistent nominal dimensions and no prices", () => {
    expect(kitchenModels.map((model) => model.code)).toEqual(["OH–K01", "OH–K02", "OH–K03"]);
    expect(kitchenCollection.pricingVisible).toBe(false);
    expect(kitchenCollection.faqs.map((item) => item.question)).toContain("How much does an outdoor kitchen cost?");
    const published = JSON.stringify({ kitchenModels, kitchenCollection, constructionFeatures });
    expect(published).not.toMatch(/\bAED\b|\$\d/);

    for (const model of kitchenModels) {
      const alongX = model.modules.filter((item) => item.axis === "x").reduce((sum, item) => sum + item.span, 0);
      const alongY = model.modules.filter((item) => item.axis === "y").reduce((sum, item) => sum + item.span, 0);
      expect(alongX).toBe(model.footprint.length);
      expect(model.cabinetDepth).toBe(750);
      expect(model.counterHeight).toBe(920);
      if (model.configuration === "Linear") {
        expect(model.footprint.depth).toBe(750);
        expect(alongY).toBe(0);
        expect(nominalDimensionCopy(model).primary).toBe(
          model.id === "essential" ? "2,400 × 750 × 920 mm" : "3,600 × 750 × 920 mm",
        );
      } else {
        expect(alongY + model.cabinetDepth).toBe(model.footprint.depth);
        expect(nominalDimensionCopy(model).primary).toBe("4,200 × 3,000 mm");
      }
      const placed = placeKitchen(model, "mirrored");
      expect(placed.modules.every((item) => item.x >= 0 && item.x + item.w <= placed.width)).toBe(true);
    }
  });

  it("keeps the shared construction wording on every model through the catalog, not a second copy", () => {
    expect(constructionFeatures).toContain("Powder-coated aluminum cabinetry");
    expect(dimensionNote).toMatch(/nominal/i);
  });
});

describe("kitchen collection visibility", () => {
  it("stays unpublished unless the flag is exactly true", () => {
    expect(isKitchenCollectionEnabled({} as NodeJS.ProcessEnv)).toBe(false);
    expect(isKitchenCollectionEnabled({ KITCHEN_COLLECTION_ENABLED: "TRUE" } as NodeJS.ProcessEnv)).toBe(false);
    expect(isKitchenCollectionEnabled({ KITCHEN_COLLECTION_ENABLED: "true" } as NodeJS.ProcessEnv)).toBe(true);
  });

  it("omits collection urls from the sitemap and robots file until the flag is on", () => {
    const hidden = sitemapEntries(false).map((entry) => entry.url).join(" ");
    const visible = sitemapEntries(true).map((entry) => entry.url);
    expect(hidden).not.toContain("https://outdoorhaus.ae/outdoor-kitchens");
    expect(visible).toContain("https://outdoorhaus.ae/outdoor-kitchens/entertainer");
    expect(visible.join(" ")).not.toContain("/admin");
    expect(robotsPolicy(false).rules).toMatchObject({ disallow: ["/api/", "/admin/", "/outdoor-kitchens"] });
    expect(robotsPolicy(true).rules).toMatchObject({ disallow: ["/api/", "/admin/"] });
  });
});
