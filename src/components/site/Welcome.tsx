"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import type { Greeting } from "@/lib/studio/types";
import { remember, swapTo, TRY_WELCOME, viewNow, welcoming, type Phase, type View } from "@/lib/view";
import type { Portrait } from "@/components/engineer/portrait";
import { elsewhere } from "./ViewTab";
import WelcomeScene, { standing } from "./WelcomeScene";

/*
 * The welcome (Kay's idea, 24 December 2026): on a first visit, whichever page it is to, and never again
 * (the menu on each side switches views from then on: SideMenu). Kay in particles stands on the seam
 * between his two sides, cyan pixels on the left and warm light on the right, behind a note framed as in
 * the logo, and looks toward the cursor. The note goes with the theme, and is the logo itself (Kay, 29
 * December 2026: it was always white, and "simple static and boring", but nothing too much): it comes up as
 * the framed K, the frame opens out into the note, cool on the left and warm on the right, the words come in,
 * and the red dot lands in its corner. Once, in under two seconds, and then it is still. With the pointer on a
 * choice, that side of the frame steps out a little. The buttons only change by a shade.
 *
 * It has two looks, and which one shows and all its words are Kay's to change in the studio, under Welcome
 * (30 December 2026). What it looks like is in WelcomeScene; this is what it does. The studio also plays it
 * full size over its own page, with the words being tried (tryWelcome): then nothing is remembered.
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

export default function Welcome({ words }: { words: Greeting }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const kay = useRef<Portrait | null>(null);
  const busy = useRef(false);
  const [trying, setTrying] = useState<Greeting | null>(null); // the studio, seeing it full size

  const done = useCallback(() => {
    say();
    dialog.current?.close();
    kay.current?.destroy();
    kay.current = null;
    busy.current = false;
    setTrying(null);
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
        layout: () => {
          const r = box.getBoundingClientRect();
          return fitLayout(...standing(r.left, r.top, r.width, r.height));
        },
        box,
        touch: box,
        intro: true,
        seam: (W) => W / 2,
      });
    };
    if (welcoming()) up();
    const onTry = (e: Event) => {
      if (welcoming()) return;
      flushSync(() => setTrying((e as CustomEvent<Greeting>).detail));
      say("first");
      up();
    };
    window.addEventListener(TRY_WELCOME, onTry);
    return () => {
      alive = false;
      window.removeEventListener(TRY_WELCOME, onTry);
      kay.current?.destroy();
      kay.current = null;
    };
  }, []);

  const pick = async (view: View, e?: MouseEvent) => {
    if (e && elsewhere(e)) return;
    e?.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const change = !trying && view !== viewNow();
    if (!trying) remember(view);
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

  return (
    <dialog
      ref={dialog}
      aria-labelledby="welcome-title"
      className="welcome fixed inset-0 m-0 h-svh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-cream [container-type:size] backdrop:bg-transparent"
      onCancel={(e) => {
        e.preventDefault();
        pick("kreative"); // Escape goes in
      }}
    >
      {/* with reduced motion Kay is drawn once, so again when the note unfolds and he gives way */}
      <WelcomeScene key={trying ? "trying" : "first"} words={trying ?? words} pick={pick} canvas={canvas} slot={slot} note={note} titleId="welcome-title" onFold={() => kay.current?.setActive(true)} />
    </dialog>
  );
}
