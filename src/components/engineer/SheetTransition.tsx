"use client";

import { useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ScrambleText";

/*
 * Engineer side: moving between sections is a change of drawing sheet, not a jump.
 * Any in-page link (the nav, "Start a build") draws a fresh sheet down over the page with a
 * cyan scan line, names the sheet it is going to, jumps there underneath, then lifts the
 * cover away and the arriving sheet's frame lights up for a moment (data-arrived).
 * Sections say who they are with data-sheet and data-label. Reduced motion just jumps.
 */

type Phase = "idle" | "cover" | "reveal";
const COVER = 420; // ms to draw the sheet down
const HOLD = 240; // ms the sheet name is shown
const REVEAL = 520; // ms to lift it away
const NAV_GAP = 72; // fixed nav height, plus a little air

export default function SheetTransition() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [sheet, setSheet] = useState({ n: "", label: "", key: 0 });
  const busy = useRef(false);

  useEffect(() => {
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = decodeURIComponent(a.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (busy.current) return;

      const land = () => {
        const top = target.getBoundingClientRect().top + window.scrollY - NAV_GAP;
        window.scrollTo({ top, behavior: "instant" });
        history.pushState(null, "", `#${id}`);
        target.focus({ preventScroll: true });
        target.setAttribute("data-arrived", "");
        later(() => target.removeAttribute("data-arrived"), 1400);
      };

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return land();

      busy.current = true;
      setSheet((s) => ({ n: target.dataset.sheet ?? "", label: target.dataset.label ?? id, key: s.key + 1 }));
      setPhase("cover");
      later(() => {
        land();
        setPhase("reveal");
      }, COVER + HOLD);
      later(() => {
        setPhase("idle");
        busy.current = false;
      }, COVER + HOLD + REVEAL);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div aria-hidden data-phase={phase} className="sheet-swap pointer-events-none fixed inset-0 z-50">
      <div className="sheet-swap-cover blueprint absolute inset-0" />
      <div className="sheet-swap-edge absolute inset-x-0 top-0 h-px bg-eng-accent shadow-[0_0_14px_2px_rgb(111_211_255/0.45)]" />
      <div className="sheet-swap-label absolute inset-0 grid place-content-center justify-items-center gap-5 px-6 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-eng-accent">Sheet {sheet.n}</p>
        <p className="font-mono text-[clamp(30px,5.5vw,72px)] font-medium uppercase leading-none tracking-[-0.05em] text-eng-ink">
          <ScrambleText text={sheet.label} charset="code" duration={480} replayKey={sheet.key} />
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
