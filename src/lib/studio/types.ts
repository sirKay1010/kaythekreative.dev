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
  pick: boolean; // circled: one of the Favorites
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
  soon?: Soon | null; // still to come: a card on the site says so, and nothing of it shows yet, whatever `shown` says
  cover: string | null; // a photo's id; null: the first one shown
  note: string; // only for Kay, never on the site
  photos: Photo[];
  videos: Video[];
  credits?: Credits; // shown with its videos on the filmmaking page
};

/*
 * Who made a shoot's films and with what, shown around one on the filmmaking page: Kay's own role,
 * the crew, the kit. Each is what Kay types; one left empty doesn't show. [field, label, hint, lines]
 */
export const CREDIT_FIELDS = [
  ["role", "My role", "Director, cinematographer and editor", 1],
  ["client", "Client", "Who it was for", 1],
  ["director", "Director", "", 1],
  ["producer", "Producer", "", 1],
  ["cinematographer", "Cinematographer", "", 1],
  ["editor", "Editor", "", 1],
  ["colour", "Colour", "", 1],
  ["sound", "Sound", "", 1],
  ["cast", "Cast", "Names, with commas between", 1],
  ["location", "Location", "Banjul, The Gambia", 1],
  ["gear", "Camera and kit", "One a line: the camera, the lenses, the lights", 3],
  ["more", "More credits", "One a line, the role first: Styling: Ada", 3],
  ["about", "About it", "A line or two about the shoot", 2],
] as const;
export type CreditField = (typeof CREDIT_FIELDS)[number][0];
export type Credits = Partial<Record<CreditField, string>>;

export type FilmSet = { id: string; title: string; sub: string };
// where a shoot's "coming soon" card goes: the story's Stills, its Stills in motion, or both
export type Soon = "stills" | "motion" | "both";
export const SOON: Soon[] = ["stills", "motion", "both"];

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

/*
 * A photo of Kay the kreative side can open on. The viewfinder finds his face in it, so that is
 * kept with it. A see-through one (cut out of its background) stands in front of the sun; any
 * other fills the frame. They carry no watermark.
 */
export type Hero = {
  id: string;
  key: string;
  original: string;
  w: number;
  h: number;
  tone: string;
  name: string; // what the file was called
  alt: string; // what is in it, for people who can't see it
  cut: boolean;
  face: { x: number; y: number; w: number }; // its middle and its width, in parts of the photo
  close: number; // how near: for a whole photo, its height over the frame's
  blurs?: Box[];
};
export const CLOSE = [0.7, 2.6] as const; // as far and as near as it goes

// how the kreative side goes through them: in Kay's order from the first, starting anywhere and on in a
// new order each time round, or only ever the first
export type HeroPlay = "order" | "random" | "one";
export const HERO_PLAY: HeroPlay[] = ["order", "random", "one"];
export const LINE_MOST = 120; // letters in the line under him: more, and it crowds him out on a small phone
export const SAX = "sax"; // the site's own photo, with the sax, where it stands in the order

// every photo of Kay, in the order the site goes through them. New ones join at the end. Before Kay
// arranged them: the one he chose first, then the rest, the sax last; or the sax first
export const heroOrder = (c: Pick<Catalogue, "heroes" | "hero" | "heroOrder">): string[] => {
  const mine = (c.heroes ?? []).map((h) => h.id);
  const all = [SAX, ...mine];
  if (c.heroOrder) {
    const kept = c.heroOrder.filter((id, i) => all.includes(id) && c.heroOrder!.indexOf(id) === i);
    return [...kept, ...all.filter((id) => !kept.includes(id))];
  }
  const first = c.hero && mine.includes(c.hero) ? c.hero : SAX;
  return first === SAX ? all : [first, ...mine.filter((id) => id !== first), SAX];
};
// near enough for his face to be about a fifth of the frame, and to sit between the title and the words
export const closeFor = (h: Pick<Hero, "w" | "h" | "cut">, { y, w }: Hero["face"]) => {
  if (h.cut) return 1;
  const reach = Math.max(0.46 / Math.max(y, 0.01), 0.54 / Math.max(1 - y, 0.01));
  return Math.round(Math.min(2.4, Math.max(Math.min(1.4, reach), 0.2 / ((w * h.w) / h.h))) * 100) / 100;
};
// a new one, until Kay shows where his face is
export const newHero = (h: Omit<Hero, "alt" | "face" | "close"> & Partial<Hero>): Hero => {
  const face = h.face ?? { x: 0.5, y: h.cut ? 0.16 : 0.32, w: 0.3 };
  return { alt: "", close: closeFor(h, face), ...h, face };
};

/*
 * The welcome a first visit opens on (Kay's idea, 30 December 2026: a few looks to pick from, and its words
 * his to change with the seasons). They all have the same heading and the same note: "note" has it written out
 * over the two buttons, "tiles" has a tile for each view and folds the note away behind a link, and "short" has
 * its first line or two over the buttons, with a small link that opens the rest.
 * In the note, a new line begins wherever Kay pressed Enter, and an empty one leaves a gap.
 */
