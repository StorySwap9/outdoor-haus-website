import type { NextConfig } from "next";

const adminDocumentHeaders = (referrerPolicy: "no-referrer" | "strict-origin") => [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Referrer-Policy", value: referrerPolicy },
  { key: "Cache-Control", value: "private, no-store" },
];

// Native form posts inherit the document policy. These pages post to
// same-origin admin routes, so they need an origin instead of `no-referrer`.
const adminFormPageSources = [
  "/admin/enquiries",
  "/admin/consultations",
  "/admin/enquiries/:id",
  "/admin/consultations/:id",
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  experimental: {
    globalNotFound: true,
    serverActions: { bodySizeLimit: "3mb" },
  },
  partialPrefetching: true,
  async headers() {
    return [
      ...(process.env.VERCEL_ENV === "preview" ? [{
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      }] : []),
      {
        source: "/admin/:path*",
        headers: adminDocumentHeaders("no-referrer"),
      },
      {
        source: "/api/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      ...adminFormPageSources.map((source) => ({
        source,
        headers: adminDocumentHeaders("strict-origin"),
      })),
    ];
  },
  images: {
    qualities: [75, 100],
    deviceSizes: [640, 750, 828, 1080, 1200, 1536],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
