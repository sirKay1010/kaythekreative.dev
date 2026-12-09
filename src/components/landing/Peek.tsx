"use client";

import type { CSSProperties, ReactNode, Ref } from "react";
import Image from "next/image";
import { landingPeek, type Side } from "@/lib/content";

/*
 * The pieces of each side's world, out past the edge of the screen. The landing pans its
 * world as the phone (or, on desktop, the cursor) leans, and each piece fades in as the view
 * reaches it and back out as the lean returns (.peek-bit in globals.css). Engineer pieces are
 * plotted in from the left like a drawing; kreative pieces pull into focus.
 *
 * Where each piece sits, in "peeks" (the pan at a full turn: 38% of the screen width on
 * phones, 22% on desktop, where pieces are also drawn larger):
 *   at    how far the view has travelled when it is fully in (it starts fading in 0.5 before)
 *   c     where its centre is at that moment, in peeks from the near edge of the screen. cd is
 *         the same on desktop, where every piece is in view at the far end, so they are spread
 *         to balance the whole screen there
 *   z     depth: 1 on the world, above 1 closer (bigger, moves faster), below 1 further off
 *   y     its height on screen, %: an upper lane and a lower lane, kept clear of the mark,
 *         the header and the headline. yd is the same on desktop.
 *   gone  for the piece beside the mark: when it fades out again, before the pan carries it
 *         behind the mark. goneD is the same on desktop, where there is more room.
 * The view travels from 0 (straight) to 1 (a full turn), and out to 3 leaning further. In a
 * lane, a later piece is never closer than an earlier one, so nothing overtakes and overlaps.
 * The layout was checked for overlaps on 360, 375, 390 and 430 wide phones, and on desktop
 * screens from 1024x768 to 2560x1440.
 *
 * All of it is decorative (aria-hidden): the same facts live inside each side.
 */

type Spot = { at: number; c: number; cd?: number; z: number; y: number; yd: number; gone?: number; goneD?: number };

function Bit({ side, spot, className = "", children }: { side: Side; spot: Spot; className?: string; children: ReactNode }) {
  // how far past the edge it lives: at travel `at` it has moved z * at peeks, landing at c
  const past = (c: number) => +(spot.z * spot.at - c).toFixed(3);
  const style = {
    left: side === "engineer" ? "calc(var(--peek) * var(--u) * -1)" : "calc(100vw + var(--peek) * var(--u))",
    ["--um" as string]: past(spot.c),
    ["--ud" as string]: past(spot.cd ?? spot.c),
    ["--at" as string]: spot.at,
    ["--z" as string]: spot.z,
    ["--y" as string]: `${spot.y}%`,
    ["--yd" as string]: `${spot.yd}%`,
    ...(spot.gone != null && { ["--gone" as string]: spot.gone }),
    ...(spot.goneD != null && { ["--gone-d" as string]: spot.goneD }),
  } as CSSProperties;
  return (
    <div className={`peek-bit ${side === "engineer" ? "eng" : "kre"} ${className}`} style={style}>
      {children}
    </div>
  );
}

