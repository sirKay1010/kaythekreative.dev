"use client";

import { useEffect, useRef } from "react";
import { samplePaths, shapePaths, shapeStroke } from "@/lib/shapes";
import type { Side } from "@/lib/content";

/*
 * The K at the top left of each side's nav, in particles: cyan pixels on the engineer side,
 * warm points of light on the kreative side. Like the big marks, it sways a little and its
 * particles breathe. Pointing at the link loosens them for a moment, and they settle back. It
 * only draws while the tab is showing; with reduced motion it is drawn once and holds still.
 */

const COLORS: Record<Side, string[]> = {
  engineer: ["#eaf7ff", "#9fdcff", "#4b7a93"],
  kreative: ["#fff1df", "#f2b562", "#c2603a"],
};
const N = 240;
const LOOSEN_MS = 750;

export default function ParticleK({ side, className = "" }: { side: Side; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const eng = side === "engineer";
    const colors = COLORS[side];

    const pts = samplePaths(shapePaths.k, N, { stroke: shapeStroke.k ?? 3.4, res: 120 });
    const z = new Float32Array(N);
    const seed = new Float32Array(N);
    const sw = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      z[i] = (Math.random() - 0.5) * 0.3;
      seed[i] = Math.random() * 1000;
      sw[i * 2] = Math.random() - 0.5;
      sw[i * 2 + 1] = Math.random() - 0.5;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // pointing at the link loosens the particles for a moment
    let loosenT0 = -1e9;
    const link = canvas.closest("a");
    const loosen = () => {
      loosenT0 = performance.now();
    };
    link?.addEventListener("pointerenter", loosen);

    const buckets: number[][] = [[], [], []];
    const sx = new Float32Array(N);
    const sy = new Float32Array(N);
    let raf = 0;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const R = Math.min(W, H) * 0.44;
      const rot = reduced ? 0 : Math.sin(now / 2600) * 0.4;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      const q = Math.min(1, Math.max(0, (now - loosenT0) / LOOSEN_MS));
      const loose = reduced ? 0 : Math.sin(Math.PI * q) * 0.28;
      for (const b of buckets) b.length = 0;
      for (let i = 0; i < N; i++) {
        let x = pts[i * 2] + sw[i * 2] * loose;
        let y = pts[i * 2 + 1] + sw[i * 2 + 1] * loose;
        if (!reduced) {
          x += Math.sin(now / 900 + seed[i]) * 0.012;
          y += Math.cos(now / 1100 + seed[i]) * 0.012;
        }
        const rx = x * cs - z[i] * sn;
        const rz = x * sn + z[i] * cs;
        const persp = 3 / (3 + rz);
        sx[i] = W / 2 + rx * R * persp;
        sy[i] = H / 2 + y * R * persp;
        buckets[rz < -0.05 ? 0 : rz < 0.05 ? 1 : 2].push(i);
      }
      const alphas = [1, 0.85, 0.55];
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = colors[b];
        ctx.globalAlpha = alphas[b];
        if (eng) {
          // tidy square pixels
          for (const i of buckets[b]) ctx.fillRect(sx[i] - 0.6, sy[i] - 0.6, 1.2, 1.2);
        } else {
          // soft round points
          ctx.beginPath();
          for (const i of buckets[b]) {
            ctx.moveTo(sx[i] + 0.85, sy[i]);
            ctx.arc(sx[i], sy[i], 0.85, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (!reduced && !document.hidden) raf = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      link?.removeEventListener("pointerenter", loosen);
    };
  }, [side]);

  return <canvas ref={ref} aria-hidden className={className} />;
}
