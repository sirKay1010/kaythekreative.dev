"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import type { Side } from "@/lib/content";

/*
 * A link to the other side that turns the page over instead of just going there: it asks the
 * turn (TurnOver.tsx, in the root layout) to run, from where it was clicked. A click with a
 * modifier key (a new tab, say) is left to the browser, and if the turn isn't there for any
 * reason the link simply goes to the page.
 */

export const TURN_EVENT = "kay:turn";
export type TurnDetail = { to: Side; x: number; y: number };

type Props = { to: Side; className?: string; children: ReactNode; onTurn?: () => void };

export default function TurnLink({ to, className, children, onTurn }: Props) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!("turnReady" in document.documentElement.dataset)) return;
    e.preventDefault();
    onTurn?.();
    // from the pointer, or from the middle of the link when it was pressed with a key
    const r = e.currentTarget.getBoundingClientRect();
    const key = e.detail === 0;
    const detail: TurnDetail = { to, x: key ? r.left + r.width / 2 : e.clientX, y: key ? r.top + r.height / 2 : e.clientY };
    window.dispatchEvent(new CustomEvent(TURN_EVENT, { detail }));
  };
  return (
    <Link href={`/${to}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
