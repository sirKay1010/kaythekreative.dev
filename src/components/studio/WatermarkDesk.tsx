"use client";

import { useState } from "react";
import { dropWatermark, keepWatermark, putWatermark } from "@/app/studio/actions";
import { INSET, markBox, markSrc, sameMark, SPOTS, type Photo, type Watermark } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Files, Plain, solid, Sure } from "./fields";

/*
 * Kay's watermarks: each one he keeps has its own place, size and strength, tried out on two of his
 * own photos. One is in use at a time, and using another sends it round everything on the site.
 */
type Trying = Omit<Watermark, "id">;
type Sample = Pick<Photo, "id" | "w" | "h" | "tone">;
type Props = { used: Watermark | null; marks: Watermark[]; samples: Sample[]; photos: number; videos: number; left: number; making: number };

const FILES = "image/png,image/svg+xml,image/webp";
const AT: Record<Watermark["spot"], string> = { "top left": "left-1.5 top-1.5", "top right": "right-1.5 top-1.5", middle: "inset-0 m-auto", "bottom left": "bottom-1.5 left-1.5", "bottom right": "bottom-1.5 right-1.5" };
const some = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export default function WatermarkDesk({ used, marks, samples, photos, videos, left, making }: Props) {
  const { run, busy, say, mark, marking } = useDesk();
  const [chosen, choose] = useState(used?.key);
  const [edits, setEdits] = useState<Record<string, Partial<Trying>>>({}); // changes he is trying out, by watermark
  const [reading, setReading] = useState(false);
  const [boxed, setBoxed] = useState<string[]>([]); // the ones with a background of their own
  const kept = marks.find((m) => m.key === chosen) ?? used ?? marks[0];
  const trying = kept && { ...kept, ...edits[kept.key] };
  const set = (patch: Partial<Trying>) => setEdits((e) => ({ ...e, [kept.key]: { ...e[kept.key], ...patch } }));

  const take = async (file?: File) => {
    if (!file) return;
    setReading(true);
    try {
      const r = await fetch("/studio/mark", { method: "POST", body: file });
      const made = (await r.json()) as { key: string; w: number; h: number; solid: boolean; error?: string };
      if (!r.ok) throw new Error(made.error);
      if (made.solid) setBoxed((b) => [...b, made.key]);
      run(
        () => keepWatermark({ spot: trying?.spot ?? "bottom left", size: trying?.size ?? 0.24, strength: trying?.strength ?? 0.85, name: file.name, key: made.key, w: made.w, h: made.h }),
        () => choose(made.key),
      );
    } catch (e) {
      say(e instanceof Error && e.message ? e.message : "That file didn't go through. Try it again.");
    }
    setReading(false);
  };

  if (!trying)
    return (
      <Files accept={FILES} multiple={false} onFiles={([f]) => void take(f)} className="!grid min-h-64 w-full max-w-2xl place-items-center rounded-2xl border-2 border-dashed border-kre-ink/25 p-8 text-center transition hover:border-kre-gold">
        <span>
          <span className="type-kre-h2 block">{reading ? "Getting it ready" : "Upload your watermark"}</span>
          <span className="mt-3 block text-kre-dim">A PNG with a see-through background, or an SVG.</span>
        </span>
      </Files>
    );

  const inUse = trying.key === used?.key;
  const changed = !sameMark(trying, kept);
  const all = [photos && some(photos, "photo"), videos && some(videos, "video")].filter(Boolean).join(" and ");
  return (
    <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <fieldset className="min-w-0 lg:col-span-2">
        <legend className="sr-only">Your watermarks</legend>
        <div className="flex flex-wrap gap-4">
          {marks.map((m) => (
            <label key={m.key} className="relative w-40 cursor-pointer">
              <input type="radio" name="watermark" checked={m.key === trying.key} onChange={() => choose(m.key)} className="peer absolute inset-0 z-10 cursor-pointer opacity-0" />
              {/* a ground halfway between light and dark, so a pale one and a dark one both show */}
              <span className="grid h-24 place-items-center rounded-lg bg-[#7b6c60] p-4 outline-2 outline-offset-2 outline-transparent transition peer-checked:outline-kre-gold peer-hover:outline-kre-ink/30 peer-checked:peer-hover:outline-kre-gold peer-focus-visible:outline-kre-ink">
                {/* eslint-disable-next-line @next/next/no-img-element -- the watermark itself */}
                <img src={markSrc(m.key)} alt="" className="max-h-16 max-w-full object-contain" />
              </span>
              <span className="mt-2.5 block truncate text-sm">{m.name}</span>
              {m.key === used?.key && (
                <span className="flex items-center gap-2 text-xs text-kre-dim">
                  <span aria-hidden className="size-2 rounded-full bg-rec" />
                  In use
                </span>
              )}
            </label>
          ))}
          <Files accept={FILES} multiple={false} onFiles={([f]) => void take(f)} className="!grid h-24 w-40 place-items-center rounded-lg border-2 border-dashed border-kre-ink/25 text-sm transition hover:border-kre-gold hover:text-kre-gold">
            {reading ? "Getting it ready" : "Add another"}
          </Files>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-start gap-4 rounded-[3px] bg-[#0b0604] p-4 md:p-6">
        {samples.map((p) => {
          const b = markBox(p.w, p.h, trying);
          return (
            <div key={p.id} className="relative min-w-0 overflow-hidden rounded-[2px]" style={{ flex: `${p.w / p.h} 1 ${(p.w / p.h) * 12}rem`, aspectRatio: `${p.w}/${p.h}`, backgroundColor: p.tone }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- straight from the private store, with nothing on it yet */}
              <img src={`/studio/photo?id=${p.id}`} alt="" className="size-full" />
              {/* eslint-disable-next-line @next/next/no-img-element -- the watermark itself */}
              <img src={markSrc(trying.key)} alt="" className="absolute" style={{ left: `${(b.x / p.w) * 100}%`, top: `${(b.y / p.h) * 100}%`, width: `${(b.w / p.w) * 100}%`, height: `${(b.h / p.h) * 100}%`, opacity: trying.strength }} />
            </div>
          );
        })}
      </div>

      <div className="grid gap-7">
        {boxed.includes(trying.key) && <p className="text-sm text-kre-dim">This file has a background of its own. One with a see-through background sits better on a photo.</p>}
        <fieldset>
          <legend className="text-sm text-kre-dim">Where it sits</legend>
          <div className="relative mt-2 aspect-[3/2] w-40 rounded-md border border-kre-ink/25">
            {SPOTS.map((s) => (
              <label key={s} className={`absolute grid size-9 cursor-pointer place-items-center rounded ${AT[s]}`}>
                <input type="radio" name="spot" checked={trying.spot === s} onChange={() => set({ spot: s })} aria-label={s} className="peer absolute inset-0 cursor-pointer opacity-0" />
                <span aria-hidden className="h-2 w-6 rounded-full bg-kre-ink/25 transition peer-checked:bg-kre-gold peer-hover:bg-kre-ink/60 peer-checked:peer-hover:bg-kre-gold peer-focus-visible:outline peer-focus-visible:outline-offset-4" />
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm text-kre-dim">
          Size
          <input type="range" min={0.06} max={1 - INSET * 2} step={0.01} value={trying.size} onChange={(e) => set({ size: Number(e.target.value) })} className="mt-1 block w-full accent-kre-gold" />
        </label>
        <label className="block text-sm text-kre-dim">
          Strength
          <input type="range" min={0.1} max={1} step={0.05} value={trying.strength} onChange={(e) => set({ strength: Number(e.target.value) })} className="mt-1 block w-full accent-kre-gold" />
        </label>

        <div className="grid justify-items-start gap-3 border-t border-kre-ink/10 pt-6">
          {marking ? (
            <p className="text-sm">{used ? `${used.name} is going on now.` : "The old one is coming off."} Keep this page open.</p>
          ) : !inUse || changed ? (
            <>
              <button type="button" disabled={busy || reading} onClick={() => run(() => putWatermark(trying), mark)} className={solid}>
                {inUse ? "Put it on everything" : "Use this one"}
              </button>
              <p className="text-sm text-kre-dim">
                {all ? `It goes on ${all}${!inUse && used ? `, in place of ${used.name}` : ""}. That takes a few minutes.` : "It goes on whatever you add next."}
              </p>
              {changed && <Plain onClick={() => setEdits((e) => ({ ...e, [kept.key]: {} }))}>Put it back as it was</Plain>}
            </>
          ) : left ? (
            <>
              <p className="text-sm">{left} still to do.</p>
              <button type="button" onClick={mark} className={solid}>
                Carry on
              </button>
            </>
          ) : making ? (
            <p className="text-sm">Mux is making {some(making, "video")} again with it. A minute or two each.</p>
          ) : (
            <p className="text-sm">It&apos;s on {all || "everything"}. Whatever you add next gets it too.</p>
          )}
          {!marking &&
            (inUse ? (
              <Sure key="off" ask="Take it off everything" sure="Yes, take it off" onSure={() => run(() => putWatermark(null), mark)} />
            ) : (
              <Sure key={trying.key} ask="Remove this one" sure="Yes, remove it" onSure={() => run(() => dropWatermark(trying.key))} />
            ))}
        </div>
      </div>
    </div>
  );
}

/* With no watermark wanted, whatever still carries the last one */
export function Leftover({ left }: { left: number }) {
  const { mark, marking } = useDesk();
  if (!left) return null;
  return (
    <p className="mb-8 flex flex-wrap items-center gap-4 text-sm">
      {marking ? "The old one is coming off. Keep this page open." : `${left} still have the old one on.`}
      {!marking && (
        <button type="button" onClick={mark} className={button}>
          Carry on
        </button>
      )}
    </p>
  );
}
