import { startLogo, startPhoto, startVideo } from "@/app/studio/actions";
import type { Box, BrandSide } from "@/lib/studio/types";

/*
 * Sending files. They go from the browser straight to the stores, never through the site, so a
 * big one is fine. A video goes in pieces: if the connection drops, only the piece being sent is
 * sent again, and it waits for the connection to come back.
 */

const PIECE = 8 * 1024 * 1024; // Mux takes multiples of 256 KB
const TRIES = 8;

type Sent = { status: number };

const send = (url: string, body: Blob, headers: Record<string, string>, onSent: (bytes: number) => void) =>
  new Promise<Sent>((done, fail) => {
    const x = new XMLHttpRequest(); // fetch can't say how much has gone
    x.open("PUT", url);
    for (const [k, v] of Object.entries(headers)) x.setRequestHeader(k, v);
    x.upload.onprogress = (e) => onSent(e.loaded);
    x.onload = () => done({ status: x.status });
    x.onerror = x.ontimeout = () => fail(new Error("The connection dropped."));
    x.send(body);
  });

const online = () =>
  navigator.onLine ? Promise.resolve() : new Promise<void>((done) => window.addEventListener("online", () => done(), { once: true }));

async function steady(go: () => Promise<Sent>, fine: (status: number) => boolean) {
  for (let i = 1; ; i++) {
    await online();
    try {
      const r = await go();
      if (fine(r.status)) return r;
      if (r.status < 500 && r.status !== 408 && r.status !== 429) throw Object.assign(new Error(`The store turned it away (${r.status}).`), { final: true });
      throw new Error(`The store said ${r.status}.`);
    } catch (e) {
      if (i === TRIES || (e as { final?: boolean }).final) throw e;
      await new Promise((r) => setTimeout(r, Math.min(20000, 700 * 2 ** i)));
    }
  }
}

const good = (s: number) => s >= 200 && s < 300;
type Tell = (part: number) => void; // 0 to 1

export async function sendPhoto(shoot: string, file: File, tell: Tell, what: { turn?: number; video?: string }) {
  const start = await startPhoto(shoot, file.name, file.type);
  if (!start.ok) throw new Error(start.error);
  const { url, key, original } = start.data;
  await steady(() => send(url, file, { "content-type": file.type }, (b) => tell((b / file.size) * 0.9)), good);
  const r = await fetch("/studio/photo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shoot, key, original, ...what }) });
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `The photo could not be developed (${r.status}).`);
  tell(1);
}

// a photo of Kay, for the kreative side to open on. Gives back its id
export async function sendHero(file: File, tell: Tell) {
  const start = await startPhoto("hero", file.name, file.type);
  if (!start.ok) throw new Error(start.error);
  const { url, key, original } = start.data;
  await steady(() => send(url, file, { "content-type": file.type }, (b) => tell((b / file.size) * 0.9)), good);
  const r = await fetch("/studio/hero", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, original, name: file.name }) });
  const made = (await r.json().catch(() => null)) as { id?: string; error?: string } | null;
  if (!r.ok || !made?.id) throw new Error(made?.error ?? `The photo could not be developed (${r.status}).`);
  return made.id;
}

// a logo, for a brand already there or for a new one. Gives back the brand's id
export async function sendLogo(file: File, tell: Tell, what: { brand?: string; name?: string; side?: BrandSide }) {
  const start = await startLogo(file.name, file.type);
  if (!start.ok) throw new Error(start.error);
  const { url, original } = start.data;
  await steady(() => send(url, file, { "content-type": file.type }, (b) => tell((b / file.size) * 0.8)), good);
  const r = await fetch("/studio/logo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ original, ...what }) });
  const made = (await r.json().catch(() => null)) as { id?: string; error?: string } | null;
  if (!r.ok || !made?.id) throw new Error(made?.error ?? `The logo could not be made (${r.status}).`);
  tell(1);
  return made.id;
}

// makes something again from its original: a photo with new blurs, or anything whose watermark has changed
export async function makeAgain(what: { shoot: string; id: string; video?: boolean; blurs?: Box[] }) {
  for (let i = 1; ; i++) {
    await online();
    const r = await fetch("/studio/again", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(what) }).catch(() => null);
    if (r?.ok) return;
    if (i === 4 || r?.status === 400 || r?.status === 401) throw new Error(((await r?.json().catch(() => null)) as { error?: string } | null)?.error ?? "It didn't go through. Try it again.");
    await new Promise((done) => setTimeout(done, 1500 * 2 ** i));
  }
}

export async function sendVideo(shoot: string, file: File, set: string, tell: Tell) {
  const start = await startVideo(shoot, file.name, set);
  if (!start.ok) throw new Error(start.error);
  for (let from = 0; from < file.size; from += PIECE) {
    const piece = file.slice(from, Math.min(file.size, from + PIECE));
    const range = { "content-range": `bytes ${from}-${from + piece.size - 1}/${file.size}` };
    await steady(() => send(start.data.url, piece, range, (b) => tell((from + b) / file.size)), (s) => good(s) || s === 308);
  }
  tell(1);
}
