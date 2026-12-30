"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, ViewTransition, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent } from "react";
import { kreativeHome, kreativeInProgress, type Work } from "@/lib/content";
import FloatCard, { Deck, SoonCard } from "./FloatCard";
import { coverOf, pillTone, Thumb } from "./pictures";
import WorkBar, { lastSeen } from "./WorkBar";

/*
 * The work as a story (after Spotify Wrapped's "Your listening place"): Stills and
 * Stills in motion, each a place with its own light, and its sets (the albums; films, reels,
 * brand ads and behind the scenes) drifting through as pills. The tracking bar along the top
 * switches between them: its two buttons are the only way across, and the one showing opens its page, as
 * it says ("View stills"). A click anywhere else opens
 * the page of the place showing, and a click on a pill opens it on that set, the pills gliding out
 * of the scene into a row at the top of it.
 *
 * It plays on by itself, slowly (Kay's call): a place stays long enough for its pills to come by, and
 * when it comes round again they carry on from where they were. The pause sits in the middle of the
 * bar, which fills as a place plays, so a visitor can see the change coming. It waits while it is off screen and while the pointer is on a pill, which stops too. With reduced motion it only moves when tapped, and the pills stand together in the
 * middle. The light is kept low, so the pills are the brightest thing here.
 *
 * Each pill carries what is in its set (FloatCard): an album is a small deck of upright
 * prints, its name on the front one; a set of videos is a few silent seconds of one of them, centred on black, with
 * arrows to the others. Point at one (or reach it with the keyboard) and it stops: the prints
 * are swiped off one after another, only then (Kay's call), and the video plays on with its sound. Browsers keep sound back until a visitor has
 * clicked or tapped something, so until then the pill says so. Phones have no pointer: there the
 * speaker on a video's pill turns its sound on, and a tap anywhere else on a pill opens the page. A finger
 * drawn across rolls the pills with it, either way, and they glide on when it lets go (Kay, 27 December
 * 2026): they stop while they are touched, and set off again a moment after.
 *
 * The pills are placed here, not in the content, so a set can be added or renamed freely: two lanes,
 * the nearer one bigger, lower and faster, with the pills in a lane spread evenly along it.
 */

const PLACE_MS = 15000; // under half a lap; its pills carry on from there when it comes round again
const LAP_S = [36, 42]; // how long a lane's pills take to go round, the nearer lane first (Kay, 29 December 2026: a little faster)
const SLIP = 8; // px a finger goes across before it is rolling the pills, not tapping one
const GLIDE_MS = 360; // how quickly a roll that has been let go slows down
const REST_MS = 1200; // then how long they stand before they set off again
const MOVING_MS = 1500; // how long the arrows stay once the mouse rests
// the places' ground and light, low at night and daylight on paper (.place in wip.css)
const GROUND = "var(--place-ground)";
const DEPTH = [1, 0.86]; // the lanes, the nearer first: bigger and lower
const START = [0.3, 0.46]; // how far along a lane's first pill sets off

// the lights: [left %, top %, size px, which of the place's lights, opacity, blur px]
const BOKEH: [number, number, number, number, number, number][] = [
  [8, 34, 70, 0, 0.5, 8],
  [17, 58, 120, 1, 0.25, 16],
  [27, 30, 44, 2, 0.6, 5],
  [36, 66, 90, 2, 0.3, 12],
  [44, 40, 28, 0, 0.7, 4],
  [52, 24, 140, 1, 0.2, 20],
  [58, 62, 54, 0, 0.45, 7],
  [66, 36, 36, 2, 0.55, 5],
  [73, 54, 110, 1, 0.28, 14],
  [81, 28, 60, 2, 0.4, 8],
  [88, 60, 40, 0, 0.5, 6],
  [93, 40, 96, 1, 0.22, 16],
];

