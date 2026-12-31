"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasPassword, rightPassword } from "@/lib/studio/auth";
import { change, publishList, readList } from "@/lib/studio/catalogue";
import { cancelUpload, newUpload, removeAsset } from "@/lib/studio/mux";
import { undevelop } from "@/lib/studio/photos";
import { remove, uploadAddress } from "@/lib/studio/r2";
import { catchUp, retire, retireLogo, secret } from "@/lib/studio/remake";
import { guess, letIn, letOut, requireKay } from "@/lib/studio/session";
import { BRAND_SIDES, CLOSE, CREDIT_FIELDS, HERO_PLAY, heroOrder, LINE_MOST, NOTE_MOST, OFFER_MOST, onSide, marksOf, sameMark, SAX, SOON, SPOTS, slug, toMark, unused, WELCOME_LOOKS, WELCOME_MOST, type BrandSide, type Catalogue, type CreditField, type Credits, type FilmSet, type Greeting, type Hero, type HeroPlay, type Note, type NotePart, type OfferWord, type Photo, type Shoot, type Soon, type Video, type Watermark, type WelcomeLook } from "@/lib/studio/types";
import { kreativeOffers } from "@/lib/content";
import { noteOf, WORK_TAG } from "@/lib/work";

/*
 * Everything the studio can do. Each one checks it is Kay first, changes the draft, and brings the
 * page up to date. Nothing here touches the live site except publish(). What goes wrong comes
 * back as words for the page to show, as Next hides a thrown error's message on the live site.
 */

export type Done<T = void> = { ok: true; data: T } | { ok: false; error: string };

class Say extends Error {} // a message meant for Kay

async function act<T>(work: () => Promise<T>): Promise<Done<T>> {
  await requireKay();
  try {
    return { ok: true, data: await work() };
  } catch (e) {
    if (!(e instanceof Say)) console.error(e);
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong. Try that again." };
  }
}
const edit = <T>(fn: (list: Catalogue) => T) =>
  act(async () => {
    const out = await change(fn);
    updateTag(WORK_TAG);
    return out;
  });

const words = (x: unknown, most = 200) =>
  String(x ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, most);
const year = (x: unknown) => {
  const y = Math.round(Number(x));
  if (!(y >= 1990 && y <= 2100)) throw new Say("That year doesn't look right.");
  return y;
};
const shootOf = (list: Catalogue, id: string): Shoot => {
  const s = list.shoots.find((x) => x.id === id);
  if (!s) throw new Say("That shoot isn't in the studio any more. Reload the page.");
  return s;
};
// only the fields named here can be changed from a page
const only = <T extends object>(patch: Partial<T>, clean: { [K in keyof T]?: (x: unknown) => T[K] }): Partial<T> => {
  const out: Partial<T> = {};
  for (const k of Object.keys(clean) as (keyof T)[]) if (k in patch) out[k] = clean[k]!(patch[k]);
  return out;
};
// puts one before another, or last
const place = <T extends { id: string }>(xs: T[], id: string, before: string | null) => {
  const from = xs.findIndex((x) => x.id === id);
  if (from < 0 || id === before) return;
  const [it] = xs.splice(from, 1);
  const to = before === null ? -1 : xs.findIndex((x) => x.id === before);
  xs.splice(to < 0 ? xs.length : to, 0, it);
};

// ---------- The door ----------

export async function signIn(_: string | null, form: FormData): Promise<string | null> {
  const password = String(form.get("password") ?? "").slice(0, 400);
  if (!hasPassword()) return "The studio has no password yet. Run npm run studio:password in the project first.";
  const go = await guess();
  if ("wait" in go) return go.wait;
  if (!(await rightPassword(password, process.env.STUDIO_PASSWORD_HASH!))) return "That isn't it.";
  await go.right();
  await letIn();
  redirect("/studio");
}

export async function signOut() {
  await letOut();
  redirect("/studio/sign-in");
}

// ---------- Shoots ----------

const newShoot = (list: Catalogue, name: unknown, more: Pick<Shoot, "year" | "soon">) => {
  const title = words(name, 80);
  const id = slug(title);
  if (!id) throw new Say("Give the shoot a name first.");
  const shoot: Shoot = {
    id: unused(id, [...list.shoots.map((s) => s.id), "film", "watermark", "brands", "welcome", "booking", "privacy", "bin", "sign-in", "photo", "again", "mark", "tidy", "hero", "hero-photo", "logo"]),
    title,
    sub: "",
    shown: false,
    cover: null,
    note: "",
    photos: [],
    videos: [],
    ...more,
  };
  list.shoots.unshift(shoot);
  return shoot.id;
};

