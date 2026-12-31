import type { NextConfig } from "next";

/*
 * What the browser may load and do on this site. Everything comes from the site itself, except
 * the contact form, which posts to Formspree, and Kay's work: photos from his own media address
 * and videos from Mux (blob: is the player handing them to the page). Cloudflare counts the visits
 * (Visits.tsx): its script comes in and its counts go out, except in the studio. Add an address here before
 * using a new service, or the browser will block it. Scripts allow inline because Next puts each
 * page's data in inline scripts; the stricter way (a nonce) would stop the pages being static,
 * and so quick.
 */
const media = process.env.NEXT_PUBLIC_MEDIA_URL ?? "";
const policy = ({ script = "", connect = "", img = "" }) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${script}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: ${media} https://image.mux.com ${img}`.trim(),
  "media-src 'self' blob: https://*.mux.com",
  "worker-src 'self' blob:",
  "font-src 'self'",
  `connect-src 'self' https://formspree.io https://*.mux.com ${connect}`.trim(),
  "form-action 'self' https://formspree.io",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join("; ").replace(/ +/g, " ");
const csp = policy({ script: "https://static.cloudflareinsights.com/beacon.min.js", connect: "https://cloudflareinsights.com" });
// the studio also sends files straight to the stores, and shows them before they have gone
const studioCsp = policy({ connect: "https://*.r2.cloudflarestorage.com https://storage.googleapis.com", img: "blob:" });

const security = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // motion sensors are left on: the landing turns with the phone
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const cache = (value: string) => [{ key: "Cache-Control", value }];
const week = cache("public, max-age=604800, stale-while-revalidate=2592000");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  rewrites: async () => ({
    // The two views: someone who has picked the simple view gets its pages (src/app/simple) at the same addresses
    beforeFiles: ["/", "/engineer", "/kreative", "/kreative/:work"].map((source) => ({
      source,
      has: [{ type: "cookie" as const, key: "view", value: "simple" }],
      destination: source === "/" ? "/simple" : `/simple${source}`,
    })),
    // The site before this one, kept as it was: built files in public/old (see CLAUDE.md). Nothing
    // links to it and search engines are told to leave it out; it is there for whoever types /old.
    afterFiles: [{ source: "/old", destination: "/old/index.html" }],
    fallback: [],
  }),
  // where the kreative side was built, behind the red light on "Kreativity in progress", for Kay's own bookmarks
  redirects: async () => [
    { source: "/kreative/final", destination: "/kreative", permanent: true },
    { source: "/kreative/final/:work", destination: "/kreative/:work", permanent: true },
    // the simple pages have no address of their own
    { source: "/simple/:path*", destination: "/:path*", permanent: false },
  ],
  headers: async () => [
    { source: "/:path*", headers: security },
    // not on PDFs, where it can stop the browser's own viewer, and not in dev, which needs eval
    ...(process.env.NODE_ENV === "production" ? [{ source: "/((?!.*\\.pdf$).*)", headers: [{ key: "Content-Security-Policy", value: csp }] }] : []),
    ...(process.env.NODE_ENV === "production" ? [{ source: "/studio/:path*", headers: [{ key: "Content-Security-Policy", value: studioCsp }] }] : []),
    { source: "/studio/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, ...cache("no-store")] },
    { source: "/old/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    // Files in public are checked again on every visit unless told otherwise. A changed file
    // here needs a new name to show up at once.
    { source: "/kay/:path*", headers: week },
    { source: "/work/:path*", headers: week },
    { source: "/brand/:path*", headers: week },
    { source: "/old/_next/static/:path*", headers: cache("public, max-age=31536000, immutable") },
  ],
};

export default nextConfig;
