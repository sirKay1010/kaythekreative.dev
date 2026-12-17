"use client";

import { useEffect, useState } from "react";
import { checkVideos, moveVideo, saveVideo } from "@/app/studio/actions";
import Player from "@/components/kreative/final/Player";
import { at, stillSrc, type FilmSet, type Video } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { Files, Light, PHOTOS, Plain, Words } from "./fields";
import { clock } from "./frames";

/*
 * Videos, each with its title, the set it hangs in on the filmmaking page, and its still: the
 * moment it waits on before anyone presses play, picked by sliding through it, or a cover of its own.
 */

type Props = { shoot: string; videos: Video[]; sets: FilmSet[]; from?: string; single?: boolean }; // single: one of many, in a grid of somebody else's

export default function VideoCards({ shoot, videos, sets, from, single }: Props) {
  const { run } = useDesk();
  const step = (i: number, d: number) => run(() => moveVideo(shoot, videos[i].id, videos[d < 0 ? i - 1 : i + 2]?.id ?? null));
  return (
    <ul className={single ? "contents" : "grid gap-x-8 gap-y-10 lg:grid-cols-2"}>
      {videos.map((v, i) => (
        <Card
          key={v.id}
          shoot={shoot}
          video={v}
          sets={sets}
          from={from}
          moves={
            videos.length > 1 && (
              <>
                <Plain disabled={i === 0} onClick={() => step(i, -1)}>
                  Move earlier
                </Plain>
                <Plain disabled={i === videos.length - 1} onClick={() => step(i, 1)}>
                  Move later
                </Plain>
              </>
            )
          }
        />
      ))}
    </ul>
  );
}

const STATE = {
  uploading: "On its way. If you closed the page before it finished, move it to the bin and send it again.",
  preparing: "Mux is getting it ready. A minute or two.",
  failed: "This one didn't make it. Move it to the bin and send it again.",
  ready: "",
};

function Card({ shoot, video: v, sets, from, moves }: { shoot: string; video: Video; sets: FilmSet[]; from?: string; moves: React.ReactNode }) {
  const { run, cover } = useDesk();
  const [still, setStill] = useState<number | null>(null); // while the slider is moving
  const [playing, setPlaying] = useState(false);
  const shown = still === null ? v : { ...v, still, poster: null };
  const keep = () => {
    if (still !== null && still !== v.still) run(() => saveVideo(shoot, v.id, { still, ...(v.poster ? { poster: null } : {}) }), () => setStill(null));
  };
  return (
    <li className="flex min-w-0 gap-5">
      <div className="w-36 shrink-0 sm:w-44">
        <div className="relative overflow-hidden rounded-lg bg-[#0b0604]" style={{ aspectRatio: `${v.w}/${v.h}` }}>
          {v.state !== "ready" ? (
            <span className={`absolute inset-0 m-auto size-3 rounded-full ${v.state === "failed" ? "border border-[#e6a24c]" : "wip-rec bg-rec"}`} />
          ) : playing ? (
            <Player video={`mux:${v.playback}`} poster={at(stillSrc(v), 960)} label={v.title || v.id} />
          ) : (
            <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${v.title || v.id}`} className="block size-full">
              {/* eslint-disable-next-line @next/next/no-img-element -- a still from Mux, or its cover in the store */}
              <img src={at(stillSrc(shown), 480)} alt="" loading="lazy" className="size-full object-cover" />
              <svg viewBox="0 0 10 10" aria-hidden className="absolute inset-0 m-auto size-7 fill-[#f3ede4] drop-shadow-[0_1px_8px_rgb(0_0_0/0.7)]">
                <path d="M1.5 0.5v9l8-4.5z" />
              </svg>
            </button>
          )}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        {from && <p className="-mb-2 text-sm text-kre-dim">{from}</p>}
        <Words value={v.title} label={`Title of ${v.id}`} placeholder="The shoot's title" onSave={(title) => saveVideo(shoot, v.id, { title })} className="font-serif text-[22px] italic leading-[1.35]" />
        <p className="truncate font-mono text-[11px] text-kre-dim">
          {v.id}
          {v.seconds > 0 && ` · ${clock(v.seconds)}`}
        </p>
        {STATE[v.state] && <p className={`text-sm ${v.state === "failed" ? "text-rec-ink" : "text-kre-dim"}`}>{STATE[v.state]}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Light small on={v.shown} label={`${v.title || v.id} on the site`} onSave={(on) => saveVideo(shoot, v.id, { shown: on })} />
          <select
            key={v.set}
            defaultValue={v.set}
            aria-label="Its set on the filmmaking page"
            onChange={(e) => {
              const set = e.target.value;
              run(() => saveVideo(shoot, v.id, { set }));
            }}
            className="rounded-full border border-kre-ink/15 bg-kre-bg px-3 py-1.5 text-xs"
          >
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        {v.state === "ready" && (
          <label className="block text-sm text-kre-dim">
            The still{still !== null && `, at ${clock(still)}`}
            <input type="range" min={0} max={Math.max(0, v.seconds - 0.5)} step={0.5} value={still ?? v.still ?? v.seconds / 2} onChange={(e) => setStill(Number(e.target.value))} onPointerUp={keep} onKeyUp={keep} onBlur={keep} className="mt-1 block w-full accent-kre-gold" />
          </label>
        )}
        <div className="-ml-1.5 flex flex-wrap">
          {v.state === "ready" && (
            <Files accept={PHOTOS} multiple={false} onFiles={([f]) => f && cover(shoot, v.id, f)} className="rounded px-1.5 py-1 text-sm text-kre-dim underline-offset-4 hover:text-kre-gold hover:underline">
              {v.poster ? "Change its cover" : "Use a cover"}
            </Files>
          )}
          {v.poster && <Plain onClick={() => run(() => saveVideo(shoot, v.id, { poster: null }))}>Take the cover off</Plain>}
          {moves}
          <Plain onClick={() => run(() => saveVideo(shoot, v.id, { binned: true }))}>Move to the bin</Plain>
        </div>
      </div>
    </li>
  );
}

/* While a video is on its way, asks how it is doing. The page brings itself up to date */
export function VideoWatch({ waiting }: { waiting: boolean }) {
  useEffect(() => {
    if (!waiting) return;
    let t = 0;
    const ask = async () => {
      await checkVideos().catch(() => {});
      t = window.setTimeout(ask, 5000);
    };
    t = window.setTimeout(ask, 2500);
    return () => clearTimeout(t);
  }, [waiting]);
  return null;
}
