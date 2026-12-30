"use client";

import { Analytics } from "@vercel/analytics/next";

/*
 * Counts visits, with Vercel's own counter (Kay's yes, 30 December 2026): no cookies, and it comes from this site's
 * own address, so the security policy needs nothing for it. Only on the live site (layout.tsx), and never the
 * studio or the old site. The privacy note says what it counts. It has to be turned on in Vercel, under Analytics.
 */
export default function Visits() {
  return <Analytics beforeSend={(e) => (/^\/(studio|old)(\/|$)/.test(new URL(e.url).pathname) ? null : e)} />;
}
