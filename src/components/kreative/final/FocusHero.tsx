"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { kreativeHero as hero, landingPeek } from "@/lib/content";

/*
 * The kreative hero: the whole screen is the viewfinder, and all that is in the shot is the
 * words, on a plain dark ground (the light, the places and the pills belong to the work, next).
 *
 * The focus is real. It looks about, finds the K and knows who that is, and everything comes
 * up sharp. Now and then it tries the first word and the rest of the title goes soft, then it
 * comes back. Tap a word, the paragraph or the empty dark to focus there instead. It is all done
 * on the DOM in one loop, which sleeps while the hero is off screen. With reduced motion
 * everything stands still, in focus on the K.
 */

const WORDS = hero.title.split(" ");
const K = WORDS.length - 1;

const FPS = 24;
const HUNT_MS = 420; // from setting off to locking
const AWAY_MS = 2600; // how long it stays wherever it was tapped
const TRY_MS = 1900; // how long it stays on the first word when it goes there by itself
const REST_MS = 7000; // how long it stays on the K before it does

type Target = { on: "word"; i: number; own?: boolean } | { on: "body" } | { on: "dark"; x: number; y: number };

const THE_K: Target = { on: "word", i: K };
const onK = (t: Target) => t.on === "word" && t.i === K;
const pad = (n: number) => String(n).padStart(2, "0");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function FocusHero() {
  const root = useRef<HTMLElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const body = useRef<HTMLParagraphElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const aim = useRef<(t: Target) => void>(() => {});

  useEffect(() => {
    const el = root.current;
    const para = body.current;
    const sq = square.current;
    const tag = label.current;
    const tc = code.current;
    const title = words.current.filter((w) => w !== null); // kept, as the refs empty before the loop stops
    if (!el || !para || !sq || !tag || !tc) return;

    // what the square is on, in the hero's own pixels
    const box = (t: Target) => {
      if (t.on === "dark") return { x: t.x, y: t.y, w: 92, h: 92 };
      const o = el.getBoundingClientRect();
      const r = (t.on === "word" ? title[t.i] : para).getBoundingClientRect();
      const air = t.on === "word" ? r.height * 0.16 : 28;
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width + air * 2, h: r.height + air };
    };

    // pull focus: how soft each thing is, for what the camera is looking at
    const soften = (t: Target) => {
      title.forEach((w, i) => {
        const b = onK(t) ? 0 : t.on === "word" ? Math.abs(i - t.i) * 1.5 : t.on === "body" ? 5 : 8;
        w.style.filter = b ? `blur(${b}px)` : "";
      });
      para.style.filter = t.on === "dark" ? "blur(3px)" : t.on === "word" && !t.own && !onK(t) ? "blur(1px)" : "";
    };
    // how far off it is, as a lens would say; the K it knows by name
    const name = (t: Target) => (onK(t) ? "Kay" : t.on === "word" ? `${(2 + (K - t.i) * 0.4).toFixed(1)} m` : t.on === "body" ? "1.2 m" : "∞");

    let target: Target = THE_K;
    const at = box(target);
    const place = () => {
      sq.style.width = `${at.w.toFixed(1)}px`;
      sq.style.height = `${at.h.toFixed(1)}px`;
      sq.style.transform = `translate3d(${(at.x - at.w / 2).toFixed(1)}px, ${(at.y - at.h / 2).toFixed(1)}px, 0)`;
    };

    if (still()) {
      const settle = () => {
        Object.assign(at, box(target));
        place();
      };
      tag.textContent = name(target);
      sq.dataset.state = "lock";
      settle();
      document.fonts.ready.then(settle);
      window.addEventListener("resize", settle);
      return () => window.removeEventListener("resize", settle);
    }

    let since = 0; // when it was last given something to look at
    let locked = false;
    let looking = 0; // how many of its first looks it has had
    let raf = 0;
    let last = 0;
    let seconds = 0;
    const set = (t: Target, now = performance.now()) => {
      target = t;
      since = now;
      locked = false;
      sq.dataset.state = "hunt";
      tag.textContent = name(t);
    };
    aim.current = (t) => {
      looking = 9;
      set(t);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      seconds += dt / 1000;
      const s = Math.floor(seconds);
      tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((seconds % 1) * FPS))}`;

      const held = now - since;
      if (looking < 2) {
        // just switched on: it tries the dark, then finds the K
        if (looking === 0 && seconds > 0.4) {
          set({ on: "dark", x: el.clientWidth * 0.2, y: el.clientHeight * 0.3 }, now);
          looking = 1;
        } else if (looking === 1 && held > 760) {
          set(THE_K, now);
          looking = 2;
        }
      } else if (onK(target)) {
        if (held > REST_MS) set({ on: "word", i: 0, own: true }, now);
      } else if (held > (target.on === "word" && target.own ? TRY_MS : AWAY_MS)) set(THE_K, now);

      if (!locked && now - since > HUNT_MS) {
        locked = true;
        soften(target);
        sq.dataset.state = "lock";
      }

      // the square glides to it, a little wide until it locks
      const b = box(target);
      const k = 1 - Math.exp(-dt / (locked ? 45 : 85));
      const wide = locked ? 1 : 1.2;
      at.x += (b.x - at.x) * k;
      at.y += (b.y - at.y) * k;
      at.w += (b.w * wide - at.w) * k;
      at.h += (b.h * wide - at.h) * k;
      place();
    };

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      aim.current = () => {};
    };
  }, []);

  // tap to focus on whatever is under the finger
  const onTap = (e: MouseEvent<HTMLElement>) => {
    const el = root.current;
    if (!el || (e.target as Element).closest("a")) return;
    const over = (n: HTMLElement | null) => {
      const r = n?.getBoundingClientRect();
      return !!r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    };
    const i = words.current.findIndex(over);
    const o = el.getBoundingClientRect();
    aim.current(i >= 0 ? { on: "word", i } : over(body.current) ? { on: "body" } : { on: "dark", x: e.clientX - o.left, y: e.clientY - o.top });
  };

  const corner = "absolute size-7 border-kre-ink/80 md:size-11";

  return (
    <section ref={root} onClick={onTap} className="relative h-svh min-h-[600px] cursor-crosshair overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the camera's own marks ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 font-mono text-[10px] text-kre-ink/85 md:text-[11px]">
        <div className="absolute inset-x-4 bottom-4 top-[4.5rem] md:inset-x-8 md:bottom-7 md:top-[5.25rem]">
          <span className={`${corner} left-0 top-0 border-l-2 border-t-2`} />
          <span className={`${corner} right-0 top-0 border-r-2 border-t-2`} />
          <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2`} />
          <span className={`${corner} bottom-0 right-0 border-b-2 border-r-2`} />
          <span className="absolute left-4 top-4 flex items-center gap-2 md:left-6 md:top-6">
            <span className="vf-rec size-2.5 rounded-full bg-[#ff3b2e]" />
            REC
            <span ref={code} className="ml-1 tabular-nums">00:00:12:08</span>
          </span>
          <span className="absolute right-5 top-4 flex items-center gap-3 md:right-7 md:top-6">
            <span className="hidden sm:inline">4K 24p</span>
            <span className="relative flex h-3 w-6 items-center rounded-[2px] border border-kre-ink/80 p-[2px] after:absolute after:-right-[4px] after:h-1.5 after:w-[3px] after:bg-kre-ink/80">
              <span className="h-full w-3/4 bg-kre-ink/80" />
            </span>
          </span>
          <span className="absolute bottom-6 left-6 hidden items-end gap-6 lg:flex">
            {landingPeek.kreative.exif}
            {/* the exposure meter, its needle never quite still */}
            <svg viewBox="0 0 120 18" className="h-[18px] w-[120px] overflow-visible">
              {Array.from({ length: 13 }, (_, i) => (
                <rect key={i} x={i * 9.6 + 1.8} y={i % 3 === 0 ? 0 : 3} width="1.4" height={i % 3 === 0 ? 8 : 5} fill="#f5e8da" opacity={i === 6 ? 1 : 0.65} />
              ))}
              <path className="vf-needle" d="M60 11l3.6 6h-7.2z" fill="#f2b562" />
            </svg>
          </span>
        </div>
        <div ref={square} data-state="idle" className="focus-square absolute left-0 top-0">
          <span className="absolute left-0 top-0 size-3.5 border-l-2 border-t-2 border-current" />
          <span className="absolute right-0 top-0 size-3.5 border-r-2 border-t-2 border-current" />
          <span className="absolute bottom-0 left-0 size-3.5 border-b-2 border-l-2 border-current" />
          <span className="absolute bottom-0 right-0 size-3.5 border-b-2 border-r-2 border-current" />
          <span ref={label} className="focus-label absolute left-0 top-full mt-1.5 whitespace-nowrap" />
        </div>
      </div>

      {/* ---------- the words ---------- */}
      <div className="relative flex h-full flex-col items-center justify-center px-8 pb-6 pt-14 text-center">
        <h1 className="max-w-[4.4em] font-serif text-[min(20vw,13svh)] italic leading-[0.92] tracking-[-0.02em] [font-variation-settings:'SOFT'_100] sm:max-w-none sm:text-[clamp(56px,8.2vw,136px)]">
          {WORDS.map((w, i) => (
            <span key={i}>
              {i > 0 && " "}
              <span
                ref={(n) => {
                  words.current[i] = n;
                }}
                className="inline-block transition-[filter] duration-300"
              >
                {w}
              </span>
            </span>
          ))}
        </h1>
        <p ref={body} className="mt-10 max-w-[37rem] text-pretty text-base leading-relaxed text-kre-ink/75 transition-[filter] duration-300 md:mt-12 md:text-lg">
          <strong className="font-semibold text-kre-ink">{hero.lead}</strong> {hero.body}
        </p>
        <div className="mt-8 flex items-center justify-center gap-7">
          <a href="#contact" className="rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
            Book a shoot
          </a>
          <a href="#work" className="py-3 text-sm text-kre-ink/80 underline-offset-4 hover:text-kre-ink hover:underline">
            See the work ↓
          </a>
        </div>
      </div>
      <ul className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center gap-x-4 font-mono text-[10px] text-kre-ink/85 md:bottom-12 lg:inset-x-auto lg:bottom-[3.25rem] lg:right-14 lg:gap-x-5 lg:text-[11px]">
        {hero.readout.map((r) => (
          <li key={r} className="whitespace-nowrap">{r}</li>
        ))}
      </ul>
    </section>
  );
}
