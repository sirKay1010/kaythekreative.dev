import { randomBytes } from "node:crypto";
import { change, readList } from "./catalogue.ts";
import { newCopy, progress, removeAsset } from "./mux.ts";
import { develop, undevelop } from "./photos.ts";
import { get, remove } from "./r2.ts";
import { LOGO_FILES, type Box, type Catalogue, type Logo, type Old, type Photo, type Shoot, type Video } from "./types.ts";

/*
 * Making something again from its clean original: with a blur, with the watermark, or without
 * either. The new one goes to an address of its own and takes the old one's place in the list. The
 * old one is kept until nothing shows it: the live site may, until the next Publish.
 */

export const secret = () => randomBytes(6).toString("hex"); // an address nobody can guess

const find = (c: Catalogue, shoot: string, id: string): { s?: Shoot; p?: Photo; v?: Video } => {
  const s = c.shoots.find((x) => x.id === shoot);
  return { s, p: s?.photos.find((x) => x.id === id), v: s?.videos.find((x) => x.id === id) };
};
type Gone = { key: string; w: number; original?: string } | { asset: string } | { files: string[]; original?: string };
export const retire = (c: Catalogue, ...gone: Gone[]) => void (c.old = [...(c.old ?? []), ...gone.map((g): Old => ({ ...g, at: Date.now() }))]);
// a logo's pictures and the file Kay sent, to clear once nothing shows them
export const retireLogo = (c: Catalogue, logo: Logo) => retire(c, { files: LOGO_FILES.map((f) => `${logo.key}/${f}.webp`), original: logo.original });
const fresh = (key: string) => key.replace(/-[a-f0-9]{12}$/, "") + `-${secret()}`;

// blurs: the new ones; left out, the photo keeps those it has
export async function remakePhoto(shoot: string, id: string, blurs?: Box[]) {
  for (let i = 0; i < 4; i++) {
    const list = await readList("draft");
    const was = find(list, shoot, id).p;
    if (!was) throw new Error("That photo isn't in the studio any more.");
    const mark = list.watermark ?? null;
    const how = { blurs: blurs ?? was.blurs ?? [], mark };
    const key = fresh(was.key);
    const made = await develop(await get("private", was.original), key, how);
    const landed = await change((now) => {
      const p = find(now, shoot, id).p;
      if (p?.key !== was.key) return retire(now, { key, w: made.w }), false; // something else remade it meanwhile: look again
      retire(now, { key: was.key, w: was.w });
      Object.assign(p, made, { key, blurs: how.blurs, mark: mark?.id ?? "" });
      return true;
    });
    if (landed) return;
  }
  throw new Error("That photo is busy. Try it again in a moment.");
}

// a video's cover is done here; the video itself is asked for, and swapped in by catchUp once Mux has made it
export async function remakeVideo(shoot: string, id: string) {
  const list = await readList("draft");
  const { v } = find(list, shoot, id);
  if (!v) throw new Error("That video isn't in the studio any more.");
  const mark = list.watermark ?? null;
  const want = mark?.id ?? "";
  if (v.poster && v.poster.mark !== want) {
    const was = v.poster;
    const key = fresh(was.key);
    const { w } = await develop(await get("private", was.original), key, { mark });
    await change((now) => {
      const x = find(now, shoot, id).v;
      if (x?.poster?.key !== was.key) return retire(now, { key, w });
      retire(now, { key: was.key, w: was.w });
      x.poster = { ...was, key, w, mark: want };
    });
  }
  if (v.state !== "ready" || (v.next ? v.next.mark : (v.mark ?? "")) === want) return;
  if (v.next && (v.mark ?? "") === want) {
    // Kay has gone back to the one it has, so the copy on its way isn't wanted
    const { asset } = v.next;
    return change((now) => {
      const x = find(now, shoot, id).v;
      if (x?.next?.asset !== asset) return;
      retire(now, { asset });
      x.next = null;
    }, true);
  }
  const asset = await newCopy(v.asset, `${shoot}/${id}`, mark);
  await change((now) => {
    const x = find(now, shoot, id).v;
    if (!x || x.asset !== v.asset || x.next?.asset !== v.next?.asset) return retire(now, { asset });
    if (x.next) retire(now, { asset: x.next.asset });
    x.next = { asset, mark: want };
  }, true);
}