export default function WorkStory({ work }: { work: Work[] }) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const band = useRef<HTMLDivElement>(null); // where the pills are
  const [at, setAt] = useState(lastSeen.at);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false); // it is on screen
  const [peek, setPeek] = useState<string | null>(null); // the pill under the pointer, or with the keyboard
  const [loud, setLoud] = useState<string | null>(null); // the pill whose video has its sound on
  const [quiet, setQuiet] = useState(false); // the visitor turned the sound off: it stays off
  const [blocked, setBlocked] = useState(false); // the browser is keeping sound back until a click
  const [reel, setReel] = useState<Record<string, number>>({}); // which of its videos a pill is showing
  const turn = (id: string, d: number, n: number) => setReel((r) => ({ ...r, [id]: ((r[id] ?? 0) + d + n) % n }));
  // the clock lives outside React, so the bar fills without re-rendering
  const run = useRef({ p: 0, held: false, touched: false, drifted: work.map(() => 0) });
  // how many seconds each place's pills had drifted when it last came round: they set off from there
  const [from, setFrom] = useState(() => work.map(() => 0));
  const go = useCallback((to: number) => {
    run.current.p = 0;
    setFrom([...run.current.drifted]);
    setAt(to);
  }, []);

  const here = work[at];
  const pick = (i: number) => {
    setPeek(null);
    setLoud(null);
    if (i === at) router.push(`${kreativeHome}/${here.slug}`);
    else go(i);
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // the bar: places before this one full, this one from where its clock is, the rest empty
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    fills.current.forEach((f, i) => {
      if (f) f.style.transform = `scaleX(${i < at || (reduced && i === at) ? 1 : i === at ? run.current.p : 0})`;
    });
    if (reduced) return; // nothing moves or plays by itself, so it needn't know it is on screen
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      const r = run.current;
      if (!paused && !r.touched) r.drifted[at] += dt / 1000;
      if (!paused && !r.held && !r.touched) r.p += dt / PLACE_MS;
      if (r.p >= 1) return go((at + 1) % work.length);
      const fill = fills.current[at];
      if (fill) fill.style.transform = `scaleX(${r.p.toFixed(4)})`;
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        last = 0;
        setSeen(e.isIntersecting);
        if (e.isIntersecting) raf = requestAnimationFrame(tick);
        else {
          run.current.held = false;
          setPeek(null);
          setLoud(null);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [at, paused, work.length, go]);

  const hold = (held: boolean) => {
    run.current.held = held;
  };

  // a finger rolls the pills: their own animations are wound on or back, so what is under it stays under it.
  // The lanes keep their depths, the further one going by more slowly, as they do by themselves
  const roll = useRef({ id: -1, x: 0, last: 0, v: 0, pace: 0, moved: false, over: 0, raf: 0, rest: 0 });
  const wind = (ms: number) => {
    run.current.drifted[at] += ms / 1000;
    band.current?.querySelectorAll(".story-pill").forEach((p) =>
      p.getAnimations().forEach((a) => {
        const t = Number(a.currentTime) + ms;
        a.currentTime = t < 0 ? t + Number(a.effect?.getComputedTiming().duration) : t; // a whole lap on is the same place
      }),
    );
  };
  // how fast a pill goes by itself, in px a millisecond (it goes to the left, so below nought)
  const paceOf = (pill: Element | null | undefined) => {
    const a = pill?.getAnimations()[0];
    if (!pill || !a) return 0; // reduced motion: they stand
    const { delay = 0, duration } = a.effect!.getComputedTiming();
    const was = a.currentTime;
    const at = (part: number) => {
      a.currentTime = delay + Number(duration) * (1 + part); // a lap on, as before nought it hasn't begun
      return new DOMMatrix(getComputedStyle(pill).transform).m41;
    };
    const pace = (at(0.75) - at(0.25)) / (Number(duration) / 2);
    a.currentTime = was;
    return pace;
  };
  const letGo = useCallback(() => {
    cancelAnimationFrame(roll.current.raf);
    clearTimeout(roll.current.rest);
    roll.current.id = -1;
    run.current.touched = false;
    if (band.current) delete band.current.dataset.held;
  }, []);
  useEffect(() => letGo, [at, letGo]); // on to the other place: this roll is over
  const byFinger = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const el = band.current;
      const r = roll.current;
      if (e.pointerType === "mouse" || !el || r.id !== -1) return;
      const b = el.getBoundingClientRect();
      if (e.clientY < b.top || e.clientY > b.bottom) return;
      letGo();
      const pace = paceOf((e.target as Element).closest(".story-pill") ?? el.querySelector(".story-pill[data-near]"));
      if (!pace) return;
      Object.assign(r, { id: e.pointerId, x: e.clientX, last: e.timeStamp, v: 0, pace, moved: false });
      run.current.touched = true;
      el.dataset.held = "";
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const r = roll.current;
      if (e.pointerId !== r.id) return;
      const dx = e.clientX - r.x;
      if (!r.moved && Math.abs(dx) < SLIP) return;
      const dt = Math.max(1, e.timeStamp - r.last);
      wind((r.moved ? dx : dx - Math.sign(dx) * SLIP) / r.pace);
      if (r.moved) r.v = r.v * 0.6 + (dx / dt) * 0.4;
      Object.assign(r, { moved: true, x: e.clientX, last: e.timeStamp });
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => lift(e),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => lift(e), // the page is being scrolled instead
    // letting go of a roll isn't a press on what was under it
    onClickCapture: (e: MouseEvent<HTMLElement>) => {
      if (!roll.current.moved || e.timeStamp - roll.current.over > 350) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
  const lift = (e: PointerEvent<HTMLElement>) => {
    const r = roll.current;
    if (e.pointerId !== r.id) return;
    r.id = -1;
    r.over = e.timeStamp;
    const rest = () => {
      r.rest = window.setTimeout(letGo, REST_MS);
    };
    if (!r.moved || e.timeStamp - r.last > 90) return rest(); // held still before it let go
    let last = 0;
    const glide = (now: number) => {
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      wind((r.v * dt) / r.pace);
      r.v *= Math.exp(-dt / GLIDE_MS);
      if (Math.abs(r.v) > 0.02) r.raf = requestAnimationFrame(glide);
      else rest();
    };
    r.raf = requestAnimationFrame(glide);
  };

  const meant = useRef(0); // the moment it takes to tell resting on a pill from passing over it
  const close = (id: string) => {
    clearTimeout(meant.current);
    hold(false);
    setPeek((p) => (p === id ? null : p));
    setLoud((p) => (p === id ? null : p));
  };
  // a mouse moving on a video's pill shows its arrows, as a player's controls show; they go once it rests
  const resting = useRef(0);
  const still = (el: HTMLElement) => {
    clearTimeout(resting.current);
    delete el.dataset.moving;
  };
  // a mouse or the keyboard stops a pill and brings it to life: a tap goes straight to the page
  const onPill = (id: string) => ({
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse") return;
      const el = e.currentTarget;
      el.dataset.moving = "";
      clearTimeout(resting.current);
      resting.current = window.setTimeout(() => still(el), MOVING_MS);
    },
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse") return;
      hold(true);
      setPeek(id);
      if (!quiet) meant.current = window.setTimeout(() => setLoud(id), 200);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse") return;
      still(e.currentTarget);
      close(id);
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      if (!e.target.matches(":focus-visible")) return;
      hold(true);
      setPeek(id);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(":hover")) close(id);
    },
  });
  // the speaker on a video's pill: the way to its sound on a phone, and the way to turn it off anywhere
  const sound = (id: string) => {
    const on = loud !== id || blocked;
    const stay = on || window.matchMedia("(hover: hover)").matches; // a mouse is still on the pill
    clearTimeout(meant.current);
    setBlocked(false);
    setQuiet(!on);
    setLoud(on ? id : null);
    setPeek(stay ? id : null);
    hold(stay);
  };
  // after any click or key the browser lets sound through, so the pill under the pointer gets its own
  const onBlocked = useCallback(() => setBlocked(true), []);
  useEffect(() => {
    if (!blocked) return;
    const free = () => setBlocked(false);
    window.addEventListener("click", free);
    window.addEventListener("keydown", free);
    return () => {
      window.removeEventListener("click", free);
      window.removeEventListener("keydown", free);
    };
  }, [blocked]);

  const pills = here.sets; // only those that float (forStory in work.ts); the page has every one
  const live = seen && !paused;

  return (
    <section ref={root} id="work" {...byFinger} data-live={live || undefined} data-own-focus aria-labelledby="kreative-place" className="place grain relative h-svh min-h-[640px] overflow-hidden motion-reduce:max-sm:min-h-[880px] bg-kre-bg text-kre-ink">
      {/* ---------- the places ---------- */}
      {work.map((w, i) => (
        <div key={w.slug} aria-hidden className="absolute inset-0 transition-opacity duration-[900ms]" style={{ opacity: i === at ? 1 : 0 }}>
          <div className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
            {
              <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 60%, color-mix(in srgb, ${w.ground} var(--place-mix), ${GROUND}) 0%, ${GROUND} 70%)` }}>
                {BOKEH.map(([x, y, r, c, o, bl], j) => (
                  <span
                    key={j}
                    className="absolute rounded-full"
                    style={{
                      left: `${(x + i * 13) % 96}%`,
                      top: `${y + ((i * 7) % 12) - 4}%`,
                      width: r,
                      height: r,
                      background: w.light[c],
                      opacity: `calc(${o} * var(--place-light))`,
                      mixBlendMode: "var(--place-blend)" as CSSProperties["mixBlendMode"],
                      filter: `blur(${bl}px)`,
                    }}
                  />
                ))}
                <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: w.ground, opacity: "calc(0.5 * var(--place-leak))" }} />
                <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: `color-mix(in srgb, ${w.light[1]} 55%, ${GROUND})`, opacity: "calc(0.35 * var(--place-leak))", ["--dur" as string]: "26s" }} />
              </div>
            }
          </div>
        </div>
      ))}
      <div aria-hidden className="place-shade absolute inset-0" />

      {/* ---------- a click anywhere opens the place showing (the button below does it for the keyboard) ---------- */}
      <Link href={`${kreativeHome}/${here.slug}`} aria-hidden tabIndex={-1} data-cursor={`Open ${here.name}`} className="absolute inset-0 z-10 touch-pan-y touch-pinch-zoom outline-none" />

      {/* ---------- the pills, at their own depths ---------- */}
      <div
        key={here.slug}
        ref={band}
        className="story-pills pointer-events-none absolute select-none [-webkit-touch-callout:none] inset-x-0 z-[25] [animation:fade-in_0.9s] motion-reduce:inset-x-4 motion-reduce:top-[47%] motion-reduce:bottom-[22%] motion-reduce:max-sm:top-[34%] motion-reduce:max-sm:bottom-[21%] motion-reduce:flex motion-reduce:flex-wrap motion-reduce:content-center motion-reduce:justify-center motion-reduce:gap-x-4 motion-reduce:gap-y-3"
      >
        {pills.map((s, j) => {
          const cover = coverOf(here, s.id);
          const shots = here.shots.filter((x) => x.set === s.id);
          const strip = cover ? [cover, ...shots.filter((x) => x !== cover)] : shots;
          const on = loud === s.id && !blocked;
          const face = (
            <span className="story-pill-face isolate block">
              <span className="chip-rim block">
                {s.soon ? (
                  <span className={`block p-2 motion-reduce:hidden ${here.moving ? "pb-0" : ""}`}>
                    <SoonCard live={live} tall={!here.moving} />
                  </span>
                ) : (
                  strip.length > 0 && (
                    <span className={`block p-2 motion-reduce:hidden ${here.moving ? "pb-0" : ""}`}>
                      {here.moving ? (
                        <FloatCard shots={strip} index={reel[s.id] ?? 0} open={peek === s.id} live={live} loud={on} onBlocked={onBlocked} />
                      ) : (
                        <Deck shots={strip} open={peek === s.id} />
                      )}
                    </span>
                  )
                )}
                {!here.moving && (
                  <span className="deck-name motion-reduce:hidden">
                    <span className="deck-title line-clamp-2 font-semibold leading-[1.2]">{s.title}</span>
                    <span className="mt-0.5 block truncate text-[0.85em] leading-tight text-[#f3ede4]/80">{s.soon ? kreativeInProgress.soon : s.sub}</span>
                  </span>
                )}
                <span className={`w-0 min-w-full items-center gap-3 whitespace-nowrap py-2.5 pl-3.5 pr-4 motion-reduce:w-auto motion-reduce:pl-2.5 ${here.moving ? "flex" : "hidden motion-reduce:flex"}`}>
                  <span className="hidden motion-reduce:block">
                    <Thumb cover={cover} tone={pillTone(here.light, j)} className="size-11 max-sm:size-8" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold leading-snug text-kre-gold">{s.title}</span>
                    <span className="story-sub block truncate text-[13px] text-kre-dim max-sm:motion-reduce:hidden">{s.sub}</span>
                  </span>
                  {s.soon ? (
                    <span aria-hidden className="vf-rec ml-auto size-2 shrink-0 rounded-full bg-rec" />
                  ) : (
                    <svg viewBox="0 0 8 12" aria-hidden className="ml-auto h-3 w-2 shrink-0 fill-none stroke-kre-ink/60" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1.5 1.5 6 6l-4.5 4.5" />
                    </svg>
                  )}
                </span>
              </span>
            </span>
          );
          return (
            <div key={s.id} data-peek={peek === s.id || undefined} data-tall={!here.moving || undefined} data-near={j % DEPTH.length === 0 || undefined} {...onPill(s.id)} className="story-pill pointer-events-auto absolute touch-pan-y touch-pinch-zoom motion-reduce:static" style={place(j, pills.length, from[at])}>
              {s.soon ? (
                // nothing to open yet: a card that only says it is on its way
                <div className="rounded-2xl" data-cursor="Coming soon">
                  {face}
                </div>
              ) : (
                <Link href={`${kreativeHome}/${here.slug}?set=${s.id}`} data-cursor={here.moving ? "Watch" : "View"} className="block rounded-2xl">
                  <ViewTransition name={`pill-${s.id}`} share="glide" default="none">
                    {face}
                  </ViewTransition>
                </Link>
              )}
              {here.moving && strip[0]?.video && (
                <button
                  type="button"
                  onClick={() => sound(s.id)}
                  aria-pressed={on}
                  aria-label={`Sound for ${s.title}`}
                  className="story-sound absolute left-3.5 top-3.5 flex h-8 items-center gap-2 rounded-full bg-[#0b0604]/70 px-2 text-xs font-semibold text-[#f3ede4] backdrop-blur-sm transition-colors hover:bg-[#f2b562] hover:text-graphite motion-reduce:hidden"
                >
                  <svg viewBox="0 0 20 16" aria-hidden className="h-4 w-5 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 5.8v4.4h2.8L8.6 13V3L4.8 5.8z" className="fill-current" />
                    {on ? <path d="M11.6 5.6a3.4 3.4 0 0 1 0 4.8M14 3.2a6.8 6.8 0 0 1 0 9.6" /> : <path d="m12.4 6 4 4m0-4-4 4" />}
                  </svg>
                  <span className={loud === s.id && blocked ? "pr-1" : "hidden"}>Click for sound</span>
                </button>
              )}
              {here.moving && strip.length > 1 && (
                <>
                  {([-1, 1] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => turn(s.id, d, strip.length)}
                      aria-label={`${d < 0 ? "Back to the last" : "On to the next"} in ${s.title}`}
                      className={`story-step story-sound absolute grid size-8 place-items-center rounded-full bg-[#0b0604]/70 text-[#f3ede4] backdrop-blur-sm transition-colors hover:bg-[#f2b562] hover:text-graphite motion-reduce:hidden ${d < 0 ? "left-3.5" : "right-3.5"}`}
                    >
                      <svg viewBox="0 0 8 12" aria-hidden className="h-3 w-2 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d={d < 0 ? "M6.5 1.5 2 6l4.5 4.5" : "M1.5 1.5 6 6l-4.5 4.5"} />
                      </svg>
                    </button>
                  ))}
                  <span aria-hidden className="absolute right-3.5 top-3.5 rounded-full bg-[#0b0604]/70 px-2 py-1 font-mono text-[10px] tabular-nums text-[#f3ede4] backdrop-blur-sm motion-reduce:hidden">
                    {(reel[s.id] ?? 0) + 1}/{strip.length}
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* ---------- the place's name and the tracking bar, then the story's words ---------- */}
      <div className="pointer-events-none relative z-20 flex h-full flex-col items-center justify-between px-6 pb-10 pt-[5.5rem] text-center md:pt-[4.5rem]">
        <div className="pointer-events-auto -mx-2 self-stretch text-left md:mx-2">
          <WorkBar
            at={at}
            onPick={pick}
            fills={fills}
            middle={
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the story" : "Pause the story"} className="work-pause group/pause grid size-11 cursor-pointer place-items-center motion-reduce:hidden">
                <span className="grid size-9 place-items-center rounded-full border border-kre-ink/35 bg-kre-bg/50 text-kre-ink/85 backdrop-blur-sm transition-colors group-hover/pause:border-kre-ink group-hover/pause:text-kre-ink">
                  <svg viewBox="0 0 16 16" className="size-3.5 fill-current" aria-hidden>
                    {paused ? <path d="M4.5 2.5v11l9-5.5z" /> : <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />}
                  </svg>
                </span>
              </button>
            }
          />
        </div>
        <div className="relative mt-7 w-full flex-1 md:mt-9">
          {work.map((w, i) => {
            const on = i === at;
            return (
              <div key={w.slug} aria-hidden={!on} className={`absolute inset-x-0 top-0 transition-[opacity,translate,filter] duration-700 ${on ? "translate-y-0 opacity-100 blur-0" : "translate-y-3 opacity-0 blur-[6px]"}`}>
                <h3 className="mx-auto max-w-[15ch] text-balance font-serif text-[clamp(38px,min(6vw,9.6svh),88px)] italic leading-[0.95] text-kre-ink opacity-90">{w.title}</h3>
              </div>
            );
          })}
        </div>

        <div className="relative h-12 w-full max-w-xl">
          {work.map((w, i) => (
            <p key={w.slug} aria-hidden={i !== at} className={`absolute inset-x-0 bottom-0 text-[15px] leading-relaxed text-kre-ink/75 transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`}>
              {w.things.map((b, j) => (
                <span key={b}>
                  {j === 0 ? "The " : ", the "}
                  <b className="font-semibold text-kre-gold">{b}</b>
                </span>
              ))}{" "}
              {w.rest}.
            </p>
          ))}
        </div>
        <Link href={`${kreativeHome}/${here.slug}`} className="pointer-events-auto mt-5 rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold hover:text-graphite">
          {here.open}
        </Link>
      </div>
    </section>
  );
}

// pill j of n: its lane, its size, and how far along it sets off, `drifted` seconds on from its start.
// The nearer lane passes faster, and the pills in a lane are spread evenly along it, on a path long
// enough that they never meet. A fourth in a lane makes the lap longer, not the pills quicker
const place = (j: number, n: number, drifted: number) => {
  const lane = j % DEPTH.length;
  const lap = Math.floor(j / DEPTH.length);
  const laps = Math.ceil((n - lane) / DEPTH.length); // pills in this lane
  const t = LAP_S[lane] * Math.max(1, laps / 3);
  const along = (START[lane] + lap / laps) % 1;
  const gone = (((t * along + drifted) % t) + t) % t; // a finger may have wound it back past its start
  return {
    ["--rest" as string]: `${[50, 26, 74, 38][lap]}%`, // where it stops while it has the keyboard
    ["--laps" as string]: laps,
    ["--s" as string]: DEPTH[lane],
    ["--t" as string]: `${t.toFixed(1)}s`,
    ["--d" as string]: `${-gone.toFixed(2)}s`,
    ["--z" as string]: DEPTH.length - lane, // where the lanes cross (short screens), the nearer passes in front
  };
};
