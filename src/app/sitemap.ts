import type { MetadataRoute } from "next";
import { kreativeHome, kreativeWork, site } from "@/lib/content";

// Left out on purpose: /old, only for someone who types it, and the studio
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/engineer", kreativeHome, ...kreativeWork.map((w) => `${kreativeHome}/${w.slug}`), "/privacy"].map((path) => ({ url: `${site}${path}` }));
}
