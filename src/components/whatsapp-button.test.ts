import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WhatsAppButton } from "@/components/whatsapp-button";

describe("WhatsApp button landmark", () => {
  it("keeps the floating control fixed and inside a named landmark", () => {
    const html = renderToStaticMarkup(createElement(WhatsAppButton));

    expect(html.startsWith('<aside aria-label="WhatsApp" class="absolute size-0 overflow-visible">')).toBe(true);
    expect(html).toContain('aria-label="Chat with Outdoor Haus on WhatsApp"');
    expect(html).toContain("fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 h-14 w-14 md:right-6");
  });

  it("leaves the docked header control in the header", () => {
    const html = renderToStaticMarkup(createElement(WhatsAppButton, { docked: true }));

    expect(html.startsWith("<a ")).toBe(true);
    expect(html).not.toContain("<aside");
    expect(html).toContain("h-11 w-11 lg:hidden");
  });
});
