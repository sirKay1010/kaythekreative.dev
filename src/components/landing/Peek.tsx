"use client";

import type { CSSProperties, Ref } from "react";
import { landingPeek } from "@/lib/content";

/*
 * Phones only: what sits just past the edge of the screen on each side. The landing pans its
 * world with the lean, so these slide in from beyond the edge, and their lines develop one
 * after another (see .peek-line in globals.css). Both are decorative: the same facts live
 * inside each side, and tapping anywhere on a side already goes in.
 */

const line = (i: number) => ({ ["--i" as string]: i }) as CSSProperties;

/** Engineer: a drawing's title block, with a dimension line that reads the live tilt. */
export function EngineerPeek({ readoutRef }: { readoutRef: Ref<HTMLSpanElement> }) {
  const p = landingPeek.engineer;
  const [code, sheet] = p.tag.split(" · ");
  return (
    <div
      aria-hidden
      className="absolute top-[40%] -translate-y-1/2 border border-eng-accent/35 bg-eng-bg/80 font-mono text-eng-accent md:hidden"
      style={{ left: "calc(16px - var(--peek))", width: "calc(var(--peek) - 26px)", ["--rv" as string]: "var(--rv-eng)" }}
    >
      <div className="flex justify-between border-b border-eng-accent/35 px-2 py-1.5 text-[8px] leading-none tracking-[0.16em]">
        <span>{code}</span>
        <span>{sheet}</span>
      </div>
      <div className="px-2 pb-2.5 pt-2.5">
        <p className="peek-line text-[9.5px] uppercase leading-snug tracking-[0.12em] text-cream">{p.title}</p>
        <div className="peek-line relative mb-2.5 mt-3.5 h-px" style={line(1)}>
          <div className="peek-draw absolute inset-0 bg-eng-accent/60">
            <span className="absolute -top-[3px] left-0 h-[7px] w-px bg-eng-accent" />
            <span className="absolute -top-[3px] right-0 h-[7px] w-px bg-eng-accent" />
          </div>
          <span
            ref={readoutRef}
            className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 bg-eng-bg px-1 text-[8px] leading-none tabular-nums tracking-[0.08em]"
          >
            1:1
          </span>
        </div>
        <ul className="space-y-1 font-sans text-[12px] leading-snug text-eng-ink/80">
          {p.lines.map((l, i) => (
            <li key={l} className="peek-line" style={line(i + 2)}>
              {l}
            </li>
          ))}
        </ul>
      </div>
      <p
        className="peek-line flex items-start gap-1.5 border-t border-eng-accent/35 px-2 py-1.5 text-[8px] uppercase leading-relaxed tracking-[0.1em]"
        style={line(p.lines.length + 2)}
      >
        <span className="mt-[3px] size-1.5 shrink-0 animate-pulse rounded-full bg-eng-accent" />
        {p.foot}
      </p>
    </div>
  );
}

/** Kreative: a viewfinder frame, recording, with a running timecode. */
export function KreativePeek({ timecodeRef }: { timecodeRef: Ref<HTMLSpanElement> }) {
  const p = landingPeek.kreative;
  return (
    <div
      aria-hidden
      className="brackets absolute top-[40%] -translate-y-1/2 px-3 py-3 text-kre-gold/60 md:hidden"
      style={{
        right: "calc(16px - var(--peek))",
        width: "calc(var(--peek) - 26px)",
        ["--rv" as string]: "var(--rv-kre)",
        ["--from" as string]: "10px",
      }}
    >
      <p className="peek-line flex items-center gap-1.5 font-mono text-[8px] leading-none tracking-[0.14em] text-kre-ink/85">
        <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-kre-accent shadow-[0_0_6px_#ff7a4d]" />
        {p.tag}
        <span ref={timecodeRef} className="ml-auto tabular-nums tracking-[0.02em] text-kre-ink/55">
          00:00:00
        </span>
      </p>
      <p
        className="peek-line mt-3.5 font-serif text-[18px] italic leading-[1.05] text-kre-ink [font-variation-settings:'SOFT'_100]"
        style={line(1)}
      >
        {p.title}
      </p>
      <ul className="mt-2.5 space-y-1 font-sans text-[12px] leading-snug text-kre-ink/75">
        {p.lines.map((l, i) => (
          <li key={l} className="peek-line" style={line(i + 2)}>
            {l}
          </li>
        ))}
      </ul>
      <p className="peek-line mt-3 font-sans text-[11px] text-kre-gold" style={line(p.lines.length + 2)}>
        {p.foot}
      </p>
    </div>
  );
}