export async function addShoot(form: FormData) {
  const done = await edit((list) => newShoot(list, form.get("title"), { year: year(form.get("year")) }));
  if (done.ok) redirect(`/studio/${done.data}`);
  return done;
}

// one still to come: its card floats through the story until the shoot itself goes on the site
export const addSoon = async (title: string, side: Soon) =>
  edit((list) => {
    if (!SOON.includes(side)) throw new Say("Pick a side for it first.");
    return newShoot(list, title, { year: new Date().getFullYear(), soon: side });
  });

export const saveShoot = async (id: string, patch: Partial<Shoot>) =>
  edit((list) => {
    const s = shootOf(list, id);
    const clean = only<Shoot>(patch, {
      title: (x) => words(x, 80),
      sub: (x) => words(x, 80),
      year,
      shown: Boolean,
      soon: (x) => (SOON.includes(x as Soon) ? (x as Soon) : null),
      note: (x) => String(x ?? "").slice(0, 2000),
      cover: (x) => (s.photos.some((p) => p.id === x) ? String(x) : null),
    });
    if (clean.title === "") throw new Say("A shoot needs a name.");
    Object.assign(s, clean);
  });

// one of the credits shown with a shoot's videos. Empty, or null, takes it off
export const creditShoot = async (id: string, field: CreditField, value: string | null) =>
  edit((list) => {
    if (!CREDIT_FIELDS.some(([f]) => f === field)) throw new Say("That isn't one of the credits.");
    const s = shootOf(list, id);
    const said = String(value ?? "")
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n")
      .slice(0, 600);
    const credits: Credits = { ...s.credits };
    if (said) credits[field] = said;
    else delete credits[field];
    s.credits = Object.keys(credits).length ? credits : undefined;
  });

export const moveShoot = async (id: string, before: string | null) => edit((list) => place(list.shoots, id, before));

export async function removeShoot(id: string) {
  const done = await edit((list) => {
    const s = shootOf(list, id);
    if (s.photos.length || s.videos.length) throw new Say("It still has photos or videos, maybe in the bin. Delete those first.");
    list.shoots = list.shoots.filter((x) => x !== s);
  });
  if (done.ok) redirect("/studio");
  return done;
}

// ---------- Photos ----------

export const savePhotos = async (shoot: string, ids: string[], patch: Partial<Photo>) =>
  edit((list) => {
    const clean = only<Photo>(patch, { title: (x) => words(x, 80), alt: (x) => words(x, 300), shown: Boolean, pick: Boolean, binned: Boolean });
    for (const p of shootOf(list, shoot).photos) if (ids.includes(p.id)) Object.assign(p, clean);
  });

export const movePhoto = async (shoot: string, id: string, before: string | null) => edit((list) => place(shootOf(list, shoot).photos, id, before));

const KINDS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// where the browser sends one photo's original. /studio/photo develops it once it is there
export const startPhoto = async (shoot: string, name: string, type: string) =>
  act(async () => {
    const kind = KINDS[type];
    if (!kind) throw new Say(`${name} isn't a JPEG, PNG or WebP. Export it as a JPEG first.`);
    const file = `${slug(shoot)}/${slug(name.replace(/\.\w+$/, "")) || "photo"}-${randomBytes(6).toString("hex")}`; // an address nobody can guess, as a hidden photo has one too
    return { key: `p/${file}`, original: `originals/${file}.${kind}`, url: uploadAddress("private", `originals/${file}.${kind}`, type) };
  });

// ---------- Videos ----------

export const startVideo = async (shoot: string, name: string, set: string) =>
  act(async () => {
    const origin = (await headers()).get("origin") ?? "*";
    const mark = (await readList("draft")).watermark ?? null;
    const up = await newUpload(`${shoot}/${words(name, 100)}`, origin, mark);
    const id = await change((list) => {
      const s = shootOf(list, shoot);
      const base = slug(name.replace(/\.\w+$/, "")) || "video";
      const v: Video = {
        id: unused(
          base.startsWith(s.id) ? base : `${s.id}-${base}`,
          list.shoots.flatMap((x) => x.videos.map((y) => y.id)),
        ),
        state: "uploading",
        upload: up.id,
        asset: "",
        playback: "",
        w: 16,
        h: 9,
        seconds: 0,
        title: "",
        set: list.sets.find((x) => x.id === set)?.id ?? list.sets[0].id,
        still: null,
        poster: null,
        shown: true,
        binned: false,
        mark: mark?.id ?? "",
      };
      s.videos.push(v);
      return v.id;
    });
    updateTag(WORK_TAG);
    return { id, url: up.url };
  });

