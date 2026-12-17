/*
 * npm run studio:import -- "<content folder>" [--go] [--only shoot,shoot] [--photos]
 * Puts Kay's arranged folder into the studio: content-index.csv says what each file is, and
 * content-titles.json holds the titles people see. Without --go it only says what it would do.
 *
 * Everything goes to the draft, never to the live site: Publish in the studio does that. What is
 * in the studio already is left alone, so it can be stopped and run again.
 */
import { randomBytes } from "node:crypto";
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { open } from "node:fs/promises";
import { createInterface } from "node:readline";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";
import { change, readList } from "../../src/lib/studio/catalogue.ts";
import { newUpload } from "../../src/lib/studio/mux.ts";
import { develop } from "../../src/lib/studio/photos.ts";
import { put } from "../../src/lib/studio/r2.ts";
import { catchUp } from "../../src/lib/studio/remake.ts";
import type { Box, Photo, Shoot, Video } from "../../src/lib/studio/types.ts";

const { values: said, positionals } = parseArgs({ allowPositionals: true, options: { go: { type: "boolean" }, photos: { type: "boolean" }, only: { type: "string" } } });
const [folder] = positionals;
const { go, photos: photosOnly } = said;
const only = said.only?.split(",");
if (!folder) throw new Error("Say which folder: npm run studio:import -- <content folder>");

type Row = { new_path: string; shoot: string; kind: "image" | "video"; role: string; date: string; size: string };
type Titles = {
  shoots: Record<string, { title: string; sub?: string; note?: string; shown?: boolean }>;
  videos: Record<string, { title?: string; shown?: boolean }>;
  skip: Record<string, string>; // a file's path, and why it stays behind
  blurs?: Record<string, [number, number, number, number][]>; // what to blur in a photo: x, y, width, height, in parts of it
  twins: Record<string, string>; // a pick, and the same frame in its album: the pick takes its place, the other goes in hidden
};

// the index is plain: a comma inside a name is the only thing that brings quotes
const cells = (line: string) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, "").replace(/""/g, '"'));
const rows: Row[] = [];
let heads: string[] = [];
for await (const line of createInterface({ input: createReadStream(join(folder, "content-index.csv")) })) {
  const c = cells(line.replace(/^﻿/, "").trimEnd());
  if (!heads.length) heads = c;
  else if (line.trim()) rows.push(Object.fromEntries(heads.map((h, i) => [h, c[i] ?? ""])) as unknown as Row);
}
const titles = JSON.parse(readFileSync(join(folder, "content-titles.json"), "utf8")) as Titles;

const name = (r: Row) => basename(r.new_path, extname(r.new_path));
const setOf = (r: Row) => {
  const [, place] = r.new_path.split("/");
  if (place === "bts" || /(^|-)bts(-|$)/.test(r.role)) return "behind-the-scenes";
  return place === "brands" ? "brand-ads" : place === "reels" || place === "kaythekreative" ? "reels" : "films";
};

// photography's images are photos. Images beside a video are its covers and stills: a cover goes on
// its video, and the rest stay in the folder. `me` stays there too
const work = rows.filter((r) => !titles.skip[r.new_path] && (!only || only.includes(r.shoot)));
const twinOf = new Map(Object.entries(titles.twins).map(([pick, twin]) => [twin, pick]));
const isPick = (r: Row) => r.role === "select";
const isHidden = (r: Row) => twinOf.has(name(r)) || (r.role !== "photo" && r.role !== "select"); // or a snap of the making of it
const inAlbums = work.filter((r) => r.kind === "image" && r.new_path.startsWith("photography/"));
const photos = [...inAlbums.filter((r) => isPick(r) && !titles.twins[name(r)]), ...inAlbums.filter((r) => !isPick(r)).flatMap((r) => [...inAlbums.filter((p) => name(p) === twinOf.get(name(r))), r])];
// the piece itself first, then who is in it, then what led up to it, then how it was made
const rank = (r: Row) => (setOf(r) === "behind-the-scenes" ? 4 : /teaser/.test(r.role) ? 3 : /trailer/.test(r.role) ? 2 : /^intro-the/.test(r.role) ? 1 : 0);
const videos = photosOnly ? [] : work.filter((r) => r.kind === "video").sort((a, b) => rank(a) - rank(b));
const coverOf = (v: Row) => work.find((r) => r.kind === "image" && r.new_path.startsWith("videography/") && name(r) === `${name(v)}-cover`);

