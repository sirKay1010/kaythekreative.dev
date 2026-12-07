"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { kreativeHero as hero, landingPeek } from "@/lib/content";
import { KAY_BOX, KAY_FACE, KAY_OUTLINE } from "@/lib/kayOutline";

/*
 * The kreative hero: the whole screen is the viewfinder. Kay stands against the light, and pills
 * drift through the shot at their own depths, some behind Kay, some in front.
 *
 * The focus is real: whatever the square is on is sharp and the rest goes soft. It starts by
 * looking about and finds Kay; every so often a pill catches it and it follows that across the
 * frame, then comes back. Tap to choose: a pill, Kay, or the lights behind. All of it is done
 * on the DOM in one loop, which sleeps while the hero is off screen. With reduced motion
 * everything stands still, in focus on Kay.
 */

// PLACEHOLDER footage: the place behind, as lights out of focus
// [left %, top %, size px, colour, opacity, blur px]
const LIGHTS: [number, number, number, string, number, number][] = [
  [8, 34, 70, "#ffb070", 0.5, 6],
  [17, 58, 120, "#ff7a4d", 0.25, 14],
  [27, 30, 44, "#ffd29a", 0.6, 3],
  [36, 66, 90, "#f2b562", 0.3, 10],
  [44, 40, 28, "#fff1d6", 0.7, 2],
  [52, 24, 140, "#c0566e", 0.18, 18],
  [58, 62, 54, "#ffb070", 0.45, 5],
  [66, 36, 36, "#ffd29a", 0.55, 3],
  [73, 54, 110, "#ff9a5a", 0.28, 12],
  [81, 28, 60, "#f2b562", 0.4, 6],
  [88, 60, 40, "#fff1d6", 0.5, 4],
  [93, 40, 96, "#ff7a4d", 0.22, 14],
];
const TONES = ["#c46a3c", "#8a2c4e", "#d9a05b", "#a8502f"];
const REST = [74, 24, 80, 18]; // where each pill stands with reduced motion, % across

const FPS = 24;
const HUNT_MS = 420; // from setting off to locking
const FOLLOW_MS = 2900; // how long it stays on a pill, or wherever it was tapped
const KAY_MS = 5200; // how long it stays on Kay before a pill can catch it

type Target = { on: "kay" } | { on: "pill"; i: number } | { on: "lights"; x: number; y: number };