export const saveVideo = async (shoot: string, id: string, patch: Partial<Video>) =>
  edit((list) => {
    const v = shootOf(list, shoot).videos.find((x) => x.id === id);
    if (!v) throw new Say("That video isn't here any more. Reload the page.");
    if (v.poster && "poster" in patch) retire(list, { key: v.poster.key, w: v.poster.w, original: v.poster.original });
    Object.assign(
      v,
      only<Video>(patch, {
        title: (x) => words(x, 80),
        set: (x) => list.sets.find((f) => f.id === x)?.id ?? v.set,
        still: (x) => (x === null ? null : Math.min(Math.max(0, Math.round(Number(x) * 10) / 10 || 0), v.seconds)),
        poster: () => null, // taking its own cover off; putting one on goes through /studio/photo
        shown: Boolean,
        binned: Boolean,
      }),
    );
  });

export const moveVideo = async (shoot: string, id: string, before: string | null) => edit((list) => place(shootOf(list, shoot).videos, id, before));

// asks Mux how the ones still on their way are doing. Saves only if one has moved on
export const checkVideos = async () =>
  act(async () => {
    if ((await catchUp()).moved) updateTag(WORK_TAG);
  });

// ---------- The filmmaking page's sets ----------

export const addSet = async (title: string) =>
  edit((list) => {
    const name = words(title, 40);
    if (!slug(name)) throw new Say("Give the set a name first.");
    list.sets.push({
      id: unused(
        slug(name),
        list.sets.map((s) => s.id),
      ),
      title: name,
      sub: "",
    });
  });

export const saveSet = async (id: string, patch: Partial<FilmSet>) =>
  edit((list) => {
    const clean = only<FilmSet>(patch, { title: (x) => words(x, 40), sub: (x) => words(x, 80) });
    if (clean.title === "") throw new Say("A set needs a name.");
    const set = list.sets.find((s) => s.id === id);
    if (set) Object.assign(set, clean);
  });

export const moveSet = async (id: string, before: string | null) => edit((list) => place(list.sets, id, before));

export const removeSet = async (id: string) =>
  edit((list) => {
    if (list.sets.length === 1) throw new Say("Keep at least one set.");
    if (list.shoots.some((s) => s.videos.some((v) => v.set === id))) throw new Say("It still has videos in it. Move them to another set first.");
    list.sets = list.sets.filter((s) => s.id !== id);
  });

// ---------- The watermark ----------

const MARK = /^p\/mark\/[a-f0-9]{12}$/;

type Trying = Omit<Watermark, "id">;

// one as it can be kept: with the id it has if nothing about it has changed, so what carries it already is left alone
const asMark = (list: Catalogue, m: Trying): Watermark => {
  if (!MARK.test(m.key) || !(m.w > 0 && m.h > 0)) throw new Say("Upload the watermark again.");
  const made = {
    key: m.key,
    w: Math.round(m.w),
    h: Math.round(m.h),
    name: words(m.name, 120),
    spot: SPOTS.find((s) => s === m.spot) ?? "bottom left",
    size: Math.min(0.92, Math.max(0.04, Number(m.size) || 0.2)),
    strength: Math.min(1, Math.max(0.1, Number(m.strength) || 0.8)),
  };
  const had = marksOf(list).find((x) => x.key === m.key);
  return { id: had && sameMark(had, made) ? had.id : secret(), ...made };
};
const among = (list: Catalogue, m: Watermark) => {
  const all = marksOf(list);
  return all.some((x) => x.key === m.key) ? all.map((x) => (x.key === m.key ? m : x)) : [...all, m];
};
// what only the studio sees, so it leaves nothing to publish
const quietly = (fn: (list: Catalogue) => void) =>
  act(async () => {
    await change(fn, true);
    updateTag(WORK_TAG);
  });

// keeps one to choose from, without using it yet
export const keepWatermark = async (m: Trying) => quietly((list) => void (list.watermarks = among(list, asMark(list, m))));

// uses this one, or none. The page then goes through everything that hasn't got it (Desk's mark), a few at a time
export const putWatermark = async (m: Trying | null) =>
  edit((list) => {
    const made = m && asMark(list, m);
    list.watermarks = made ? among(list, made) : marksOf(list);
    list.watermark = made;
  });

