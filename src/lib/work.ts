import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { HeroPhoto } from "@/components/kreative/HeroPicture";
import { kreativeHero, kreativeHome, kreativeOffers, kreativeWork, privacyNote, storyPictures, storyPills, storySoon, welcome, type Offer, type Shot, type Work, type WorkSet } from "./content";
import { aspect, coverOf } from "@/components/kreative/pictures";
import { readList } from "./studio/catalogue";
import { HOME, stored } from "./studio/r2";
import { alive, heroOrder, logoSrc, onSide, photoSrc, SAX, stillSrc, type Catalogue, type Greeting, type Hero, type HeroPlay, type Note, type Photo, type Shoot, type Video } from "./studio/types";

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
const dev = process.env.NODE_ENV === "development";
const read = dev ? () => readList(which) : kept; // in dev, an import shows at once

/*
 * The last list that came through, for when the store can't be reached a while (a dropped line, an
 * address that won't look up). The pages show that rather than break. On a computer running the site
 * it is kept on disk too (.next/cache, never in git), so it is there after a restart, and a page
 * waits a few seconds at most before showing it while the store is asked again behind it. Live, it
 * only stands in for an error: a slow answer is still waited for, so a publish always shows.
 */
let last: Catalogue | null = null;
const copy = dev ? path.join(process.cwd(), ".next", "cache", `work-${HOME.replace(/[^\w-]/g, "-")}-${which}.json`) : null;

async function fresh(): Promise<Catalogue> {
  const c = await read();
  last = c;
  if (copy) await writeFile(copy, JSON.stringify(c)).catch(() => {});
  return c;
}

const lastOne = (why: unknown) => {
  console.warn(`The studio's list couldn't be read (${why instanceof Error ? (why.cause as Error)?.message || why.message : why}), so the pages show the last one that came through.`);
  return last;
};

// asked for once a page, however many parts of it need the list
const list = cache(async (): Promise<Catalogue | null> => {
  if (!stored()) return null; // no keys (a pull request's check): the stand-ins
  if (!last && copy) last = await readFile(copy, "utf8").then((t) => JSON.parse(t) as Catalogue, () => null);
  const asked = fresh();
  if (dev && last) {
    asked.catch(() => {}); // still trying behind the page; an error then changes nothing
    const slow = new Promise<"slow">((done) => setTimeout(done, 4000, "slow"));
    const got = await Promise.race([asked.catch((e: unknown) => e), slow]);
    return got === "slow" || got instanceof Error ? lastOne(got === "slow" ? "no answer yet" : got) : (got as Catalogue);
  }
  try {
    return await asked;
  } catch (e) {
    if (last) return lastOne(e);
    // a build shouldn't fail over it; on a live page the error leaves the last good one up
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.error("The work could not be read, so this build starts with the stand-ins.", e);
    return null;
  }
});

// a shoot still to come: a "Kreativity in progress" card in the story, and none of its work till Kay says it is ready
const soonSets = (c: Catalogue, where: "stills" | "motion"): WorkSet[] =>
  c.shoots
    .filter((s) => s.soon === where || s.soon === "both")
    .map((s) => ({ id: `soon-${s.id}`, title: s.title, sub: s.sub || (where === "stills" ? "In the darkroom" : "In the edit"), soon: true }));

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
  seconds: Math.round(v.seconds),
});

// one from each shoot in turn, so the first wall people see isn't all of one day
const inTurn = (groups: Shot[][]) => {
  const out: Shot[] = [];
  for (let i = 0; groups.some((g) => i < g.length); i++) for (const g of groups) if (g[i]) out.push(g[i]);
  return out;
};

function photography(words: Work, c: Catalogue): Work {
  const soon = soonSets(c, "stills");
  const shoots = c.shoots.filter((s) => s.shown && !s.soon && onShow(s).photos.length);
  if (!shoots.length) return { ...words, sets: [...soon, ...words.sets] };
  const sets: WorkSet[] = shoots.map((s) => {
    const films = onShow(s).videos;
    return {
      id: s.id,
      title: s.title,
      sub: s.sub || String(s.year),
      cover: s.cover ?? undefined,
      other: films.length ? { href: `${kreativeHome}/filmmaking?shoot=${s.id}${films.length === 1 ? `&open=${films[0].id}` : ""}`, label: `Watch the ${things(films.length, "video")}` } : undefined,
    };
  });
  const shots = inTurn(shoots.map((s, k) => onShow(s).photos.map((p, i) => ({ ...photoShot(p, s, i), other: sets[k].other }))));
  return { ...words, sets: [...soon, ...sets], shots };
}

