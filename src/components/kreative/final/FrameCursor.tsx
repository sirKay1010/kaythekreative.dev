"use client";

import { useEffect, useRef } from "react";
import { isLight, tones } from "@/lib/theme";

/*
 * Photo and film, mouse only: the cursor's own light, from Kay's logo. The engineering side's twin is
 * CursorTrail (cyan pixels, snapping to the grid).
 *
 * Moving, the cursor leaves a little warm bokeh behind it: light going out of focus, each mote growing
 * softer as it fades. Left to rest, the logo's frame lands on it, the way a camera finds focus: the two
 * left corners square and cyan, the two right ones round and gold, and the rec red dot under the top-right
 * corner, blinking while it holds. It lets go when the cursor moves, the page scrolls, or after a moment.
 *
 * The frame stays off text fields and off pieces with focus of their own (data-own-focus: the viewfinder
 * hero, the story); the bokeh goes everywhere. Runs only while something shows, and not at all on touch
 * or with reduced motion.
 */

const MAX = 60; // motes at once
const REST_MS = 320; // still this long, and the frame lands
const LAND_MS = 420;
const HOLD_MS = 2200;
const LEAVE_MS = 240;
const HALF = 18; // the frame's half size, px
const ARM = 9; // each corner's arm
const ROUND = 4; // the right corners' radius, as in the logo
const SPREAD = 22; // how far out the corners start

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const COLOURS = {
  dark: { left: "rgb(111 211 255 / 0.8)", right: "#f2b562", rec: "#ff5e3e", motes: tones.kre.dark.slice(0, 2), alpha: 0.5 },
  light: { left: "rgb(0 113 163 / 0.85)", right: "#995c09", rec: "#ff5e3e", motes: tones.kre.light.slice(1, 3), alpha: 0.32 },
};

// a soft disc of light in a tone, drawn once and stamped
function mote(colour: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, colour);
  grad.addColorStop(0.45, colour);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.globalAlpha = 0.9;
  g.fillRect(0, 0, 32, 32);
  return c;
}

type Mote = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; tone: number };
type Frame = { x: number; y: number; born: number; leftAt: number; dark: boolean };

export default function FrameCursor() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let W = 0, H = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const sprites = { dark: COLOURS.dark.motes.map(mote), light: COLOURS.light.motes.map(mote) };
    const motes: (Mote & { dark: boolean })[] = [];
    let frame: Frame | null = null;
    let lx = -1, ly = -1, raf = 0, running = false, last = 0, rest = 0;
    let dark = true, blocked = false;

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const letGo = () => {
      window.clearTimeout(rest);
      if (frame && !frame.leftAt) frame.leftAt = performance.now();
    };

    const corners = (f: Frame, h: number, alpha: number, now: number) => {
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
      // the rec red dot under the top-right corner, blinking like a camera's REC light while it holds
      const on = (now - f.born) % 1000 < 640;
      ctx.globalAlpha = alpha * (on ? 1 : 0.3);
      ctx.fillStyle = c.rec;
      ctx.beginPath();
      ctx.arc(x + h * 0.62, y - h * 0.62, 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      ctx.clearRect(0, 0, W, H);

      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.life -= dt;
        if (m.life <= 0) {
          motes.splice(i, 1);
          continue;
        }
        m.x += m.vx;
        m.y += m.vy;
        m.vx *= 0.96;
        m.vy *= 0.96;
        const t = m.life / m.max;
        const s = m.r * 2 * (1 + (1 - t) * 1.3); // softer and wider as it fades: out of focus
        const c = m.dark ? COLOURS.dark : COLOURS.light;
        ctx.globalCompositeOperation = m.dark ? "lighter" : "source-over";
        ctx.globalAlpha = t * c.alpha;
        ctx.drawImage((m.dark ? sprites.dark : sprites.light)[m.tone], m.x - s / 2, m.y - s / 2, s, s);
      }
      ctx.globalCompositeOperation = "source-over";

      if (frame) {
        const age = now - frame.born;
        if (!frame.leftAt && age > LAND_MS + HOLD_MS) frame.leftAt = now;
        if (frame.leftAt) {
          const q = Math.min(1, (now - frame.leftAt) / LEAVE_MS);
          if (q >= 1) frame = null;
          else corners(frame, HALF + SPREAD * 0.6 * ease(q), 1 - q, now);
        } else {
          const p = ease(Math.min(1, age / LAND_MS));
          corners(frame, HALF + SPREAD * (1 - p), p, now);
        }
      }
      ctx.globalAlpha = 1;

      if (motes.length || frame) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const land = () => {
      if (blocked || lx < 0) return;
      frame = { x: lx, y: ly, born: performance.now(), leftAt: 0, dark };
      start();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target instanceof Element ? e.target : null;
      dark = !isLight() || !!el?.closest(".stay-dark");
      blocked = !!el?.closest("input, textarea, select, [contenteditable], [data-own-focus]");
      const x = e.clientX, y = e.clientY;
      if (lx < 0) {
        lx = x;
        ly = y;
        return;
      }
      const dx = x - lx, dy = y - ly;
      const d = Math.hypot(dx, dy);
      if (d < 4) return;
      letGo();
      rest = window.setTimeout(land, REST_MS);
      const n = Math.min(3, 1 + Math.floor(d / 16));
      for (let i = 0; i < n && motes.length < MAX; i++) {
        const t = (i + Math.random()) / n;
        const max = 600 + Math.random() * 500;
        motes.push({
          x: lx + dx * t + (Math.random() - 0.5) * 4,
          y: ly + dy * t + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 0.25 - dx * 0.006,
          vy: (Math.random() - 0.5) * 0.25 - dy * 0.006 - 0.12, // light drifts up a little
          life: max,
          max,
          r: 2.5 + Math.random() * 2.5,
          tone: Math.random() < 0.7 ? 1 : 0,
          dark,
        });
      }
      lx = x;
      ly = y;
      start();
    };
    const onLeave = () => {
      letGo();
      lx = -1;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", letGo, { passive: true });
    window.addEventListener("keydown", letGo);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(rest);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", letGo);
      window.removeEventListener("keydown", letGo);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30 size-full" />;
}
