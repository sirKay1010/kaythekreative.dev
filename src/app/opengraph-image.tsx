import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { dark } from "@/lib/brand";

export const alt = "kaythekreative: The Kreative Engineer, and Kreative with a K";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The kit's both-sides lockup: both names and their lines, with the logo at the intersection.
// Its seam sits on the image's own, graphite on the left and ember on the right.
const VIEW = { x: 218.25, w: 1013.91, h: 120.71, seam: 720.99 }; // from the file's viewBox
const W = 1040;
const H = Math.round((W * VIEW.h) / VIEW.w);
const LEFT = Math.round(600 - ((VIEW.seam - VIEW.x) / VIEW.w) * W);

export default async function OpengraphImage() {
  const svg = await readFile(join(process.cwd(), "public/brand/frame-lands/both-sides/both-sides.svg"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
        <div
          style={{
            width: "50%",
            height: "100%",
            background: dark.graphite,
            backgroundImage: "linear-gradient(rgba(243,237,228,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(243,237,228,0.05) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div style={{ width: "50%", height: "100%", background: `radial-gradient(circle at 70% 45%, #3d1a0e 0%, ${dark.ember} 70%)` }} />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- rendered to a picture, the alt is above */}
        <img src={`data:image/svg+xml;base64,${svg.toString("base64")}`} width={W} height={H} style={{ position: "absolute", left: LEFT, top: Math.round((630 - H) / 2) }} />
      </div>
    ),
    size,
  );
}
