import type { SocialShape } from "./content";

// 24x24 outline shapes (Lucide, ISC licence) plus Kay's own K mark.
// Drawn as thick strokes on an offscreen canvas, then sampled into particles.
// Kay's own mark is the kit's logo, sampled by sampleLogo below, so it isn't one of these.
type Outline = Exclude<SocialShape, "k">;

export const shapePaths: Record<Outline, string[]> = {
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

/**
 * Sample `count` points (normalised to -1..1) from a shape's stroked outline.
 */
export function sampleShape(shape: Outline, count: number, res = 160): Float32Array {
  return samplePaths(shapePaths[shape], count, { stroke: 2.3, res });
}

/** The landing marks, one per side (24 unit Lucide space). */
export const marks = {
  code: ["m18 16 4-4-4-4", "m6 8-4 4 4 4", "m14.5 4-5 16"],
  // A simple camera: body with a viewfinder hump, a two ring lens, flash and shutter button.
  camera: [
    "M2 9a2 2 0 0 1 2-2h3l1.5-2.5h7L17 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z",
    "M7.8 13.5a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0",
    "M10.6 13.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0",
    "M18.6 10h.01",
    "M3.6 5.2h2",
  ],
};

type SampleOpts = { stroke?: number; res?: number; unit?: number };

/*
 * The logo, for particles: the paths of the kit's logo-large.svg exactly as they are in the file
 * (a 240 unit square), never redrawn. The frame's square crop marks and the stem are cyan, the
 * round brackets and the "<" are gold, and the dot is rec red, so each point says which it is.
 */
const LOGO = {
  left: ["M14 58V14H58", "M14 182V226H58"], // square crop marks: stroke 7, square caps
  right: ["M182 14H206Q226 14 226 34V58", "M182 226H206Q226 226 226 206V182"], // round brackets: stroke 7, round caps
  // the Seam K, drawn at 0.6 about the centre: a square-cut stem, and a round-ended "<" (stroke 26)
  stem: [42, 22, 26, 196] as const,
  chevron: "M186 33L97 120L186 207",
  dot: [198, 42, 9] as const,
};

export type LogoPart = 0 | 1 | 2; // 0 cyan (left), 1 gold (right), 2 the rec red dot

/** Sample `count` points (normalised to -1..1) from the logo, and which part each one is. */
export function sampleLogo(count: number, res = 220): { pts: Float32Array; part: Uint8Array } {
  const pts = sampleDrawing(
    (ctx) => {
      ctx.lineWidth = 7;
      ctx.lineCap = "square";
      ctx.lineJoin = "miter";
      for (const d of LOGO.left) ctx.stroke(new Path2D(d));
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const d of LOGO.right) ctx.stroke(new Path2D(d));
      ctx.save();
      ctx.translate(120, 120);
      ctx.scale(0.6, 0.6);
      ctx.translate(-120, -120);
      ctx.fillRect(...LOGO.stem);
      ctx.lineWidth = 26;
      ctx.stroke(new Path2D(LOGO.chevron));
      ctx.restore();
      const [x, y, r] = LOGO.dot;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    },
    count,
    { res, unit: 240 },
  );
  const part = new Uint8Array(count);
  const [dx, dy, dr] = LOGO.dot;
  for (let i = 0; i < count; i++) {
    const u = ((pts[i * 2] + 1) / 2) * 240;
    const v = ((pts[i * 2 + 1] + 1) / 2) * 240;
    if ((u - dx) ** 2 + (v - dy) ** 2 <= (dr + 1.5) ** 2) part[i] = 2;
    else if (u > 120 || (u > 93 && v > 60 && v < 180)) part[i] = 1; // the right brackets, and the "<" from its tip
  }
  return { pts, part };
}

/**
 * Sample points (normalised to -1..1) from SVG path strings drawn in a `unit` x `unit` box.
 */
export function samplePaths(paths: string[], count: number, opts: SampleOpts = {}): Float32Array {
  const { stroke = 2.3, res = 160, unit = 24 } = opts;
  return sampleDrawing(
    (ctx) => {
      ctx.lineWidth = stroke;
      for (const d of paths) ctx.stroke(new Path2D(d));
    },
    count,
    { res, unit },
  );
}

/**
 * Sample points from anything drawn with white strokes or fills on a `unit` x `unit` canvas.
 */
function sampleDrawing(
  draw: (ctx: CanvasRenderingContext2D) => void,
  count: number,
  { res = 200, unit = 24 }: { res?: number; unit?: number } = {},
): Float32Array {
  const out = new Float32Array(count * 2);
  if (typeof document === "undefined") return out;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = res;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return out;
  ctx.scale(res / unit, res / unit);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  draw(ctx);

  const data = ctx.getImageData(0, 0, res, res).data;
  const hits: number[] = [];
  for (let y = 0; y < res; y++) {
    for (let x = 0; x < res; x++) {
      if (data[(y * res + x) * 4 + 3] > 120) hits.push(x, y);
    }
  }
  const n = hits.length / 2;
  if (!n) return out;
  for (let i = 0; i < count; i++) {
    const j = Math.floor(Math.random() * n) * 2;
    // jitter inside the pixel so particles never stack on a lattice
    out[i * 2] = ((hits[j] + Math.random()) / res) * 2 - 1;
    out[i * 2 + 1] = ((hits[j + 1] + Math.random()) / res) * 2 - 1;
  }
  return out;
}
