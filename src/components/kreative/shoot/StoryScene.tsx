"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { shootDay } from "@/lib/content";

/*
 * The hero as a story (after Spotify Wrapped's "Your listening place"): a few places, each with
 * its own light, title and chips drifting past in the scene, with the story bars along the top.
 * It plays on by itself; tap the right to go on, the left to go back, hold to keep it there,
 * or pause it. It also waits while it is off screen. With reduced motion it only moves when
 * tapped. Footage goes in each scene's `video` (content.ts); until then, out-of-focus lights.
 * `dim` is for when it comes second, under a brighter hero: the light is taken down to that of
 * the first /kreative hero, and its titles are second-level headings.
 */

const SCENE_MS = 7500;
const HOLD_MS = 260; // pressed longer than this, it was a hold, not a tap
const TONES = ["#c46a3c", "#8a2c4e", "#d9a05b"];

// [left %, top %, size px, which of the scene's lights, opacity, blur px]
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

const REST = [26, 72, 46]; // where the chips stand with reduced motion, % across
const DARK = "#170c08";

const scenes = shootDay.scenes;

export default function StoryScene({ dim = false }: { dim?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  // the clock lives outside React, so the bars fill without re-rendering
  const run = useRef({ p: 0, held: false, seen: true, downT: 0 });

  const go = (d: number) => {
    run.current.p = 0;
    setAt((i) => (i + d + scenes.length) % scenes.length);
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // the bars: past places full, this one from where its clock is, the rest empty
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fills.current.forEach((f, i) => {
      if (f) f.style.transform = `scaleX(${i < at || (reduced && i === at) ? 1 : i === at ? run.current.p : 0})`;
    });
    if (reduced) return;
    const io = new IntersectionObserver(([e]) => {
      run.current.seen = e.isIntersecting;
    }, { threshold: 0.35 });
    io.observe(el);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const r = run.current;
      if (!paused && !r.held && r.seen) r.p += dt / SCENE_MS;
      if (r.p >= 1) {
        r.p = 0;
        setAt((i) => (i + 1) % scenes.length);
      }
      const fill = fills.current[at];
      if (fill) fill.style.transform = `scaleX(${r.p.toFixed(4)})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [at, paused]);

  const press = () => {
    run.current.held = true;
    run.current.downT = performance.now();
  };
  const release = () => {
    run.current.held = false;
  };
  const tap = (e: MouseEvent, d: number) => {
    // a keyboard press always counts; a long press was a hold
    if (e.detail !== 0 && performance.now() - run.current.downT > HOLD_MS) return;
    go(d);
  };

  return (
    <section ref={root} aria-label="Kay's kreative places" className="grain relative h-svh min-h-[640px] overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the places ---------- */}
      {scenes.map((s, i) => (
        <div key={s.title} aria-hidden className="absolute inset-0 transition-opacity duration-[900ms]" style={{ opacity: i === at ? 1 : 0 }}>
          <div className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
            {s.video ? (
              i === at && <video className="size-full object-cover" src={s.video} autoPlay muted loop playsInline />
            ) : (
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 60%, ${dim ? `color-mix(in srgb, ${s.ground} 36%, ${DARK})` : s.ground} 0%, ${DARK} ${dim ? 70 : 72}%)` }}>
                {BOKEH.map(([x, y, r, c, o, bl], j) => (
                  <span
                    key={j}
                    className="absolute rounded-full"
                    style={{ left: `${(x + i * 13) % 96}%`, top: `${y + ((i * 7) % 12) - 4}%`, width: r, height: r, background: s.light[c], opacity: o, filter: `blur(${bl}px)` }}
                  />
                ))}
                <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: s.ground, opacity: dim ? 0.5 : 0.6 }} />
                <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: dim ? `color-mix(in srgb, ${s.light[1]} 55%, ${DARK})` : s.light[1], opacity: dim ? 0.35 : 0.22, ["--dur" as string]: "26s" }} />
              </div>
            )}
          </div>
          {/* the chips, pinned in the scene at their own depths */}
          {i === at &&
            s.chips.map((c, j) => (
              <div
                key={c.title}
                className="absolute left-1/2 -translate-x-1/2 motion-reduce:left-[var(--rest)]"
                style={{
                  ["--rest" as string]: `${REST[j % REST.length]}%`,
                  top: `${c.y * 100}%`,
                  ["--s" as string]: String(0.7 + c.depth * 0.45),
                  animation: `float-across ${26 - c.depth * 10}s linear ${-4 - j * 7}s infinite`,
                  filter: c.depth < 0.65 ? "blur(1px)" : undefined,
                }}
              >
                <div className="chip-rim flex items-center gap-3 py-2.5 pl-2.5 pr-6">
                  <span className="size-11 rounded-md" style={{ background: `linear-gradient(135deg, ${s.light[j % 3]}, ${TONES[j % 3]} 60%, #2a1610)` }} />
                  <span>
                    <span className="block text-sm font-semibold text-[#ffb59a]">{c.title}</span>
                    <span className="block text-xs text-kre-ink/60">{c.sub}</span>
                  </span>
                </div>
              </div>
            ))}
        </div>
      ))}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(23_12_8/0.9)_0%,transparent_30%,transparent_60%,rgb(23_12_8/0.95)_100%)]" />

      {/* ---------- tap: left goes back, right goes on, hold to stay ---------- */}
      <button
        type="button"
        aria-label="Previous place"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onClick={(e) => tap(e, -1)}
        className="absolute inset-y-0 left-0 z-10 w-[32%] cursor-w-resize touch-manipulation select-none outline-none [-webkit-touch-callout:none]"
      />
      <button
        type="button"
        aria-label="Next place"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onClick={(e) => tap(e, 1)}
        className="absolute inset-y-0 right-0 z-10 w-[68%] cursor-e-resize touch-manipulation select-none outline-none [-webkit-touch-callout:none]"
      />

      {/* ---------- story bars ---------- */}
      <div className="pointer-events-none absolute inset-x-4 top-[4.25rem] z-20 md:inset-x-8">
        <div aria-hidden className="flex gap-1.5">
          {scenes.map((s, i) => (
            <span key={s.title} className="h-[3px] flex-1 overflow-hidden rounded-full bg-kre-ink/25">
              <span
                ref={(n) => {
                  fills.current[i] = n;
                }}
                className="block size-full origin-left rounded-full [transform:scaleX(0)] bg-kre-ink"
              />
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-[13px]">
          <p className="font-semibold text-kre-ink">
            kaythekreative <span className="ml-1.5 font-normal text-kre-ink/60">{at + 1} of {scenes.length}</span>
          </p>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play the story" : "Pause the story"}
            className="pointer-events-auto -mr-2 grid size-9 place-items-center text-kre-ink/80 hover:text-kre-ink motion-reduce:hidden"
          >
            <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden>
              {paused ? <path d="M4 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
            </svg>
          </button>
        </div>
      </div>

      {/* ---------- the story's words ---------- */}
      <div className="pointer-events-none relative z-20 flex h-full flex-col items-center justify-between px-6 pb-10 pt-36 text-center md:pt-32">
        <div className="relative w-full flex-1">
          {scenes.map((s, i) => {
            const on = i === at;
            const Tag = i === 0 && !dim ? "h1" : "h2";
            return (
              <div
                key={s.title}
                aria-hidden={!on}
                className={`absolute inset-x-0 top-0 transition-[opacity,translate,filter] duration-700 ${on ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[6px]"}`}
              >
                <p className="text-sm text-[#ff9b7a]">{s.kicker}</p>
                <Tag className="mx-auto mt-2 max-w-[15ch] text-balance font-serif text-[clamp(38px,6vw,88px)] italic leading-[0.95] text-[#ffb59a] [font-variation-settings:'SOFT'_100]">
                  {s.title}
                </Tag>
              </div>
            );
          })}
        </div>

        <div className="w-full max-w-xl">
          <div className="relative h-12">
            {scenes.map((s, i) => (
              <p
                key={s.title}
                aria-hidden={i !== at}
                className={`absolute inset-x-0 bottom-0 text-[15px] leading-relaxed text-kre-ink/75 transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`}
              >
                Because you came for{" "}
                {s.because.map((b, j) => (
                  <span key={b}>
                    {j > 0 && (j === s.because.length - 1 ? " and " : ", ")}
                    <b className="font-semibold text-[#ffb59a]">{b}</b>
                  </span>
                ))}
                . {s.mood}.
              </p>
            ))}
          </div>
          <div className="relative mt-5 flex items-center justify-center">
            <a href="#work" className="pointer-events-auto absolute left-0 flex flex-col items-center gap-1 text-xs text-kre-ink/70 hover:text-kre-ink">
              The work
              <span className="text-base leading-none">↓</span>
            </a>
            <a href="#contact" className="pointer-events-auto rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
              Book a shoot
            </a>
          </div>
        </div>
      </div>

      {scenes.every((s) => !s.video) && (
        <p className="pointer-events-none absolute bottom-3 right-4 z-20 font-mono text-[9px] uppercase tracking-[0.2em] text-kre-ink/35">Placeholder footage</p>
      )}
    </section>
  );
}