// takes one off the choices. Its file stays, as Mux may still need it for a video that is on its way
export const dropWatermark = async (key: string) =>
  quietly((list) => {
    if (list.watermark?.key === key) throw new Say("That one is in use. Use another first, or take it off everything.");
    list.watermarks = marksOf(list).filter((x) => x.key !== key);
  });

// ---------- The kreative side's opening: the photos of Kay, and the line under him ----------

const heroOf = (list: Catalogue, id: string): Hero => {
  const h = list.heroes?.find((x) => x.id === id);
  if (!h) throw new Say("That photo isn't in the studio any more. Reload the page.");
  return h;
};
const part = (x: unknown, least = 0) => Math.min(1, Math.max(least, Number(x) || 0));

// where his face is in it, how close to go, and what is in it
export const placeHero = async (id: string, how: Pick<Hero, "face" | "close" | "alt">) =>
  edit((list) => {
    Object.assign(heroOf(list, id), {
      face: { x: part(how.face.x), y: part(how.face.y), w: part(how.face.w, 0.01) },
      close: Math.min(CLOSE[1], Math.max(CLOSE[0], Number(how.close) || 1)),
      alt: words(how.alt, 300),
    });
  });

// the order the site goes through them, and how: in that order, at random, or only the first
const arranged = (list: Catalogue, order: string[]) => {
  const all = heroOrder(list);
  const kept = order.filter((id, i) => all.includes(id) && order.indexOf(id) === i);
  list.heroOrder = [...kept, ...all.filter((id) => !kept.includes(id))];
  list.hero = list.heroOrder[0] === SAX ? null : list.heroOrder[0]; // what the site read before the order
};
// play: null leaves it as it is (not chosen yet, or unchanged)
export const arrangeHeroes = async (order: string[], play: HeroPlay | null) =>
  edit((list) => {
    if (play !== null && !HERO_PLAY.includes(play)) throw new Say("Choose how it goes through them first.");
    arranged(list, Array.isArray(order) ? order.map(String) : []);
    if (play) list.heroPlay = play;
  });

// the line under him, in both views
export const writeHeroLine = async (line: string) =>
  edit((list) => {
    const said = words(line, LINE_MOST);
    if (!said) throw new Say("Write a line first.");
    list.heroLine = said;
  });

export const dropHero = async (id: string) =>
  quietly((list) => {
    if (heroOrder(list)[0] === id) throw new Say("That one is first. Put another first, then remove it.");
    const h = heroOf(list, id);
    list.heroes = list.heroes?.filter((x) => x.id !== id);
    arranged(list, heroOrder(list));
    retire(list, { key: h.key, w: h.w, original: h.original });
  });

// ---------- The welcome: which look a first visit gets, and its words ----------

// the note keeps the lines Kay gave it, and one empty line at most between them
const lined = (x: unknown, most: number) =>
  String(x ?? "")
    .slice(0, most * 2)
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, most);

export const writeWelcome = async (patch: Partial<Greeting>) =>
  edit((list) => {
    const said = only<Greeting>(patch, {
      look: (x) => {
        if (!WELCOME_LOOKS.includes(x as WelcomeLook)) throw new Say("Pick one of the looks.");
        return x as WelcomeLook;
      },
      title: (x) => words(x, WELCOME_MOST.title),
      note: (x) => lined(x, WELCOME_MOST.note), // may be empty: then there is no note
      read: (x) => words(x, WELCOME_MOST.read),
      more: (x) => words(x, WELCOME_MOST.more),
      simple: (x) => words(x, WELCOME_MOST.simple),
      simpleLine: (x) => words(x, WELCOME_MOST.simpleLine),
      kreative: (x) => words(x, WELCOME_MOST.kreative),
      kreativeLine: (x) => words(x, WELCOME_MOST.kreativeLine),
    });
    for (const k of ["title", "read", "more", "simple", "kreative"] as const) if (said[k] === "") throw new Say("That one can't be empty.");
    list.welcome = { ...list.welcome, ...said };
  });

// back to the words the site came with (content.ts). The look stays as it is
export const firstWelcome = async () => edit((list) => void (list.welcome = list.welcome?.look ? { look: list.welcome.look } : undefined));

// ---------- The booking cards: their words, and who each was for ----------

