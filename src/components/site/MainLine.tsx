"use client";

import { useEffect, useRef, useState } from "react";
import { mainLine, taglines, type Side } from "@/lib/content";

/*
 * The main line, moving: "I build things that work and frame things that matter." Its two words
 * change together every 2.5 seconds (a full loop is 10), fading out, swapping and fading back in,
 * the engineering word in cyan and the photo and film word in gold. It only runs while it is on
 * screen. Reduced motion stays on the first pair; screen readers get the one sentence.
 */
const HOLD_MS = 2500;
const FADE_MS = 350;

export default function MainLine({ side, className = "" }: { side: Side; className?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tick = 0;
    let swap = 0;
    const stop = () => {
      window.clearInterval(tick);
      window.clearTimeout(swap);
    };
    const io = new IntersectionObserver(([en]) => {
      stop();
      if (!en.isIntersecting) return;
      tick = window.setInterval(() => {
        setShown(false);
        swap = window.setTimeout(() => {
          setAt((n) => (n + 1) % mainLine.pairs.length);
          setShown(true);
        }, FADE_MS);
      }, HOLD_MS);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, []);

  const [eng, kre] = mainLine.pairs[at];
  const word = `transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`;
  const type = side === "engineer" ? "type-eng-h2" : "type-kre-h2";
  return (
    <p ref={root} className={`text-balance text-center ${type} ${className}`}>
      <span className="sr-only">{taglines.landing}</span>
      <span aria-hidden>
        {mainLine.build} <span className={`text-eng-accent ${word}`}>{eng}</span> {mainLine.work}{" "}
        <span className={`text-kre-gold ${word}`}>{kre}</span> {mainLine.matter}
      </span>
    </p>
  );
}
