import type { MetadataRoute } from "next";
import { dark } from "@/lib/brand";

// The icon on a phone's home screen, from the logo kit's icon (graphite and ember, the two-colour logo)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "kaythekreative",
    short_name: "kaythekreative",
    description: "I'm Kay. I build things that work and frame things that matter.",
    start_url: "/",
    display: "browser",
    background_color: dark.graphite,
    theme_color: dark.graphite,
    icons: [
      { src: "/brand/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
