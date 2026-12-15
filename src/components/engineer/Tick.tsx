import type { ReactNode } from "react";

/*
 * The checker's tick: a short stroke in the highlighter yellow, drawn wherever the copy says ✅
 * (the hero's name line, the about card), so the emoji's green never shows. It draws itself
 * once as it appears, so in the typed name line it is ticked off as the typing reaches it.
 * Reduced motion shows it whole. Styles: .tick in globals.css.
 */

export function Tick() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="tick inline-block size-[1.2em] align-[-0.25em] text-eng-mark-ink">
      <path d="M2.5 8.5 6.5 12.5 13.5 3" pathLength={1} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="square" />
    </svg>
  );
}

/** Text with each ✅ swapped for the tick. */
export function withTicks(text: string): ReactNode {
  if (!text.includes("✅")) return text;
  return text.split("✅").flatMap((part, i) => (i ? [<Tick key={i} />, part] : [part]));
}
