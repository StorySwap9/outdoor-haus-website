import { describe, expect, it } from "vitest";
import { adminReturnPath } from "@/lib/admin-return-path";

const enquiry = "/admin/enquiries/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const preview = "/admin/journal/preview/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("admin return path", () => {
  it("allows the three admin sections and their records", () => {
    expect(adminReturnPath("/admin/journal")).toBe("/admin/journal");
    expect(adminReturnPath("/admin/enquiries")).toBe("/admin/enquiries");
    expect(adminReturnPath("/admin/consultations")).toBe("/admin/consultations");
    expect(adminReturnPath(enquiry)).toBe(enquiry);
    expect(adminReturnPath(preview)).toBe(preview);
    expect(adminReturnPath("/admin/enquiries?next=https://evil.example")).toBe("/admin/enquiries");
  });

  it("sends every off-site or unexpected target back to the journal", () => {
    for (const value of [
      undefined,
      "",
      "https://evil.example/admin/enquiries",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "/contact",
      "/admin/enquiries/../../contact",
      "/admin/journal/preview/not-an-id",
      "/%2F%2Fevil.example",
      "/admin/enquiries/not-a-uuid",
      " /admin/enquiries",
    ]) {
      expect(adminReturnPath(value)).toBe("/admin/journal");
    }
  });
});
