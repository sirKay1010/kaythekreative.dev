import Link from "next/link";
import type { ReactNode } from "react";
import { person, seamLinks } from "@/lib/content";
import Logo from "@/components/site/Logo";

/*
 * The ground for the pages that aren't pages: an address that isn't on the site (not-found) and a
 * page that broke (error). It is the landing standing still: blueprint left, ember right, a seam
 * down the middle, and what went wrong torn across it (Torn). Each half goes to its side.
 * No canvas and no script of its own, so it costs next to nothing.
 */
export default function Seam({ children }: { children: ReactNode }) {
  return (
    <main className="relative grid min-h-svh grid-cols-2 overflow-hidden text-cream">
      <Link href="/engineer" className="blueprint group flex items-end p-3 pb-6 outline-offset-[-6px] md:p-8">
        <span className="bg-eng-bg px-2.5 py-1.5 type-label text-eng-accent transition-colors group-hover:text-eng-mark-ink md:text-[11px]">
          ←{"\u00a0"}{seamLinks.engineer}
        </span>
      </Link>
      <Link href="/kreative" className="kreative grain flex items-end justify-end overflow-hidden bg-kre-bg p-3 pb-6 outline-offset-[-6px] md:p-8">
        <span className="text-right font-serif text-[17px] italic leading-tight text-kre-gold md:text-xl">
          {seamLinks.kreative}{"\u00a0"}→
        </span>
      </Link>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-cream/15" />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4 md:p-6">
        <p className="type-label">{person.short}</p>
        <Logo variant="name-two-colour" alt="kaythekreative" className="h-[18px] md:h-[22px]" />
      </header>

      <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 flex-col items-center px-4 text-center">
        {children}
      </div>
    </main>
  );
}

/**
 * Text torn down the seam: the left half in the engineer's mono and cyan, the right half in the
 * kreative serif and coral. The fonts don't match, so the halves don't quite meet; `apart` pulls
 * them further, for when something broke.
 */
export function Torn({ text, apart = false }: { text: string; apart?: boolean }) {
  if (text === "K") return <TornLogo apart={apart} />;
  const half = "absolute left-1/2 top-1/2 whitespace-nowrap leading-none";
  return (
    <span aria-hidden className="relative block h-[clamp(96px,22vw,250px)] w-full">
      <span
        className={`${half} font-mono text-[clamp(72px,17vw,200px)] font-medium tracking-[-0.06em] text-eng-accent [clip-path:inset(-10%_50%_-10%_-10%)]`}
        style={{ transform: apart ? "translate(calc(-50% - 0.05em), -53%) rotate(-3deg)" : "translate(-50%, -50%)" }}
      >
        {text}
      </span>
      <span
        className={`${half} font-serif text-[clamp(90px,21vw,250px)] italic text-rec-ink [clip-path:inset(-10%_-10%_-10%_50%)]`}
        style={{ transform: apart ? "translate(calc(-50% + 0.05em), -46%) rotate(4deg)" : "translate(-50%, -52%)" }}
      >
        {text}
      </span>
    </span>
  );
}

/* The logo torn along its own seam: the stem and the square crop marks on the left, the "<", the
   round brackets and the dot on the right (the gap is 39% across the file). The kit's file as it is,
   in two clipped pieces, pulled apart but never rotated. */
function TornLogo({ apart }: { apart: boolean }) {
  const piece = "absolute left-1/2 top-1/2 h-[clamp(120px,22vw,230px)]";
  const pull = apart ? "clamp(8px, 2.2vw, 22px)" : "0px";
  return (
    <span aria-hidden className="relative block h-[clamp(130px,24vw,250px)] w-full">
      <span className={`${piece} [clip-path:inset(-5%_61%_-5%_-5%)]`} style={{ transform: `translate(calc(-50% - ${pull}), calc(-50% - ${apart ? "4%" : "0%"}))` }}>
        <Logo variant="logo-large" className="h-full" />
      </span>
      <span className={`${piece} [clip-path:inset(-5%_-5%_-5%_39%)]`} style={{ transform: `translate(calc(-50% + ${pull}), calc(-50% + ${apart ? "4%" : "0%"}))` }}>
        <Logo variant="logo-large" className="h-full" />
      </span>
    </span>
  );
}

/** The words under the tear, on a plate so they never sit straight on the grid. */
export function SeamPlate({ line, sub, children }: { line: ReactNode; sub: string; children: ReactNode }) {
  return (
    <div className="pointer-events-auto mt-6 max-w-md border border-cream/10 bg-[color-mix(in_srgb,var(--seam-plate)_90%,transparent)] px-5 py-5 backdrop-blur-sm md:mt-8 md:px-7">
      <h1 className="text-lg font-semibold leading-snug md:text-2xl">{line}</h1>
      <p className="mt-2 text-sm leading-relaxed text-cream/70 md:text-base">{sub}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 type-label">
        {children}
      </div>
    </div>
  );
}

export const seamAction =
  "border border-eng-mark-ink/60 bg-eng-mark px-3.5 py-2 uppercase text-graphite transition-colors hover:bg-eng-mark/85";
export const seamQuiet = "py-2 text-cream/70 underline decoration-cream/30 underline-offset-4 transition-colors hover:text-cream";