function filmmaking(words: Work, c: Catalogue): Work {
  const soon = soonSets(c, "motion");
  const shoots = c.shoots.filter((s) => s.shown && !s.soon && onShow(s).videos.length);
  if (!shoots.length) return { ...words, sets: [...soon, ...words.sets] };
  const shots = inTurn(
    shoots.map((s) => {
      const { photos, videos } = onShow(s);
      const other = photos.length ? { href: `${kreativeHome}/photography?set=${s.id}`, label: `See the ${things(photos.length, "photo")}` } : undefined;
      return videos.map((v) => ({ ...videoShot(v, s), other }));
    }),
  );
  return {
    ...words,
    sets: [...soon, ...c.sets.filter((f) => shots.some((s) => s.set === f.id))],
    shoots: shoots.map((s) => ({ id: s.id, title: s.title, year: s.year, credits: s.credits })),
    shots,
  };
}

export async function getWork(): Promise<Work[]> {
  const c = await list();
  if (!c) return kreativeWork;
  return kreativeWork.map((w) => (w.slug === "photography" ? photography(w, c) : filmmaking(w, c)));
}

// what the story needs of it and no more, as the landing fetches /kreative ahead for everyone, many on
// mobile data: the sets that float through, an album's first photos, a film set's videos, and only the
// fields a card draws. The work pages have the rest
export function forStory(work: Work[]): Work[] {
  return work.map((w) => {
    const sets = [...w.sets.filter((s) => s.soon).slice(0, storySoon), ...w.sets.filter((s) => !s.soon).slice(0, storyPills)];
    const shots = sets.flatMap((s) => {
      const cover = coverOf(w, s.id);
      const all = w.shots.filter((x) => x.set === s.id);
      const strip = cover ? [cover, ...all.filter((x) => x !== cover)] : all;
      if (w.moving) return strip;
      // its prints are upright there (Deck), so the wide ones only come in when there is little else
      const upright = strip.filter((x) => aspect(x) < 1);
      return (upright.length > 3 ? upright : strip).slice(0, storyPictures);
    });
    return {
      ...w,
      shoots: undefined,
      sets: sets.map(({ id, title, sub, cover, soon }) => ({ id, title, sub, cover, soon })),
      shots: shots.map(({ id, set, ratio, tone, src, video, w, colour, from }) => ({ id, title: "", set, ratio, tone, src, video, w, colour, from })),
    };
  });
}

// the photo of Kay the kreative side opens on: the one chosen in the studio, or the one with the sax
export const heroPhoto = (h: Hero): HeroPhoto => ({ src: photoSrc(h.key), w: h.w, h: h.h, alt: h.alt || "Kay", cut: h.cut, face: [h.face.x, h.face.y, h.face.w], close: h.close, tone: h.cut ? undefined : h.tone });
// the photos on the studio's Hero page, the sax among them, in Kay's order, and how to go through them.
// The line under him comes with them. The page opens on the first: at random, a different first each time the page is made again (at
// most every five minutes, and on Publish), as the first photo is part of the page itself
export async function getHeroes(): Promise<{ photos: HeroPhoto[]; play: HeroPlay; line: string }> {
  const c = await list();
  if (!c) return { photos: [kreativeHero.photo], play: "one", line: kreativeHero.line };
  const line = c.heroLine || kreativeHero.line;
  const play = c.heroPlay ?? "random"; // not chosen yet: the rest in a new order, but always opening on the first
  const mine = new Map((c.heroes ?? []).map((h) => [h.id, h]));
  const photos = heroOrder(c).map((id) => (id === SAX ? kreativeHero.photo : heroPhoto(mine.get(id)!)));
  if (play === "one") return { photos: photos.slice(0, 1), play, line };
  if (c.heroPlay === "random") photos.unshift(...photos.splice(Math.floor(Math.random() * photos.length), 1));
  return { photos, play, line };
}

// the welcome a first visit opens on: which look, and its words, as Kay has them in the studio (in every
// page's own HTML, as it shows from the first paint)
export const getWelcome = async (): Promise<Greeting> => ({ ...welcome, ...(await list())?.welcome });

// the cards in "What I'm booked for", with what Kay has changed of them in the studio
export const offersOf = (c: Catalogue | null): Offer[] => kreativeOffers.map((o) => ({ ...o, ...c?.offers?.[o.code] }));
export const getOffers = async () => offersOf(await list());

// the privacy note, as Kay has it in the studio, or as it was first written
export const noteOf = (c: Catalogue | null): Note => {
  const { title, intro, changed, parts } = c?.privacy ?? privacyNote;
  return { title, intro, changed, parts };
};
export const getNote = async () => noteOf(await list());

/* The logos of who Kay has worked with, for one side of the site: those he has put on it, with a logo, in his order */
export type SiteBrand = { id: string; name: string; tone: string; colour: string; ground: string; w: number; h: number };
export async function getBrands(side: "engineer" | "kreative"): Promise<SiteBrand[]> {
  const c = await list();
  return (c?.brands ?? []).flatMap((b) =>
    b.shown && b.logo && onSide(b, side) ? [{ id: b.id, name: b.name, tone: logoSrc(b.logo.key, "tone"), colour: logoSrc(b.logo.key, "colour"), ground: b.logo.ground, w: b.logo.w, h: b.logo.h }] : [],
  );
}

