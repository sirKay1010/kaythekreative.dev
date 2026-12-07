"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition, type MouseEvent, type PointerEvent } from "react";
import { kreativeHome, kreativeWork as work } from "@/lib/content";
import WorkBar, { lastSeen } from "./WorkBar";

/*
 * The work as a story (after Spotify Wrapped's "Your listening place"): Photography, Films and
 * Brand videos, each a place with its own light, and its sets drifting through as pills. The
 * tracking bar along the top switches between them. Click a pill and its page opens on that
 * set, the pills gliding out of the scene into a row at the top of it.
 *
 * It plays on by itself; tap the right to go on, the left to go back, hold to keep it there, or
 * pause it. It waits while it is off screen and while the pointer is on a pill, which stops
 * too. With reduced motion it only moves when tapped. The light is kept low, so the pills are
 * the brightest thing here.
 */

const PLACE_MS = 9000;
const HOLD_MS = 260; // pressed longer than this, it was a hold, not a tap
const DARK = "#170c08";
const REST = [28, 70, 46]; // where the pills stand when they can't drift, % across

// PLACEHOLDER footage: [left %, top %, size px, which of the place's lights, opacity, blur px]
const BOKEH: [number, number, number, number, number, number][] = [
  [8, 34, 70, 0, 0.5, 6],
  [17, 58, 120, 1, 0.25, 14],
  [27, 30, 44, 2, 0.6, 3],
  [36, 66, 90, 2, 0.3, 10],
  [44, 40, 28, 0, 0.7, 2],
  [52, 24, 140, 1, 0.2, 18],
  [58, 62, 54, 0, 0.45, 5],
  [66, 36, 36, 2, 0.55, 3],
  [73, 54, 110, 1, 0.28, 12],
  [81, 28, 60, 2, 0.4, 6],
  [88, 60, 40, 0, 0.5, 4],
  [93, 40, 96, 1, 0.22, 14],
];