export const writeOffer = async (code: string, patch: Partial<Record<OfferWord, string>>) =>
  edit((list) => {
    if (!kreativeOffers.some((o) => o.code === code)) throw new Say("That card isn't one of the four.");
    const said = only<Record<OfferWord, string>>(patch, {
      title: (x) => words(x, OFFER_MOST.title),
      body: (x) => words(x, OFFER_MOST.body),
      proof: (x) => words(x, OFFER_MOST.proof), // may be empty: then it doesn't show
    });
    if (said.title === "" || said.body === "") throw new Say("That one can't be empty.");
    list.offers = { ...list.offers, [code]: { ...list.offers?.[code], ...said } };
  });

export const firstOffers = async () => edit((list) => void delete list.offers);

// ---------- The privacy note: its words, and its parts ----------

// the whole note is kept from the first change to it, and every change dates it
const editNote = (fn: (note: Note) => void) =>
  edit((list) => {
    const note = structuredClone(noteOf(list));
    fn(note);
    list.privacy = { ...note, changed: new Date().toISOString().slice(0, 10) }; // Banjul keeps UTC
  });
const partOf = (note: Note, id: string) => {
  const p = note.parts.find((x) => x.id === id);
  if (!p) throw new Say("That part isn't in the note any more. Reload the page.");
  return p;
};
const named = (x: unknown, most: number) => {
  const name = words(x, most);
  if (!name) throw new Say("That one can't be empty.");
  return name;
};

export const writeNote = async (patch: Partial<Pick<Note, "title" | "intro">>) =>
  editNote((note) => void Object.assign(note, only<Pick<Note, "title" | "intro">>(patch, { title: (x) => named(x, NOTE_MOST.title), intro: (x) => words(x, NOTE_MOST.intro) })));

export const writePart = async (id: string, patch: Partial<Pick<NotePart, "title" | "body">>) =>
  editNote((note) => void Object.assign(partOf(note, id), only<Pick<NotePart, "title" | "body">>(patch, { title: (x) => named(x, NOTE_MOST.name), body: (x) => lined(x, NOTE_MOST.body) })));

export const addPart = async (title: string) =>
  editNote((note) => {
    if (note.parts.length >= NOTE_MOST.parts) throw new Say(`The note takes ${NOTE_MOST.parts} parts at most.`);
    const name = named(title, NOTE_MOST.name);
    note.parts.push({ id: unused(slug(name) || "part", note.parts.map((p) => p.id)), title: name, body: "" });
  });

export const movePart = async (id: string, before: string | null) =>
  editNote((note) => {
    partOf(note, id);
    place(note.parts, id, before);
  });

export const removePart = async (id: string) =>
  editNote((note) => {
    partOf(note, id);
    note.parts = note.parts.filter((p) => p.id !== id);
  });

// back to the words the site came with
export const firstNote = async () => edit((list) => void delete list.privacy);

// what is left to do. Read afresh, as the page's own list may be a moment behind
export const leftToMark = async () => act(async () => toMark(await readList("draft")));

// ---------- Brands: the logos of who Kay has worked with ----------

const LOGO_KINDS: Record<string, string> = { ...KINDS, "image/svg+xml": "svg" };
const brandOf = (list: Catalogue, id: string) => {
  const b = list.brands?.find((x) => x.id === id);
  if (!b) throw new Say("That one isn't in the studio any more.");
  return b;
};
const sideOf = (x: unknown): BrandSide => (BRAND_SIDES.some(([s]) => s === x) ? (x as BrandSide) : "engineer");

// where the browser sends a logo as Kay has it. /studio/logo makes it into the site's two pictures
export const startLogo = async (name: string, type: string) =>
  act(async () => {
    const kind = LOGO_KINDS[type];
    if (!kind) throw new Say(`${name} isn't a PNG, SVG, JPEG or WebP.`);
    const file = `${slug(name.replace(/\.\w+$/, "")) || "logo"}-${randomBytes(6).toString("hex")}`;
    return { original: `originals/logos/${file}.${kind}`, url: uploadAddress("private", `originals/logos/${file}.${kind}`, type) };
  });

// one still to get a logo: it waits in the studio, and shows once it has one
export const addBrand = async (name: string, side: BrandSide) =>
  edit((list) => {
    const called = words(name, 80);
    if (!called) throw new Say("Give it a name first.");
    const id = unused(slug(called) || "brand", (list.brands ?? []).map((b) => b.id));
    list.brands = [...(list.brands ?? []), { id, name: called, side: sideOf(side), shown: true, logo: null }];
    return id;
  });

export const nameBrand = async (id: string, name: string) =>
  edit((list) => {
    const called = words(name, 80);
    if (!called) throw new Say("It needs a name.");
    brandOf(list, id).name = called;
  });

