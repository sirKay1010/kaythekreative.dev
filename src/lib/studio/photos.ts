import sharp, { type Sharp } from "sharp";
import { get, put, remove, steady } from "./r2.ts";
import { markBox, widthsFor, type Box, type Watermark } from "./types.ts";

/*
 * Developing a photo: the original comes in, and the site's sizes go to the public bucket as WebP.
 * Turned the right way up, in the web's colours, and without the hidden details a camera writes
 * into a file (the place it was taken among them). What Kay has blurred is blurred here and his
 * watermark goes on here, so both are in the picture itself. The original stays as he took it.
 */
export type Finish = { blurs?: Box[]; mark?: Watermark | null };
const OPEN = { failOn: "none", limitInputPixels: 150_000_000 } as const;

export async function develop(input: Uint8Array, key: string, { blurs = [], mark = null }: Finish = {}) {
  let photo = sharp(input, OPEN).autoOrient();
  const { autoOrient } = await photo.metadata();
  const { width: w, height: h } = autoOrient;
  if (blurs.length) photo = await blurred(photo, w, h, blurs);
  await Promise.all(
    widthsFor(w).map(async (width) => {
      const W = Math.min(width, w);
      const H = Math.max(1, Math.round((h * W) / w));
      let out = photo.clone().resize(W, H, { fit: "fill" });
      if (mark) out = out.toColourspace("srgb").composite([await marked(mark, W, H)]);
      await put("media", `${key}/${width}.webp`, new Uint8Array(await out.webp({ quality: 80, effort: 5 }).toBuffer()), "image/webp", true);
    }),
  );
  const [r, g, b] = await photo.clone().resize(1, 1, { fit: "cover" }).removeAlpha().toColourspace("srgb").raw().toBuffer();
  return { w, h, tone: `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}` };
}

// a photo of Kay for the kreative side's opening. Says if it has been cut out of its background, and then trims the empty space round it
export async function developHero(input: Uint8Array, key: string, blurs: Box[] = []) {
  const alpha = (await sharp(input, OPEN).metadata()).hasAlpha ? (await sharp(input, OPEN).extractChannel("alpha").stats()).channels[0].mean : 255;
  const cut = alpha < 0.9 * 255;
  const made = await develop(cut ? new Uint8Array(await sharp(input, OPEN).autoOrient().trim().png().toBuffer()) : input, key, { blurs });
  return { ...made, cut };
}

export const undevelop = (key: string, w: number) => Promise.all(widthsFor(w).map((width) => remove("media", `${key}/${width}.webp`)));

// the original, the right way up and nothing on it, small enough for a screen. For the studio's own eyes
export const clean = (input: Uint8Array) => sharp(input, OPEN).autoOrient().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();

/*
 * What is under a blur is taken down to a few dots before it is smoothed out again, so there is
 * nothing left in the picture to sharpen back into a number or a face.
 */
const DOTS = 8;
const grey = (s: Sharp) => s.toColourspace("b-w").raw().toBuffer();
async function blurred(photo: Sharp, w: number, h: number, boxes: Box[]) {
  const { data, info } = await photo.toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const raw = { width: info.width, height: info.height, channels: info.channels };
  const patches = await Promise.all(
    boxes.map(async (b) => {
      const soft = Math.max(2, Math.round(Math.min(b.w * w, b.h * h) * 0.08)); // it fades out just past the box, never inside it
      const left = Math.max(0, Math.floor(b.x * w) - soft);
      const top = Math.max(0, Math.floor(b.y * h) - soft);
      const width = Math.min(w, Math.ceil((b.x + b.w) * w) + soft) - left;
      const height = Math.min(h, Math.ceil((b.y + b.h) * h) + soft) - top;
      const few = DOTS / Math.max(width, height);
      const dots = await sharp(data, { raw })
        .extract({ left, top, width, height })
        .resize(Math.max(1, Math.round(width * few)), Math.max(1, Math.round(height * few)), { fit: "fill" })
        .png()
        .toBuffer();
      const smooth = await sharp(dots).resize(width, height, { fit: "fill", kernel: "cubic" }).blur(Math.max(0.5, Math.max(width, height) / 20)).removeAlpha().raw().toBuffer();
      // solid over the box, and past it only where there is photo to fade into
      const x = b.x * w - left - soft / 2;
      const y = b.y * h - top - soft / 2;
      const shape = `<svg width="${width}" height="${height}"><rect x="${x}" y="${y}" width="${b.w * w + soft}" height="${b.h * h + soft}" rx="${soft}" fill="#fff"/></svg>`;
      const edge = await grey(sharp(await grey(sharp(Buffer.from(shape)).extractChannel(3)), { raw: { width, height, channels: 1 } }).blur(Math.max(0.5, soft / 4)));
      const input = await sharp(smooth, { raw: { width, height, channels: 3 } }).joinChannel(edge, { raw: { width, height, channels: 1 } }).png().toBuffer();
      return { input, left, top };
    }),
  );
  return sharp(await sharp(data, { raw }).composite(patches).removeAlpha().raw().toBuffer(), { raw: { ...raw, channels: 3 } });
}

