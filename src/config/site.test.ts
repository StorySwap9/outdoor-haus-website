import { describe, expect, it } from "vitest";
import { whatsAppHrefFor } from "@/config/site";

describe("whatsAppHrefFor", () => {
  it("builds an encoded wa.me link for a valid business number", () => {
    const href = whatsAppHrefFor("+971 50 000 0000");
    expect(href).toBe(
      `https://wa.me/971500000000?text=${encodeURIComponent("Hello Outdoor Haus, I'd like to discuss an outdoor design and build project.")}`,
    );
  });

  it("returns null when the number is missing or not a plausible phone number", () => {
    expect(whatsAppHrefFor("")).toBeNull();
    expect(whatsAppHrefFor("123")).toBeNull();
    expect(whatsAppHrefFor("1".repeat(16))).toBeNull();
  });
});
