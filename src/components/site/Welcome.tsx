"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type MouseEvent } from "react";
import { viewNames, welcome as copy } from "@/lib/content";
import { remember, swapTo, viewNow, welcoming, type Phase, type View } from "@/lib/view";
import type { Portrait } from "@/components/engineer/portrait";
import Logo from "./Logo";
import { GOLD, PLAIN, TAB, TabFace } from "./ViewTab";

/*
 * The welcome (Kay's idea, 24 December 2026): on a first visit, whichever page it is to, and never again
 * (the tab in the corner switches views from then on: ViewTab). Kay in particles stands on the seam
 * between his two sides, cyan pixels on the left and warm light on the right, behind a note framed as in
 * the logo, and looks toward the cursor. The note goes with the theme, and is the logo itself (Kay, 29
 * December 2026: it was always white, and "simple static and boring", but nothing too much): it comes up as
 * the framed K, the frame opens out into the note, cool on the left and warm on the right, the words come in,
 * and the red dot lands in its corner. Once, in under two seconds, and then it is still. With the pointer on a
 * choice, that side of the frame steps out a little. The buttons only change by a shade.
 *
 * The kreative experience: his particles leave him and become the K. On the landing it is the landing's
 * own K, in its place, so the welcome lifts and it carries on from there; on any other page they are let
 * go and the page is there behind them. The simple view: they drop into one straight line, straight to
 * the point. Meanwhile the pages change over underneath, with no reload (src/lib/view.ts).
 *
 * The words and the ground are in the page's own HTML and show from the first paint (data-welcome on
 * <html>, set by a line in the layout); the particles are fetched only when the welcome is up. The two
 * choices are links that work without the script. Reduced motion: Kay stands still, and the pages change.
 */

const GATHER = 1050;
const LINE = 700;
const LIFT = 650; // ms for the ground to lift (matches .welcome in globals.css)
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const say = (phase?: Phase) => {
  if (phase) document.documentElement.dataset.welcome = phase;
  else delete document.documentElement.dataset.welcome;
};

