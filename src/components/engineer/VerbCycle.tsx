"use client";

import { useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ScrambleText";

/*
 * The verb in the engineer headline ("I ___ things that work."), decoding from one word to
 * the next in code characters. It starts a beat after the name line has typed out ("kay:typed"
 * from TypedLine, or a few seconds in if that never comes), only changes while it is on screen,
 * and holds on the first word with reduced motion. Screen readers get the first word only.
 */

const BEAT = 1400; // ms after the name line is typed, for the highlight to land first
const FALLBACK = 6000; // ms: start anyway
const EVERY = 2600; // ms between changes

export default function VerbCycle({ words, className }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || words.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(el);
    const next = () => {
      if (visible && !document.hidden) setI((n) => (n + 1) % words.length);
      timer = window.setTimeout(next, EVERY);
    };
    const begin = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(next, BEAT);
    };
    window.addEventListener("kay:typed", begin, { once: true });
    timer = window.setTimeout(next, FALLBACK);
    return () => {
      window.removeEventListener("kay:typed", begin);
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, [words.length]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden>
        <ScrambleText text={words[i]} charset="code" duration={700} />
      </span>
    </span>
  );
}
