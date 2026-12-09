import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

// Search engines are welcome on the live site; previews say noindex themselves (layout.tsx)
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site}/sitemap.xml` };
}
