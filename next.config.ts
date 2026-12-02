import type { NextConfig } from "next";
import createMDX from "@next/mdx";

import { createLearnRegistry } from "./src/lib/learn/articles";

// Validate editorial content before Next.js can compile any imported MDX.
// The npm prebuild/predev scripts generate the published-only registry first.
createLearnRegistry({ checkGeneratedRegistry: true });

const noindex =
  process.env.SITE_INDEXABLE !== "true" ||
  process.env.VERCEL_ENV !== "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...securityHeaders,
          ...(noindex
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
        ],
      },
    ];
  },
};

const withMDX = createMDX({
  options: {
    // Turbopack requires serializable plugin names rather than imported functions.
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: [],
  },
});

export default withMDX(nextConfig);
