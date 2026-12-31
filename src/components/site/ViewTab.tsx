"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type MouseEvent } from "react";
import { kreativeHome, kreativePlace } from "@/lib/content";
import { SHOWN, type View } from "@/lib/view";

/*
 * Each view's layout has one, on every page: it says when that view's pages are in (swapTo waits for it). The
 * way between the views is in the menu on each side (SideMenu). The landing and the welcome had a small tab
 * for it at the top right until Kay had it taken off (30 December 2026), as it is in the menu now.
 *
 * On My kreative place's pages, the only ones further in, it is Back, in the top left corner, and it stays: to
 * the place itself, or from an album in the simple view to all of them. The views' two icons are here too.
 */

const LINES = "M1 2.5h10M1 6h10M1 9.5h6"; // the simple view: a few lines of text
// the kreative experience: a few particles
const DOTS = [[2, 2.6, 1.1], [6.4, 1.6, 0.8], [10, 4, 1.2], [4.4, 5.8, 1.3], [8.2, 8, 0.9], [1.8, 9.4, 0.8], [5.6, 10.4, 1.1], [10.6, 10.2, 0.7]];

export const ViewIcon = ({ view, className }: { view: View; className: string }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={`shrink-0 ${className}`}>
    {view === "simple" ? <path d={LINES} fill="none" stroke="currentColor" strokeWidth="1.4" /> : DOTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="currentColor" />)}
  </svg>
);

export const BackIcon = ({ className }: { className: string }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={`shrink-0 fill-none stroke-current ${className}`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 1.8 1.8 6 6 10.2M2 6h8.6" />
  </svg>
);

// a press meant for a new tab or window is the browser's own
export const elsewhere = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

export default function ViewTab({ view }: { view: View }) {
  const router = useRouter();
  const path = usePathname().replace(/^\/simple(?=\/|$)/, "") || "/"; // built as /simple/..., shown without it

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(SHOWN, { detail: view }));
  }, [view]);

  if (path.split("/").length < 3) return null; // photography and filmmaking are the only pages further in
  const back = (e: MouseEvent) => {
    if (elsewhere(e) || view !== "simple" || !new URLSearchParams(window.location.search).has("set")) return;
    e.preventDefault();
    router.push(path);
  };
  return (
    <nav aria-label="Back">
      <Link
        href={`${kreativeHome}#work`}
        onClick={back}
        aria-label={`Back to ${kreativePlace.toLowerCase()}`}
        data-cursor=""
        className="view-tab fixed left-2.5 top-[57px] z-[39] flex items-center gap-1.5 whitespace-nowrap font-mono text-[9px] uppercase leading-none tracking-[0.08em] md:left-6 md:text-[10px] md:tracking-[0.14em]"
      >
        <BackIcon className="size-2.5" />
        Back
      </Link>
    </nav>
  );
}