// ---------- The watermark ----------

/*
 * Kay's file made ready: the empty space round it trimmed away, and a faint shadow behind it, so a
 * white one can still be seen on a white sky. One PNG, for the photos here and for Mux.
 */
export async function makeMark(file: Uint8Array) {
  const svg = (await sharp(file).metadata()).format === "svg";
  const from = sharp(file, svg ? { density: 400 } : OPEN).autoOrient();
  const solid = (await from.clone().stats()).isOpaque; // a picture with a background of its own
  const art = await (solid ? from : from.trim()).resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: !svg }).toColourspace("srgb").ensureAlpha().png().toBuffer();
  const { width, height } = await sharp(art).metadata();
  const pad = solid ? 0 : Math.max(2, Math.round(width * 0.02));
  const w = width + pad * 2;
  const h = height + pad * 2;
  const blank = { width: w, height: h, channels: 4 as const, background: "#0000" };
  const placed = await sharp({ create: blank }).composite([{ input: art, left: pad, top: pad }]).png().toBuffer();
  if (solid) return { png: placed, w, h, solid };
  const one = { raw: { width: w, height: h, channels: 1 as const } };
  const shade = await grey(sharp(await grey(sharp(placed).extractChannel(3)), one).blur(Math.max(0.5, pad / 2)).linear(0.5, 0));
  const shadow = await sharp({ create: { width: w, height: h, channels: 3, background: "#000" } }).joinChannel(shade, one).png().toBuffer();
  return { png: await sharp(shadow).composite([{ input: placed }]).png().toBuffer(), w, h, solid };
}

let held: { key: string; png: Promise<Buffer> } | null = null; // the same one goes on hundreds of photos
async function marked(m: Watermark, w: number, h: number) {
  if (held?.key !== m.key) {
    const png = get("media", `${m.key}.png`);
    held = { key: m.key, png };
    png.catch(() => (held = null));
  }
  const box = markBox(w, h, m);
  const input = await sharp(await held!.png)
    .ensureAlpha()
    .linear([1, 1, 1, m.strength], [0, 0, 0, 0])
    .resize(Math.max(1, Math.round(box.w)), Math.max(1, Math.min(h, Math.round(box.h))), { fit: "fill" })
    .png()
    .toBuffer();
  return { input, left: Math.max(0, Math.round(box.x)), top: Math.max(0, Math.round(box.y)) };
}

// ---------- A video's still ----------

/*
 * The second a video's still comes from. Mux takes the middle, which is sometimes a fade to black or
 * a title card: both are nearly one flat tone. Then it's the nearest moment with a picture in it.
 * null leaves it in the middle. Kay can move it with the slider.
 */
const PICTURE = 5; // how much there is to see, as sharp measures it: black is 0, a title card about 1 to 2, a scene 6 and up
export async function clearMoment(playback: string, seconds: number) {
  try {
    for (const part of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1]) {
      const at = Math.round(seconds * part * 10) / 10;
      const r = await steady(`https://image.mux.com/${playback}/thumbnail.webp?width=320&time=${at}`, { cache: "no-store" });
      if (r.ok && (await sharp(await r.arrayBuffer()).stats()).entropy >= PICTURE) return part === 0.5 ? null : at;
    }
  } catch {} // a still is never worth holding the video up for
  return null;
}
