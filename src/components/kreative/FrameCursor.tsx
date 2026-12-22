"use client";

import { useEffect, useRef } from "react";
import { isLight } from "@/lib/theme";

/*
 * Photo and film, mouse only: the cursor's own mark, from Kay's logo. The engineering side's twin is
 * CursorTrail (cyan pixels, snapping to the grid).
 *
 * A solid rec red dot follows the cursor, blinking like the viewfinder's REC light (.vf-rec). Left to
 * rest, the logo's frame lands on the cursor, the way a camera finds focus: the two left corners square
 * and cyan, the two right ones round and gold, and the dot hops up into its place under the top-right
 * corner, as in the logo. It lets go when the cursor moves, the page scrolls, or after a moment.
 *
 * The frame stays off text fields and off pieces with focus of their own (data-own-focus: the viewfinder
 * hero, the story); the dot goes everywhere. Not at all on touch or with reduced motion.
 *
 * Over a piece that says what it does (data-cursor="Play", "Scroll or drag"), the word writes itself in
 * beside the dot, in the camera's lettering, as a viewfinder's readout sits beside its REC light; the
 * frame doesn't land there. data-cursor="" inside such a piece says nothing.
 */

const REST_MS = 320; // still this long, and the frame lands
const LAND_MS = 420;
const HOLD_MS = 2200;
const LEAVE_MS = 240;
const HALF = 18; // the frame's half size, px
const ARM = 9; // each corner's arm
const ROUND = 4; // the right corners' radius, as in the logo
const SPREAD = 22; // how far out the corners start
const TRAIL = { x: 13, y: 15 }; // where the dot follows, just past the arrow's tip
// the logo's dot, from the kit's small cut (the cut for frames this size): its centre 0.745 of the
// frame's half size right of the centre and 0.725 up, its radius 0.108 of it. Following, the dot is
// bigger (DOT px) so it can be seen; seated, it shrinks to the logo's own size
const SEAT = { x: 0.745, y: 0.725 };
const DOT = 7;
const DOT_SEATED = HALF * 0.108 * 2;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const COLOURS = {
  dark: { left: "rgb(111 211 255 / 0.8)", right: "#f2b562" },
  light: { left: "rgb(0 113 163 / 0.85)", right: "#c98c25" },
};

type Frame = { x: number; y: number; born: number; leftAt: number; dark: boolean };

