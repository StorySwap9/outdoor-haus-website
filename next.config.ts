import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  outputFileTracingIncludes: {
    "/api/kitchen-enquiry": ["./migrations/*.sql"],
    "/api/internal/kitchen-notifications": ["./migrations/*.sql"],
    "/api/admin/enquiries/**/*": ["./migrations/*.sql"],
    "/admin/enquiries{,/**/*}": ["./migrations/*.sql"],
  },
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
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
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