const pad = (n: number) => String(n).padStart(2, "0");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function FocusHero() {
  const root = useRef<HTMLElement>(null);
  const figure = useRef<SVGSVGElement>(null);
  const lights = useRef<HTMLDivElement>(null);
  const pills = useRef<(HTMLDivElement | null)[]>([]);
  const square = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const aim = useRef<(t: Target) => void>(() => {});

  useEffect(() => {
    const el = root.current;
    const fig = figure.current;
    const sq = square.current;
    const tag = label.current;
    const tc = code.current;
    const back = lights.current;
    if (!el || !fig || !sq || !tag || !tc || !back) return;

    // what the square is on, in the hero's own pixels
    const box = (t: Target) => {
      const o = el.getBoundingClientRect();
      if (t.on === "lights") return { x: t.x, y: t.y, w: 92, h: 92 };
      if (t.on === "pill") {
        const r = pills.current[t.i]!.getBoundingClientRect();
        return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width + 22, h: r.height + 22 };
      }
      const r = fig.getBoundingClientRect();
      const u = r.width / KAY_BOX.w;
      const s = KAY_FACE.size * u;
      return { x: r.left - o.left + (KAY_FACE.x - KAY_BOX.x) * u, y: r.top - o.top + (KAY_FACE.y - KAY_BOX.y) * u, w: s, h: s };
    };

    // pull focus: how soft each thing is, for what the camera is looking at
    const soften = (t: Target) => {
      fig.style.filter = `blur(${t.on === "kay" ? 0 : t.on === "pill" ? 5 : 7}px)`;
      back.style.setProperty("--soft", t.on === "lights" ? "0.12" : "1");
      pills.current.forEach((p, i) => {
        const b = t.on === "pill" ? (t.i === i ? 0 : 2) : t.on === "lights" ? 3 : hero.pills[i].depth < 0.7 ? 0.9 : 0.3;
        if (p) p.style.filter = `blur(${b}px)`;
      });
    };
    // how far off it is, as a lens would say: Kay at two metres, the pills nearer or further, the lights at infinity
    const name = (t: Target) =>
      t.on === "kay" ? "Kay, 2.0 m" : t.on === "pill" ? `${(2 * Math.pow(0.72 / hero.pills[t.i].depth, 3.5)).toFixed(1)} m` : "∞";

    let target: Target = { on: "kay" };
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
      soften(target);
      tag.textContent = name(target);
      sq.dataset.state = "lock";
      settle();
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

    // a pill worth following: well inside the frame, and with a way to go yet
    const passing = () => {
      const W = el.clientWidth;
      const ok = hero.pills.map((_, i) => i).filter((i) => {
        const b = box({ on: "pill", i });
        return b.x > W * 0.55 && b.x < W * 0.86;
      });
      return ok.length ? ok[Math.floor(Math.random() * ok.length)] : -1;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      seconds += dt / 1000;
      const s = Math.floor(seconds);
      tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((seconds % 1) * FPS))}`;

      const held = now - since;
      if (looking < 3) {
        // just switched on: it tries the lights, then finds Kay
        const W = el.clientWidth;
        const H = el.clientHeight;
        if (looking === 0 && seconds > 0.5) {
          set({ on: "lights", x: W * 0.24, y: H * 0.42 }, now);
          looking = 1;
        } else if (looking === 1 && held > 620) {
          set({ on: "lights", x: W * 0.78, y: H * 0.56 }, now);
          looking = 2;
        } else if (looking === 2 && held > 620) {
          set({ on: "kay" }, now);
          looking = 3;
        }
      } else if (target.on === "kay") {
        if (held > KAY_MS) {
          const i = passing();
          if (i >= 0) set({ on: "pill", i }, now);
        }
      } else {
        const b = target.on === "pill" ? box(target) : null;
        if (held > FOLLOW_MS || (b && (b.x < 0 || b.x > el.clientWidth))) set({ on: "kay" }, now);
      }

      if (!locked && now - since > HUNT_MS) {
        locked = true;
        soften(target);
        sq.dataset.state = "lock";
      }

      // the square glides to it, a little wide until it locks, and then stays with it
      const b = box(target);
      const k = 1 - Math.exp(-dt / (locked ? 45 : 85));
      const wide = locked ? 1 : 1.28;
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

  // tap to focus: the nearest thing under the finger, front to back
  const onTap = (e: MouseEvent<HTMLElement>) => {
    const el = root.current;
    const fig = figure.current;
    if (!el || !fig || (e.target as Element).closest("a")) return;
    const { clientX: x, clientY: y } = e;
    const over = (i: number) => {
      const r = pills.current[i]?.getBoundingClientRect();
      return !!r && x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14;
    };
    const order = hero.pills.map((_, i) => i).sort((a, b) => hero.pills[b].depth - hero.pills[a].depth);
    const r = fig.getBoundingClientRect();
    const u = KAY_BOX.w / r.width;
    const path = fig.querySelector("path")!;
    const onKay = path.isPointInFill(new DOMPoint((x - r.left) * u + KAY_BOX.x, (y - r.top) * u + KAY_BOX.y));
    const front = order.find((i) => over(i) && (hero.pills[i].depth >= 0.7 || !onKay));
    const o = el.getBoundingClientRect();
    aim.current(front !== undefined ? { on: "pill", i: front } : onKay ? { on: "kay" } : { on: "lights", x: x - o.left, y: y - o.top });
  };

  const pill = (i: number) => {
    const p = hero.pills[i];
    return (
      <div
        key={p.title}
        className="focus-pill absolute -translate-x-1/2"
        style={{
          ["--y" as string]: p.y * 100,
          ["--rest" as string]: `${REST[i % REST.length]}%`,
          ["--s" as string]: `calc(${(0.7 + p.depth * 0.45).toFixed(3)} * var(--pill))`,
          animation: `float-across ${27 - p.depth * 10}s linear ${-3 - i * 6}s infinite`,
        }}
      >
        <div
          ref={(n) => {
            pills.current[i] = n;
          }}
          className="transition-[filter] duration-300"
        >
          <div className="chip-rim flex items-center gap-3 whitespace-nowrap py-2.5 pl-2.5 pr-6">
            <span className="size-11 rounded-md" style={{ background: `linear-gradient(135deg, ${TONES[i % TONES.length]}, #2a1610)` }} />
            <span>
              <span className="block text-sm font-semibold text-[#ffb59a]">{p.title}</span>
              <span className="block text-xs text-kre-ink/60">{p.sub}</span>
            </span>
          </div>
        </div>
      </div>
    );
  };
  const order = hero.pills.map((_, i) => i);
  const corner = "absolute size-7 border-kre-ink/80 md:size-11";

  return (
    <section ref={root} onClick={onTap} className="grain relative h-svh min-h-[660px] cursor-crosshair overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the place, panning slowly like a handheld camera ---------- */}
      <div aria-hidden className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
        <div ref={lights} className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_60%,#3a160c_0%,#170c08_70%)]">
          <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: "#7a2a1a", opacity: 0.5 }} />
          <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: "#9a5a22", opacity: 0.35, ["--dur" as string]: "26s" }} />
          {LIGHTS.map(([x, y, r, c, o, b], i) => (
            <span key={i} className="focus-light absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, background: c, opacity: o, ["--b" as string]: `${b}px` }} />
          ))}
        </div>
      </div>

      {/* ---------- behind Kay, Kay, in front of Kay ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {order.filter((i) => hero.pills[i].depth < 0.7).map(pill)}
        <div className="focus-kay absolute left-1/2 -translate-x-1/2">
          {/* the low sun Kay is standing in front of */}
          <span className="absolute left-1/2 top-[30%] aspect-square w-[190%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_196_128/0.75)_0%,rgb(240_122_66/0.5)_24%,rgb(150_52_24/0.28)_46%,transparent_70%)]" />
          <svg ref={figure} viewBox={`${KAY_BOX.x} ${KAY_BOX.y} ${KAY_BOX.w} ${KAY_BOX.h}`} className="relative block w-full overflow-visible transition-[filter] duration-300">
            <defs>
              <linearGradient id="kay-rim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffe2b4" />
                <stop offset="0.45" stopColor="#ffb070" stopOpacity="0.75" />
                <stop offset="0.8" stopColor="#ff7a4d" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="kay-fill" x1="0" y1="0" x2="0" y2="1">
                {/* fading into the dark behind the words, rather than ending at an edge */}
                <stop offset="0" stopColor="#2a130b" />
                <stop offset="0.6" stopColor="#170b07" />
                <stop offset="0.95" stopColor="#170b07" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={KAY_OUTLINE} fill="url(#kay-fill)" stroke="url(#kay-rim)" strokeWidth="1.5" />
          </svg>
        </div>
        {order.filter((i) => hero.pills[i].depth >= 0.7).map(pill)}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(23_12_8/0.88)_0%,rgb(23_12_8/0.3)_22%,transparent_34%,transparent_52%,rgb(23_12_8/0.86)_74%,rgb(23_12_8/0.97)_100%)]" />

      {/* ---------- the camera's own marks ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 font-mono text-[10px] text-kre-ink/85 md:text-[11px]">
        <div className="absolute inset-y-0 left-1/3 w-px bg-kre-ink/[0.07]" />
        <div className="absolute inset-y-0 left-2/3 w-px bg-kre-ink/[0.07]" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-kre-ink/[0.07]" />
        <div className="absolute inset-x-0 top-2/3 h-px bg-kre-ink/[0.07]" />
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
      <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-between px-8 pb-16 pt-[7.25rem] text-center md:pb-24 md:pt-36 lg:pb-[4.25rem] lg:pt-[6.75rem]">
        <h1 className="text-balance font-serif text-[min(16vw,9.4svh)] sm:text-[clamp(56px,min(8.6vw,15svh),148px)] italic leading-[0.88] tracking-[-0.02em] text-kre-ink [font-variation-settings:'SOFT'_100]">
          {hero.title}
        </h1>
        <div className="w-full">
          <p className="mx-auto max-w-[37rem] text-pretty text-base leading-relaxed text-kre-ink/80 md:text-lg">
            <strong className="font-semibold text-kre-ink">{hero.lead}</strong> {hero.body}
          </p>
          <div className="mt-6 flex items-center justify-center gap-7">
            <a href="#contact" className="pointer-events-auto rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
              Book a shoot
            </a>
            <a href="#work" className="pointer-events-auto py-3 text-sm text-kre-ink/80 underline-offset-4 hover:text-kre-ink hover:underline">
              See the work ↓
            </a>
          </div>
        </div>
      </div>
      <ul className="pointer-events-none absolute inset-x-0 bottom-7 z-10 flex justify-center gap-x-4 font-mono text-[10px] text-kre-ink/85 md:bottom-12 lg:bottom-[3.25rem] lg:inset-x-auto lg:right-14 lg:gap-x-5 lg:text-[11px]">
        {hero.readout.map((r) => (
          <li key={r} className="whitespace-nowrap">{r}</li>
        ))}
      </ul>
    </section>
  );
}
