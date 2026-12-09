"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { shootDay, type Frame } from "@/lib/content";
import FramePicture from "./FramePicture";

/*
 * The work as a contact sheet: every roll is a strip of film on the light table, with its
 * sprocket holes and the maker's print along the edges, and the frames Kay would print circled
 * in red grease pencil (the kreative side's answer to the engineer's highlighter). Opening a
 * frame puts it under the loupe: the frame big, and, with a mouse, a round glass that follows
 * the pointer and looks closer. Arrows step through the rolls.
 */

// three loops, so no two picks are circled alike (drawn in a 120 x 80 box, a frame's 3:2)
const LOOPS = [
  "M24 12C46 1 86 2 104 17c17 15 11 45-14 55-28 10-68 7-82-11C-5 43 2 21 27 10c13-6 29-7 43-4",
  "M96 9c16 9 24 31 14 48-12 19-50 23-77 18C8 70-2 49 6 30 14 11 44 2 70 3c16 1 30 6 38 15",
  "M14 28C22 8 60 0 88 7c25 7 33 30 23 49-10 19-47 25-75 20C10 71 0 54 8 33c3-8 10-15 19-20",
];

const ZOOM = 2.3;
const LENS = 210;

const strips = shootDay.rolls.map((r, ri) => ({ ...r, no: ri + 1, frames: r.frames.map((f, fi) => ({ ...f, n: ri * 4 + fi + 1 })) }));
const all = strips.flatMap((s) => s.frames.map((f) => ({ ...f, roll: s.name, no: s.no })));

