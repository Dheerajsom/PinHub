import type { NextConfig } from "next";
import { vendorDomains, vendorFaviconUrl } from "./src/lib/vendor-domains";

const isDevelopment = process.env.NODE_ENV === "development";

// Everything a page loads comes from its own origin: vendor marks go through
// the image optimizer, and Vercel serves Analytics from the site itself. Only
// development needs more, for Analytics' debug script and hot reloading.
//
// script-src keeps 'unsafe-inline' on purpose. Next.js writes each page's data
// into inline scripts that differ per page and per build. A nonce would make
// every page render per request instead of coming from the CDN, and hashes
// would need a header of about 266 KB. Adding any nonce or hash here also
// makes browsers ignore 'unsafe-inline', which breaks every page. Measured in
// docs/security-audit-2027-01-02.md.
const contentSecurityPolicy = [
  "default-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "img-src 'self' data:",
  "font-src 'self'",
  "manifest-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
  // Inline scripts are needed; inline handlers such as onerror="" are not.
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self'${isDevelopment ? " https://va.vercel-scripts.com ws: wss:" : ""}`,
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
    // Only the marks the site draws. An open pattern let anyone have any
    // site's favicon, or any file here, resized at the project's expense.
    localPatterns: [],
    remotePatterns: Object.values(vendorDomains).map((domain) => new URL(vendorFaviconUrl(domain))),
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
