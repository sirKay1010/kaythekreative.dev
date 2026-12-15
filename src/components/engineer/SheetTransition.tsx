"use client";

import { useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ScrambleText";

/*
 * Engineer side: moving between sections is a change of drawing sheet, not a jump.
 * Any in-page link (the nav, "Start a build") draws a see-through blueprint overlay down the
 * screen behind a cyan scan line and names the sheet it is going to. Underneath, the page
 * glides to that section, so you watch it arrive through the overlay. Then the overlay lifts
 * away and the section lights up for a moment (data-arrived).
 * Sections say who they are with data-sheet and data-label. Reduced motion just jumps.
 */

type Phase = "idle" | "in" | "out";
const IN = 600; // ms for the overlay to draw down (matches .sheet-swap in globals.css)
const SCROLL_AT = 200; // ms in, the page starts gliding underneath
const SCROLL = 1000; // ms the glide takes
const OUT_AT = IN + 700; // ms in, the overlay starts lifting: the sheet name holds a moment
const OUT = 800; // ms to lift it
const NAV_GAP = 72; // fixed nav height, plus a little air

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export default function SheetTransition() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [sheet, setSheet] = useState({ n: "", label: "", key: 0 });
  const busy = useRef(false);

  useEffect(() => {
    const timers: number[] = [];
    let raf = 0;
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    const glide = (to: number, ms: number) => {
      const from = window.scrollY;
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        window.scrollTo({ top: from + (to - from) * ease(p), behavior: "instant" });
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = decodeURIComponent(a.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (busy.current) return;

      const top = () => target.getBoundingClientRect().top + window.scrollY - NAV_GAP;
      const arrive = () => {
        history.pushState(null, "", `#${id}`);
        target.focus({ preventScroll: true });
        target.setAttribute("data-arrived", "");
        later(() => target.removeAttribute("data-arrived"), 1600);
      };

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.scrollTo({ top: top(), behavior: "instant" });
        return arrive();
      }

      busy.current = true;
      setSheet((s) => ({ n: target.dataset.sheet ?? "", label: target.dataset.label ?? id, key: s.key + 1 }));
      setPhase("in");
      later(() => glide(top(), SCROLL), SCROLL_AT);
      later(() => {
        setPhase("out");
        arrive();
      }, OUT_AT);
      later(() => {
        setPhase("idle");
        busy.current = false;
      }, OUT_AT + OUT);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden data-phase={phase} className="sheet-swap pointer-events-none fixed inset-0 z-50">
      <div className="sheet-swap-cover blueprint absolute inset-0 bg-eng-bg/60 backdrop-blur-[3px]" />
      <div className="sheet-swap-edge absolute inset-x-0 top-0 h-px bg-eng-accent shadow-[0_0_14px_2px_color-mix(in_srgb,var(--color-eng-accent)_45%,transparent)]" />
      <div className="sheet-swap-label absolute inset-0 grid place-content-center justify-items-center gap-5 px-6 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-eng-accent">Sheet {sheet.n}</p>
        <p className="font-mono text-[clamp(30px,5.5vw,72px)] font-medium uppercase leading-none tracking-[-0.05em] text-eng-ink">
          <ScrambleText text={sheet.label} charset="code" duration={700} replayKey={sheet.key} />
        </p>
        {/* a dimension line under the name */}
        <span className="relative block h-px w-[min(60vw,420px)] bg-eng-accent/60">
          <span className="absolute -top-[4px] left-0 h-[9px] w-px bg-eng-accent" />
          <span className="absolute -top-[4px] right-0 h-[9px] w-px bg-eng-accent" />
        </span>
      </div>
    </div>
  );
}
