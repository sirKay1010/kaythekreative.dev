"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type MouseEvent } from "react";
import { kreativeHome, kreativePlace, viewBox, viewNames } from "@/lib/content";
import { changeTo, SHOWN, type View } from "@/lib/view";

/*
 * The way between the two views on the landing, which has no bar: a small tab in the top right corner, under
 * the name. It names the other view, and pressing it drops a small box out of it (Kay's pick, 24 December
 * 2026, over bringing the welcome back): a line on what that view is, and the way to it. The page then gives
 * way to its twin. On each side it is in the menu instead (SideMenu; Kay, 29 December 2026).
 *
 * The box is the browser's own popover, so a press elsewhere or Esc closes it, and both it and the link
 * in it work without the page's script. Each view's layout has its own, on every page, as it also says when
 * that view's pages are in (swapTo waits for it). Not in the studio, or on the old site.
 *
 * In the top left corner of My kreative place's pages, the only ones further in, is Back, and it stays: to
 * the place itself, or from an album in the simple view to all of them.
 */

const LINES = "M1 2.5h10M1 6h10M1 9.5h6"; // the simple view: a few lines of text
// the kreative experience: a few particles
const DOTS = [[2, 2.6, 1.1], [6.4, 1.6, 0.8], [10, 4, 1.2], [4.4, 5.8, 1.3], [8.2, 8, 0.9], [1.8, 9.4, 0.8], [5.6, 10.4, 1.1], [10.6, 10.2, 0.7]];

export const ViewIcon = ({ view, className }: { view: View; className: string }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={`shrink-0 ${className}`}>
    {view === "simple" ? <path d={LINES} fill="none" stroke="currentColor" strokeWidth="1.4" /> : DOTS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="currentColor" />)}
  </svg>
);

export const TabFace = ({ view }: { view: View }) => (
  <>
    <ViewIcon view={view} className="size-2.5" />
    {viewNames[view]}
  </>
);

export const BackIcon = ({ className }: { className: string }) => (
  <svg viewBox="0 0 12 12" aria-hidden className={`shrink-0 fill-none stroke-current ${className}`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 1.8 1.8 6 6 10.2M2 6h8.6" />
  </svg>
);

const FACE = "view-tab top-[57px] items-center gap-1.5 whitespace-nowrap font-mono text-[9px] uppercase leading-none tracking-[0.08em] md:text-[10px] md:tracking-[0.14em]";
export const TAB = `${FACE} right-2.5 md:right-6`;

// the two buttons, here and in the welcome: a shade deeper under the pointer, and nothing more (Kay's call)
export const PLAIN = "border border-cream/40 text-center font-mono uppercase text-cream transition-colors hover:bg-cream/10";
export const GOLD = "rounded-full bg-[#f2b562] text-center font-serif italic text-graphite transition-colors hover:bg-[#e3a34b]";

// a press meant for a new tab or window is the browser's own
export const elsewhere = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

export default function ViewTab({ view }: { view: View }) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname().replace(/^\/simple(?=\/|$)/, "") || "/"; // built as /simple/..., shown without it
  const other: View = view === "simple" ? "kreative" : "simple";
  const inside = path.split("/").length > 2; // photography or filmmaking

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(SHOWN, { detail: view }));
  }, [view]);

  if (inside) {
    const back = (e: MouseEvent) => {
      if (elsewhere(e) || view !== "simple" || !new URLSearchParams(window.location.search).has("set")) return;
      e.preventDefault();
      router.push(path);
    };
    return (
      <Link href={`${kreativeHome}#work`} onClick={back} aria-label={`Back to ${kreativePlace.toLowerCase()}`} data-cursor="" className={`${FACE} fixed left-2.5 z-[39] flex md:left-6`}>
        <BackIcon className="size-2.5" />
        Back
      </Link>
    );
  }
  if (path !== "/") return null;

  const go = (e: MouseEvent) => {
    if (elsewhere(e)) return;
    e.preventDefault();
    box.current?.hidePopover();
    changeTo(other, router.refresh);
  };
  return (
    <>
      {/* on a phone it sits a little higher, clear of the tilt button */}
      <button type="button" popoverTarget="view-box" data-loose data-cursor="" className={`${TAB} fixed z-[39] flex max-md:!top-[47px]`}>
        <TabFace view={other} />
      </button>
      <div ref={box} id="view-box" popover="auto" data-cursor="" className="view-box">
        <p className="text-[13.5px] leading-snug text-cream/85">{viewBox[other].note}</p>
        <a
          href={`/view?to=${other}`}
          rel="nofollow"
          onClick={go}
          className={`mt-3 block px-3 py-3 leading-none ${other === "simple" ? `${PLAIN} text-[10px] tracking-[0.1em]` : `${GOLD} text-[15px]`}`}
        >
          {viewBox[other].go}
        </a>
      </div>
    </>
  );
}
