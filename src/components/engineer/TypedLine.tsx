"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { withTicks } from "./Tick";

/*
 * The engineer hero's name line: Kay's name, then what he does, typed out behind a cyan
 * cursor while the portrait beside it forms. Typing starts when the portrait says it has
 * begun (the "kay:forming" event from ParticlePortrait), or after a moment if the portrait is
 * slow to arrive. The finished lines sit underneath from the first paint, invisibly, so the
 * typing never moves the page. The name types slowly, the rest quickly; then the cursor blinks
 * and "kay:typed" goes out for the headline (Mark, VerbCycle). Reduced motion shows the lines whole.
 */

type Part = { text: string; className?: string };
type Row = { parts: Part[]; className?: string };

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getReduced = () => window.matchMedia(REDUCED).matches;
const getReducedOnServer = () => false;

const FALLBACK = 1400; // ms to wait for the portrait before typing anyway
const PAUSE = 280; // ms between one row and the next

const rowLength = (r: Row) => r.parts.reduce((n, p) => n + p.text.length, 0);

function Caret({ blink = false, hidden = false }: { blink?: boolean; hidden?: boolean }) {
  return (
    <span
      className={`ml-[0.2em] inline-block h-[1.1em] w-[0.6em] bg-eng-accent align-[-0.2em] ${blink ? "animate-[caret_1.05s_steps(1)_infinite]" : ""} ${hidden ? "invisible" : ""}`}
    />
  );
}

export default function TypedLine({ rows, label, className = "" }: { rows: Row[]; label: string; className?: string }) {
  const lengths = rows.map(rowLength);
  const total = lengths.reduce((a, b) => a + b, 0);
  const [typed, setTyped] = useState(0);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getReducedOnServer);

  useEffect(() => {
    if (reduced) return;
    const timers: number[] = [];
    let started = false;
    // each character's wait: the first row (the name) slowly, the rest quickly
    const waits: number[] = [];
    rows.map(rowLength).forEach((len, r) => {
      for (let k = 0; k < len; k++) {
        const base = r === 0 ? 72 : 24;
        waits.push((k === 0 && r > 0 ? PAUSE : 0) + base * (0.6 + Math.random() * 0.8));
      }
    });
    const start = () => {
      if (started) return;
      started = true;
      let at = 120;
      waits.forEach((w, i) => {
        at += w;
        timers.push(window.setTimeout(() => setTyped(i + 1), at));
      });
      // the headline's highlight and verb wait for this
      timers.push(window.setTimeout(() => window.dispatchEvent(new Event("kay:typed")), at + 60));
    };
    window.addEventListener("kay:forming", start);
    timers.push(window.setTimeout(start, FALLBACK));
    return () => {
      window.removeEventListener("kay:forming", start);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reduced, rows]);

  const shown = reduced ? total : typed;
  const done = shown >= total;
  // the cursor sits after the last character typed, in that character's row
  let caretRow = 0;
  for (let r = 0, before = 0; r < rows.length; before += lengths[r], r++) {
    if (shown > before && shown <= before + lengths[r]) caretRow = r;
  }

  let left = shown;
  return (
    <div className={`relative ${className}`}>
      <p className="sr-only">{label}</p>
      {/* the finished lines, invisible, holding the space */}
      <div aria-hidden className="invisible">
        {rows.map((row, r) => (
          <span key={r} className={`block ${row.className ?? ""}`}>
            {row.parts.map((p, k) => (
              <span key={k} className={p.className}>
                {withTicks(p.text)}
              </span>
            ))}
            <Caret hidden />
          </span>
        ))}
      </div>
      {/* what has been typed so far */}
      <div aria-hidden className="absolute inset-0">
        {rows.map((row, r) => (
          <span key={r} className={`block ${row.className ?? ""}`}>
            {row.parts.map((p, k) => {
              const n = Math.max(0, Math.min(p.text.length, left));
              left -= n;
              return n > 0 ? (
                <span key={k} className={p.className}>
                  {withTicks(p.text.slice(0, n))}
                </span>
              ) : null;
            })}
            {r === caretRow && <Caret blink={done} />}
          </span>
        ))}
      </div>
    </div>
  );
}
