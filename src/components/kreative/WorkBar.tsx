"use client";

import Link from "next/link";
import { useEffect, ViewTransition, type ReactNode, type RefObject } from "react";
import { kreativeHome, kreativePlace, kreativeWork } from "@/lib/content";

/*
 * The tracking bar: one length each for Stills and Stills in motion, under the name of the place
 * where the work lives ("My kreative place"). In the story the lengths fill as it plays and a
 * name switches to that place; on a work page the same bar sits in the same spot and a name goes
 * to that page. Each name sits in the logo's frame, so it reads as something to choose: locked on
 * the one showing, waiting a little way out on the other, closing in under the pointer. Between the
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

  const item = "work-tab group block w-full cursor-pointer pb-3 pt-2 text-left outline-none";
  const Name = onPick ? "h2" : "p"; // the story's heading; on a work page, the page has its own
  return (
    <ViewTransition name="work-bar" share="glide" default="none">
      <div className={onPick ? undefined : "work-bar-page"}>
        {/* in the camera's own lettering, as the viewfinder's readouts are (Kay's pick, option C) */}
        <Name id="kreative-place" className="flex items-center justify-center gap-3 font-mono text-[11px] uppercase leading-none tracking-[0.26em] text-kre-gold md:gap-3.5 md:text-sm md:tracking-[0.32em]">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-rec shadow-[0_0_10px_var(--color-rec)] md:size-[9px]" />
          {kreativePlace}
        </Name>
        <ul className="mt-3 flex gap-1.5 md:mt-4">
          {kreativeWork.map((w, i) => {
            const inside = (
              <>
                <span className="flex h-[5px] items-center">
                  <span className="block h-[3px] w-full overflow-hidden rounded-full bg-kre-ink/25 transition-[height,background-color] group-hover:h-[5px] group-hover:bg-kre-ink/45 group-focus-visible:h-[5px]">
                    <span
                      ref={(n) => {
                        if (fills) fills.current[i] = n;
                      }}
                      className={`block size-full origin-left rounded-full bg-kre-ink ${fills || i !== at ? "[transform:scaleX(0)]" : ""}`}
                    />
                  </span>
                </span>
                <span className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 md:gap-x-4">
                  <span
                    data-on={i === at || undefined}
                    className={`work-tab-name relative inline-block whitespace-nowrap px-2 py-1 text-[15px] font-semibold tracking-[-0.01em] transition-colors sm:px-3 sm:py-1.5 sm:text-lg md:text-2xl ${i === at ? "text-kre-ink" : "text-kre-dim group-hover:text-kre-ink group-focus-visible:text-kre-ink"}`}
                  >
                    {CORNERS.map(([c, x, y]) => (
                      <span key={c} aria-hidden className={`work-tab-corner absolute size-2.5 border-current md:size-3.5 ${c}`} style={{ ["--x" as string]: x, ["--y" as string]: y }} />
                    ))}
                    {w.name}
                  </span>
                  {/* what it is, plainly, small beside the name */}
                  <span className={`whitespace-nowrap px-2 font-serif text-[13px] italic leading-none transition-colors sm:px-0 sm:text-[15px] md:text-[17px] ${i === at ? "text-kre-ink/70" : "text-kre-dim/80 group-hover:text-kre-ink/70"}`}>{w.kind}</span>
                </span>
              </>
            );
            return [
              i === 1 && (
                <li key="middle" className="-mt-3 flex w-11 shrink-0 justify-center">
                  {middle}
                </li>
              ),
              <li key={w.slug} className="min-w-0 flex-1">
                {onPick ? (
                  <button type="button" onClick={() => onPick(i)} aria-current={i === at} className={item}>
                    {inside}
                  </button>
                ) : (
                  <Link
                    href={`${kreativeHome}/${w.slug}`}
                    aria-current={i === at ? "page" : undefined}
                    // the camera pans the way of the tab pressed (WorkPan)
                    onClick={() => i !== at && (document.documentElement.dataset.pan = i > at ? "right" : "left")}
                    className={item}
                  >
                    {inside}
                  </Link>
                )}
              </li>,
            ];
          })}
        </ul>
      </div>
    </ViewTransition>
  );
}
