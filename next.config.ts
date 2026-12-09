import type { NextConfig } from "next";

/*
 * What the browser may load and do on this site. Everything comes from the site itself, except
 * the contact form, which posts to Formspree. Add an address here before using a new service, or
 * the browser will block it. Scripts allow inline because Next puts each page's data in inline
 * scripts; the stricter way (a nonce) would stop the pages being static, and so quick.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://formspree.io",
  "form-action 'self' https://formspree.io",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ");

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // motion sensors are left on: the landing turns with the phone
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
];

const cache = (value: string) => [{ key: "Cache-Control", value }];
const week = cache("public, max-age=604800, stale-while-revalidate=2592000");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The site before this one, kept as it was: built files in public/old (see CLAUDE.md). Nothing
  // links to it and search engines are told to leave it out; it is there for whoever types /old.
  rewrites: async () => [{ source: "/old", destination: "/old/index.html" }],
  headers: async () => [
    { source: "/:path*", headers: security },
    // not on PDFs, where it can stop the browser's own viewer, and not in dev, which needs eval
    ...(process.env.NODE_ENV === "production" ? [{ source: "/((?!.*\\.pdf$).*)", headers: [{ key: "Content-Security-Policy", value: csp }] }] : []),
    { source: "/old/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    // the kreative side being built, behind /kreative's red REC light (see CLAUDE.md): /kreative itself stays public
    { source: "/kreative/:path+", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    // Files in public are checked again on every visit unless told otherwise. A changed file
    // here needs a new name to show up at once.
    { source: "/kay/:path*", headers: week },
    { source: "/work/:path*", headers: week },
    { source: "/old/_next/static/:path*", headers: cache("public, max-age=31536000, immutable") },
  ],
};

export default nextConfig;
