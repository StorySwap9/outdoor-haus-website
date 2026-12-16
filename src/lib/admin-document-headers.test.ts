import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";

afterEach(() => {
  vi.unstubAllEnvs();
});

type HeaderRule = {
  source: string;
  headers: { key: string; value: string }[];
};

function referrerPolicy(rules: HeaderRule[], source: string) {
  const matches = rules.filter((rule) => rule.source === source);
  const header = matches.at(-1)?.headers.find((item) => item.key === "Referrer-Policy");
  return header?.value;
}

describe("admin document referrer policy", () => {
  it("uses strict-origin only on the admin pages that submit native forms", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    const rules = (await nextConfig.headers()) as HeaderRule[];
    const formPages = [
      "/admin/enquiries",
      "/admin/consultations",
      "/admin/enquiries/:id",
      "/admin/consultations/:id",
    ];

    expect(rules.map((rule) => rule.source)).toEqual(["/admin/:path*", "/api/admin/:path*", ...formPages]);
    expect(referrerPolicy(rules, "/admin/:path*")).toBe("no-referrer");
    expect(rules.find((rule) => rule.source === "/api/admin/:path*")?.headers).toEqual([
      { key: "Cache-Control", value: "private, no-store" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ]);
    for (const source of formPages) {
      expect(referrerPolicy(rules, source)).toBe("strict-origin");
      const rule = rules.find((item) => item.source === source);
      expect(rule?.headers).toEqual(expect.arrayContaining([
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "private, no-store" },
      ]));
    }
    expect(rules.some((rule) => rule.source.includes("journal"))).toBe(false);
    expect(rules.some((rule) => rule.headers.some((header) => (
      header.key === "Referrer-Policy" && header.value !== "no-referrer" && header.value !== "strict-origin"
    )))).toBe(false);
  });

  it("does not let the preview robots header replace the admin referrer policy", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const rules = (await nextConfig.headers()) as HeaderRule[];
    expect(rules[0]).toEqual({
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    });
    expect(rules.at(-1)?.source).toBe("/admin/consultations/:id");
    expect(rules.at(-1)?.headers).toEqual(expect.arrayContaining([
      { key: "Referrer-Policy", value: "strict-origin" },
    ]));
  });
});
