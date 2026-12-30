"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getReduced = () => window.matchMedia(REDUCED).matches;
const getReducedOnServer = () => false;

const SETS = {
  code: "01<>/{}[]=+#_*",
  letters: "abcdefghijklmnopqrstuvwxyzKAY",
  mixed: "ABCDEFGHIJKLMNOPQRSTUVWXYZ/_<>0123456789",
};

type Props = {
  text: string;
  charset?: keyof typeof SETS;
  duration?: number;
  className?: string;
  /** Re-run the scramble whenever this value changes, even if text is the same. */
  replayKey?: unknown;
};

export default function ScrambleText({ text, charset = "mixed", duration = 650, className, replayKey }: Props) {
  const [shown, setShown] = useState(text);
  const frame = useRef(0);
  const from = useRef(text);
  // With reduced motion the text is rendered as is, so there is nothing to animate or sync.
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getReducedOnServer);

  useEffect(() => {
    if (reduced) {
      from.current = text;
      return;
    }
    const set = SETS[charset];
    const len = Math.max(from.current.length, text.length);
    const starts = Array.from({ length: len }, () => Math.random() * duration * 0.4);
    const ends = starts.map((s) => s + duration * 0.35 + Math.random() * duration * 0.25);
    const t0 = performance.now();
    const prev = from.current;

    const tick = (now: number) => {
      const t = now - t0;
      let out = "";
      let done = true;
      for (let i = 0; i < len; i++) {
        const target = text[i] ?? "";
        if (t >= ends[i]) out += target;
        else {
          done = false;
          if (t < starts[i]) out += prev[i] ?? "";
          else out += target === " " ? " " : set[(Math.random() * set.length) | 0];
        }
      }
      setShown(out);
      if (!done) frame.current = requestAnimationFrame(tick);
      else from.current = text;
    };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [text, charset, duration, replayKey, reduced]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{reduced ? text : shown}</span>
    </span>
  );
}
