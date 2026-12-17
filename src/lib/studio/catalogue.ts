import { randomUUID } from "node:crypto";
import { HOME, r2, put, StoreError } from "./r2.ts";
import { emptyCatalogue, type Catalogue } from "./types.ts";

/*
 * The list of everything, as two files in the private bucket:
 *   studio/draft.json   what the studio changes, and what localhost and the preview site show
 *   studio/live.json    what kaythekreative.dev shows: a copy of the draft, made by Publish
 * Every published copy is also kept in studio/history, so an earlier one can be brought back.
 *
 * Two things saving at once (two uploads finishing together, two open tabs) can't undo each
 * other: a save only lands on the version it was made from, and otherwise starts again from the
 * newer one. Each save leaves its mark in the list, so if the connection drops before the store
 * answers, the next go can see whether it landed, and doesn't make the same change twice.
 */

const FILE = { draft: `${HOME}/draft.json`, live: `${HOME}/live.json` };

async function read(which: keyof typeof FILE): Promise<{ list: Catalogue; tag: string | null }> {
  const r = await r2("GET", "private", FILE[which]);
  if (r.status === 404) return { list: emptyCatalogue(), tag: null };
  if (!r.ok) throw new StoreError(`Reading the ${which} list: the store said ${r.status}.`);
  // sent compressed, the version's tag comes marked as weak (W/"..."), which a save can't be matched against
  return { list: (await r.json()) as Catalogue, tag: r.headers.get("etag")?.replace(/^W\//, "") ?? null };
}

export const readList = async (which: keyof typeof FILE) => (await read(which)).list;

const TRIES = 10;

// quiet: housekeeping, which leaves nothing to publish
export async function change<T>(edit: (list: Catalogue) => T, quiet = false): Promise<T> {
  const mark = randomUUID();
  let last: { out: T } | null = null; // what the edit gave back, if a save went out and nobody answered
  for (let i = 0; i < TRIES; i++) {
    const { list, tag } = await read("draft");
    if (last && list.saves?.includes(mark)) return last.out;
    const out = edit(list);
    list.saves = [...(list.saves ?? []), mark].slice(-30);
    if (!quiet) list.rev++;
    list.savedAt = new Date().toISOString();
    const r = await r2("PUT", "private", FILE.draft, {
      body: JSON.stringify(list),
      headers: { "content-type": "application/json", ...(tag ? { "if-match": tag } : { "if-none-match": "*" }) },
    }).catch(() => null);
    if (r?.ok) return out;
    if (!r || r.status >= 500) last = { out };
    else if (r.status !== 412 && r.status !== 409) throw new StoreError(`Saving: the store said ${r.status}.`);
    await new Promise((done) => setTimeout(done, 60 * (i + 1) * (0.5 + Math.random())));
  }
  throw new StoreError("Too many changes at once. Nothing was lost: try that last one again.");
}

export async function publishList() {
  // the live site takes up to five minutes to notice, so what this replaces is kept a while longer (clearOld)
  await change((list) => void (list.old = list.old?.map((o) => ({ ...o, at: Date.now() }))), true);
  const { list } = await read("draft");
  const body = JSON.stringify(list);
  await put("private", `${HOME}/history/${new Date().toISOString().replace(/[:.]/g, "-")}.json`, body, "application/json");
  await put("private", FILE.live, body, "application/json");
}
