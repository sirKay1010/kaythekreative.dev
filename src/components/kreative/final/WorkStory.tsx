"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import { kreativeHome, type Shot, type Work } from "@/lib/content";
import { aspect, coverOf, Picture, pillTone, Play, Thumb } from "./pictures";
import WorkBar, { lastSeen } from "./WorkBar";

/*
 * The work as a story (after Spotify Wrapped's "Your listening place"): Photography and
 * Filmmaking, each a place with its own light, and its sets (photography's albums; films, reels
 * and brand ads) drifting through as pills. The tracking bar along the top switches between
 * them. Click a pill and its page opens on that set, the pills gliding out of the scene into a
 * row at the top of it.
 *
 * It plays on by itself; tap the right to go on, the left to go back, hold to keep it there, or
 * pause it. It waits while it is off screen and while the pointer is on a pill, which stops
 * too. With reduced motion it only moves when tapped, and the pills stand together in the
 * middle. The light is kept low, so the pills are the brightest thing here.
 *
 * The pills are placed here, not in the content, so a set can be added or renamed freely: three
 * lanes, nearer ones bigger and faster, and a second pill in a lane half a lap behind the first.
 * Point at a pill (or reach it with the keyboard) and it stops and grows upward into a preview of
 * its set: the album's first photos, or the set's first video playing with the next ones beside
 * it. Nothing in a preview loads until it opens. Phones go straight to the page.
 */

const PLACE_MS = 9000;
const HOLD_MS = 260; // pressed longer than this, it was a hold, not a tap
// the places' ground and light, low at night and daylight on paper (.place in wip.css)
const GROUND = "var(--place-ground)";
const LANES = [49, 59, 69]; // % down, clear of the title above and the caption below
const DEPTH = [0.9, 0.75, 0.6]; // nearer lanes: bigger and faster
const REST = [28, 70, 46]; // where a lane's first pill stops while it has the keyboard, % across
const MOST = 6; // two to a lane; the page has every set
const PEEK_RATIO = 1.7; // a preview's shape, about a pill's width over its height

// what a pill shows when it opens: its set's first shots, as many as sit side by side in it
const peekOf = (shots: Shot[]) => {
  const out: Shot[] = [];
  let across = 0;
  for (const s of shots) {
    if (out.length && across + aspect(s) > PEEK_RATIO * 1.15) continue;
    out.push(s);
    across += aspect(s);
    if (out.length === 3) break;
  }
  return out;
};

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