export default function WorkStory() {
  const root = useRef<HTMLElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const [at, setAt] = useState(lastSeen.at);
  const [paused, setPaused] = useState(false);
  // the clock lives outside React, so the bar fills without re-rendering
  const run = useRef({ p: 0, held: false, downT: 0 });

  const pick = (i: number) => {
    run.current.p = 0;
    setAt((i + work.length) % work.length);
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // the bar: places before this one full, this one from where its clock is, the rest empty
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fills.current.forEach((f, i) => {
      if (f) f.style.transform = `scaleX(${i < at || (reduced && i === at) ? 1 : i === at ? run.current.p : 0})`;
    });
    if (reduced) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      const r = run.current;
      if (!paused && !r.held) r.p += dt / PLACE_MS;
      if (r.p >= 1) {
        r.p = 0;
        setAt((i) => (i + 1) % work.length);
      }
      const fill = fills.current[at];
      if (fill) fill.style.transform = `scaleX(${r.p.toFixed(4)})`;
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        last = 0;
        el.toggleAttribute("data-live", e.isIntersecting);
        if (e.isIntersecting) raf = requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [at, paused]);

  const hold = (held: boolean) => {
    run.current.held = held;
  };
  const press = () => {
    hold(true);
    run.current.downT = performance.now();
  };
  const tap = (e: MouseEvent, d: number) => {
    // a keyboard press always counts; a long press was a hold
    if (e.detail !== 0 && performance.now() - run.current.downT > HOLD_MS) return;
    pick(at + d);
  };
  const side = {
    type: "button" as const,
    onPointerDown: press,
    onPointerUp: () => hold(false),
    onPointerLeave: () => hold(false),
    onPointerCancel: () => hold(false),
  };
  const onPill = {
    onPointerEnter: (e: PointerEvent) => hold(e.pointerType === "mouse"),
    onPointerLeave: () => hold(false),
    onFocus: () => hold(true),
    onBlur: () => hold(false),
  };

  const here = work[at];

  return (
    <section ref={root} id="work" aria-label="The work" className="grain relative h-svh min-h-[640px] overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the places ---------- */}
      {work.map((w, i) => (
        <div key={w.slug} aria-hidden className="absolute inset-0 transition-opacity duration-[900ms]" style={{ opacity: i === at ? 1 : 0 }}>
          <div className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
            {w.video ? (
              i === at && <video className="size-full object-cover" src={w.video} autoPlay muted loop playsInline />
            ) : (
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 60%, color-mix(in srgb, ${w.ground} 36%, ${DARK}) 0%, ${DARK} 70%)` }}>
                {BOKEH.map(([x, y, r, c, o, bl], j) => (
                  <span
                    key={j}
                    className="absolute rounded-full"
                    style={{ left: `${(x + i * 13) % 96}%`, top: `${y + ((i * 7) % 12) - 4}%`, width: r, height: r, background: w.light[c], opacity: o, filter: `blur(${bl}px)` }}
                  />
                ))}
                <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: w.ground, opacity: 0.5 }} />
                <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: `color-mix(in srgb, ${w.light[1]} 55%, ${DARK})`, opacity: 0.35, ["--dur" as string]: "26s" }} />
              </div>
            )}
          </div>
        </div>
      ))}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(23_12_8/0.9)_0%,transparent_30%,transparent_60%,rgb(23_12_8/0.95)_100%)]" />

      {/* ---------- tap: left goes back, right goes on, hold to stay ---------- */}
      <button
        {...side}
        aria-label={`Back to ${work[(at + work.length - 1) % work.length].name}`}
        onClick={(e) => tap(e, -1)}
        className="absolute inset-y-0 left-0 z-10 w-[32%] cursor-w-resize touch-manipulation select-none outline-none [-webkit-touch-callout:none]"
      />
      <button
        {...side}
        aria-label={`On to ${work[(at + 1) % work.length].name}`}
        onClick={(e) => tap(e, 1)}
        className="absolute inset-y-0 right-0 z-10 w-[68%] cursor-e-resize touch-manipulation select-none outline-none [-webkit-touch-callout:none]"
      />

      {/* ---------- the pills, at their own depths ---------- */}
      <div key={here.slug} className="pointer-events-none absolute inset-0 z-20 [animation:fade-in_0.9s]">
        {here.sets.map((s, j) => (
          <div
            key={s.id}
            className="story-pill absolute"
            style={{
              ["--y" as string]: s.y * 100,
              ["--rest" as string]: `${REST[j % REST.length]}%`,
              ["--s" as string]: String(0.7 + s.depth * 0.45),
              ...drift(s.depth, j),
            }}
          >
            <Link
              href={`${kreativeHome}/${here.slug}?set=${s.id}`}
              {...onPill}
              className="pointer-events-auto -m-3 block touch-manipulation rounded-3xl p-3"
            >
              <ViewTransition name={`pill-${s.id}`} share="glide" default="none">
                <span className="story-pill-face isolate block">
                  <span className="chip-rim flex items-center gap-3 whitespace-nowrap py-2.5 pl-2.5 pr-4">
                    <span className="size-11 rounded-md" style={{ background: pillTone(here.light, j) }} />
                    <span>
                      <span className="block text-sm font-semibold text-[#ffb59a]">{s.title}</span>
                      <span className="block text-xs text-kre-ink/60">{s.sub}</span>
                    </span>
                    <svg viewBox="0 0 8 12" aria-hidden className="ml-1 h-3 w-2 fill-none stroke-kre-ink/60" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1.5 1.5 6 6l-4.5 4.5" />
                    </svg>
                  </span>
                </span>
              </ViewTransition>
            </Link>
          </div>
        ))}
      </div>

      {/* ---------- the tracking bar ---------- */}
      <div className="absolute inset-x-4 top-[3.75rem] z-30 md:inset-x-8">
        <WorkBar at={at} onPick={pick} fills={fills} />
      </div>

      {/* ---------- the story's words ---------- */}
      <div className="pointer-events-none relative z-20 flex h-full flex-col items-center justify-between px-6 pb-10 pt-36 text-center [@media(max-height:720px)]:pt-28">
        <div className="relative w-full flex-1">
          {work.map((w, i) => {
            const on = i === at;
            return (
              <div
                key={w.slug}
                aria-hidden={!on}
                className={`absolute inset-x-0 top-0 transition-[opacity,translate,filter] duration-700 ${on ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[6px]"}`}
              >
                <p className="text-sm text-[#ff9b7a]">{w.kicker}</p>
                <h2 className="mx-auto mt-2 max-w-[15ch] text-balance font-serif text-[clamp(38px,min(6vw,9.6svh),88px)] italic leading-[0.95] text-[#ffb59a] [font-variation-settings:'SOFT'_100]">
                  {w.title}
                </h2>
              </div>
            );
          })}
        </div>

        <div className="relative h-12 w-full max-w-xl">
          {work.map((w, i) => (
            <p
              key={w.slug}
              aria-hidden={i !== at}
              className={`absolute inset-x-0 bottom-0 text-[15px] leading-relaxed text-kre-ink/75 transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`}
            >
              Because you came for{" "}
              {w.because.map((b, j) => (
                <span key={b}>
                  {j > 0 && (j === w.because.length - 1 ? " and " : ", ")}
                  <b className="font-semibold text-[#ffb59a]">{b}</b>
                </span>
              ))}
              . {w.mood}.
            </p>
          ))}
        </div>
        <Link href={`${kreativeHome}/${here.slug}`} className="pointer-events-auto mt-5 rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
          {here.open}
        </Link>
      </div>

      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play the story" : "Pause the story"}
        className="absolute bottom-10 right-4 z-30 grid size-11 place-items-center text-kre-ink/70 hover:text-kre-ink motion-reduce:hidden md:right-8"
      >
        <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden>
          {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
        </svg>
      </button>
      {!here.video && <p className="absolute bottom-3 right-4 z-20 font-mono text-[9px] uppercase tracking-[0.2em] text-kre-ink/40">Placeholder footage</p>}
    </section>
  );
}

// nearer pills pass faster. They set off spread across the screen, so all three are there to be
// clicked for most of a place's time
const drift = (depth: number, j: number) => {
  const t = 42 - depth * 12;
  return { ["--t" as string]: `${t}s`, ["--d" as string]: `${(-t * (0.22 + j * 0.2)).toFixed(1)}s` };
};

// a pill's little picture, in its place's light
export const pillTone = (light: string[], j: number) => `linear-gradient(135deg, ${light[j % 3]}, ${["#c46a3c", "#8a2c4e", "#d9a05b"][j % 3]} 60%, #2a1610)`;
