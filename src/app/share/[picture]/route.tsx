import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { CSSProperties } from "react";
import { dark } from "@/lib/brand";
import { SHARE } from "@/lib/meta";

/*
 * The pictures that come up when a link is sent to someone (src/lib/meta.ts says which page has which): the
 * kit's both-sides lockup over the two grounds, seam on seam, and each side's own name on its own ground.
 * They are made once, at the build.
 */

type Which = keyof typeof SHARE;
const LOCKUPS: Record<Which, { file: string; w: number; h: number; wide: number; seam?: number }> = {
  both: { file: "both-sides/both-sides", w: 1013.91, h: 120.71, wide: 1040, seam: 720.99 - 218.25 }, // the seam, from its viewBox
  engineer: { file: "engineering/k-of-kreative", w: 606.82, h: 150.98, wide: 860 },
  kreative: { file: "photo-and-film/k-of-kreative", w: 684.75, h: 190.93, wide: 860 },
};

const grid = "rgba(243,237,228,0.05)";
const blueprint: CSSProperties = {
  background: dark.graphite,
  backgroundImage: `linear-gradient(${grid} 1px, transparent 1px), linear-gradient(90deg, ${grid} 1px, transparent 1px)`,
  backgroundSize: "40px 40px",
};
const ember: CSSProperties = { background: `radial-gradient(circle at 70% 45%, #3d1a0e 0%, ${dark.ember} 70%)` };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(SHARE).map((side) => ({ picture: `${side}.png` }));

export async function GET(_: Request, { params }: { params: Promise<{ picture: string }> }) {
  const side = (await params).picture.replace(".png", "") as Which;
  const { file, w, h, wide, seam } = LOCKUPS[side];
  const svg = await readFile(join(process.cwd(), `public/brand/frame-lands/${file}.svg`));
  const high = Math.round((wide * h) / w);
  const left = Math.round(seam ? 600 - (seam / w) * wide : 600 - wide / 2);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
        {side !== "kreative" && <div style={{ width: side === "both" ? "50%" : "100%", height: "100%", ...blueprint }} />}
        {side !== "engineer" && <div style={{ width: side === "both" ? "50%" : "100%", height: "100%", ...ember }} />}
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- rendered to a picture; its alt is in SHARE */}
        <img src={`data:image/svg+xml;base64,${svg.toString("base64")}`} width={wide} height={high} style={{ position: "absolute", left, top: Math.round((630 - high) / 2) }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
