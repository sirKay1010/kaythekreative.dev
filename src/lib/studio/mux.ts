import { clearMoment } from "./photos.ts";
import { steady } from "./r2.ts";
import { INSET, markBox, markSrc, type Video, type Watermark } from "./types.ts";

/*
 * Mux: it takes a video once and plays it at whatever size a visitor's connection can carry.
 * Kept to what costs nothing to prepare: "basic" quality, 1080p at most. Storing Kay's whole
 * library is about 25 cents a month, inside the $20 credit, and the first 100,000 minutes
 * watched each month are free.
 */

const auth = () => {
  const { MUX_TOKEN_ID: id, MUX_TOKEN_SECRET: secret } = process.env;
  if (!id || !secret) throw new Error("MUX_TOKEN_ID and MUX_TOKEN_SECRET are missing. They belong in .env.local here, and in Vercel's environment variables.");
  return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
};

async function mux<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  const r = await steady(`https://api.mux.com/video/v1/${path}`, { ...init, cache: "no-store", headers: { authorization: auth(), "content-type": "application/json" } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Mux said ${r.status}. ${((await r.json().catch(() => null)) as { error?: { messages?: string[] } } | null)?.error?.messages?.join(" ") ?? ""}`.trim());
  return r.status === 204 ? null : ((await r.json()) as { data: T }).data;
}

/*
 * Kay's watermark, which Mux puts into the video itself (its stills and previews too). It measures
 * in pixels as if every video were 1080 on its shorter side, so a video needn't be measured first.
 */
const px = (n: number) => `${Math.round(n)}px`;
const overlay = (m: Watermark | null) => {
  if (!m) return [];
  const [up, across] = m.spot === "middle" ? ["middle", "center"] : m.spot.split(" ");
  const inset = m.spot === "middle" ? 0 : 1080 * INSET;
  return [{ url: markSrc(m.key), overlay_settings: { vertical_align: up, vertical_margin: px(inset), horizontal_align: across, horizontal_margin: px(inset), width: px(markBox(1080, 1080, m).w), opacity: `${Math.round(m.strength * 100)}%` } }];
};
const settings = (name: string) => ({ playback_policies: ["public"], video_quality: "basic", max_resolution_tier: "1080p", passthrough: name, meta: { title: name } });

// an address to send one video to
export const newUpload = async (name: string, origin: string, mark: Watermark | null) => {
  const up = await mux<{ id: string; url: string }>("uploads", {
    method: "POST",
    body: JSON.stringify({ cors_origin: origin, new_asset_settings: { ...settings(name), ...(mark && { inputs: overlay(mark) }) } }),
  });
  if (!up) throw new Error("Mux gave no address to send the video to.");
  return up;
};

// the same video again with another watermark, or none. Mux keeps the picture and the mark apart, so they don't pile up
export const newCopy = async (asset: string, name: string, mark: Watermark | null) => {
  const made = await mux<{ id: string }>("assets", { method: "POST", body: JSON.stringify({ ...settings(name), inputs: [{ url: `mux://assets/${asset}` }, ...overlay(mark)], copy_overlays: false }) });
  if (!made) throw new Error("Mux couldn't find that video to copy.");
  return made.id;
};

type Upload = { status: "waiting" | "asset_created" | "errored" | "cancelled" | "timed_out"; asset_id?: string };
type Asset = {
  status: "preparing" | "ready" | "errored";
  playback_ids?: { id: string; policy: string }[];
  duration?: number;
  aspect_ratio?: string;
  tracks?: { type: string; max_width?: number; max_height?: number }[];
};

// where a video has got to, as the fields that have changed
export async function progress(v: Pick<Video, "asset" | "upload" | "still" | "poster">): Promise<Partial<Video>> {
  let asset = v.asset;
  if (!asset) {
    const up = await mux<Upload>(`uploads/${v.upload}`);
    if (!up || up.status === "errored" || up.status === "cancelled" || up.status === "timed_out") return { state: "failed" };
    if (!up.asset_id) return {};
    asset = up.asset_id;
  }
  const a = await mux<Asset>(`assets/${asset}`);
  if (!a || a.status === "errored") return { asset, state: "failed" };
  const playback = a.playback_ids?.find((p) => p.policy === "public")?.id ?? "";
  if (a.status !== "ready" || !playback) return { asset, playback, state: "preparing" };
  // the shape as it is watched: a phone's upright video is often stored on its side
  const [rw, rh] = (a.aspect_ratio ?? "16:9").split(":").map(Number);
  const track = a.tracks?.find((t) => t.type === "video");
  const long = Math.max(track?.max_width ?? 1920, track?.max_height ?? 1080);
  const [w, h] = rw >= rh ? [long, Math.round((long * rh) / rw)] : [Math.round((long * rw) / rh), long];
  const seconds = Math.round(a.duration ?? 0);
  return { asset, playback, state: "ready", w, h, seconds, still: v.still ?? (v.poster ? null : await clearMoment(playback, seconds)) };
}

export const removeAsset = (asset: string) => mux(`assets/${asset}`, { method: "DELETE" });
export const cancelUpload = (id: string) => mux(`uploads/${id}/cancel`, { method: "PUT" }).catch(() => null);