// from the whole index, so a shoot sent on its own still knows its place among the rest
const latest = (shoot: string) => rows.filter((r) => r.shoot === shoot && !titles.skip[r.new_path] && (r.kind === "video" || r.new_path.startsWith("photography/"))).map((r) => r.date).sort().at(-1) ?? "";
const firstPhoto = (shoot: string) => photos.filter((r) => r.shoot === shoot).map((r) => r.date).sort().at(0);
const shoots = [...new Set([...photos, ...videos].map((r) => r.shoot))].sort((a, b) => latest(b).localeCompare(latest(a)));

const missing = shoots.filter((s) => !titles.shoots[s]);
if (missing.length) throw new Error(`No title in content-titles.json for: ${missing.join(", ")}`);
const lost = [...photos, ...videos].filter((r) => !existsSync(join(folder, r.new_path)));
if (lost.length) throw new Error(`In the index but not in the folder: ${lost.map((r) => r.new_path).join(", ")}`);

const before = await readList("draft");
const have = new Set(before.shoots.flatMap((s) => [...s.photos, ...s.videos].map((x) => x.id)));
const mb = (rs: Row[]) => `${Math.round(rs.reduce((n, r) => n + Number(r.size), 0) / 1e6)} MB`;

console.log(`${shoots.length} shoots, ${photos.length} photos (${mb(photos)}), ${videos.length} videos (${mb(videos)})\n`);
for (const s of shoots) {
  const t = titles.shoots[s];
  const ps = photos.filter((r) => r.shoot === s);
  const vs = videos.filter((r) => r.shoot === s);
  console.log(`${(firstPhoto(s) ?? latest(s)).slice(0, 4)}  ${t.title}  [${s}]  ${ps.length} photos, ${vs.length} videos${t.shown === false ? "  PUT AWAY" : ""}`);
  const hidden = ps.filter(isHidden).length;
  const picks = ps.filter(isPick).length;
  if (picks || hidden) console.log(`        ${picks} circled, ${hidden} hidden`);
  for (const v of vs) console.log(`        ${setOf(v).padEnd(18)} ${titles.videos[name(v)]?.title || t.title}${coverOf(v) ? "  (with its cover)" : ""}${titles.videos[name(v)]?.shown === false ? "  PUT AWAY" : ""}`);
}
if (!go) {
  console.log("\nNothing has been sent. Add --go to send it.");
  process.exit(0);
}

await change((list) => {
  for (const s of shoots)
    if (!list.shoots.some((x) => x.id === s)) {
      const t = titles.shoots[s];
      const shoot: Shoot = { id: s, title: t.title, sub: t.sub ?? "", year: Number((firstPhoto(s) ?? latest(s)).slice(0, 4)), shown: t.shown ?? true, cover: null, note: t.note ?? "", photos: [], videos: [] };
      const older = list.shoots.findIndex((x) => latest(x.id) < latest(s)); // newest first
      list.shoots.splice(older < 0 ? list.shoots.length : older, 0, shoot);
    }
});
const into = (list: { shoots: Shoot[] }, id: string) => list.shoots.find((s) => s.id === id)!;
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const secret = () => randomBytes(6).toString("hex");
const mark = before.watermark ?? null;
const blursOf = (r: Row) => (titles.blurs?.[name(r)] ?? []).map(([x, y, w, h]): Box => ({ x, y, w, h }));
const failed: string[] = [];

