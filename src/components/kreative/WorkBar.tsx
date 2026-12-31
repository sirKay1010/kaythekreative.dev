"use client";

import Link from "next/link";
import { useEffect, ViewTransition, type ReactNode, type RefObject } from "react";
import { elsewhere } from "@/components/site/ViewTab";
import { kreativeHome, kreativePlace, kreativeWork } from "@/lib/content";

/*
 * The bar over the work: the name of the place where it lives ("My kreative place"), then a button for
 * each side of it. They are buttons as it wasn't clear that they are two places to press (Kay, 24 December
 * 2026), "View stills" on the left and "View stills in motion" on the right, with what each is in small
 * below. The plate is cut to the logo's frame, square on the left and round on the right: the one showing
 * is lit, with the frame locked on and the REC light; the other waits, its frame a little way out and an
 * arrow on it, and lights and closes in under the pointer.
 *
 * In the story a button switches to that place, or opens the one showing, and over them are two lengths
 * that fill as it plays, so a visitor can see the change coming, with the story's pause between them.
 * On a work page nothing plays, so there are no lengths. There a button goes to that page, and the two are
 * small, side by side over the part of the page that they change, never over the list at the left (Kay, 29
 * December 2026). From the story to a page, the name and the two buttons each glide to their place.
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
  fills?: RefObject<(HTMLSpanElement | null)[]>; // the story's lengths, filled from its own clock
  middle?: ReactNode; // between them: the story's pause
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

  // on a work page they are small: a finger gets a little more than what is drawn
  const item = `work-tab group block h-full w-full cursor-pointer outline-none ${onPick ? "" : "relative before:absolute before:inset-x-0 before:-inset-y-1.5"}`;
  const Name = onPick ? "h2" : "p"; // the story's heading; on a work page, the page has its own
  return (
    <div className={onPick ? undefined : "work-bar-page"}>
      {/* in the camera's own lettering, as the viewfinder's readouts are (Kay's pick, option C) */}
      <ViewTransition name="work-name" share="glide" default="none">
        <Name id="kreative-place" className="mx-auto flex w-fit items-center gap-3 whitespace-nowrap font-mono text-[11px] uppercase leading-none tracking-[0.26em] text-kre-gold md:gap-3.5 md:text-sm md:tracking-[0.32em]">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-rec shadow-[0_0_10px_var(--color-rec)] md:size-[9px]" />
          {kreativePlace}
        </Name>
      </ViewTransition>
      {/* how far along each is */}
      {fills && (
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
                  fills.current[i] = n;
                }}
                className="work-fill block size-full origin-left rounded-full bg-kre-ink [transform:scaleX(0)]"
              />
            </span>,
          ])}
        </div>
      )}
      <ul className={onPick ? "mt-[22px] flex justify-between gap-2.5" : "mt-3.5 flex justify-center gap-2"}>
        {kreativeWork.map((w, i) => {
          const on = i === at;
          const inside = (
            <span
              data-on={on || undefined}
              className={`work-tab-plate relative flex h-full flex-col items-center justify-center whitespace-nowrap text-center ${onPick ? "gap-[3px] py-2 pl-3 pr-7 sm:px-10 md:px-12" : "gap-0.5 py-[5px] pl-3 pr-7 sm:px-7"}`}
            >
              {CORNERS.map(([c, x, y]) => (
                <span key={c} aria-hidden className={`work-tab-corner absolute -m-px border-current ${onPick ? "size-2.5 md:size-3.5" : "size-2 md:size-2.5"} ${c}`} style={{ ["--x" as string]: x, ["--y" as string]: y }} />
              ))}
              {/* on a work page, the one open is being viewed already */}
              <span className={`font-semibold leading-tight tracking-[-0.01em] ${onPick ? "text-[13px] min-[375px]:text-[14px] sm:text-base md:text-lg" : "text-[13px] md:text-sm"}`}>{on && !onPick ? w.name : `View ${w.name.toLowerCase()}`}</span>
              {/* what it is, plainly, in small under it */}
              <span className={`font-serif italic leading-none opacity-70 ${onPick ? "text-[11px] md:text-xs" : "text-[10.5px] md:text-[11px]"}`}>{w.kind}</span>
              <span aria-hidden className={`absolute inset-y-0 grid w-2 place-items-center ${onPick ? "right-2.5 sm:right-4 md:right-5" : "right-2.5 sm:right-3"}`}>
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
            <ViewTransition key={w.slug} name={`work-tab-${w.slug}`} share="glide" default="none">
              <li className={onPick ? "sm:w-60 md:w-[16.5rem]" : "sm:w-[12.5rem]"}>
                {onPick ? (
                  // a link to its page, for a new tab or without the script; pressed, the story does as it says above
                  <Link
                    href={`${kreativeHome}/${w.slug}`}
                    prefetch={false}
                    aria-current={on}
                    onClick={(e) => {
                      if (elsewhere(e)) return;
                      e.preventDefault();
                      onPick(i);
                    }}
                    className={item}
                  >
                    {inside}
                  </Link>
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
            </ViewTransition>
          );
        })}
      </ul>
    </div>
  );
}
