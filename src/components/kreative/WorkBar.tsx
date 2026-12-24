"use client";

import Link from "next/link";
import { useEffect, ViewTransition, type ReactNode, type RefObject } from "react";
import { kreativeHome, kreativePlace, kreativeWork } from "@/lib/content";

/*
 * The tracking bar: one length each for Stills and Stills in motion, under the name of the place
 * where the work lives ("My kreative place"). In the story the lengths fill as it plays and a
 * name switches to that place; on a work page the same bar sits in the same spot and a name goes
 * to that page. Each is a button (Kay, 24 December 2026: it wasn't clear that they are two places to
 * press), "View stills" and "View stills in motion", one at each end of the bar with what each is in
 * small below. The plate is cut to the logo's frame, square on the left and round on the
 * right: the one showing is lit, with the frame locked on and the REC light; the other waits, its frame a
 * little way out and an arrow on it, and lights and closes in under the pointer. Between the
 * two lengths, the story's pause; a work page keeps the gap, so the bar doesn't move.
 */

// each corner of a name's frame, and which way is out: square on the left, round on the right
const CORNERS = [
  ["work-tab-l left-0 top-0 border-l-2 border-t-2", -1, -1],
  ["right-0 top-0 rounded-tr-md border-r-2 border-t-2", 1, -1],
  ["work-tab-l bottom-0 left-0 border-b-2 border-l-2", -1, 1],
  ["bottom-0 right-0 rounded-br-md border-b-2 border-r-2", 1, 1],
] as const;

// the one last looked at, so the story comes back to it from a work page
export const lastSeen = { at: 0 };

type Props = {
  at: number;
  onPick?: (i: number) => void; // in the story
  fills?: RefObject<(HTMLSpanElement | null)[]>; // filled from the story's own clock
  middle?: ReactNode; // between the lengths: the story's pause
};

export default function WorkBar({ at, onPick, fills, middle }: Props) {
  useEffect(() => {
    lastSeen.at = at;
  }, [at]);
  // a work page come in from the other one: the way the camera panned is done with once it has
  useEffect(() => {
    if (onPick) return;
    const t = window.setTimeout(() => delete document.documentElement.dataset.pan, 1200);
    return () => window.clearTimeout(t);
  }, [onPick, at]);

  const item = "work-tab group block h-full w-full cursor-pointer outline-none";
  const Name = onPick ? "h2" : "p"; // the story's heading; on a work page, the page has its own
  return (
    <ViewTransition name="work-bar" share="glide" default="none">
      <div className={onPick ? undefined : "work-bar-page"}>
        {/* in the camera's own lettering, as the viewfinder's readouts are (Kay's pick, option C) */}
        <Name id="kreative-place" className="flex items-center justify-center gap-3 font-mono text-[11px] uppercase leading-none tracking-[0.26em] text-kre-gold md:gap-3.5 md:text-sm md:tracking-[0.32em]">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-rec shadow-[0_0_10px_var(--color-rec)] md:size-[9px]" />
          {kreativePlace}
        </Name>
        {/* how far along each is */}
        <div className="mt-5 flex items-center gap-1.5 md:mt-[22px]">
          {kreativeWork.map((w, i) => [
            i === 1 && (
              <div key="middle" className="-my-5 flex h-11 w-11 shrink-0 justify-center">
                {middle}
              </div>
            ),
            <span key={w.slug} aria-hidden className="block h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-kre-ink/25">
              <span
                ref={(n) => {
                  if (fills) fills.current[i] = n;
                }}
                className={`block size-full origin-left rounded-full bg-kre-ink ${fills || i !== at ? "[transform:scaleX(0)]" : ""}`}
              />
            </span>,
          ])}
        </div>
        <ul className="mt-[22px] flex justify-between gap-2.5">
          {kreativeWork.map((w, i) => {
            const on = i === at;
            const inside = (
              <span data-on={on || undefined} className="work-tab-plate relative flex h-full flex-col items-center justify-center gap-[3px] whitespace-nowrap py-2 pl-3 pr-7 text-center sm:px-10 md:px-12">
                {CORNERS.map(([c, x, y]) => (
                  <span key={c} aria-hidden className={`work-tab-corner absolute -m-px size-2.5 border-current md:size-3.5 ${c}`} style={{ ["--x" as string]: x, ["--y" as string]: y }} />
                ))}
                {/* on a work page, the one open is being viewed already */}
                <span className="text-[13px] font-semibold leading-tight tracking-[-0.01em] min-[375px]:text-[14px] sm:text-base md:text-lg">{on && !onPick ? w.name : `View ${w.name.toLowerCase()}`}</span>
                {/* what it is, plainly, in small under it */}
                <span className="font-serif text-[11px] italic leading-none opacity-70 md:text-xs">{w.kind}</span>
                <span aria-hidden className="absolute inset-y-0 right-2.5 grid w-2 place-items-center sm:right-4 md:right-5">
                  {on ? (
                    <span className="size-[7px] rounded-full bg-rec" />
                  ) : (
                    <svg viewBox="0 0 8 12" className="work-tab-go h-3 w-2 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1.5 1.5 6 6l-4.5 4.5" />
                    </svg>
                  )}
                </span>
              </span>
            );
            return (
              <li key={w.slug} className="sm:w-60 md:w-[16.5rem]">
                {onPick ? (
                  <button type="button" onClick={() => onPick(i)} aria-current={on} className={item}>
                    {inside}
                  </button>
                ) : (
                  <Link
                    href={`${kreativeHome}/${w.slug}`}
                    aria-current={on ? "page" : undefined}
                    // the camera pans the way of the tab pressed (WorkPan)
                    onClick={() => !on && (document.documentElement.dataset.pan = i > at ? "right" : "left")}
                    className={item}
                  >
                    {inside}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </ViewTransition>
  );
}
