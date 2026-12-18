"use client";

import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { dropHero, showHero } from "@/app/studio/actions";
import { Figure, Scene, type HeroPhoto } from "@/components/kreative/final/HeroPicture";
import { kreativeHero } from "@/lib/content";
import { at, CLOSE, closeFor, photoSrc, type Hero } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { Files, Plain, PHOTOS, solid, Sure } from "./fields";
import { sendHero } from "./upload";

/*
 * Choosing the photo of Kay the kreative side opens on. The viewfinder focuses on his face, so he
 * shows it where that is, and says how close to go, seeing it as a computer and a phone will.
 */
type How = Pick<Hero, "face" | "close" | "alt">;
type Props = { heroes: Hero[]; used: string | null };

const SAX = kreativeHero.photo; // the site's own, which is always there to go back to
const part = (n: number) => Math.min(1, Math.max(0, n));

export default function HeroDesk({ heroes, used }: Props) {
  const { run, busy, say } = useDesk();
  const router = useRouter();
  const [chosen, choose] = useState(used);
  const [edits, setEdits] = useState<Record<string, Partial<How>>>({}); // what he is trying out, by photo
  const [sending, setSending] = useState<number | null>(null);
  const kept = heroes.find((h) => h.id === chosen);
  const trying = kept && { ...kept, ...edits[kept.id] };
  const photo: HeroPhoto = trying ? { ...trying, src: photoSrc(trying.key), face: [trying.face.x, trying.face.y, trying.face.w] } : SAX;
  const inUse = (kept?.id ?? null) === used;
  const changed = Boolean(kept && edits[kept.id]);

  const set = (patch: Partial<How>) => kept && setEdits((e) => ({ ...e, [kept.id]: { ...e[kept.id], ...patch } }));
  // moving the square also brings the photo nearer or further, until he has said how close himself
  const setFace = (patch: Partial<Hero["face"]>) => {
    if (!trying) return;
    const face = { ...trying.face, ...patch };
    set({ face, ...(trying.close === closeFor(trying, trying.face) && { close: closeFor(trying, face) }) });
  };
  const letGo = (id: string) => setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== id)));

  const take = async (file?: File) => {
    if (!file) return;
    setSending(0);
    try {
      const id = await sendHero(file, setSending);
      router.refresh();
      choose(id);
    } catch (e) {
      say(e instanceof Error && e.message ? e.message : "That photo didn't go through. Try it again.");
    }
    setSending(null);
  };

  const tile = "grid h-36 w-28 place-items-center overflow-hidden rounded-lg";
  const options = [{ id: null, name: "With the sax", src: SAX.src, cut: true }, ...heroes.map((h) => ({ id: h.id as string | null, name: h.name, src: at(photoSrc(h.key), 480), cut: h.cut }))];
  return (
    <div className="grid gap-12">
      <fieldset className="min-w-0">
        <legend className="sr-only">Photos of you</legend>
        <div className="flex flex-wrap gap-4">
          {options.map((o) => (
            <label key={o.id ?? "sax"} className="relative w-28 cursor-pointer">
              <input type="radio" name="hero" checked={o.id === (kept?.id ?? null)} onChange={() => choose(o.id)} className="peer absolute inset-0 z-10 cursor-pointer opacity-0" />
              <span className={`${tile} bg-[#8a3218] outline-2 outline-offset-2 outline-transparent transition peer-checked:outline-kre-gold peer-hover:outline-kre-ink/30 peer-checked:peer-hover:outline-kre-gold peer-focus-visible:outline-kre-ink`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small size, already made */}
                <img src={o.src} alt="" className={`size-full ${o.cut ? "object-contain object-bottom" : "object-cover"}`} />
              </span>
              <span className="mt-2.5 block truncate text-sm">{o.name}</span>
              {o.id === used && (
                <span className="flex items-center gap-2 text-xs text-kre-dim">
                  <span aria-hidden className="size-2 rounded-full bg-rec" />
                  Opens on it
                </span>
              )}
            </label>
          ))}
          <Files accept={PHOTOS} multiple={false} onFiles={([f]) => void take(f)} className={`!grid border-2 border-dashed border-kre-ink/25 p-3 text-center text-sm transition hover:border-kre-gold hover:text-kre-gold ${tile}`}>
            {sending === null ? "Add a photo" : `Sending, ${Math.round(sending * 100)}%`}
          </Files>
        </div>
      </fieldset>

      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* as a computer and a phone show it */}
        <div className="flex items-start gap-4 md:gap-6">
          <Opening photo={photo} ratio={16 / 9} />
          <Opening photo={photo} ratio={9 / 17} />
        </div>

        <div className="grid gap-7">
          {trying && (
            <>
              <div>
                <p className="text-sm text-kre-dim">Put the square on your face</p>
                <FaceSquare hero={trying} onFace={setFace} />
              </div>
              <label className="block text-sm text-kre-dim">
                Size of the square
                <input type="range" min={0.03} max={0.8} step={0.005} value={trying.face.w} onChange={(e) => setFace({ w: Number(e.target.value) })} className="mt-1 block w-full accent-kre-gold" />
              </label>
              <label className="block text-sm text-kre-dim">
                How close
                <input type="range" min={CLOSE[0]} max={CLOSE[1]} step={0.01} value={trying.close} onChange={(e) => set({ close: Number(e.target.value) })} className="mt-1 block w-full accent-kre-gold" />
              </label>
              <label className="block text-sm text-kre-dim">
                What is in it, for people who can&apos;t see it
                <textarea rows={2} value={trying.alt} maxLength={300} onChange={(e) => set({ alt: e.target.value })} className="mt-1.5 block w-full rounded-md border border-kre-ink/20 bg-transparent px-3 py-2 text-kre-ink outline-none focus:border-kre-gold" />
              </label>
            </>
          )}
          <div className="grid justify-items-start gap-3 border-t border-kre-ink/10 pt-6">
            {!inUse || changed ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(
                    () => showHero(trying?.id ?? null, trying && { face: trying.face, close: trying.close, alt: trying.alt }),
                    () => trying && letGo(trying.id),
                  )
                }
                className={solid}
              >
                {inUse ? "Save" : "Open on this one"}
              </button>
            ) : (
              <p className="text-sm">The site opens on this one, then goes through the rest.</p>
            )}
            {kept && changed && <Plain onClick={() => letGo(kept.id)}>Put it back as it was</Plain>}
            {kept && !inUse && (
              <Sure
                key={kept.id}
                ask="Remove this one"
                sure="Yes, remove it"
                onSure={() =>
                  run(
                    () => dropHero(kept.id),
                    () => choose(used),
                  )
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* The kreative side's opening, small: the same picture, the title over it and the words' place below */
function Opening({ photo, ratio }: { photo: HeroPhoto; ratio: number }) {
  return (
    <div aria-hidden className="relative min-w-0 overflow-hidden rounded-lg bg-[var(--focus-ground)] text-center [container-type:size]" style={{ flex: `${ratio} 1 0`, aspectRatio: ratio }}>
      {!photo.cut && <Scene photo={photo} />}
      <p className={`absolute inset-x-0 z-10 font-serif italic leading-[0.9] tracking-[-0.02em] ${ratio > 1 ? "top-[8cqh] text-[13cqh]" : "top-[8cqh] px-[8cqw] text-[16cqw]"}`}>{kreativeHero.title}</p>
      {photo.cut && (
        <div className="absolute inset-x-0" style={ratio > 1 ? { top: "23%", height: "47%" } : { top: "26%", height: "40%" }}>
          <Figure photo={photo} />
        </div>
      )}
      <span className={`absolute left-1/2 z-10 grid -translate-x-1/2 gap-[1.6cqh] ${ratio > 1 ? "bottom-[12cqh] w-[44cqw]" : "bottom-[10cqh] w-[76cqw]"}`}>
        {(ratio > 1 ? [100, 82] : [100, 94, 100, 70]).map((w, i) => (
          <span key={i} className="mx-auto h-[1.3cqh] rounded-full bg-kre-ink/45" style={{ width: `${w}%` }} />
        ))}
      </span>
    </div>
  );
}

/* The photo with a square on it. Press or drag to move it, or use the arrow keys */
function FaceSquare({ hero: h, onFace }: { hero: Hero; onFace: (patch: Partial<Hero["face"]>) => void }) {
  const move = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onFace({ x: part((e.clientX - r.left) / r.width), y: part((e.clientY - r.top) / r.height) });
  };
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    onFace({ x: part(h.face.x + by[0] * 0.01), y: part(h.face.y + by[1] * 0.01) });
  };
  return (
    <div
      tabIndex={0}
      role="application"
      aria-label="The square on your face. Arrow keys move it"
      onKeyDown={onKey}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      className="relative mt-2 max-h-96 cursor-crosshair touch-none select-none overflow-hidden rounded-md"
      style={{ width: `min(100%, calc(24rem * ${h.w / h.h}))`, aspectRatio: `${h.w}/${h.h}`, backgroundColor: h.cut ? "#8a3218" : h.tone }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- its sizes are already made, in the store */}
      <img src={at(photoSrc(h.key), 960)} alt="" draggable={false} className="size-full" />
      <span className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 border-2 border-[#f2b562] shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style={{ left: `${h.face.x * 100}%`, top: `${h.face.y * 100}%`, width: `${h.face.w * 100}%` }} />
    </div>
  );
}
