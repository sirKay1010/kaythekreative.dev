import { unstable_cache } from "next/cache";
import type { HeroPhoto } from "@/components/kreative/final/HeroPicture";
import { kreativeHero, kreativeHome, kreativeWork, type Shot, type Work, type WorkSet } from "./content";
import { readList } from "./studio/catalogue";
import { HOME, stored } from "./studio/r2";
import { alive, photoSrc, stillSrc, type Catalogue, type Hero, type Photo, type Shoot, type Video } from "./studio/types";

/*
 * The work the kreative pages show, from what Kay has put on the site in the studio. The words
 * around it stay in content.ts (kreativeWork), and so do the stand-ins, which hold a page's place
 * until there is something real to hang on it.
 *
 * kaythekreative.dev shows what was last published. Localhost and the preview site show the draft,
 * so Kay sees a change here before anyone else does.
 */

const which = process.env.VERCEL_ENV === "production" ? "live" : "draft";
export const WORK_TAG = "work";
const kept = unstable_cache(() => readList(which), ["work", HOME, which], { tags: [WORK_TAG], revalidate: 300 });
const read = process.env.NODE_ENV === "development" ? () => readList(which) : kept; // in dev, an import shows at once

async function list(): Promise<Catalogue | null> {
  if (!stored()) return null; // no keys (a pull request's check): the stand-ins
  try {
    return await read();
  } catch (e) {
    // a build shouldn't fail over it; on a live page the error leaves the last good one up
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.error("The work could not be read, so this build starts with the stand-ins.", e);
    return null;
  }
}

const onShow = (s: Shoot) => ({ photos: alive(s.photos).filter((p) => p.shown), videos: alive(s.videos).filter((v) => v.shown && v.state === "ready") });
const things = (n: number, one: string) => (n === 1 ? one : `${one}s`);

const photoShot = (p: Photo, s: Shoot, i: number): Shot => ({
  id: p.id,
  title: p.title || s.title,
  alt: p.alt || `${s.title}, photo ${i + 1}`,
  set: s.id,
  ratio: `${p.w}/${p.h}`,
  tone: 0,
  colour: p.tone,
  src: photoSrc(p.key),
  w: p.w,
  video: null,
  pick: p.pick,
});

// a video's loop starts where its still is from, on one of the five-second pieces it is sent in
const loopFrom = (v: Video) => Math.max(0, Math.min(Math.floor((v.still ?? v.seconds / 2) / 5) * 5, Math.floor(v.seconds / 5) * 5 - 5));
const frame = (v: Video, part: number) => `https://image.mux.com/${v.playback}/thumbnail.webp?width={w}&time=${Math.round(v.seconds * part)}`;

const videoShot = (v: Video, s: Shoot): Shot => ({
  id: v.id,
  title: v.title || s.title,
  set: v.set,
  shoot: s.id,
  ratio: `${v.w}/${v.h}`,
  tone: 0,
  src: stillSrc(v),
  w: v.poster?.w ?? v.w,
  video: `mux:${v.playback}`,
  from: loopFrom(v),
  frames: [frame(v, 0.3), frame(v, 0.75)],
});

// one from each shoot in turn, so the first wall people see isn't all of one day
const inTurn = (groups: Shot[][]) => {
  const out: Shot[] = [];
  for (let i = 0; groups.some((g) => i < g.length); i++) for (const g of groups) if (g[i]) out.push(g[i]);
  return out;
};

function photography(words: Work, c: Catalogue): Work {
  const shoots = c.shoots.filter((s) => s.shown && onShow(s).photos.length);
  if (!shoots.length) return words;
  const sets: WorkSet[] = shoots.map((s) => {
    const films = onShow(s).videos;
    return {
      id: s.id,
      title: s.title,
      sub: s.sub || String(s.year),
      cover: s.cover ?? undefined,
      other: films.length
        ? { href: `${kreativeHome}/filmmaking?shoot=${s.id}${films.length === 1 ? `&open=${films[0].id}` : ""}`, label: `Watch the ${things(films.length, "video")}` }
        : undefined,
    };
  });
  const shots = inTurn(shoots.map((s, k) => onShow(s).photos.map((p, i) => ({ ...photoShot(p, s, i), other: sets[k].other }))));
  return { ...words, sets, shots };
}

function filmmaking(words: Work, c: Catalogue): Work {
  const shoots = c.shoots.filter((s) => s.shown && onShow(s).videos.length);
  if (!shoots.length) return words;
  const shots = inTurn(
    shoots.map((s) => {
      const { photos, videos } = onShow(s);
      const other = photos.length ? { href: `${kreativeHome}/photography?set=${s.id}`, label: `See the ${things(photos.length, "photo")}` } : undefined;
      return videos.map((v) => ({ ...videoShot(v, s), other }));
    }),
  );
  return {
    ...words,
    sets: c.sets.filter((f) => shots.some((s) => s.set === f.id)),
    shoots: shoots.map((s) => ({ id: s.id, title: s.title })),
    shots,
  };
}

export async function getWork(): Promise<Work[]> {
  const c = await list();
  if (!c) return kreativeWork;
  return kreativeWork.map((w) => (w.slug === "photography" ? photography(w, c) : filmmaking(w, c)));
}

// the photo of Kay the kreative side opens on: the one chosen in the studio, or the one with the sax
export const heroPhoto = (h: Hero): HeroPhoto => ({ src: photoSrc(h.key), w: h.w, h: h.h, alt: h.alt || "Kay", cut: h.cut, face: [h.face.x, h.face.y, h.face.w], close: h.close, tone: h.cut ? undefined : h.tone });
export async function getHero(): Promise<HeroPhoto> {
  const c = await list();
  const h = c?.heroes?.find((x) => x.id === c.hero);
  return h ? heroPhoto(h) : kreativeHero.photo;
}
