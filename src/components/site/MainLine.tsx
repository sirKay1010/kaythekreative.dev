"use client";

import { useEffect, useRef, useState } from "react";
import { mainLine, taglines, type Side } from "@/lib/content";
import { onBeat } from "./footerBeat";

/*
 * The main line, moving: "I build things that work and frame things that matter." Its two words
 * change together, fading out, swapping and fading back in, the engineering word in cyan and the photo
 * and film word in gold. They change as the frame-lands loop above moves (footerBeat.ts): its four
 * stops, the line's four pairs, so the logo has "things" and "things". Reduced motion stays on the
 * first pair; screen readers get the one sentence.
 */
const FADE_MS = 350;

export default function MainLine({ side, className = "" }: { side: Side; className?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    let swap = 0;
    const io = new IntersectionObserver(([en]) => (seen = en.isIntersecting));
    io.observe(el);
    const off = onBeat((stop, move) => {
      window.clearTimeout(swap);
      const pair = stop % mainLine.pairs.length;
      if (!move || !seen) {
        setAt(pair);
        setShown(true);
        return;
      }
      setShown(false);
      swap = window.setTimeout(() => {
        setAt(pair);
        setShown(true);
      }, FADE_MS);
    });
    return () => {
      io.disconnect();
      off();
      window.clearTimeout(swap);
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
        <span className={`gold-band text-kre-gold-ink ${word}`}>{kre}</span> {mainLine.matter}
      </span>
    </p>
  );
}