export default function ContactSheet() {
  const [open, setOpen] = useState<number | null>(null);
  const root = useRef<HTMLElement>(null);

  // the pencil goes round each roll's picks as the roll comes up
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.on = "";
            io.unobserve(e.target);
          }
      },
      { threshold: 0.6 },
    );
    el.querySelectorAll(".roll").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <section ref={root} id="work" className="relative scroll-mt-14 overflow-hidden py-20 md:py-28">
      {/* the light table, glowing through from underneath */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_55%,rgb(255_214_160/0.13),transparent_75%)]" />
      <div className="relative mx-auto max-w-7xl px-4 md:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-16">
          <h2 className="font-serif text-[clamp(44px,7vw,104px)] italic leading-[0.88] tracking-[-0.02em] [font-variation-settings:'SOFT'_100]">Selected frames</h2>
          <p className="max-w-xs text-[15px] leading-relaxed text-kre-ink/75">
            Circled in red, the ones I&apos;d print. Open any frame to look closer, or see{" "}
            <a href="https://www.instagram.com/sir.kayy__" target="_blank" rel="noopener noreferrer" className="text-kre-gold underline-offset-4 hover:underline">
              more on Instagram
            </a>
            .
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 md:gap-14">
          {strips.map((s, si) => (
            <div key={s.name} className="roll">
              <p className="mb-3 flex items-baseline gap-3">
                <span className="font-serif text-2xl italic text-kre-ink">{s.name}</span>
                <span className="font-mono text-[11px] text-kre-dim">
                  roll {s.no}, {s.frames.length} frames
                </span>
              </p>
              <div className="-mx-4 snap-x snap-mandatory overflow-x-auto px-4 pb-4 [scrollbar-width:none] md:-mx-8 md:px-8 lg:overflow-visible lg:pb-0">
                <div className={`filmstrip flex w-max gap-2.5 lg:w-full ${["lg:-rotate-[0.5deg]", "lg:rotate-[0.35deg]", "lg:-rotate-[0.2deg]"][si % 3]}`}>
                  {s.frames.map((f) => (
                    <FilmFrame key={f.n} frame={f} n={f.n} onOpen={() => setOpen(f.n - 1)} />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Loupe at={open} onStep={(d) => setOpen((i) => (i === null ? i : (i + d + all.length) % all.length))} onClose={() => setOpen(null)} />

      {/* the grease pencil's waxy edge */}
      <svg aria-hidden className="absolute size-0">
        <filter id="wax" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    </section>
  );
}

function FilmFrame({ frame, n, onOpen }: { frame: Frame; n: number; onOpen: () => void }) {
  return (
    <div className="w-[68vw] max-w-[300px] shrink-0 snap-center lg:w-auto lg:max-w-none lg:flex-1">
      <p aria-hidden className="film-print">
        <span>▸ {n}</span>
        <span>Kay 400</span>
      </p>
      <div className="relative">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Look closer at ${frame.title}, ${frame.kind.toLowerCase()}${frame.runtime ? `, ${frame.runtime}` : ""}`}
          className="group relative block aspect-[3/2] w-full cursor-zoom-in overflow-hidden rounded-[2px] bg-black"
        >
          <span className="absolute inset-0 transition duration-700 group-hover:scale-[1.05]">
            <FramePicture frame={frame} n={n} sizes="(min-width: 1024px) 300px, 68vw" />
          </span>
          {frame.kind === "Film" && (
            <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-sm bg-black/60 px-1.5 py-1 font-mono text-[11px] leading-none text-kre-ink">
              <svg viewBox="0 0 10 10" aria-hidden className="size-2 fill-current">
                <path d="M1.5 0.5v9l8-4.5z" />
              </svg>
              {frame.runtime}
            </span>
          )}
        </button>
        {frame.pick && (
          <svg aria-hidden viewBox="0 0 120 80" className="grease pointer-events-none absolute inset-[-8%] size-[116%] overflow-visible">
            <path d={LOOPS[n % LOOPS.length]} pathLength={1} />
          </svg>
        )}
      </div>
      <p aria-hidden className="film-print">
        <span>{n}A</span>
        <span>Safety film</span>
      </p>
    </div>
  );
}

function Loupe({ at, onStep, onClose }: { at: number | null; onStep: (d: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const f = at === null ? null : all[at];

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (at !== null && !d.open) d.showModal();
    if (at === null && d.open) d.close();
  }, [at]);

  const look = (e: PointerEvent<HTMLDivElement>) => {
    const g = glass.current;
    if (!g) return;
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    g.dataset.on = "";
    g.style.transform = `translate3d(${x - LENS / 2}px, ${y - LENS / 2}px, 0)`;
    const inner = g.firstElementChild as HTMLElement;
    inner.style.width = `${r.width * ZOOM}px`;
    inner.style.height = `${r.height * ZOOM}px`;
    inner.style.transform = `translate3d(${LENS / 2 - x * ZOOM}px, ${LENS / 2 - y * ZOOM}px, 0)`;
  };
  const lift = () => {
    if (glass.current) delete glass.current.dataset.on;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") onStep(1);
    if (e.key === "ArrowLeft") onStep(-1);
  };
  const onBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const round = "grid size-11 place-items-center rounded-full border border-kre-ink/25 text-kre-ink transition hover:border-kre-gold hover:text-kre-gold";

  return (
    <dialog
      ref={dialog}
      aria-label={f ? `${f.title}, ${f.kind.toLowerCase()}` : "Frame"}
      onClose={onClose}
      onKeyDown={onKey}
      onClick={onBackdrop}
      className="kreative m-auto w-[min(94vw,1120px)] max-w-none overflow-visible bg-transparent p-0 text-kre-ink backdrop:bg-[#0a0503]/[0.93]"
    >
      {f && (
        <div>
          <div className="filmstrip filmstrip-big">
            <p aria-hidden className="film-print !text-[11px]">
              <span>▸ {f.n}</span>
              <span>Kay 400</span>
            </p>
            <div
              onPointerMove={look}
              onPointerLeave={lift}
              className="relative aspect-[3/2] max-h-[68svh] w-full overflow-hidden rounded-[2px] bg-black [@media(hover:hover)]:cursor-none"
            >
              <div key={f.n} className="loupe-in absolute inset-0">
                <FramePicture frame={f} n={f.n + 100} sizes="(min-width: 1120px) 1120px, 94vw" />
              </div>
              <div ref={glass} aria-hidden className="loupe pointer-events-none absolute left-0 top-0 overflow-hidden rounded-full" style={{ width: LENS, height: LENS }}>
                <div className="absolute left-0 top-0 origin-top-left">
                  <FramePicture frame={f} n={f.n + 200} sizes="2400px" />
                </div>
              </div>
            </div>
            <p aria-hidden className="film-print !text-[11px]">
              <span>{f.n}A</span>
              <span>Safety film</span>
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-serif text-2xl italic md:text-3xl">{f.title}</p>
              <p className="mt-0.5 text-sm text-kre-dim">
                {f.kind}
                {f.runtime ? `, ${f.runtime}` : ""}, from the {f.roll} roll{f.src ? "" : " (placeholder)"}
              </p>
            </div>
            <div className="flex shrink-0 gap-2.5">
              <button type="button" onClick={() => onStep(-1)} aria-label="Previous frame" className={round}>
                ←
              </button>
              <button type="button" onClick={() => onStep(1)} aria-label="Next frame" className={round}>
                →
              </button>
              <button type="button" onClick={onClose} aria-label="Close" className={round}>
                <svg viewBox="0 0 12 12" aria-hidden className="size-3 stroke-current" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M1 1l10 10M11 1L1 11" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
