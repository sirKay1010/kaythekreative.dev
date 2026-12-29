"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { sideMenu, sideNames, viewBox, viewNames, type Side } from "@/lib/content";
import { changeTo, type View } from "@/lib/view";
import { ThemeIcon, useTheme } from "./ThemeSwitch";
import TurnLink from "./TurnLink";
import { BackIcon, elsewhere, ViewIcon } from "./ViewTab";

/*
 * The menu at the top right of each side's bar, in both views (Kay, 29 December 2026: these were a tab, a pill,
 * another tab and an icon, each in its own corner): step out, turn it over, the other view, and the theme.
 *
 * The button is two lines in the logo's frame, square and cyan at the left, round and gold at the right.
 * Pressed, the lines cross and the frame opens, and the four come down one after another: each a plate hung
 * from the one above on two cords, the first from the bar, swinging down and settling as a sign does. Closed,
 * they fold back up from the foot. The motion is all in globals.css (.side-menu).
 *
 * It is the browser's own popover, so Esc closes it, and its links work without the page's script. A press on
 * the page only closes it, and reaches nothing under it (.side-menu::before). The theme leaves it open, to be seen changing. Browsers too old for popovers (iOS 16) get
 * the same plates by data-open.
 */

const CORNERS = [
  "left-0 top-0 border-l-2 border-t-2 border-eng-accent",
  "bottom-0 left-0 border-b-2 border-l-2 border-eng-accent",
  "right-0 top-0 rounded-tr-lg border-r-2 border-t-2 border-kre-gold",
  "bottom-0 right-0 rounded-br-lg border-b-2 border-r-2 border-kre-gold",
];

export default function SideMenu({ side, view, className = "" }: { side: Side; view: View; className?: string }) {
  const router = useRouter();
  const box = useRef<HTMLUListElement>(null);
  const { light, flip } = useTheme();
  const eng = side === "engineer";
  const over: Side = eng ? "kreative" : "engineer";
  const other: View = view === "simple" ? "kreative" : "simple";
  const popovers = () => "popover" in HTMLElement.prototype;

  const swap = (e: MouseEvent) => {
    if (elsewhere(e)) return;
    e.preventDefault();
    changeTo(other, router.refresh);
  };
  // a link picked, or the page beside it: it folds up. The theme is neither, so it stays
  const pressed = (e: MouseEvent) => {
    if (e.target !== e.currentTarget && !(e.target as Element).closest("a")) return;
    if (popovers()) box.current?.hidePopover();
    else box.current?.removeAttribute("data-open");
  };

  const plate = "menu-plate group/plate";
  const face = (icon: ReactNode, name: string, note: ReactNode) => (
    <>
      {CORNERS.map((c) => (
        <span key={c} aria-hidden className={`menu-corner absolute -m-px size-2.5 ${c}`} />
      ))}
      <span className="menu-icon grid size-5 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0">
        <span className={`block leading-tight ${eng ? "font-mono text-[12px] uppercase tracking-[0.1em]" : "font-serif text-[18px] italic"}`}>{name}</span>
        <span className={`mt-1 block text-[12px] leading-snug ${eng ? "text-eng-dim" : "text-kre-dim"}`}>{note}</span>
      </span>
    </>
  );
  const items = [
    <Link key="out" href="/" className={plate}>
      {face(<BackIcon className="size-3.5" />, sideMenu.out.label, sideMenu.out.note)}
    </Link>,
    <TurnLink key="turn" to={over} className={plate}>
      {face(
        <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-current transition-transform duration-500 group-hover/plate:rotate-180" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.2 8A5.2 5.2 0 1 1 11 3.7M11.6.9v3.3H8.3" />
        </svg>,
        sideMenu.turn,
        sideNames[over].label,
      )}
    </TurnLink>,
    <a key="view" href={`/view?to=${other}`} rel="nofollow" onClick={swap} className={plate}>
      {face(<ViewIcon view={other} className="size-3.5" />, viewNames[other], viewBox[other].note)}
    </a>,
    <button key="theme" type="button" onClick={flip} aria-pressed={light} aria-label="Light mode" className={`${plate} w-full cursor-pointer text-left`}>
      {face(
        <ThemeIcon light={light} className="size-4" />,
        sideMenu.theme.label,
        <>
          <span className={light ? "" : "font-semibold text-cream"}>{sideMenu.theme.dark}</span>
          <span aria-hidden> / </span>
          <span className={light ? "font-semibold text-cream" : ""}>{sideMenu.theme.light}</span>
        </>,
      )}
    </button>,
  ];

  return (
    <div data-cursor="" className="relative">
      <button
        type="button"
        popoverTarget="side-menu"
        onClick={() => !popovers() && box.current?.toggleAttribute("data-open")}
        aria-label={sideMenu.name}
        className="menu-button -mr-1.5 grid size-11 cursor-pointer place-items-center"
      >
        <svg viewBox="0 0 32 32" aria-hidden className="size-8 overflow-visible fill-none" strokeWidth="2.25">
          <g className="menu-l stroke-eng-accent">
            <path d="M2 9.5V2h7.5" style={{ "--x": -1, "--y": -1 } as CSSProperties} />
            <path d="M2 22.5V30h7.5" style={{ "--x": -1, "--y": 1 } as CSSProperties} />
          </g>
          <g className="menu-r stroke-kre-gold">
            <path d="M22.5 2H26a4 4 0 0 1 4 4v3.5" style={{ "--x": 1, "--y": -1 } as CSSProperties} />
            <path d="M22.5 30H26a4 4 0 0 0 4-4v-3.5" style={{ "--x": 1, "--y": 1 } as CSSProperties} />
          </g>
          <path className="menu-line stroke-cream" d="M9 12.5h14" />
          <path className="menu-line stroke-cream" d="M9 19.5h14" pathLength={1} />
        </svg>
      </button>
      <ul ref={box} id="side-menu" popover="auto" data-side={side} onClick={pressed} className={`side-menu ${className}`}>
        {items.map((it, i) => (
          <li key={it.key} style={{ "--i": i, "--up": items.length - 1 - i } as CSSProperties}>
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}