// a tiny highlighter for the code piece: strings, comments and a few keywords
const TOKEN = /("[^"]*"|\/\/.*$|\b(?:export|const)\b)/;
function CodeLine({ line }: { line: string }) {
  return (
    <>
      {line.split(TOKEN).map((part, i) =>
        part.startsWith('"') ? (
          <span key={i} className="text-cream">
            {part}
          </span>
        ) : part.startsWith("//") ? (
          <span key={i} className="text-eng-dim">
            {part}
          </span>
        ) : part === "export" || part === "const" ? (
          <span key={i} className="text-eng-accent">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

const Dot = ({ className }: { className: string }) => (
  <span className={`inline-block size-1.5 shrink-0 animate-pulse rounded-full ${className}`} />
);

export function EngineerWorld({ readoutRef, clockRef }: { readoutRef: Ref<HTMLSpanElement>; clockRef: Ref<HTMLSpanElement> }) {
  const p = landingPeek.engineer;
  return (
    <div aria-hidden>
      {/* beside the mark: a dimension line measuring the lean */}
      <Bit side="engineer" spot={{ at: 1, c: 0.4, z: 1, y: 40, yd: 40, gone: 1.1, goneD: 1.6 }} className="flex h-[19svh] items-center md:h-[13svh] gap-2.5 text-eng-accent">
        <span className="relative h-full w-px bg-eng-accent/60">
          <span className="absolute -left-[3px] top-0 h-px w-[7px] bg-eng-accent" />
          <span className="absolute -left-[3px] bottom-0 h-px w-[7px] bg-eng-accent" />
        </span>
        <span className="font-mono text-[8px] uppercase leading-[1.9] tracking-[0.16em]">
          {p.sheet[0]}
          <br />
          <span className="text-eng-dim">{p.sheet[1]}</span>
          <br />
          <span ref={readoutRef} className="text-cream tabular-nums">
            1:1
          </span>
        </span>
      </Bit>

      <Bit side="engineer" spot={{ at: 1.3, c: 0.95, cd: 1.9, z: 1, y: 19, yd: 16 }}>
        <pre className="font-mono text-[8.5px] leading-[1.7] text-eng-ink/75">
          {p.code.map((l) => (
            <span key={l} className="block">
              <CodeLine line={l} />
            </span>
          ))}
        </pre>
      </Bit>

      <Bit side="engineer" spot={{ at: 0.8, c: 0.75, z: 1.15, y: 61, yd: 64 }} className="font-mono">
        <p className="text-[36px] font-medium leading-none tracking-[-0.06em] text-cream">{p.stat.value}</p>
        <p className="mt-2 border-t border-eng-accent/40 pt-1.5 text-[8px] uppercase tracking-[0.16em] text-eng-accent">{p.stat.label}</p>
      </Bit>

      <Bit side="engineer" spot={{ at: 2.2, c: 1, z: 0.8, y: 28, yd: 30 }} className="font-mono text-[8.5px] uppercase tracking-[0.14em]">
        <p className="flex items-center gap-2 text-eng-accent">
          <Dot className="bg-eng-accent" />
          {p.open}
        </p>
        <p className="mt-2 pl-3.5 text-eng-dim">{p.reach}</p>
      </Bit>

      <Bit side="engineer" spot={{ at: 1.9, c: 0.85, z: 0.8, y: 68, yd: 71 }} className="flex items-center gap-3 font-mono">
        {/* a registration crosshair, like the corner of a drawing */}
        <svg viewBox="0 0 24 24" className="size-6 text-eng-accent" fill="none" stroke="currentColor" strokeWidth="1">
          <circle cx="12" cy="12" r="6" />
          <path d="M12 2v20M2 12h20" />
        </svg>
        <span>
          <span className="flex items-center gap-1.5 text-[11px] tracking-[0.08em] text-cream">
            {p.span[0]}
            {/* a dimension line, like the ones on the engineer's drawings */}
            <svg viewBox="0 0 26 8" aria-label="to" className="h-2 w-[22px] text-eng-accent" fill="none" stroke="currentColor" strokeWidth="1">
              <path d="M1 1v6M25 1v6M1 4h24M4.5 2 1.5 4l3 2M21.5 2l3 2-3 2" />
            </svg>
            {p.span[1]}
          </span>
          <span className="mt-1.5 block text-[8px] uppercase tracking-[0.16em] text-eng-accent">
            {p.place} · <span ref={clockRef}>00:00</span> UTC
          </span>
        </span>
      </Bit>

      <Bit side="engineer" spot={{ at: 2.6, c: 0.95, cd: 0.26, z: 1.1, y: 58, yd: 56 }} className="border border-eng-accent/40 font-mono text-[7.5px] uppercase tracking-[0.14em] text-eng-dim">
        <p className="border-b border-eng-accent/40 px-2.5 py-1.5 text-[9px] text-cream">{p.titleBlock.title}</p>
        <div className="grid grid-cols-2">
          <p className="border-r border-eng-accent/40 px-2.5 py-1.5">
            Drawn
            <span className="mt-0.5 block text-eng-accent">{p.titleBlock.drawn}</span>
          </p>
          <p className="px-2.5 py-1.5">
            Sheet
            <span className="mt-0.5 block text-eng-accent">{p.titleBlock.sheet}</span>
          </p>
        </div>
      </Bit>

      <Bit side="engineer" spot={{ at: 3, c: 1.25, z: 0.75, y: 16, yd: 13 }} className="font-mono text-[10.5px] tracking-[0.02em] text-eng-ink/85">
        {p.end}
        <span className="ml-1 inline-block h-[1.1em] w-[0.55em] animate-pulse bg-eng-accent align-[-2px]" />
      </Bit>
    </div>
  );
}

export function KreativeWorld({ timecodeRef }: { timecodeRef: Ref<HTMLSpanElement> }) {
  const p = landingPeek.kreative;
  return (
    <div aria-hidden>
      {/* beside the mark: the viewfinder, recording */}
      <Bit side="kreative" spot={{ at: 1, c: 0.4, z: 1, y: 40, yd: 40, gone: 1.1, goneD: 1.6 }} className="brackets px-3 py-2.5 font-mono text-[8px] tracking-[0.14em] text-kre-gold/60">
        <span className="flex items-center gap-1.5 text-kre-ink/85">
          <Dot className="bg-kre-accent shadow-[0_0_6px_#ff7a4d]" />
          REC
        </span>
        <span ref={timecodeRef} className="mt-1.5 block tabular-nums tracking-[0.04em] text-kre-ink/55">
          00:00:00
        </span>
      </Bit>

      <Bit side="kreative" spot={{ at: 1.3, c: 0.95, cd: 1.9, z: 1, y: 18, yd: 18 }}>
        <figure>
          <div
            className="relative aspect-[3/4] h-[min(12svh,104px)] md:h-[min(9svh,84px)] overflow-hidden rounded-[2px] ring-1 ring-kre-gold/30"
            style={{ background: "radial-gradient(90% 70% at 50% 34%, #f2b562 0%, #c2603a 48%, #2a120b 100%)" }}
          >
            {p.photo ? (
              <Image src={p.photo} alt="" fill sizes="90px" className="object-cover" />
            ) : (
              // PLACEHOLDER until Kay's photo is in: a backlit head and shoulders
              <svg viewBox="0 0 30 40" className="absolute inset-x-0 bottom-0 w-full fill-[#170c08]/75">
                <circle cx="15" cy="18" r="6.2" />
                <path d="M2 40c0-8.5 5.6-13.5 13-13.5S28 31.5 28 40z" />
              </svg>
            )}
          </div>
          <figcaption className="mt-1.5 font-mono text-[7.5px] uppercase tracking-[0.16em] text-kre-dim">{p.photoCaption}</figcaption>
        </figure>
      </Bit>

      <Bit side="kreative" spot={{ at: 0.8, c: 0.75, z: 1.15, y: 61, yd: 64 }} className="font-serif text-[26px] italic leading-none text-kre-ink [font-variation-settings:'SOFT'_100]">
        {p.tagline}
      </Bit>

      <Bit side="kreative" spot={{ at: 2.2, c: 1, z: 0.8, y: 27.5, yd: 29 }} className="text-center">
        <p className="font-serif text-[22px] italic leading-none text-kre-gold [font-variation-settings:'SOFT'_100]">{p.craft}</p>
        <p className="mt-2 font-sans text-[11px] text-kre-ink/65">{p.offers}</p>
      </Bit>

      <Bit side="kreative" spot={{ at: 1.9, c: 0.85, z: 0.8, y: 68, yd: 71 }}>
        <p className="font-mono text-[7.5px] uppercase tracking-[0.18em] text-kre-dim">On Instagram</p>
        <p className="mt-1.5 font-serif text-[20px] italic leading-none text-kre-gold [font-variation-settings:'SOFT'_100]">{p.handle}</p>
      </Bit>

      <Bit side="kreative" spot={{ at: 2.6, c: 0.95, cd: 0.31, z: 1.1, y: 58, yd: 56 }} className="brackets px-3 py-2.5 font-mono text-[8px] tracking-[0.14em] text-kre-gold/60">
        <span className="block text-kre-ink/80">{p.exif}</span>
        <span className="mt-1.5 block uppercase text-kre-dim">{p.reach}</span>
      </Bit>

      <Bit side="kreative" spot={{ at: 3, c: 1.25, z: 0.75, y: 16, yd: 13 }} className="font-serif text-[20px] italic leading-none text-kre-ink/90 [font-variation-settings:'SOFT'_100]">
        {p.end}
      </Bit>
    </div>
  );
}