export default function Welcome() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const kay = useRef<Portrait | null>(null);
  const busy = useRef(false);

  const done = useCallback(() => {
    say();
    dialog.current?.close();
    kay.current?.destroy();
    kay.current = null;
    busy.current = false;
  }, []);

  useEffect(() => {
    let alive = true;
    const up = async () => {
      const d = dialog.current;
      if (!d) return;
      if (!d.open) d.showModal();
      note.current?.focus({ preventScroll: true }); // the words are read first, and no button is lit
      const { runPortrait, fitLayout, LARGE_SET, SMALL_SET } = await import("@/components/engineer/portrait");
      if (!alive || !d.open || !canvas.current || !slot.current || kay.current) return;
      const box = slot.current;
      kay.current = runPortrait({
        canvas: canvas.current,
        src: window.matchMedia("(max-width: 767px)").matches ? SMALL_SET : LARGE_SET,
        // he stands behind the note: a little lower than his place, his shoulders going down behind it
        layout: () => {
          const r = box.getBoundingClientRect();
          return fitLayout(r.left, r.top + r.height * 0.05, r.width, r.height);
        },
        box,
        touch: box,
        intro: true,
        seam: (W) => W / 2,
      });
    };
    if (welcoming()) up();
    return () => {
      alive = false;
      kay.current?.destroy();
      kay.current = null;
    };
  }, []);

  const pick = async (view: View, e?: MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    e?.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const change = view !== viewNow();
    remember(view);
    say("going");
    const pages = change ? swapTo(view, router.refresh) : null; // put in place under the welcome
    const home = window.location.pathname === "/";
    const figure = kay.current;
    if (view === "kreative") {
      const [{ sampleLogo }, { K_SCALE, markAt }] = await Promise.all([import("@/lib/shapes"), import("@/components/landing/mark")]);
      await figure?.gather((n, W, H) => {
        const { pts, part } = sampleLogo(n);
        const { cx, cy, R } = markAt(W, H);
        return { x: pts.filter((_, i) => i % 2 === 0).map((v) => cx + v * R * K_SCALE), y: pts.filter((_, i) => i % 2 === 1).map((v) => cy + v * R * K_SCALE), part, size: 1.5 };
      }, GATHER);
      await pages;
      say("leaving");
      if (!home) figure?.scatter(LIFT);
    } else {
      const line = figure?.gather((n, W, H) => {
        const x = new Float32Array(n).map(() => W * (0.12 + 0.76 * Math.random()));
        return { x, y: new Float32Array(n).fill(H * 0.42), size: 1.6 };
      }, LINE);
      await Promise.all([line, pages]);
      say("leaving");
    }
    await wait(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : LIFT);
    done();
  };

  const corner = "welcome-corner absolute";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="welcome-title"
      className="welcome fixed inset-0 m-0 h-svh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-cream backdrop:bg-transparent"
      onCancel={(e) => {
        e.preventDefault();
        pick("kreative"); // Escape goes in
      }}
    >
      <div aria-hidden className="welcome-ground absolute inset-0">
        <div className="blueprint absolute inset-y-0 left-0 w-1/2" />
        <div className="kreative grain absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-kre-bg" style={{ position: "absolute" }}>
          <span className="leak" style={{ left: "10%", top: "8%", width: "36vw", height: "36vw", background: "var(--warm)", ["--dur" as string]: "17s", opacity: 0.32 }} />
          <span className="leak" style={{ left: "44%", top: "50%", width: "28vw", height: "28vw", background: "var(--color-kre-gold)", ["--dur" as string]: "21s", ["--dx" as string]: "-10vw", opacity: 0.26 }} />
        </div>
        <span className="absolute inset-y-0 left-1/2 w-px bg-cream/15" />
      </div>
      <canvas ref={canvas} aria-hidden className="welcome-kay pointer-events-none absolute inset-0 size-full" />

      <div className="welcome-words absolute inset-0 flex flex-col items-center justify-center px-4 pb-[max(1.25rem,4svh)] pt-14">
        <div ref={slot} role="img" aria-label={copy.alt} className="max-h-[min(44svh,23.5rem)] min-h-0 w-full max-w-md flex-1" />
        <div ref={note} tabIndex={-1} className="welcome-note relative w-full max-w-[19.25rem] px-[18px] py-4 text-cream md:max-w-[26rem] md:px-6 md:py-5 [@media(max-height:700px)]:py-3.5" style={{ outline: "none" }}>
          <div aria-hidden className="welcome-plate">
            <span className={`${corner} left-0 top-0 border-l-2 border-t-2 border-eng-accent`} data-side="left" />
            <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2 border-eng-accent`} data-side="left" data-foot />
            <span className={`${corner} right-0 top-0 rounded-tr-lg border-r-2 border-t-2 border-kre-gold`} data-side="right" />
            <span className={`${corner} bottom-0 right-0 rounded-br-lg border-b-2 border-r-2 border-kre-gold`} data-side="right" data-foot />
            <span className="welcome-dot absolute right-2.5 top-2.5 size-[7px] rounded-full bg-rec" />
          </div>
          <Logo variant="logo" size={57} className="welcome-logo absolute" />
          <h2 id="welcome-title" className="welcome-line relative text-center text-[20px] font-semibold leading-tight tracking-[-0.01em] md:text-[23px]">
            {copy.title}
          </h2>
          <p className="welcome-line relative mt-2 text-[14px] leading-[1.55] text-cream/85 md:text-[14.5px]">
            {copy.body}
            {/* the c turns over into a k, once, as the words get to it */}
            <span className="whitespace-nowrap font-semibold text-cream">
              <span className="turn-k-letter">
                <span aria-hidden className="turn-k-c">
                  c
                </span>
                <span className="turn-k-k text-kre-gold">{copy.word[0]}</span>
              </span>
              {copy.word.slice(1)}
            </span>
            {copy.after}
          </p>
          <p className="welcome-line relative mt-2 text-[14px] leading-[1.55] text-cream/85 md:text-[14.5px] [@media(max-height:700px)]:mt-1.5">
            {copy.straight}
            <span className="hidden md:inline">click</span>
            <span className="md:hidden">tap</span> <b className="whitespace-nowrap font-semibold text-cream">{viewNames.simple}</b>
            {copy.else}
          </p>
          <div className="welcome-line relative mt-3.5 flex items-stretch gap-2.5">
            <a href="/view?to=simple" rel="nofollow" onClick={(e) => pick("simple", e)} data-pick="left" className={`${PLAIN} grid place-items-center px-3 py-2.5 text-[9.5px] leading-tight tracking-[0.06em] sm:px-4 sm:text-[10px] sm:tracking-[0.12em]`}>
              {viewNames.simple}
            </a>
            <a href="/view?to=kreative" rel="nofollow" onClick={(e) => pick("kreative", e)} data-pick="right" className={`${GOLD} flex-1 px-3 py-3 text-[15px] leading-none`}>
              The {viewNames.kreative.toLowerCase()}
            </a>
          </div>
        </div>
      </div>

      {/* the same tab, in its own place, so "above" is where they will find it from now on */}
      <a href="/view?to=simple" rel="nofollow" onClick={(e) => pick("simple", e)} data-lit className={`${TAB} welcome-tab absolute flex`}>
        <TabFace view="simple" />
      </a>
    </dialog>
  );
}