export const sideBrand = async (id: string, side: BrandSide) => edit((list) => void (brandOf(list, id).side = sideOf(side)));
export const showBrand = async (id: string, on: boolean) => edit((list) => void (brandOf(list, id).shown = Boolean(on)));

// a place earlier or later among those on one side of the site
export const moveBrand = async (id: string, side: "engineer" | "kreative", by: -1 | 1) =>
  edit((list) => {
    const all = list.brands ?? [];
    const here = all.filter((b) => onSide(b, side));
    const i = here.findIndex((b) => b.id === id);
    const other = here[i + by];
    if (i < 0 || !other) return;
    const [a, b] = [all.indexOf(here[i]), all.indexOf(other)];
    [all[a], all[b]] = [all[b], all[a]];
  });

export const dropBrand = async (id: string) =>
  edit((list) => {
    const b = brandOf(list, id);
    list.brands = list.brands?.filter((x) => x.id !== id);
    if (b.logo) retireLogo(list, b.logo);
  });

// ---------- The bin ----------

// gone from the stores too, so it can't be undone. Never while the live site still shows it
type Gone = { shoot: string; id: string };
const wipe = async (x: Photo | Video) => {
  if ("key" in x) {
    await undevelop(x.key, x.w);
    return remove("private", x.original);
  }
  if (x.next) await removeAsset(x.next.asset);
  if (x.asset) await removeAsset(x.asset);
  else await cancelUpload(x.upload);
  if (x.poster) {
    await undevelop(x.poster.key, x.poster.w);
    await remove("private", x.poster.original);
  }
};
const forget = (gone: Gone[]) =>
  change((list) => {
    for (const { shoot, id } of gone) {
      const now = shootOf(list, shoot);
      now.photos = now.photos.filter((p) => p.id !== id);
      now.videos = now.videos.filter((v) => v.id !== id);
      if (now.cover === id) now.cover = null;
    }
  });
// what the live site still shows can't go yet
const stillLive = async () => {
  const live = (await readList("live")).shoots;
  return ({ shoot, id }: Gone) => live.some((s) => s.id === shoot && [...s.photos, ...s.videos].some((x) => x.id === id && !x.binned));
};

export const deleteForGood = async (shoot: string, id: string) =>
  act(async () => {
    const s = shootOf(await readList("draft"), shoot);
    const x = [...s.photos, ...s.videos].find((y) => y.id === id && y.binned);
    if (!x) throw new Say("That isn't in the bin.");
    if ((await stillLive())({ shoot, id })) throw new Say("The live site still has it. Publish first, then delete it.");
    await wipe(x);
    await forget([{ shoot, id }]);
    updateTag(WORK_TAG);
  });

// everything in the bin (or one shoot's part of it), a few at a time, for good
const AT_ONCE = 6;
const MOST = 120; // in one press: a long bin takes a second press
export const emptyBin = async (shoot: string | null) =>
  act(async () => {
    const live = await stillLive();
    const all = (await readList("draft")).shoots.filter((s) => !shoot || s.id === shoot).flatMap((s) => [...s.photos, ...s.videos].filter((x) => x.binned).map((x) => ({ shoot: s.id, id: x.id, x })));
    const held = all.filter(live);
    const todo = all.filter((g) => !live(g)).slice(0, MOST);
    const gone: Gone[] = [];
    const queue = [...todo];
    await Promise.all(
      Array.from({ length: AT_ONCE }, async () => {
        for (let g = queue.shift(); g; g = queue.shift()) {
          try {
            await wipe(g.x);
            gone.push({ shoot: g.shoot, id: g.id });
          } catch (e) {
            console.error(e);
          }
        }
      }),
    );
    if (gone.length) await forget(gone);
    updateTag(WORK_TAG);
    const left = all.length - held.length - gone.length;
    const notes = [held.length && `${held.length} still on the live site: publish first, then delete ${held.length === 1 ? "it" : "them"}.`, left && `${left} still to go: press it again.`].filter(Boolean);
    if (notes.length) throw new Say(`Deleted ${gone.length}. ${notes.join(" ")}`);
    return gone.length;
  });

// ---------- The live site ----------

export const publish = async () =>
  act(async () => {
    const left = toMark(await readList("draft")).length;
    if (left) throw new Say(`The watermark isn't right on everything yet: ${left} to go. Finish that under Watermark first.`);
    await publishList();
    updateTag(WORK_TAG);
  });
