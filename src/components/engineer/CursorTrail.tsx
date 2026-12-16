"use client";

import { isLight } from "@/lib/theme";
import { useEffect, useRef } from "react";

/*
 * Engineer side, mouse only: a faint trail of cyan pixels behind the cursor, the same square
 * pixels the landing's </> is made of. Where the cursor passes over a grid crossing, a small
 * cross flashes there, like a drawing tool snapping to the grid.
 * Runs only while something is on screen, and not at all on touch or with reduced motion.
 */

const GRID = 24; // the blueprint's fine grid, lines at 24n - 1 (see .blueprint)
const SNAP = 3.5; // px from a crossing that counts as passing over it
const MAX = 80;

type Bit = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number };

export default function CursorTrail() {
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

    const bits: Bit[] = [];
    const snaps: { x: number; y: number; life: number }[] = [];
    let lx = -1, ly = -1, raf = 0, running = false, last = 0;

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = isLight() ? "#0071a3" : "#6fd3ff";
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.life -= dt;
        if (b.life <= 0) {
          bits.splice(i, 1);
          continue;
        }
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.95;
        b.vy *= 0.95;
        const t = b.life / b.max;
        const s = b.size * (0.5 + 0.5 * t);
        ctx.globalAlpha = t * 0.6;
        // pixels sit on a half pixel grid, tidy like the landing's
        ctx.fillRect(Math.round(b.x * 2) / 2 - s / 2, Math.round(b.y * 2) / 2 - s / 2, s, s);
      }
      ctx.strokeStyle = isLight() ? "#0071a3" : "#6fd3ff";
      ctx.lineWidth = 1;
      for (let i = snaps.length - 1; i >= 0; i--) {
        const c = snaps[i];
        c.life -= dt;
        if (c.life <= 0) {
          snaps.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = (c.life / 700) * 0.7;
        ctx.beginPath();
        ctx.moveTo(c.x - 4, c.y + 0.5);
        ctx.lineTo(c.x + 5, c.y + 0.5);
        ctx.moveTo(c.x + 0.5, c.y - 4);
        ctx.lineTo(c.x + 0.5, c.y + 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (bits.length || snaps.length) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const x = e.clientX, y = e.clientY;
      if (lx < 0) {
        lx = x;
        ly = y;
        return;
      }
      const dx = x - lx, dy = y - ly;
      const d = Math.hypot(dx, dy);
      if (d < 5) return;
      const n = Math.min(3, 1 + Math.floor(d / 14));
      for (let i = 0; i < n && bits.length < MAX; i++) {
        const t = (i + Math.random()) / n;
        const max = 450 + Math.random() * 450;
        bits.push({
          x: lx + dx * t + (Math.random() - 0.5) * 5,
          y: ly + dy * t + (Math.random() - 0.5) * 5,
          vx: (Math.random() - 0.5) * 0.35 - dx * 0.008,
          vy: (Math.random() - 0.5) * 0.35 - dy * 0.008,
          life: max,
          max,
          size: 1 + Math.random() * 1.5,
        });
      }
      lx = x;
      ly = y;
      // passing over a crossing of the fine grid: a little snap mark there
      const gx = Math.round((x + 1) / GRID) * GRID - 1;
      const gy = Math.round((y + 1) / GRID) * GRID - 1;
      if (Math.abs(gx - x) < SNAP && Math.abs(gy - y) < SNAP && !snaps.some((c) => c.x === gx && c.y === gy)) {
        snaps.push({ x: gx, y: gy, life: 700 });
      }
      if (!running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-30 size-full" />;
}
