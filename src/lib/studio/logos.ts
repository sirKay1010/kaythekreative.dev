import sharp from "sharp";
import { put } from "./r2.ts";
import type { Logo } from "./types.ts";

/*
 * A logo as Kay sends it, made into the two pictures the site shows. Logos come every way: a PNG or
 * SVG with nothing behind it, or a JPEG on white, on black, on its own colour. Its shape is found
 * either way: what is see-through, or what differs from the colour all round its edge. Then:
 *   tone.webp    its shape in cream, which the site shows in one tone (cream on dark, ink on paper)
 *   colour.webp  as it is, its background taken out, to sit on `ground` (that background, or white
 *                or graphite, whichever it was made for)
 * Both are cut to the logo with a little room round it, no bigger than the site needs.
 */

const OPEN = { failOn: "none", limitInputPixels: 150_000_000 } as const;
const WORK = 1600; // the size it is looked at, which is plenty for a logo
const OUT = { width: 480, height: 240 }; // twice the most the site shows one at
const CREAM = [243, 237, 228];

const hex = (c: number[]) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// big enough to look at: an SVG is drawn at the size it needs, anything huge comes down
async function opened(input: Uint8Array) {
  const meta = await sharp(input, OPEN).metadata();
  const long = Math.max(meta.width ?? 1, meta.height ?? 1);
  const density = meta.format === "svg" ? Math.min(1200, Math.max(72, (72 * WORK) / long)) : undefined;
  return sharp(input, { ...OPEN, density }).autoOrient().resize(WORK, WORK, { fit: "inside", withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

export async function makeLogo(input: Uint8Array) {
  const { data, info } = await opened(input);
  const { width: W, height: H } = info;
  const n = W * H;
  const px = (i: number) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];

  // see-through round its edge, or anywhere much: its shape is what isn't
  let clear = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 250) clear++;
  const corners = [0, W - 1, (H - 1) * W, n - 1].filter((i) => data[i * 4 + 3] < 128).length;
  const cut = corners > 0 || clear > n * 0.02;

  const alpha = new Uint8ClampedArray(n);
  let ground: number[];
  let plain = true;
  if (cut) {
    for (let i = 0; i < n; i++) alpha[i] = data[i * 4 + 3];
    // what it was made to sit on: white under a dark logo, graphite under a light one
    let lum = 0;
    let weight = 0;
    for (let i = 0; i < n; i++) {
      const [r, g, b, a] = px(i);
      lum += (a / 255) * ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255);
      weight += a / 255;
    }
    ground = weight && lum / weight > 0.58 ? [11, 13, 15] : [255, 255, 255];
  } else {
    // the colour all round its edge is its background, if most of the edge is one colour
    const edge: number[][] = [];
    for (let x = 0; x < W; x++) edge.push(px(x), px((H - 1) * W + x));
    for (let y = 1; y < H - 1; y++) edge.push(px(y * W), px(y * W + W - 1));
    const mid = (k: number) => edge.map((p) => p[k]).sort((a, b) => a - b)[edge.length >> 1];
    ground = [mid(0), mid(1), mid(2)];
    const far = (p: number[]) => Math.hypot(p[0] - ground[0], p[1] - ground[1], p[2] - ground[2]);
    plain = edge.filter((p) => far(p) < 40).length > edge.length * 0.8;
    for (let i = 0; i < n; i++) alpha[i] = Math.round(255 * smooth(12, 110, far(px(i))));
  }

  // cut to the logo, with a little room
  let [x0, y0, x1, y1] = [W, H, -1, -1];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (alpha[y * W + x] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) throw new Error("There's nothing to see in that logo. A PNG or SVG with a see-through background works best.");
  const room = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  const box = { left: Math.max(0, x0 - room), top: Math.max(0, y0 - room), width: 0, height: 0 };
  box.width = Math.min(W, x1 + room + 1) - box.left;
  box.height = Math.min(H, y1 + room + 1) - box.top;

  const tone = Buffer.alloc(n * 4);
  const colour = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    const a = alpha[i];
    tone.set([CREAM[0], CREAM[1], CREAM[2], a], i * 4);
    colour.set([data[i * 4], data[i * 4 + 1], data[i * 4 + 2], a], i * 4);
  }
  const raw = { width: W, height: H, channels: 4 as const };
  const made = (body: Buffer) =>
    sharp(body, { raw })
      .extract(box)
      .resize({ ...OUT, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 90, alphaQuality: 100, effort: 5 })
      .toBuffer({ resolveWithObject: true });
  const [t, c] = await Promise.all([made(tone), made(colour)]);
  return { tone: t.data, colour: c.data, w: t.info.width, h: t.info.height, ground: hex(ground), plain };
}

export async function developLogo(input: Uint8Array, key: string): Promise<Omit<Logo, "original">> {
  const { tone, colour, w, h, ground, plain } = await makeLogo(input);
  await Promise.all([
    put("media", `${key}/tone.webp`, new Uint8Array(tone), "image/webp", true),
    put("media", `${key}/colour.webp`, new Uint8Array(colour), "image/webp", true),
  ]);
  return { key, w, h, ground, plain };
}
