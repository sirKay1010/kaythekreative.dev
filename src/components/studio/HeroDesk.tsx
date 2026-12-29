"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { arrangeHeroes, dropHero, placeHero, writeHeroLine } from "@/app/studio/actions";
import { Figure, Scene, type HeroPhoto } from "@/components/kreative/HeroPicture";
import { kreativeHero } from "@/lib/content";
import { at, CLOSE, closeFor, LINE_MOST, photoSrc, SAX, type Hero, type HeroPlay } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Files, Plain, PHOTOS, solid, Sure, Words } from "./fields";
import { sendHero } from "./upload";

/*
 * The photos of Kay the kreative side goes through. He puts them in order (drag them, or move the
 * one chosen with its arrows) and says how the site goes through them: in that order, at random, or
 * only ever the first. For the one chosen he shows where his face is and says how close to go,
 * seeing it as a computer and a phone will. The line under him is written here too.
 */
type How = Pick<Hero, "face" | "close" | "alt">;
type Props = { heroes: Hero[]; order: string[]; line: string; play: HeroPlay | null }; // null: not chosen yet

const SAXED = kreativeHero.photo; // the site's own, which is always there
const part = (n: number) => Math.min(1, Math.max(0, n));
const pad = (n: number) => String(n).padStart(2, "0");
const moved = (order: string[], id: string, to: number) => {
  const rest = order.filter((x) => x !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
};

const PLAYS: [HeroPlay, string, string][] = [
  ["order", "In my order", "Opens on the first, then goes through the rest in this order, round and round."],
  ["random", "Random", "Opens on any of them, a different one now and then, and goes through the rest in a new order each time round."],
  ["one", "Just one", "Only ever the first. Put the one you want first."],
];

export default function HeroDesk({ heroes, order: saved, line, play: savedPlay }: Props) {
  const { run, busy, say } = useDesk();
  const router = useRouter();
  const [order, setOrder] = useOptimistic(saved);
  const [play, setPlay] = useOptimistic(savedPlay);
  const [chosen, choose] = useState(saved[0] ?? SAX);
  const [edits, setEdits] = useState<Record<string, Partial<How>>>({}); // what he is trying out, by photo
  const [sending, setSending] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ id: string; to: number } | null>(null);
  const tiles = useRef(new Map<string, HTMLElement>());
  const press = useRef<{ id: string; x: number; y: number; on: boolean } | null>(null);

  const kept = heroes.find((h) => h.id === chosen);
  const trying = kept && { ...kept, ...edits[kept.id] };
  const photo: HeroPhoto = trying ? { ...trying, src: photoSrc(trying.key), face: [trying.face.x, trying.face.y, trying.face.w] } : SAXED;
  const changed = Boolean(kept && edits[kept.id]);
  const shown = drag ? moved(order, drag.id, drag.to) : order;
  const place = order.indexOf(chosen);

  const set = (patch: Partial<How>) => kept && setEdits((e) => ({ ...e, [kept.id]: { ...e[kept.id], ...patch } }));
  // moving the square also brings the photo nearer or further, until he has said how close himself
  const setFace = (patch: Partial<Hero["face"]>) => {
    if (!trying) return;
    const face = { ...trying.face, ...patch };
    set({ face, ...(trying.close === closeFor(trying, trying.face) && { close: closeFor(trying, face) }) });
  };
  const letGo = (id: string) => setEdits((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== id)));

  const arrange = (next: string[], how: HeroPlay | null = play) =>
    run(() => {
      setOrder(next);
      setPlay(how);
      return arrangeHeroes(next, how);
    });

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

  // with a mouse, a photo can be dragged to its place; a press without moving chooses it
  const nearest = (x: number, y: number) => {
    let best = 0;
    let far = Infinity;
    shown.forEach((id, i) => {
      const r = tiles.current.get(id)?.getBoundingClientRect();
      if (!r) return;
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < far) [best, far] = [i, d];
    });
    return best;
  };
  const onDown = (id: string) => (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || e.button) return;
    press.current = { id, x: e.clientX, y: e.clientY, on: false };
  };
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const p = press.current;
    if (!p) return;
    if (!p.on && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) {
      p.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      choose(p.id);
    }
    if (p.on) setDrag({ id: p.id, to: nearest(e.clientX, e.clientY) });
  };
  const onUp = () => {
    const p = press.current;
    press.current = null;
    if (!p?.on || !drag) return setDrag(null);
    const next = moved(order, drag.id, drag.to);
    setDrag(null);
    if (next.join() !== order.join()) arrange(next);
  };
  const onKey = (id: string) => (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || !e.altKey) return; // Alt and an arrow moves it; the arrows alone go between the photos
    e.preventDefault();
    const i = order.indexOf(id);
    if (i + by >= 0 && i + by < order.length) arrange(moved(order, id, i + by));
  };

  const tile = "grid h-36 w-28 place-items-center overflow-hidden rounded-lg";
  const info = (id: string) => (id === SAX ? { name: "With the sax", src: SAXED.src, cut: true } : (() => {
    const h = heroes.find((x) => x.id === id);
    return h ? { name: h.name, src: at(photoSrc(h.key), 480), cut: h.cut } : null;
  })());
  const said = PLAYS.find(([p]) => p === play)?.[2] ?? "Not chosen yet: it opens on the first and goes through the rest in a new order each time round, as it always has.";
  return (
    <div className="grid gap-12">
      <section className="max-w-2xl">
        <h2 className="type-label mb-3 text-kre-dim">The line under you</h2>
        {/* as it is on the site */}
        <Words value={line} onSave={writeHeroLine} label="The line under you" needed wrap most={LINE_MOST} className="resize-none type-body font-medium text-kre-ink [field-sizing:content]" />
        <p className="mt-2 text-sm text-kre-dim">Click on it and type, then press Enter. It shows in both views, and goes live when you publish.</p>
      </section>

      <section>
        <h2 className="type-label mb-3 text-kre-dim">How the site goes through them</h2>
        <div role="radiogroup" aria-label="How the site goes through them" className="flex flex-wrap gap-2">
          {PLAYS.map(([p, name]) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={play === p}
              disabled={busy}
              onClick={() => play !== p && arrange(order, p)}
              className={`rounded-full border px-4 py-2 text-sm transition ${play === p ? "border-kre-ink bg-kre-ink font-semibold text-kre-bg" : "border-kre-ink/20 hover:border-kre-gold hover:text-kre-gold"}`}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="mt-3 max-w-xl text-sm text-kre-dim">{said}</p>
      </section>

      <fieldset className="min-w-0">
        <legend className="type-label mb-3 text-kre-dim">The order{play === "one" ? ": only the first shows" : ""}</legend>
        <ol className="flex flex-wrap gap-4" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => ((press.current = null), setDrag(null))}>
          {shown.map((id, i) => {
            const o = info(id);
            if (!o) return null;
            const on = id === chosen;
            const out = play === "one" && i > 0;
            return (
              <li key={id} ref={(n) => void (n ? tiles.current.set(id, n) : tiles.current.delete(id))} className={`relative w-28 transition-opacity ${drag?.id === id ? "opacity-60" : out ? "opacity-45" : ""}`}>
                <button type="button" aria-pressed={on} aria-label={`${pad(i + 1)}, ${o.name}. Alt and an arrow key moves it`} onPointerDown={onDown(id)} onClick={() => choose(id)} onKeyDown={onKey(id)} className="block w-full cursor-grab text-left active:cursor-grabbing">
                  <span className={`${tile} bg-[#8a3218] outline-2 outline-offset-2 transition ${on ? "outline outline-kre-gold" : "outline-transparent hover:outline hover:outline-kre-ink/30"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a small size, already made */}
                    <img src={o.src} alt="" draggable={false} className={`size-full ${o.cut ? "object-contain object-bottom" : "object-cover"}`} />
                  </span>
                  <span className="mt-2.5 flex items-baseline gap-2 text-sm">
                    <span className="font-mono text-[11px] tabular-nums text-kre-dim">{pad(i + 1)}</span>
                    <span className="truncate">{o.name}</span>
                  </span>
                  {i === 0 && play !== "random" && (
                    <span className="flex items-center gap-2 text-xs text-kre-dim">
                      <span aria-hidden className="size-2 rounded-full bg-rec" />
                      Opens on it
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          <li>
            <Files accept={PHOTOS} multiple={false} onFiles={([f]) => void take(f)} className={`!grid border-2 border-dashed border-kre-ink/25 p-3 text-center text-sm transition hover:border-kre-gold hover:text-kre-gold ${tile}`}>
              {sending === null ? "Add a photo" : `Sending, ${Math.round(sending * 100)}%`}
            </Files>
          </li>
        </ol>
        <p className="mt-4 text-sm text-kre-dim">Drag them into order, or choose one and move it with the arrows below.</p>
      </fieldset>

      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* as a computer and a phone show it */}
        <div className="flex items-start gap-4 md:gap-6">
          <Opening photo={photo} ratio={16 / 9} />
          <Opening photo={photo} ratio={9 / 17} />
        </div>

        <div className="grid gap-7">
          <div className="grid justify-items-start gap-3">
            <p className="text-sm">
              <span className="font-mono text-kre-dim">{pad(place + 1)}</span> of {pad(order.length)}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy || place === 0} onClick={() => arrange(moved(order, chosen, place - 1))} aria-label="Move it earlier" className={button}>
                ←
              </button>
              <button type="button" disabled={busy || place === order.length - 1} onClick={() => arrange(moved(order, chosen, place + 1))} aria-label="Move it later" className={button}>
                →
              </button>
              <button type="button" disabled={busy || place === 0} onClick={() => arrange(moved(order, chosen, 0))} className={button}>
                Put it first
              </button>
            </div>
          </div>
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
          {kept && (
            <div className="grid justify-items-start gap-3 border-t border-kre-ink/10 pt-6">
              {changed && (
                <>
                  <button type="button" disabled={busy} onClick={() => run(() => placeHero(kept.id, { face: trying!.face, close: trying!.close, alt: trying!.alt }), () => letGo(kept.id))} className={solid}>
                    Save
                  </button>
                  <Plain onClick={() => letGo(kept.id)}>Put it back as it was</Plain>
                </>
              )}
              {place > 0 && (
                <Sure
                  key={kept.id}
                  ask="Remove this one"
                  sure="Yes, remove it"
                  onSure={() =>
                    run(
                      () => dropHero(kept.id),
                      () => choose(order[0]),
                    )
                  }
                />
              )}
            </div>
          )}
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
