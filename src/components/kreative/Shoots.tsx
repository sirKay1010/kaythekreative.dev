"use client";

import { useRef, type ReactNode } from "react";
import type { Shot } from "@/lib/content";
import { Framed, Picture } from "./pictures";

/*
 * What both work pages show their shoots with: a shoot as a little stack of its pictures, and on a phone the
 * bar along the top, with what is showing and a button that opens a wall of the stacks from the foot of the
 * screen. It was photography's; filmmaking has it too, in place of a row of pills to swipe through (Kay, 29
 * December 2026: he likes that set-up).
 */

export type Stack = { id: string; title: string; shots: Shot[]; cover?: Shot };

// a shoot's cover, the logo's frame on it when it is the one being looked at; the circled ones carry Kay's red circle
export function ShootCover({ cover, picked, lit, className }: { cover?: Shot; picked?: boolean; lit?: boolean; className: string }) {
  return (
    <span className={`relative block shrink-0 ${className}`}>
      <span className="absolute inset-0 block overflow-hidden rounded-[5px] bg-kre-raise">
        {cover && <Picture shot={{ ...cover, title: "", alt: "" }} sizes="120px" />}
        {picked && <span className="absolute bottom-1.5 left-1.5 size-3 rounded-full border-2 border-rec shadow-[0_0_4px_rgb(0_0_0/0.6)]" />}
      </span>
      {lit && <Framed />}
    </span>
  );
}

// a shoot in a list: a stack of its pictures, three at most, the cover in front and the next ones
// peeking out above it; they fan out a little when looked at
export function ShootStack({ of, picked, lit }: { of: Stack; picked?: boolean; lit: boolean }) {
  const back = of.shots.filter((s) => s.id !== of.cover?.id).slice(0, 2);
  return (
    <span className="roll-stack relative block aspect-[4/5]">
      {back
        .map((s, j) => (
          <span key={s.id} aria-hidden className="roll-back" data-d={j + 1}>
            <Picture shot={{ ...s, alt: "" }} sizes="120px" />
          </span>
        ))
        .reverse()}
      <span className="roll-front absolute inset-0">
        <ShootCover cover={of.cover} picked={picked} lit={lit} className="size-full" />
      </span>
    </span>
  );
}

type BarProps = {
  cover?: Shot;
  picked?: boolean;
  tag: string; // small, over the title
  title: string; // what is showing
  count: string; // at the top of the wall
  children: ReactNode; // the wall: anything pressed in it does what it does, and then the wall goes
};

export function ShootsBar({ cover, picked, tag, title, count, children }: BarProps) {
  const wall = useRef<HTMLDialogElement>(null);
  const shut = () => wall.current?.close();
  return (
    <>
      <div className="-mx-4 border-b border-kre-ink/10 px-4 pb-2 md:-mx-8 md:px-8 lg:hidden">
        <button type="button" onClick={() => wall.current?.showModal()} aria-haspopup="dialog" className="flex w-full items-center gap-3 text-left">
          <ShootCover cover={cover} picked={picked} className="h-10 w-8" />
          <span className="min-w-0 flex-1">
            <span className="type-label block text-[10px] text-kre-gold">{tag}</span>
            <span className="block truncate font-serif text-lg italic leading-tight">{title}</span>
          </span>
          <span className="type-label ml-auto flex shrink-0 items-center gap-2 rounded-full border border-kre-ink/20 px-3 py-1.5">
            Shoots
            <svg viewBox="0 0 10 10" aria-hidden className="size-2 fill-none stroke-current" strokeWidth="1.6">
              <path d="M1 3l4 4 4-4" />
            </svg>
          </span>
        </button>
      </div>
      <dialog
        ref={wall}
        aria-label="The shoots"
        onClick={(e) => e.target === e.currentTarget && shut()}
        className="shoots-wall kreative mb-0 mt-auto max-h-[86svh] w-full max-w-none rounded-t-2xl bg-kre-bg p-0 text-kre-ink backdrop:bg-black/60 lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-kre-ink/10 px-5 py-4">
          <p className="type-label text-kre-dim">{count}</p>
          <button type="button" onClick={shut} aria-label="Close" className="-mr-2 grid size-10 place-items-center">
            <svg viewBox="0 0 12 12" aria-hidden className="size-3 stroke-current" strokeWidth="1.6" strokeLinecap="round">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </div>
        <div onClick={(e) => (e.target as Element).closest("a, button") && shut()} className="max-h-[calc(86svh-4.5rem)] overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">{children}</div>
      </dialog>
    </>
  );
}
