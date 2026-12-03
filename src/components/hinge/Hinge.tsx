"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ScrambleText from "@/components/ScrambleText";
import { kPath } from "./kGeometry";
import { person, taglines, type Side } from "@/lib/content";

const APERTURES = ["1.4", "1.8", "2", "2.8", "4", "5.6", "8"];
const SHUTTERS = ["1/60", "1/125", "1/250", "1/500", "1/1000"];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pad = (n: number) => String(Math.round(n)).padStart(4, "0");

export default function Hinge() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const engRead = useRef<HTMLSpanElement>(null);
  const kreRead = useRef<HTMLSpanElement>(null);
  const timecode = useRef<HTMLSpanElement>(null);
  const kRef = useRef<SVGPathElement>(null);
  const kEdge = useRef<SVGRectElement>(null);

  const [word, setWord] = useState<Side>("engineer");
  const [entering, setEntering] = useState<Side | null>(null);

  // Animation state lives in a ref so the 60fps loop never re-renders React.
  const s = useRef({
    lean: 0, // -1 = kreative wide open, +1 = engineer wide open
    target: 0,
    theta: 44,
    px: 0,
    py: 0,
    lastMove: -1e9,
    pointerInside: false,
    dragging: false,
    dragStartX: 0,
    dragged: false,
    entering: null as Side | null,
    reduced: false,
    word: "engineer" as Side,
  });

  const enter = useCallback(
    (side: Side) => {
      const st = s.current;
      if (st.entering) return;
      st.entering = side;
      setEntering(side);
      setWord(side);
      window.setTimeout(() => router.push(`/${side}`), st.reduced ? 0 : 900);
    },
    [router],
  );

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const st = s.current;
    st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    router.prefetch("/engineer");
    router.prefetch("/kreative");

    let raf = 0;
    let lastWordSwap = 0;
    const t0 = performance.now();

    const loop = (now: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const mobile = w < 768;
      const idle = now - st.lastMove > 2600 && !st.dragging;

      // Where the hinge wants to be
      let target = st.target;
      if (st.entering) target = st.entering === "engineer" ? 1.6 : -1.6;
      else if (idle && !st.reduced) target = Math.sin((now - t0) / 1700) * 0.38;

      const ease = st.entering ? 0.075 : 0.09;
      st.lean += (target - st.lean) * (st.reduced ? 1 : ease);

      // Split: engineer lean widens the left window
      const range = mobile ? 11 : 15;
      let split = 50 + st.lean * range;
      if (st.entering) split = clamp(50 + st.lean * 31.25, 0, 100);

      // The K's arms open toward kreative and fold when leaning engineer
      let theta = 43 - st.lean * 10;
      if (st.entering === "kreative") theta = 43 + Math.min(1, -st.lean / 1.6) * 40;
      if (st.entering === "engineer") theta = Math.max(6, 43 - (st.lean / 1.6) * 37);
      st.theta += (theta - st.theta) * (st.reduced ? 1 : 0.14);

      const kH = mobile ? Math.min(h * 0.25, w * 0.52) : h * 0.5;
      const thick = mobile ? clamp(kH * 0.075, 10, 18) : clamp(h * 0.028, 12, 28);
      const kTop = h * 0.5 - kH * (mobile ? 0.62 : 0.7);
      const cx = (split / 100) * w;
      const phi = clamp(st.theta + 9, 4, 86);
      kRef.current?.setAttribute("d", kPath(cx, kTop, kH, thick, st.theta, phi));
      if (kEdge.current) {
        kEdge.current.setAttribute("x", String(cx - thick / 2 - 1));
        kEdge.current.setAttribute("y", String(kTop));
        kEdge.current.setAttribute("height", String(kH));
      }
      el.style.setProperty("--split", `${split}%`);

      // Word follows the lean, with a little hysteresis
      if (!st.entering && now - lastWordSwap > 450) {
        const next: Side | null = st.lean > 0.12 ? "engineer" : st.lean < -0.12 ? "kreative" : null;
        if (next && next !== st.word) {
          st.word = next;
          lastWordSwap = now;
          setWord(next);
        }
      }

      // Cursor readouts
      const gx = Math.round(st.px / 8) * 8;
      const gy = Math.round(st.py / 8) * 8;
      el.style.setProperty("--gx", `${gx}px`);
      el.style.setProperty("--gy", `${gy}px`);
      el.style.setProperty("--px", `${st.px}px`);
      el.style.setProperty("--py", `${st.py}px`);
      if (engRead.current) engRead.current.textContent = `X ${pad(gx)}  Y ${pad(gy)}`;
      if (kreRead.current) {
        const ap = APERTURES[clamp(Math.floor((st.py / h) * APERTURES.length), 0, APERTURES.length - 1)];
        const sh = SHUTTERS[clamp(Math.floor(((st.px / w) - 0.4) * 1.67 * SHUTTERS.length), 0, SHUTTERS.length - 1)];
        kreRead.current.textContent = `ƒ/${ap}  ${sh}  ISO 400`;
      }
      if (timecode.current) {
        const f = Math.floor((now - t0) / (1000 / 24));
        const sec = Math.floor(f / 24);
        timecode.current.textContent = `00:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}:${String(f % 24).padStart(2, "0")}`;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [router]);

  // ---------- Input ----------
  const onPointerMove = (e: React.PointerEvent) => {
    const st = s.current;
    st.px = e.clientX;
    st.py = e.clientY;
    if (e.pointerType === "mouse" || st.dragging) {
      st.lastMove = performance.now();
      st.target = clamp((0.5 - e.clientX / window.innerWidth) * 2, -1, 1);
      if (st.dragging && Math.abs(e.clientX - st.dragStartX) > 10) st.dragged = true;
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const st = s.current;
    st.dragging = true;
    st.dragged = false;
    st.dragStartX = e.clientX;
    st.lastMove = performance.now();
  };

  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    if (st.dragged) {
      if (st.lean > 0.55) enter("engineer");
      else if (st.lean < -0.55) enter("kreative");
    }
  };

  const onSideClick = (side: Side) => (e: React.MouseEvent) => {
    e.preventDefault();
    const st = s.current;
    if (st.dragged) {
      st.dragged = false;
      return;
    }
    enter(side);
  };

  const onFocusSide = (side: Side) => () => {
    const st = s.current;
    st.lastMove = performance.now() + 1e6;
    st.target = side === "engineer" ? 0.8 : -0.8;
  };

  return (
    <main
      ref={root}
      className="fixed inset-0 overflow-hidden select-none touch-pan-y [@media(pointer:fine)]:cursor-none"
      style={{ ["--split" as string]: "50%" }}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => (s.current.lastMove = performance.now() - 1500)}
    >
      {/* ================= ENGINEER WINDOW ================= */}
      <Link
        href="/engineer"
        prefetch
        onClick={onSideClick("engineer")}
        onFocus={onFocusSide("engineer")}
        aria-label="Enter Kay the Engineer: software engineering work"
        className="absolute inset-y-0 left-0 overflow-hidden outline-none"
        style={{ width: "var(--split)" }}
      >
        <div className="blueprint absolute inset-y-0 left-0 w-screen text-eng-ink">
          {/* snapping crosshair */}
          <div className="pointer-events-none absolute inset-0 hidden [@media(pointer:fine)]:block" aria-hidden>
            <div className="absolute inset-y-0 w-px bg-eng-accent/40" style={{ left: "var(--gx)" }} />
            <div className="absolute inset-x-0 h-px bg-eng-accent/40" style={{ top: "var(--gy)" }} />
            <div
              className="absolute size-3 -translate-x-1/2 -translate-y-1/2 border border-eng-accent"
              style={{ left: "var(--gx)", top: "var(--gy)" }}
            />
            <div
              className="absolute translate-x-3 translate-y-3 whitespace-pre font-mono text-[10px] leading-4 tracking-wider text-eng-accent"
              style={{ left: "var(--gx)", top: "var(--gy)" }}
            >
              <span ref={engRead}>X 0000  Y 0000</span>
              <br />
              <span className="text-eng-ink">ENTER →</span>
            </div>
          </div>

          {/* spec sheet */}
          <div className="absolute left-[5vw] top-[26vh] hidden max-w-[28vw] font-mono text-[11px] leading-6 tracking-wide text-eng-dim md:block">
            <p className="mb-3 text-eng-accent">/ENG · REV 2026.12</p>
            <p className="text-eng-ink">SOFTWARE ENGINEER</p>
            <p>Fintech platforms</p>
            <p>Websites with a point of view</p>
            <p>AI assistants with guardrails</p>
            <p className="mt-3">Now: GTBank Gambia</p>
          </div>

          <p className="absolute bottom-[5vh] left-[5vw] hidden items-center gap-2 font-mono text-[11px] tracking-wide text-eng-ink md:flex">
            <span className="inline-block size-2 animate-pulse bg-eng-accent" />
            Available for contract work
          </p>

          {/* mobile: vertical label */}
          <p className="absolute left-4 top-[14%] rotate-180 font-mono text-[11px] uppercase tracking-[0.35em] text-eng-dim [writing-mode:vertical-rl] md:hidden">
            Engineer
          </p>
        </div>
      </Link>

      {/* ================= KREATIVE WINDOW ================= */}
      <Link
        href="/kreative"
        prefetch
        onClick={onSideClick("kreative")}
        onFocus={onFocusSide("kreative")}
        aria-label="Enter Kay the kreative: photography and film"
        className="kreative absolute inset-y-0 right-0 overflow-hidden outline-none"
        style={{ left: "var(--split)" }}
      >
        <div className="grain absolute inset-y-0 right-0 w-screen overflow-hidden bg-kre-bg text-kre-ink">
          {/* PLACEHOLDER footage: light leaks until Kay's loop arrives */}
          <div aria-hidden className="absolute inset-0">
            <span className="leak" style={{ left: "52%", top: "8%", width: "38vw", height: "38vw", background: "#ff7a4d", ["--dur" as string]: "17s" }} />
            <span className="leak" style={{ left: "70%", top: "48%", width: "30vw", height: "30vw", background: "#f2b562", ["--dur" as string]: "21s", ["--dx" as string]: "-10vw" }} />
            <span className="leak" style={{ left: "58%", top: "70%", width: "26vw", height: "26vw", background: "#8a2c4e", ["--dur" as string]: "25s", ["--dy" as string]: "-14vh" }} />
            <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 75% 45%, transparent 30%, rgb(10 5 3 / 0.85) 100%)" }} />
            <div
              className="absolute top-[38%] size-[60vh] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: "var(--split)", background: "radial-gradient(closest-side, rgb(255 122 77 / 0.28), transparent)" }}
            />
          </div>

          {/* viewfinder cursor */}
          <div className="pointer-events-none absolute inset-0 hidden [@media(pointer:fine)]:block" aria-hidden>
            <div
              className="absolute size-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-kre-ink/70"
              style={{ left: "var(--px)", top: "var(--py)" }}
            >
              <span className="absolute left-1/2 top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-kre-accent" />
            </div>
            <div
              className="brackets absolute size-24 -translate-x-1/2 -translate-y-1/2 text-kre-ink/60"
              style={{ left: "var(--px)", top: "var(--py)" }}
            />
            <div
              className="absolute -translate-x-1/2 translate-y-14 whitespace-pre font-mono text-[10px] tracking-wider text-kre-gold"
              style={{ left: "var(--px)", top: "var(--py)" }}
            >
              <span ref={kreRead}>ƒ/1.8  1/125  ISO 400</span>
            </div>
          </div>

          <div className="absolute right-[5vw] top-[13vh] hidden text-right md:block">
            <p className="flex items-center justify-end gap-2 font-mono text-[10px] tracking-widest text-kre-dim">
              <span className="inline-block size-2 animate-pulse rounded-full bg-[#ff3b2f]" />
              REC <span ref={timecode}>00:00:00:00</span>
            </p>
          </div>

          <div className="absolute right-[5vw] top-[26vh] hidden max-w-[26vw] text-right md:block">
            <p className="font-serif text-2xl italic text-kre-ink [font-variation-settings:'SOFT'_100]">kaythekreative</p>
            <p className="mt-2 text-sm text-kre-dim">photo · film · direction</p>
          </div>

          <div className="absolute bottom-[5vh] right-[5vw] hidden text-right text-sm text-kre-dim md:block">
            <p>@sir.kayy__</p>
            <p className="font-serif italic text-kre-gold">Booking shoots for 2027</p>
          </div>

          <p className="absolute right-4 top-[14%] font-serif text-lg italic tracking-wide text-kre-ink/80 [writing-mode:vertical-rl] md:hidden">
            kreative
          </p>
        </div>
      </Link>

      {/* ================= THE K ================= */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-cream/20" style={{ left: "var(--split)" }} />
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
        <rect ref={kEdge} width="1" fill="#6fd3ff" fillOpacity="0.8" />
        <path ref={kRef} fill="#f3ede4" />
      </svg>

      {/* ================= HEADLINE ================= */}
      <div
        className="pointer-events-none absolute bottom-[8vh] w-[min(92vw,900px)] -translate-x-1/2 text-center text-cream transition-opacity duration-500 md:bottom-[9vh]"
        style={{ left: "var(--split)", opacity: entering ? 0 : 1 }}
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-cream/70">Kay the</p>
        <h1
          className={
            word === "engineer"
              ? "mt-1 font-mono text-[clamp(40px,7.4vw,112px)] font-medium uppercase leading-none tracking-[-0.06em]"
              : "mt-1 font-serif text-[clamp(48px,8.6vw,132px)] italic leading-[0.9] tracking-[-0.02em] [font-variation-settings:'SOFT'_100]"
          }
        >
          <ScrambleText
            text={word === "engineer" ? "Engineer" : "kreative"}
            charset={word === "engineer" ? "code" : "letters"}
            duration={620}
          />
        </h1>
        <p className="mx-auto mt-4 max-w-[34ch] text-sm text-cream/70 md:max-w-none md:text-base">{taglines.landing}</p>
      </div>

      {/* ================= CHROME ================= */}
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 md:p-6">
        <p className="font-mono text-[11px] tracking-[0.2em] text-cream">
          {person.name.toUpperCase()}
        </p>
        <nav className="pointer-events-auto flex gap-5 font-mono text-[11px] tracking-[0.2em] text-cream">
          <a href={person.cv} target="_blank" rel="noopener" className="hover:text-eng-accent">CV</a>
          <a href={`mailto:${person.email}`} className="hover:text-kre-gold">EMAIL</a>
        </nav>
      </header>

      <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center font-mono text-[10px] tracking-[0.25em] text-cream/45 md:bottom-4">
        <span className="hidden md:inline">← LEAN · CLICK A SIDE →</span>
        <span className="md:hidden">← SWIPE · TAP A SIDE →</span>
      </p>
    </main>
  );
}
