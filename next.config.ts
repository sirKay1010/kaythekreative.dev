import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site before this one, kept as it was: built files in public/old (see CLAUDE.md). Nothing
  // links to it and search engines are told to leave it out; it is there for whoever types /old.
  rewrites: async () => [{ source: "/old", destination: "/old/index.html" }],
  headers: async () => [{ source: "/old/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
};

export default nextConfig;
