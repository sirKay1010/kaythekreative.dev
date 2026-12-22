"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Photo and film: moving between sections is the camera reframing, not a jump (the engineering side's
 * twin is SheetTransition). Any link to a part of this page (the nav, the hero's buttons, a booking
 * card) softens the picture as the camera moves, with the logo's frame out at the screen's edges and
 * where it is going in the camera's lettering beside the REC light. Underneath, the page glides there;
 * then the frame closes in and the picture comes sharp, as the camera finds focus. Come in from another
 * page with a part named (/kreative#book), it just finds focus. Reduced motion just goes.
 */

type Phase = "idle" | "in" | "out";
const SCROLL_AT = 140; // ms in, the page starts gliding underneath
const SCROLL = 900; // ms the glide takes
const OUT_AT = SCROLL_AT + SCROLL; // then the focus lands
const OUT = 650;
const NAMES: Record<string, string> = { work: "My kreative place", book: "What I'm booked for", contact: "The call sheet", "call-sheet": "The call sheet" };

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export default function Reframe() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [name, setName] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    const timers: number[] = [];
    let raf = 0;
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    const land = () => {
      setPhase("out");
      later(() => {
        setPhase("idle");
        busy.current = false;
      }, OUT);
    };

    // before the link's own handling (a Link would jump), so its other work (a booking card's) still runs
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || a.target || a.pathname !== window.location.pathname || !a.hash) return;
      const id = decodeURIComponent(a.hash.slice(1));
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      if (busy.current) return;

      const top = () => target.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      const arrive = () => {
        history.pushState(null, "", `#${id}`);
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      };
      if (still()) {
        window.scrollTo({ top: top(), behavior: "instant" });
        return arrive();
      }
      busy.current = true;
      setName(NAMES[id] ?? a.textContent?.trim() ?? "");
      setPhase("in");
      later(() => glide(top(), SCROLL), SCROLL_AT);
      later(() => {
        arrive();
        land();
      }, OUT_AT);
    };

    // come in with a part named: the camera finds focus on it
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id && document.getElementById(id) && !still()) {
      busy.current = true;
      later(() => {
        setName(NAMES[id] ?? "");
        land();
      }, 0);
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden data-phase={phase} className="reframe pointer-events-none fixed inset-0 z-50">
      <div className="reframe-veil absolute inset-0" />
      <div className="reframe-frame absolute">
        <span className="absolute left-0 top-0 size-8 border-l-2 border-t-2 border-eng-accent/85 md:size-11" />
        <span className="absolute bottom-0 left-0 size-8 border-b-2 border-l-2 border-eng-accent/85 md:size-11" />
        <span className="absolute right-0 top-0 size-8 rounded-tr-xl border-r-2 border-t-2 border-kre-gold md:size-11" />
        <span className="absolute bottom-0 right-0 size-8 rounded-br-xl border-b-2 border-r-2 border-kre-gold md:size-11" />
      </div>
      <p className="reframe-name absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-3 px-6 text-center font-mono text-[12px] uppercase leading-none tracking-[0.3em] text-kre-gold md:gap-3.5 md:text-sm md:tracking-[0.34em]">
        <span className="vf-rec size-2 shrink-0 rounded-full bg-rec shadow-[0_0_10px_var(--color-rec)] md:size-[9px]" />
        {name}
      </p>
    </div>
  );
}
