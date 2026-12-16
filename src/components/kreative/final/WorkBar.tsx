"use client";

import Link from "next/link";
import { useEffect, ViewTransition, type RefObject } from "react";
import { kreativeHome, kreativePlace, kreativeWork } from "@/lib/content";

/*
 * The tracking bar: one length each for Photography and Filmmaking, under the name of the place
 * where the work lives ("My kreative place"). In the story the lengths fill as it plays and a
 * name switches to that place; on a work page the same bar sits in the same spot and a name goes
 * to that page.
 */

// the one last looked at, so the story comes back to it from a work page
export const lastSeen = { at: 0 };

type Props = {
  at: number;
  onPick?: (i: number) => void; // in the story
  fills?: RefObject<(HTMLSpanElement | null)[]>; // filled from the story's own clock
};

export default function WorkBar({ at, onPick, fills }: Props) {
  useEffect(() => {
    lastSeen.at = at;
  }, [at]);

  const item = "group block w-full pb-3 pt-2 text-left";
  const Name = onPick ? "h2" : "p"; // the story's heading; on a work page, the page has its own
  return (
    <ViewTransition name="work-bar" share="glide" default="none">
      <div>
        <Name id="kreative-place" className="text-center text-[22px] font-semibold leading-tight tracking-[-0.01em] text-kre-gold [text-shadow:0_0_28px_color-mix(in_srgb,var(--color-kre-gold)_45%,transparent)] md:text-[32px]">
          {kreativePlace}
        </Name>
        <ul className="mt-3 flex gap-1.5 md:mt-4">
          {kreativeWork.map((w, i) => {
            const inside = (
              <>
                <span className="block h-[3px] overflow-hidden rounded-full bg-kre-ink/25 transition-colors group-hover:bg-kre-ink/45">
                  <span
                    ref={(n) => {
                      if (fills) fills.current[i] = n;
                    }}
                    className={`block size-full origin-left rounded-full bg-kre-ink ${fills || i !== at ? "[transform:scaleX(0)]" : ""}`}
                  />
                </span>
                <span
                  className={`mt-3 block whitespace-nowrap text-lg font-semibold tracking-[-0.01em] transition-colors md:text-2xl ${i === at ? "text-kre-ink" : "text-kre-dim group-hover:text-kre-ink"}`}
                >
                  {w.name}
                </span>
              </>
            );
            return (
              <li key={w.slug} className="min-w-0 flex-1">
                {onPick ? (
                  <button type="button" onClick={() => onPick(i)} aria-current={i === at} className={item}>
                    {inside}
                  </button>
                ) : (
                  <Link href={`${kreativeHome}/${w.slug}`} aria-current={i === at ? "page" : undefined} className={item}>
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