const onTheWay = (v: Video) => v.state === "uploading" || v.state === "preparing" || Boolean(v.next);
export const waiting = (c: Catalogue) => c.shoots.some((s) => s.videos.some(onTheWay));

// asks Mux how the ones on their way are doing. Saves only if one has moved on
export async function catchUp() {
  const videos = (await readList("draft")).shoots.flatMap((s) => s.videos.filter(onTheWay));
  const news = new Map<string, Partial<Video>>();
  const copies = new Map<string, Partial<Video>>();
  for (const v of videos) {
    if (v.next) copies.set(v.next.asset, await progress({ ...v, asset: v.next.asset, still: v.still ?? 0 }));
    else {
      const now = await progress(v);
      if (Object.entries(now).some(([k, x]) => v[k as keyof Video] !== x)) news.set(v.upload, now);
    }
  }
  const done = [...copies].filter(([, c]) => c.state === "ready" || c.state === "failed");
  if (!news.size && !done.length) return { left: videos.length > 0, moved: false };
  return change((list) => {
    for (const s of list.shoots)
      for (const v of s.videos) {
        if (!v.next) Object.assign(v, news.get(v.upload));
        const copy = v.next && copies.get(v.next.asset);
        if (!v.next || (copy?.state !== "ready" && copy?.state !== "failed")) continue;
        if (copy.state === "ready") {
          retire(list, { asset: v.asset });
          Object.assign(v, { asset: v.next.asset, playback: copy.playback, mark: v.next.mark });
        } else retire(list, { asset: v.next.asset }); // it stays as it was, and is still counted as left to do
        v.next = null;
      }
    return { left: waiting(list), moved: true };
  });
}

/*
 * Clears what has been replaced, once neither list shows it and pages opened before the change
 * have had time to move on. Anything cleared can be made again from its original.
 */
const WAIT = 10 * 60 * 1000;
const shows = (c: Catalogue, o: Old) =>
  "files" in o
    ? Boolean(c.brands?.some((b) => b.logo && o.files.some((f) => f.startsWith(`${b.logo?.key}/`))))
    : ("key" in o && c.heroes?.some((h) => h.key === o.key)) ||
      c.shoots.some((s) => ("key" in o ? s.photos.some((p) => p.key === o.key) || s.videos.some((v) => v.poster?.key === o.key) : s.videos.some((v) => v.asset === o.asset || v.next?.asset === o.asset)));
const nameOf = (o: Old) => ("files" in o ? o.files[0] : "key" in o ? o.key : o.asset);

const AT_A_TIME = 60;

// says if there is more to clear
export async function clearOld() {
  const draft = await readList("draft");
  if (!draft.old?.some((o) => Date.now() - o.at > WAIT)) return false;
  const live = await readList("live");
  const ripe = draft.old.filter((o) => Date.now() - o.at > WAIT && !shows(live, o) && !shows(draft, o));
  const line = ripe.slice(0, AT_A_TIME);
  const gone = new Set<string>();
  const next = async () => {
    for (let o = line.shift(); o; o = line.shift()) {
      await ("files" in o ? Promise.all(o.files.map((f) => remove("media", f))) : "key" in o ? undevelop(o.key, o.w) : removeAsset(o.asset));
      if (!("asset" in o) && o.original) await remove("private", o.original);
      gone.add(nameOf(o));
    }
  };
  await Promise.all(Array.from({ length: 4 }, next));
  if (gone.size) await change((list) => void (list.old = list.old?.filter((o) => !gone.has(nameOf(o)))), true);
  return ripe.length > AT_A_TIME;
}