export default function FrameCursor() {
  const ref = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const dot = dotRef.current;
    const tag = tagRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !dot || !tag || !ctx) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let W = 0, H = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // the canvas's own size: the window's less any scrollbar, or the drawing is squeezed into it
      // and drifts off the pointer toward the right
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let frame: Frame | null = null;
    let px = -1, py = -1; // the pointer
    let dx = 0, dy = 0, ds = 1; // the dot: where, and how big
    let raf = 0, running = false, last = 0, rest = 0, drawn = false;
    let dark = true, blocked = false;
    let label = "";

    // what the piece under the pointer does, beside the dot
    const say = (el: Element | null) => {
      const text = el?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      if (text === label) return;
      label = text;
      if (text) {
        tag.textContent = text;
        letGo();
      }
      tag.toggleAttribute("data-on", !!text);
    };
    // a click or the wheel can change what is under a pointer that hasn't moved (a print opens over the ring)
    let again = 0;
    const look = () => {
      window.clearTimeout(again);
      const at = () => px >= 0 && say(document.elementFromPoint(px, py));
      requestAnimationFrame(() => requestAnimationFrame(at));
      again = window.setTimeout(at, 380);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const letGo = () => {
      window.clearTimeout(rest);
      if (frame && !frame.leftAt) {
        frame.leftAt = performance.now();
        start();
      }
    };

    const corners = (f: Frame, h: number, alpha: number) => {
      const c = f.dark ? COLOURS.dark : COLOURS.light;
      const { x, y } = f;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.75;
      // the left corners: square, cyan
      ctx.strokeStyle = c.left;
      ctx.lineCap = "square";
      ctx.lineJoin = "miter";
      ctx.beginPath();
      ctx.moveTo(x - h, y - h + ARM);
      ctx.lineTo(x - h, y - h);
      ctx.lineTo(x - h + ARM, y - h);
      ctx.moveTo(x - h, y + h - ARM);
      ctx.lineTo(x - h, y + h);
      ctx.lineTo(x - h + ARM, y + h);
      ctx.stroke();
      // the right corners: round, gold
      ctx.strokeStyle = c.right;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x + h - ARM, y - h);
      ctx.lineTo(x + h - ROUND, y - h);
      ctx.quadraticCurveTo(x + h, y - h, x + h, y - h + ROUND);
      ctx.lineTo(x + h, y - h + ARM);
      ctx.moveTo(x + h - ARM, y + h);
      ctx.lineTo(x + h - ROUND, y + h);
      ctx.quadraticCurveTo(x + h, y + h, x + h, y + h - ROUND);
      ctx.lineTo(x + h, y + h - ARM);
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;

      // the frame
      let h = 0;
      if (drawn) ctx.clearRect(0, 0, W, H);
      drawn = false;
      if (frame) {
        const age = now - frame.born;
        if (!frame.leftAt && age > LAND_MS + HOLD_MS) frame.leftAt = now;
        if (frame.leftAt) {
          const q = Math.min(1, (now - frame.leftAt) / LEAVE_MS);
          if (q >= 1) frame = null;
          else {
            h = HALF + SPREAD * 0.6 * ease(q);
            corners(frame, h, 1 - q);
            drawn = true;
          }
        } else {
          const p = ease(Math.min(1, age / LAND_MS));
          h = HALF + SPREAD * (1 - p);
          corners(frame, h, p);
          drawn = true;
        }
      }

      // the dot: just behind the cursor, or seated in the frame's top-right corner while it holds
      const seated = frame && !frame.leftAt;
      const tx = seated ? frame!.x + HALF * SEAT.x : px + TRAIL.x;
      const ty = seated ? frame!.y - HALF * SEAT.y : py + TRAIL.y;
      const ts = seated ? DOT_SEATED / DOT : 1;
      const k = 1 - Math.pow(seated ? 0.8 : 0.62, dt / 16.7);
      dx += (tx - dx) * k;
      dy += (ty - dy) * k;
      ds += (ts - ds) * k;
      dot.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${ds})`;
      const still = Math.abs(tx - dx) < 0.1 && Math.abs(ty - dy) < 0.1 && Math.abs(ts - ds) < 0.01;

      if (frame || drawn || !still) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const land = () => {
      if (blocked || label || px < 0) return;
      frame = { x: px, y: py, born: performance.now(), leftAt: 0, dark };
      start();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target instanceof Element ? e.target : null;
      dark = !isLight() || !!el?.closest(".stay-dark");
      blocked = !!el?.closest("input, textarea, select, [contenteditable], [data-own-focus]");
      say(el);
      if (px < 0) {
        // first sight: the dot starts where the cursor is, rather than flying in
        dx = e.clientX + TRAIL.x;
        dy = e.clientY + TRAIL.y;
        dot.style.opacity = "1";
      }
      const moved = Math.hypot(e.clientX - px, e.clientY - py);
      px = e.clientX;
      py = e.clientY;
      if (moved < 2) return;
      letGo();
      rest = window.setTimeout(land, REST_MS);
      start();
    };
    const onLeave = () => {
      letGo();
      say(null);
      px = py = -1;
      dot.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", letGo, { passive: true });
    window.addEventListener("keydown", letGo);
    window.addEventListener("click", look, true);
    window.addEventListener("wheel", look, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(rest);
      window.clearTimeout(again);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", letGo);
      window.removeEventListener("keydown", letGo);
      window.removeEventListener("click", look, true);
      window.removeEventListener("wheel", look);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
    };
  }, []);

  return (
    <>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30 size-full" />
      {/* the dot: the outer piece follows and fades, the inner one blinks like the viewfinder's REC light */}
      <span ref={dotRef} aria-hidden style={{ opacity: 0 }} className="pointer-events-none fixed left-0 top-0 z-30 origin-top-left transition-opacity duration-300">
        <span className="vf-rec -ml-[3.5px] -mt-[3.5px] block size-[7px] rounded-full bg-rec" />
        <span ref={tagRef} className="cursor-tag absolute left-[7px] top-0 -translate-y-1/2 whitespace-nowrap rounded-full bg-kre-bg/80 px-2 py-[3px] font-mono text-[10px] uppercase leading-none tracking-[0.18em] text-kre-ink backdrop-blur-sm" />
      </span>
    </>
  );
}
