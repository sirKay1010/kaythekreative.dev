import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

// /old is left out on purpose: it is only for someone who types it
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/engineer", "/kreative"].map((path) => ({ url: `${site}${path}` }));
}
