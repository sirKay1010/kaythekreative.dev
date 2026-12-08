"use client";

import { useEffect } from "react";
import { shapePaths } from "@/lib/shapes";

/*
 * Animates the browser tab icon: the landing K on its split tile (see src/app/icon.svg).
 * The seam between cyan and gold drifts side to side, and every few seconds the K turns over.
 *
 * Redrawn on a 64px canvas about 15 times a second and swapped into the icon link.
 * Only runs while the tab is visible. Browsers freeze background tabs anyway, so a hidden tab
 * gets the static SVG back. Skipped for reduced motion and on touch devices, where tab icons
 * are rarely on screen and battery matters more.
 */

const S = 64;
const FRAME_MS = 66;
const DRIFT_MS = 5200; // one full seam sweep
const CYCLE_MS = 6000; // hold, then turn
const TURN_MS = 800;
const ENG = "#6fd3ff";
const KRE = "#f2b562";

const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export default function AnimatedFavicon() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = S;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const k = shapePaths.k.map((d) => new Path2D(d));

    const drawK = (color: string, x0: number, x1: number, sx: number) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, 0, x1 - x0, S);
      ctx.clip();
      ctx.translate(32, 32);
      ctx.scale(sx, 1);
      ctx.translate(-32, -32);
      // same placement as icon.svg: translate(7.8 8) scale(2)
      ctx.translate(7.8, 8);
      ctx.scale(2, 2);
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = color;
      for (const p of k) ctx.stroke(p);
      ctx.restore();
    };

    const draw = (t: number) => {
      const seam = 32 + Math.sin((t / DRIFT_MS) * Math.PI * 2) * 10;
      const c = t % CYCLE_MS;
      const turn = c < CYCLE_MS - TURN_MS ? 0 : (c - (CYCLE_MS - TURN_MS)) / TURN_MS;
      // a half turn: narrows to its edge on the seam, then opens back up
      const sx = Math.max(0.06, Math.abs(Math.cos(Math.PI * ease(turn))));

      ctx.clearRect(0, 0, S, S);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, S, S, 14);
      ctx.clip();
      ctx.fillStyle = "#0b0d0f";
      ctx.fillRect(0, 0, seam, S);
      ctx.fillStyle = "#170c08";
      ctx.fillRect(seam, 0, S - seam, S);
      drawK(ENG, 0, seam, sx);
      drawK(KRE, seam, S, sx);
      ctx.restore();
    };

    // Next renders the icon <link>; remember each one's original so the static icon can come back.
    const links = () => Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
    const apply = (url: string) => {
      for (const l of links()) {
        if (l.dataset.kHref === undefined) {
          l.dataset.kHref = l.getAttribute("href") ?? "";
          l.dataset.kType = l.getAttribute("type") ?? "";
        }
        l.type = "image/png";
        l.href = url;
      }
    };
    const restore = () => {
      for (const l of links()) {
        if (l.dataset.kHref === undefined) continue;
        l.setAttribute("href", l.dataset.kHref);
        if (l.dataset.kType) l.setAttribute("type", l.dataset.kType);
        else l.removeAttribute("type");
        delete l.dataset.kHref;
        delete l.dataset.kType;
      }
    };

    let raf = 0;
    let last = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now - t0);
      apply(canvas.toDataURL("image/png"));
    };
    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        restore();
      } else start();
    };

    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) start();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      restore();
    };
  }, []);

  return null;
}