export default function WorkStory({ work }: { work: Work[] }) {
  const root = useRef<HTMLElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const [at, setAt] = useState(lastSeen.at);
  const [paused, setPaused] = useState(false);
  const [peek, setPeek] = useState<string | null>(null); // the pill open on its preview
  const [shown, setShown] = useState<string | null>(null); // what that preview holds, kept while it closes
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
  }, [at, paused, work.length]);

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
  const open = (id: string) => {
    setPeek(id);
    setShown(id);
  };
  const close = (id: string) => setPeek((p) => (p === id ? null : p));
  // only a mouse or the keyboard opens a preview: a tap goes straight to the page
  const set = (e: { currentTarget: HTMLElement }) => e.currentTarget.dataset.set ?? "";
  const onPill = {
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      hold(e.pointerType === "mouse");
      if (e.pointerType === "mouse") open(set(e));
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      hold(false);
      close(set(e));
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      hold(true);
      if (e.currentTarget.matches(":focus-visible")) open(set(e));
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      hold(false);
      close(set(e));
    },
  };

  const here = work[at];
  const pills = here.sets.slice(0, MOST);

  return (
    <section ref={root} id="work" data-own-focus aria-labelledby="kreative-place" className="place grain relative h-svh min-h-[640px] overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the places ---------- */}
      {work.map((w, i) => (
        <div key={w.slug} aria-hidden className="absolute inset-0 transition-opacity duration-[900ms]" style={{ opacity: i === at ? 1 : 0 }}>
          <div className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
            {w.video ? (
              i === at && <video className="size-full object-cover" src={w.video} autoPlay muted loop playsInline />
            ) : (
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 60%, color-mix(in srgb, ${w.ground} var(--place-mix), ${GROUND}) 0%, ${GROUND} 70%)` }}>
                {BOKEH.map(([x, y, r, c, o, bl], j) => (
                  <span
                    key={j}
                    className="absolute rounded-full"
                    style={{ left: `${(x + i * 13) % 96}%`, top: `${y + ((i * 7) % 12) - 4}%`, width: r, height: r, background: w.light[c], opacity: `calc(${o} * var(--place-light))`, mixBlendMode: "var(--place-blend)" as CSSProperties["mixBlendMode"], filter: `blur(${bl}px)` }}
                  />
                ))}
                <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: w.ground, opacity: "calc(0.5 * var(--place-leak))" }} />
                <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: `color-mix(in srgb, ${w.light[1]} 55%, ${GROUND})`, opacity: "calc(0.35 * var(--place-leak))", ["--dur" as string]: "26s" }} />
              </div>
            )}
          </div>
        </div>
      ))}
      <div aria-hidden className="place-shade absolute inset-0" />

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
      <div
        key={here.slug}
        className="pointer-events-none absolute inset-0 z-[25] [animation:fade-in_0.9s] motion-reduce:inset-x-4 motion-reduce:top-[47%] motion-reduce:bottom-[22%] motion-reduce:flex motion-reduce:flex-wrap motion-reduce:content-center motion-reduce:justify-center motion-reduce:gap-x-4 motion-reduce:gap-y-3"
      >
        {pills.map((s, j) => (
          <div key={s.id} data-peek={peek === s.id || undefined} className="story-pill absolute motion-reduce:static" style={place(j, pills.length)}>
            <Link href={`${kreativeHome}/${here.slug}?set=${s.id}`} data-set={s.id} {...onPill} className="pointer-events-auto -m-3 block touch-manipulation rounded-3xl p-3">
              <ViewTransition name={`pill-${s.id}`} share="glide" default="none">
                <span className="story-pill-face isolate block">
                  <span className="chip-rim block">
                    <span aria-hidden className="story-peek block overflow-hidden motion-reduce:hidden">
                      {shown === s.id && (
                        <span className="flex h-[120px] gap-1.5 px-2.5 pt-2.5">
                          {peekOf(here.shots.filter((sh) => sh.set === s.id)).map((sh, k) => (
                            <span key={sh.id} className="relative overflow-hidden rounded-md" style={{ flex: `${aspect(sh)} 1 0` }}>
                              <Picture shot={sh} sizes="160px" />
                              {k === 0 && sh.clip && peek === s.id && (
                                // eslint-disable-next-line @next/next/no-img-element -- a few seconds of the video, as a moving picture
                                <img src={sh.clip} alt="" className="absolute inset-0 size-full object-cover" />
                              )}
                              {here.moving && k === 0 && !sh.clip && <Play className="left-2 top-2 size-4" />}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-3 whitespace-nowrap py-2.5 pl-2.5 pr-4">
                      <Thumb cover={coverOf(here, s.id)} tone={pillTone(here.light, j)} className="size-11 max-sm:motion-reduce:size-8" />
                      <span>
                        <span className="block text-sm font-semibold text-kre-gold">{s.title}</span>
                        <span className="block text-xs text-kre-dim max-sm:motion-reduce:hidden">{s.sub}</span>
                      </span>
                      <svg viewBox="0 0 8 12" aria-hidden className="ml-1 h-3 w-2 fill-none stroke-kre-ink/60" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1.5 1.5 6 6l-4.5 4.5" />
                      </svg>
                    </span>
                  </span>
                </span>
              </ViewTransition>
            </Link>
          </div>
        ))}
      </div>

      {/* ---------- the place's name and the tracking bar, then the story's words ---------- */}
      <div className="pointer-events-none relative z-20 flex h-full flex-col items-center justify-between px-6 pb-10 pt-[4.5rem] text-center">
        <div className="pointer-events-auto -mx-2 self-stretch text-left md:mx-2">
          <WorkBar at={at} onPick={pick} fills={fills} />
        </div>
        <div className="relative mt-6 w-full flex-1 md:mt-8">
          {work.map((w, i) => {
            const on = i === at;
            return (
              <div
                key={w.slug}
                aria-hidden={!on}
                className={`absolute inset-x-0 top-0 transition-[opacity,translate,filter] duration-700 ${on ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[6px]"}`}
              >
                <h3 className="mx-auto max-w-[15ch] text-balance font-serif text-[clamp(38px,min(6vw,9.6svh),88px)] italic leading-[0.95] text-kre-ink">
                  {w.title}
                </h3>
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
                  <b className="font-semibold text-kre-gold">{b}</b>
                </span>
              ))}
              . {w.mood}.
            </p>
          ))}
        </div>
        <Link href={`${kreativeHome}/${here.slug}`} className="pointer-events-auto mt-5 rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold hover:text-graphite">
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
      {!here.video && <p className="absolute bottom-3 right-4 z-20 type-label text-kre-dim">Placeholder footage</p>}
    </section>
  );
}

// pill j of n: its lane, its size, and how far along it sets off. Nearer lanes pass faster. The
// lanes set off spread across the screen, so there are pills to click for most of a place's
// time, and a lane's second pill is half a lap behind its first, so the two never meet
const place = (j: number, n: number) => {
  const lane = j % LANES.length;
  const lap = Math.floor(j / LANES.length);
  const laps = Math.ceil((n - lane) / LANES.length); // pills in this lane
  const t = 42 - DEPTH[lane] * 12;
  const along = (0.22 + lane * 0.2 + lap / laps) % 1;
  return {
    ["--y" as string]: LANES[lane],
    ["--rest" as string]: `${lap ? 100 - REST[lane] : REST[lane]}%`,
    ["--s" as string]: String(0.7 + DEPTH[lane] * 0.45),
    ["--t" as string]: `${t}s`,
    ["--d" as string]: `${(-t * along).toFixed(1)}s`,
    ["--z" as string]: LANES.length - lane, // where lanes cross (short screens), the nearer passes in front
  };
};
