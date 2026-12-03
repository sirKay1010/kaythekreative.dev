import type { SocialShape } from "./content";

// 24x24 outline shapes (Lucide, ISC licence) plus Kay's own K mark.
// Drawn as thick strokes on an offscreen canvas, then sampled into particles.
export const shapePaths: Record<SocialShape, string[]> = {
  k: ["M6.5 2.5v19", "M7.5 13.2 18 3", "M10.6 10.4 18.2 21"],
  github: [
    "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4",
    "M9 18c-4.51 2-5-2-7-2",
  ],
  linkedin: [
    "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z",
    "M2 9h4v12H2z",
    "M2 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  ],
  instagram: [
    "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z",
    "M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z",
    "M17.5 6.5h.01",
  ],
  youtube: [
    "M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17",
    "m10 15 5-3-5-3z",
  ],
  mail: [
    "m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7",
    "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  ],
};

// The K mark is heavier than the outline icons.
export const shapeStroke: Partial<Record<SocialShape, number>> = { k: 3.4 };

/**
 * Sample `count` points (normalised to -1..1) from a shape's stroked outline.
 */
export function sampleShape(shape: SocialShape, count: number, res = 160): Float32Array {
  const out = new Float32Array(count * 2);
  if (typeof document === "undefined") return out;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = res;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return out;
  const s = res / 24;
  ctx.scale(s, s);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = shapeStroke[shape] ?? 2.3;
  ctx.strokeStyle = "#fff";
  for (const d of shapePaths[shape]) ctx.stroke(new Path2D(d));

  const data = ctx.getImageData(0, 0, res, res).data;
  const hits: number[] = [];
  for (let y = 0; y < res; y++) {
    for (let x = 0; x < res; x++) {
      if (data[(y * res + x) * 4 + 3] > 120) hits.push(x, y);
    }
  }
  const n = hits.length / 2;
  for (let i = 0; i < count; i++) {
    const j = Math.floor(Math.random() * n) * 2;
    // jitter inside the pixel so particles never stack on a lattice
    out[i * 2] = ((hits[j] + Math.random()) / res) * 2 - 1;
    out[i * 2 + 1] = ((hits[j + 1] + Math.random()) / res) * 2 - 1;
  }
  return out;
}
