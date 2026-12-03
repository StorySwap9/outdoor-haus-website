import { describe, expect, it } from "vitest";
import { allowAnalyticsCommand } from "@/lib/analytics";
import { catalog, dimensions } from "./catalog";
import { configurationRows, configurationSchema, defaultConfiguration, quoteSchema } from "./configuration";
import { findImage } from "./images";

describe("kitchen collection", () => {
  it("uses the catalog dimensions in the configuration summary", () => {
    expect(configurationRows(defaultConfiguration("entertainer"))[1][1]).toBe(dimensions(catalog.entertainer));
    expect(dimensions(catalog.entertainer)).toContain("4,200 × 3,000 mm");
  });

  it("rejects accessories unavailable on the chosen model", () => {
    expect(configurationSchema.safeParse({ ...defaultConfiguration(), accessories: ["Pizza oven"] }).success).toBe(false);
    expect(configurationSchema.safeParse({ ...defaultConfiguration("signature"), accessories: ["Pizza oven"] }).success).toBe(true);
  });

  it("requires project dimensions and valid contact details", () => {
    const quote = { requestId: "b017f66e-750e-4c24-aa44-f736b95ce41e", name: "Test Customer",
      phone: "+971 50 123 4567", email: "customer@example.com", location: "Test Community",
      space: "4 m × 5 m", preferredContact: "Email", configuration: defaultConfiguration() };
    expect(quoteSchema.safeParse(quote).success).toBe(true);
    expect(quoteSchema.safeParse({ ...quote, space: "" }).success).toBe(false);
    expect(quoteSchema.safeParse({ ...quote, phone: "invalid" }).success).toBe(false);
  });

  it("prefers exact assets and describes reference differences without changing the model or view", () => {
    const asset = { src: "/test.webp", alt: "Example", width: 500, height: 300 };
    const manifest = { "essential/olive/limestone/standard/standard/perspective": asset };
    expect(findImage(defaultConfiguration(), "perspective", manifest)?.differences).toEqual([]);
    expect(findImage({ ...defaultConfiguration(), orientation: "mirrored", countertop: "dark" }, "perspective", manifest)?.differences)
      .toEqual(["countertop finish", "orientation"]);
    expect(findImage(defaultConfiguration("entertainer"), "perspective", manifest)).toBeUndefined();
    expect(findImage(defaultConfiguration(), "plan", manifest)).toBeUndefined();
  });

  it("removes contact details and uploads from kitchen analytics commands", () => {
    const safe = allowAnalyticsCommand(["event", "submit_kitchen_enquiry", {
      page_path: "/outdoor-kitchens/configure", email: "customer@example.com", photos: ["/site.jpg"],
      page_location: "https://outdoorhaus.ae/outdoor-kitchens/configure?email=customer@example.com",
    }]);
    expect(safe).toEqual(["event", "submit_kitchen_enquiry", { page_path: "/outdoor-kitchens/configure",
      page_location: "https://outdoorhaus.ae/outdoor-kitchens/configure" }]);
  });
});
