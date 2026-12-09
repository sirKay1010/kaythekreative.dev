import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

// Left out on purpose: /old, only for someone who types it, and the kreative pages behind /kreative's red light
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/engineer", "/kreative"].map((path) => ({ url: `${site}${path}` }));
}
