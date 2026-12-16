import { describe, expect, it } from "vitest";
import { isPublishableCaseStudy, publishedCaseStudies, visibleCaseStudies, type CaseStudy } from "@/content/case-studies";

const ready: CaseStudy = {
  slug: "palm-terrace",
  title: "A shaded terrace",
  summary: "A completed outdoor room with shade, paving, and a place to cook.",
  scope: "The work covered the pergola, the paving falls, and the built-in cooking run.",
  services: ["Pergola & Shading"],
  community: "",
  images: [{ src: "/images/projects/kitchen-pergola.jpg", alt: "The finished terrace, seen from the garden." }],
  approved: true,
};

describe("case studies", () => {
  it("publishes nothing until a study is approved", () => {
    expect(publishedCaseStudies).toEqual([]);
    expect(visibleCaseStudies([{ ...ready, approved: false }])).toEqual([]);
  });

  it("accepts only a complete approved study", () => {
    expect(isPublishableCaseStudy(ready)).toBe(true);
    expect(isPublishableCaseStudy({ ...ready, images: [] })).toBe(false);
    expect(isPublishableCaseStudy({ ...ready, images: [{ src: "../secret.jpg", alt: "Hidden file" }] })).toBe(false);
    expect(visibleCaseStudies([ready])).toEqual([ready]);
  });
});
