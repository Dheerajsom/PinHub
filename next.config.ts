import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

// Next's runtime requires inline scripts and styles, while Analytics loads a
// debug script during development. Keep those allowances explicit and limit
// all other browser resource types to the application and its known providers.
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data: https://www.google.com",
  "font-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com${
    isDevelopment ? " ws: wss:" : ""
  }`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  // Only the Docker image runs the standalone server; CI and local production
  // runs use `next start`, which does not support that output.
  output: process.env.NEXT_OUTPUT_STANDALONE === "1" ? "standalone" : undefined,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.google.com",
        pathname: "/s2/favicons",
      },
    ],
    minimumCacheTTL: 60 * 60 * 24,
  },
  // The standalone pinout page merged into the board page. Query strings pass
  // through a redirect, so `?pin=` and `?role=` in old shared links still
  // select the pin and seed the filter on /boards/[id].
  async redirects() {
    return [
      { source: "/pinout/:id", destination: "/boards/:id", permanent: true },
      {
        source: "/pinout/:id/opengraph-image",
        destination: "/boards/:id/opengraph-image",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