export type WelcomeLook = "note" | "tiles" | "short";
export const WELCOME_LOOKS: WelcomeLook[] = ["note", "tiles", "short"];
export type Greeting = {
  look: WelcomeLook;
  title: string;
  note: string;
  read: string; // the link that unfolds the note under the tiles
  more: string; // and the small one that opens the rest of it, in the short look
  simple: string; // the tiles: a name each, and a few words under it
  simpleLine: string;
  kreative: string;
  kreativeLine: string;
};
// as many letters as each takes: more, and the note stops fitting a small phone, or a tile's name breaks in two ("Kreative View" fits)
export const WELCOME_MOST = { title: 50, note: 420, read: 32, more: 32, simple: 14, simpleLine: 30, kreative: 14, kreativeLine: 30 } as const;
export type WelcomeWord = keyof typeof WELCOME_MOST;
// the note's lines, and which have a gap before them
export const noteLines = (note: string) => {
  const all = note.split("\n").map((l) => l.trim());
  return all.flatMap((words, i) => (words ? [{ words, gap: i > 0 && !all[i - 1] }] : []));
};

// what the short look shows of it, and the rest: the first two lines, or only the first if a gap follows it
export const shortNote = (lines: ReturnType<typeof noteLines>) => {
  const n = lines[1]?.gap ? 1 : 2;
  return [lines.slice(0, n), lines.slice(n)] as const;
};

/*
 * The privacy note, his to edit and add to (Kay, 31 December 2026). Its first words are in content.ts, and the
 * whole note is kept here from his first change to it. In a part, each new line is a paragraph of its own, and a
 * part with no words yet waits in the studio.
 */
export type NotePart = { id: string; title: string; body: string };
export type Note = { title: string; intro: string; changed: string; parts: NotePart[] }; // changed: the day, as 2026-12-31
export const NOTE_MOST = { title: 40, intro: 400, name: 60, body: 1500, parts: 20 } as const;
export const paragraphs = (body: string) => body.split("\n").flatMap((p) => p.trim() || []);

// a card in "What I'm booked for": its words, and as many letters as each takes
export const OFFER_MOST = { title: 50, body: 200, proof: 60 } as const;
export type OfferWord = keyof typeof OFFER_MOST;

/*
 * The logos of who Kay has worked with, shown on each side of the site (Clients and teams on the
 * engineering side, the credits on photo and film's). A brand with no logo yet waits in the studio:
 * only one with a logo and on the site shows. They show in the order of the list.
 */
export type BrandSide = "engineer" | "kreative" | "both";
export const BRAND_SIDES: [BrandSide, string][] = [
  ["engineer", "Engineering"],
  ["kreative", "Photo and film"],
  ["both", "Both"],
];
export type Logo = {
  key: string; // its two pictures are under it in the public bucket: tone.webp (its shape, in cream) and colour.webp (as it is, its background taken out)
  original: string; // as Kay sent it, in the private bucket
  w: number;
  h: number;
  ground: string; // the colour it sits on in its own colours: its background, or white or graphite, whichever it was made for
  plain: boolean; // false: its background wasn't one colour, so it may not have come out cleanly
};
export type Brand = { id: string; name: string; side: BrandSide; shown: boolean; logo: Logo | null };
export const onSide = (b: Brand, side: "engineer" | "kreative") => b.side === side || b.side === "both";
export const LOGO_FILES = ["tone", "colour"] as const;
// the size a logo shows at, so each weighs about the same: a wide one lower, a tall one narrower
export const logoSize = (w: number, h: number, scale = 1) => {
  const r = w / h;
  let height = Math.min(64, Math.max(20, 50 * r ** -0.45));
  let width = height * r;
  if (width > 190) [width, height] = [190, 190 / r];
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
};

// pictures and videos something newer has taken the place of. They go once nothing shows them
export type Old = { key: string; w: number; original?: string; at: number } | { asset: string; at: number } | { files: string[]; original?: string; at: number };

export type Catalogue = {
  rev: number; // goes up with every change, so the studio knows what is not published yet
  savedAt: string;
  saves?: string[]; // the marks of the last few saves, so one that lost its answer isn't made twice
  sets: FilmSet[];
  shoots: Shoot[]; // in the order the site shows them
  watermark?: Watermark | null; // the one in use
  watermarks?: Watermark[]; // every one Kay keeps to choose from, each with its own place, size and strength
  heroes?: Hero[]; // the photos of himself Kay can open the kreative side on
  hero?: string | null; // the first in the order (null: the sax), kept for the site as it was before the order
  heroOrder?: string[]; // the order the site goes through them, SAX among them; none yet: heroOrder() works it out
  heroPlay?: HeroPlay; // none yet: it opens on the first and goes through the rest in a new order, as it did before there was a choice
  heroLine?: string; // the line under him there; none yet: the one in content.ts
  brands?: Brand[]; // in the order the site shows them
  offers?: Record<string, Partial<Record<OfferWord, string>>>; // what he has changed of the booking cards, by their letter; the rest is in content.ts
  welcome?: Partial<Greeting>; // what Kay has changed of the welcome; the rest is in content.ts
  privacy?: Note; // the privacy note, whole, once Kay has changed it; until then it is the one in content.ts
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
export const logoSrc = (key: string, which: (typeof LOGO_FILES)[number]) => `${MEDIA}/${key}/${which}.webp`;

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
