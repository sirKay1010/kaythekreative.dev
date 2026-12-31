"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/*
 * Counts visits, with Cloudflare Web Analytics (Kay's choice over Vercel's, 31 December 2026: free, and no cookies).
 * Only on the live site, and only once its token is in CLOUDFLARE_ANALYTICS_TOKEN (layout.tsx). Never the studio,
 * and /old is its own files, so it isn't counted either. It follows changes of page by itself. next.config.ts lets
 * its script in and its counts out, and the privacy note says what it counts.
 */
export default function Visits({ token }: { token: string }) {
  if (/^\/studio(\/|$)/.test(usePathname())) return null;
  return <Script id="visits" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token })} />;
}