// photos: a few at a time, saved shoot by shoot and in the folder's order
for (const s of shoots) {
  const todo = photos.filter((r) => r.shoot === s && !have.has(name(r)));
  const done = new Map<Row, Photo>();
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let r = queue.shift(); r; r = queue.shift()) {
        try {
          const ext = extname(r.new_path).toLowerCase();
          const file = `${s}/${name(r)}-${secret()}`;
          const bytes = new Uint8Array(readFileSync(join(folder, r.new_path)));
          const original = `originals/${file}${ext === ".jpeg" ? ".jpg" : ext}`;
          await put("private", original, bytes, TYPES[ext]);
          const blurs = blursOf(r);
          const made = await develop(bytes, `p/${file}`, { blurs, mark });
          done.set(r, { id: name(r), key: `p/${file}`, original, ...made, title: "", alt: "", shown: !isHidden(r), pick: isPick(r), binned: false, blurs, mark: mark?.id ?? "" });
        } catch (e) {
          failed.push(`${r.new_path}: ${(e as Error).message}`);
        }
      }
    }),
  );
  if (done.size)
    await change((list) => {
      const shoot = into(list, s);
      shoot.photos.push(...todo.flatMap((r) => done.get(r) ?? []));
      shoot.cover ??= shoot.photos.find((p) => p.pick)?.id ?? null;
    });
  if (todo.length) console.log(`${titles.shoots[s].title}: ${done.size} of ${todo.length} photos in`);
}

// videos: one at a time, in pieces, so a dropped connection only costs the piece it was on
const PIECE = 16 * 1024 * 1024;
async function sendInPieces(path: string, url: string) {
  const file = await open(path);
  try {
    const { size } = await file.stat();
    for (let from = 0; from < size; from += PIECE) {
      const piece = new Uint8Array(Math.min(PIECE, size - from));
      await file.read(piece, 0, piece.length, from);
      for (let i = 1; ; i++) {
        const r = await fetch(url, { method: "PUT", body: piece, headers: { "content-range": `bytes ${from}-${from + piece.length - 1}/${size}` }, redirect: "manual" }).catch(() => null);
        if (r && (r.ok || r.status === 308)) break;
        if (i === 8) throw new Error(`stopped at ${Math.round((from / size) * 100)}% (${r?.status ?? "no connection"})`);
        await new Promise((d) => setTimeout(d, 1000 * 2 ** i));
      }
    }
  } finally {
    await file.close();
  }
}
for (const r of videos.filter((x) => !have.has(name(x)))) {
  try {
    const up = await newUpload(`${r.shoot}/${name(r)}`, "https://kaythekreative.dev", mark);
    await sendInPieces(join(folder, r.new_path), up.url);
    let poster: Video["poster"] = null;
    const cover = coverOf(r);
    if (cover) {
      const file = `${r.shoot}/${name(cover)}-${secret()}`;
      const ext = extname(cover.new_path).toLowerCase();
      const original = `originals/${file}${ext === ".jpeg" ? ".jpg" : ext}`;
      const bytes = new Uint8Array(readFileSync(join(folder, cover.new_path)));
      await put("private", original, bytes, TYPES[ext]);
      poster = { key: `p/${file}`, original, mark: mark?.id ?? "", w: (await develop(bytes, `p/${file}`, { mark })).w };
    }
    const t = titles.videos[name(r)] ?? {};
    const v: Video = { id: name(r), state: "uploading", upload: up.id, asset: "", playback: "", w: 16, h: 9, seconds: 0, title: t.title ?? "", set: setOf(r), still: null, poster, shown: t.shown ?? true, binned: false, mark: mark?.id ?? "" };
    await change((list) => into(list, r.shoot).videos.push(v));
    console.log(`Sent ${name(r)}`);
  } catch (e) {
    failed.push(`${r.new_path}: ${(e as Error).message}`);
  }
}

// and wait for Mux to have them ready
for (let i = 0; i < 120; i++) {
  if (!(await catchUp()).left) break;
  await new Promise((d) => setTimeout(d, 10000));
}

console.log(failed.length ? `\nThese didn't make it. Run the same again to retry them:\n${failed.join("\n")}` : "\nEverything is in the studio's draft.");
