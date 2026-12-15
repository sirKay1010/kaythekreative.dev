"use client";

import ScrambleText from "@/components/ScrambleText";
import Logo from "@/components/site/Logo";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import { landingStill, person, type Side } from "@/lib/content";

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A soft round sprite for warm "bokeh" particles. Drawn once, stamped thousands of times. */
export function glowSprite(color: string, size = 16) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Sizes a canvas to its CSS box at device pixel ratio (capped at 2 for mobile data and battery). */
export function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { W, H };
}

/*
 * Holding still: a visitor can stop the motion that runs by itself (the mark turning on its own,
 * its sway, the light leaks, the grain), and it stays stopped on their next visit. Where storage
 * is blocked it holds for this visit.
 */
const STILL_KEY = "kay:still";
const STILL_EVENT = "kay:still";
let still: boolean | null = null;
export const getStill = () => {
  if (still === null) {
    try {
      still = localStorage.getItem(STILL_KEY) === "1";
    } catch {
      still = false;
    }
  }
  return still;
};
export const setStill = (on: boolean) => {
  still = on;
  try {
    if (on) localStorage.setItem(STILL_KEY, "1");
    else localStorage.removeItem(STILL_KEY);
  } catch {
    // storage blocked: it holds for this visit
  }
  window.dispatchEvent(new Event(STILL_EVENT));
};
export const subscribeStill = (cb: () => void) => {
  window.addEventListener(STILL_EVENT, cb);
  return () => window.removeEventListener(STILL_EVENT, cb);
};

/** What the headline's word is showing: a side's name, or "..." while the K, the hinge, shows. */
export type Word = Side | "k";

export function KayThe({ word, hidden }: { word: Word; hidden?: boolean }) {
  const serif = word === "kreative"; // the "..." sits in the mono line, like ENGINEER; kreative is the wordmark
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-[15svh] px-4 text-center text-cream transition-opacity duration-500 md:bottom-[8vh]"
      style={{ opacity: hidden ? 0 : 1 }}
    >
      {/* "Kay the" is part of the name, so it sits in full cream and reads before the word. */}
      <h1>
        {/* the headline changes with the turn, so screen readers and search get both names */}
        <span className="sr-only">Kay the Engineer, Kay the kreative</span>
        <span aria-hidden className="block font-mono text-[clamp(15px,1.55vw,22px)] font-medium uppercase leading-none tracking-[0.32em]">
          Kay the
        </span>
        {/* The word's line is always ENGINEER's height, so KAY THE never moves. kreative, Kay's wordmark in
            Condiment from the kit's outlines, sits inside it, centred, and writes itself in left to right. */}
        <span aria-hidden className="relative mt-3 block h-[clamp(36px,6vw,92px)]">
          {serif ? (
            <span className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <Logo variant="word-kreative" className="write-in h-[clamp(44px,7.2vw,110px)]" />
            </span>
          ) : (
            <span className="block font-mono text-[clamp(36px,6vw,92px)] font-medium uppercase leading-none tracking-[-0.06em]">
              <ScrambleText text={word === "engineer" ? "Engineer" : "..."} charset="code" duration={620} />
            </span>
          )}
        </span>
      </h1>
    </div>
  );
}

export function Chrome({ hint, still }: { hint: { desktop: string; mobile: string }; still: boolean }) {
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4 md:p-6">
        {/* Both names, one per side. CV and email live inside each side, not on the landing. */}
        <p className="type-label text-cream">{person.name}</p>
        <Logo variant="name-kreative" alt="kay.the.kreative" className="h-[28px] md:h-[34px]" />
      </header>
      {/* The hint, and the pause beside it, like the transport on a player. With reduced motion
          nothing moves by itself, so there is nothing to pause. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[7svh] flex items-center justify-center font-mono text-[10px] tracking-[0.25em] text-cream/60 md:bottom-4">
        <p>
          <span className="hidden md:inline">{hint.desktop}</span>
          <span className="md:hidden">{hint.mobile}</span>
        </p>
        <span aria-hidden className="ml-3 motion-reduce:hidden max-md:hidden">
          ·
        </span>
        <button
          type="button"
          onClick={() => setStill(!still)}
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto -my-2 ml-1 inline-flex max-md:ml-0.5 items-center gap-2 px-2 py-2 uppercase transition-colors hover:text-cream focus-visible:text-cream motion-reduce:hidden"
        >
          <svg viewBox="0 0 8 8" aria-hidden className="size-2 shrink-0 fill-current">
            {still ? <path d="M1.5 0.5L7.5 4L1.5 7.5Z" /> : <path d="M1 0.5h2v7H1zM5 0.5h2v7H5z" />}
          </svg>
          <span className="max-md:sr-only">{still ? landingStill.play : landingStill.pause}</span>
          <span className="sr-only">{landingStill.said}</span>
        </button>
        {/* light or dark, beside the pause */}
        <span onPointerDown={(e) => e.stopPropagation()} className="pointer-events-auto -my-2 ml-1">
          <ThemeSwitch className="size-7 transition-colors hover:text-cream" />
        </span>
      </div>
    </>
  );
}
