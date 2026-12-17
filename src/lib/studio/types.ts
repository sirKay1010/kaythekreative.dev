/*
 * What the studio keeps: one list of shoots, each with its photos and videos, and the sets the
 * filmmaking page sorts videos into. The list is a file in the private bucket (catalogue.ts).
 * Nothing here needs the server, so the site, the studio and the import script all share it.
 *
 * A shoot's id is its file name and its address (?set=news-in-flames), and what ties its photos to
 * its videos. It never changes. Its title is only what people read, so Kay can rename it freely.
 */

export type Photo = {
  id: string;
  key: string; // where its sizes are: <media>/<key>/960.webp
  original: string; // the untouched file, in the private bucket
  w: number;
  h: number;
  tone: string; // its average colour, shown while it loads
  title: string; // empty: the shoot's title is used
  alt: string;
  shown: boolean;
  pick: boolean; // circled: one of the "Selected frames"
  binned: boolean;
  turn?: number; // when it was sent: keeps a batch in order however its photos arrive
  blurs?: Box[]; // what Kay has blurred: a number plate, a face
  mark?: string; // the watermark its sizes carry (a Watermark's id); none: they carry none
};

export type Box = { x: number; y: number; w: number; h: number }; // in parts of the photo, 0 to 1

export type Video = {
  id: string;
  state: "uploading" | "preparing" | "ready" | "failed";
  upload: string; // Mux's id for the upload, until there is an asset
  asset: string;
  playback: string;
  w: number;
  h: number;
  seconds: number;
  title: string;
  set: string; // a FilmSet's id
  still: number | null; // the second its still is taken from; null leaves it to Mux
  poster: { key: string; w: number; original: string; mark: string } | null; // or a cover of its own
  shown: boolean;
  binned: boolean;
  mark?: string; // the watermark in it
  next?: { asset: string; mark: string } | null; // a copy Mux is making with another watermark. It takes this one's place when it is ready
};

export type Shoot = {
  id: string;
  title: string;
  sub: string; // the small line under it; empty: the year
  year: number;
  shown: boolean;
  cover: string | null; // a photo's id; null: the first one shown
  note: string; // only for Kay, never on the site
  photos: Photo[];
  videos: Video[];
};

export type FilmSet = { id: string; title: string; sub: string };

/*
 * The watermark everything on the site carries. It is part of each picture and each video, not laid
 * over them by the page. A change to one gets a new id, so whatever carries another is out of date.
 */
export const SPOTS = ["top left", "top right", "middle", "bottom left", "bottom right"] as const;
export type Watermark = {
  id: string;
  key: string; // the file, made ready: <media>/<key>.png
  w: number;
  h: number;
  name: string; // what Kay's file was called
  spot: (typeof SPOTS)[number];
  size: number; // its width, as a part of the picture's shorter side
  strength: number; // 0 to 1
};
export const sameMark = (a: Omit<Watermark, "id">, b: Omit<Watermark, "id">) => a.key === b.key && a.spot === b.spot && a.size === b.size && a.strength === b.strength;
export const marksOf = (c: Catalogue) => c.watermarks ?? (c.watermark ? [c.watermark] : []);

// pictures and videos something newer has taken the place of. They go once nothing shows them
export type Old = { key: string; w: number; original?: string; at: number } | { asset: string; at: number };

export type Catalogue = {
  rev: number; // goes up with every change, so the studio knows what is not published yet
  savedAt: string;
  saves?: string[]; // the marks of the last few saves, so one that lost its answer isn't made twice
  sets: FilmSet[];
  shoots: Shoot[]; // in the order the site shows them
  watermark?: Watermark | null; // the one in use
  watermarks?: Watermark[]; // every one Kay keeps to choose from, each with its own place, size and strength
  old?: Old[];
};

export const emptyCatalogue = (): Catalogue => ({
  rev: 0,
  savedAt: "",
  sets: [
    { id: "films", title: "Films", sub: "short films and events" },
    { id: "reels", title: "Reels", sub: "vertical, for the feed" },
    { id: "brand-ads", title: "Brand ads", sub: "launches, menus, products" },
    { id: "behind-the-scenes", title: "Behind the scenes", sub: "how the pictures happened" },
  ],
  shoots: [],
});

// "Noir in Daylight" → "noir-in-daylight"
export const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// the first of name, name-2, name-3 that is not taken
export const unused = (name: string, taken: Iterable<string>) => {
  const all = new Set(taken);
  if (!all.has(name)) return name;
  let n = 2;
  while (all.has(`${name}-${n}`)) n++;
  return `${name}-${n}`;
};

// ---------- Pictures in the store ----------
// Each photo is kept at these widths, up to its own. An address has {w} where the width goes.

export const WIDTHS = [160, 480, 960, 1600, 2400]; // the first is for the pills' little squares
export const widthsFor = (w: number) => {
  const enough = WIDTHS.findIndex((x) => x >= w);
  return enough < 0 ? WIDTHS : WIDTHS.slice(0, enough + 1);
};

const MEDIA = process.env.NEXT_PUBLIC_MEDIA_URL ?? "";
export const photoSrc = (key: string) => `${MEDIA}/${key}/{w}.webp`;
export const stillSrc = (v: Video) =>
  v.poster ? photoSrc(v.poster.key) : `https://image.mux.com/${v.playback}/thumbnail.webp?width={w}${v.still === null ? "" : `&time=${v.still}`}`;
export const at = (src: string, w: number) => src.replace("{w}", String(w));

export const alive = <T extends { binned: boolean }>(xs: T[]) => xs.filter((x) => !x.binned);

// ---------- The watermark ----------

export const markSrc = (key: string) => `${MEDIA}/${key}.png`;

// where it goes on a picture this size: the same distance in from either edge, whichever way up
export const INSET = 0.04;
export function markBox(w: number, h: number, m: Pick<Watermark, "w" | "h" | "spot" | "size">) {
  const short = Math.min(w, h);
  const mw = Math.min(short * m.size, (short * (1 - INSET * 2) * m.w) / m.h); // a tall one still has to fit
  const mh = (mw * m.h) / m.w;
  const x = m.spot === "middle" ? (w - mw) / 2 : m.spot.endsWith("left") ? short * INSET : w - mw - short * INSET;
  const y = m.spot === "middle" ? (h - mh) / 2 : m.spot.startsWith("top") ? short * INSET : h - mh - short * INSET;
  return { x, y, w: mw, h: mh };
}

// everything whose watermark is not the one it should have. A video still on its way can't be seen yet
export function toMark(c: Catalogue) {
  const want = c.watermark?.id ?? "";
  return c.shoots.flatMap((s) => [
    ...alive(s.photos).filter((p) => (p.mark ?? "") !== want).map((p) => ({ shoot: s.id, id: p.id, video: false })),
    ...alive(s.videos).filter((v) => v.state === "ready" && ((v.mark ?? "") !== want || (v.next && v.next.mark !== want) || (v.poster && v.poster.mark !== want))).map((v) => ({ shoot: s.id, id: v.id, video: true })),
  ]);
}
