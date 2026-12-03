"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ScrambleText";
import { socials, type Side } from "@/lib/content";
import { sampleShape } from "@/lib/shapes";

const PALETTE: Record<Side, { near: string; mid: string; far: string; ring: string; mono: boolean }> = {
  engineer: { near: "#eaf7ff", mid: "#9fdcff", far: "#4b7a93", ring: "rgba(111,211,255,0.35)", mono: true },
  kreative: { near: "#fff1df", mid: "#f2b562", far: "#8a4a2c", ring: "rgba(255,122,77,0.35)", mono: false },
};

const AUTO_MS = 3800;
const MORPH_MS = 1500;

export default function SocialMorph({ side }: { side: Side }) {
  const items = socials[side];
  const pal = PALETTE[side];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const engine = useRef<{ morphTo: (i: number) => void } | null>(null);

  const go = useCallback(
    (dir: number) => setIndex((i) => (i + dir + items.length) % items.length),
    [items.length],
  );

  // ---------- particle engine ----------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;
    const N = small ? 1100 : 2200;

    // Pre-sample every shape once
    const targets = items.map((it) => {
      const pts = sampleShape(it.shape, N);
      const out = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        out[i * 3] = pts[i * 2];
        out[i * 3 + 1] = pts[i * 2 + 1];
        out[i * 3 + 2] = (Math.random() - 0.5) * (it.shape === "k" ? 0.34 : 0.22);
      }
      return out;
    });

    const cur = new Float32Array(targets[0]);
    const from = new Float32Array(targets[0]);
    let to = targets[0];
    const delay = new Float32Array(N);
    const seed = new Float32Array(N);
    const swirl = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      seed[i] = Math.random() * 1000;
      swirl[i * 3] = Math.random() - 0.5;
      swirl[i * 3 + 1] = Math.random() - 0.65;
      swirl[i * 3 + 2] = Math.random() - 0.5;
    }
    let t0 = -1e9;

    const morphTo = (k: number) => {
      from.set(cur);
      to = targets[k];
      t0 = performance.now();
      for (let i = 0; i < N; i++) delay[i] = ((from[i * 3 + 1] + 1) / 2) * 380 + Math.random() * 220;
    };
    engine.current = { morphTo };

    let W = 0;
    let H = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let mouseX = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    };
    canvas.addEventListener("pointermove", onMove);

    const buckets: number[][] = [[], [], [], []];
    const sx = new Float32Array(N);
    const sy = new Float32Array(N);
    const ss = new Float32Array(N);
    const colors = [pal.far, pal.far, pal.mid, pal.near];
    const alphas = [0.35, 0.6, 0.85, 1];
    let raf = 0;
    let running = false;
    let rot = 0;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H * 0.44;
      const R = Math.min(W * 0.34, H * 0.36);

      // pedestal
      ctx.save();
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = 1;
      if (pal.mono) ctx.setLineDash([2, 6]);
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.ellipse(cx, H * 0.86, R * (0.9 + r * 0.32), R * (0.12 + r * 0.04), 0, 0, Math.PI * 2);
        ctx.globalAlpha = 1 - r * 0.3;
        ctx.stroke();
      }
      ctx.restore();

      const targetRot = Math.sin(now / 2600) * 0.45 + mouseX * 0.35;
      rot += (targetRot - rot) * 0.05;
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);

      for (const b of buckets) b.length = 0;

      for (let i = 0; i < N; i++) {
        const j = i * 3;
        let p = reduced ? 1 : (now - t0 - delay[i]) / MORPH_MS;
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const burst = Math.sin(Math.PI * p) * 0.55;
        let x = from[j] + (to[j] - from[j]) * e + swirl[j] * burst;
        let y = from[j + 1] + (to[j + 1] - from[j + 1]) * e + swirl[j + 1] * burst;
        const z = from[j + 2] + (to[j + 2] - from[j + 2]) * e + swirl[j + 2] * burst;
        // idle breathing
        x += Math.sin(now / 900 + seed[i]) * 0.004;
        y += Math.cos(now / 1100 + seed[i]) * 0.004;
        cur[j] = x;
        cur[j + 1] = y;
        cur[j + 2] = z;

        const rx = x * cs - z * sn;
        const rz = x * sn + z * cs;
        const persp = 2.6 / (2.6 + rz);
        sx[i] = cx + rx * R * persp;
        sy[i] = cy + y * R * persp;
        ss[i] = persp;
        const depth = rz < -0.12 ? 3 : rz < 0 ? 2 : rz < 0.12 ? 1 : 0;
        buckets[depth].push(i);
      }

      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = colors[b];
        ctx.globalAlpha = alphas[b];
        for (const i of buckets[b]) {
          const s = 1.15 + ss[i] * 0.9 + (b === 3 ? 0.4 : 0);
          ctx.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
      if (running) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([en]) => {
      setVisible(en.isIntersecting);
      if (en.isIntersecting && !running) {
        running = true;
        raf = requestAnimationFrame(draw);
      } else if (!en.isIntersecting) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      engine.current = null;
    };
  }, [items, pal]);

  useEffect(() => {
    engine.current?.morphTo(index);
  }, [index]);

  useEffect(() => {
    if (paused || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => go(1), AUTO_MS);
    return () => window.clearInterval(id);
  }, [paused, visible, go]);

  const prev = items[(index - 1 + items.length) % items.length];
  const next = items[(index + 1) % items.length];
  const curItem = items[index];
  const external = curItem.href.startsWith("http");
  const labelFont = pal.mono ? "font-mono text-sm uppercase tracking-[0.2em]" : "font-serif text-xl italic";

  return (
    <div
      className="relative mx-auto w-full max-w-3xl"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <canvas ref={canvasRef} className="block h-[300px] w-full md:h-[400px]" aria-hidden />

      <div className="-mt-16 flex items-center justify-center gap-3 md:-mt-20 md:gap-6">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label={`Previous: ${prev.label}`}
          className="px-2 py-3 opacity-60 transition hover:opacity-100"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => go(-1)}
          tabIndex={-1}
          className={`hidden w-28 truncate text-right opacity-30 transition hover:opacity-70 sm:block ${labelFont}`}
        >
          {prev.label}
        </button>
        <a
          href={curItem.href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={`brackets min-w-44 px-6 py-3 text-center ${labelFont}`}
          aria-live="polite"
        >
          <ScrambleText text={curItem.label} charset={pal.mono ? "mixed" : "letters"} duration={520} />
        </a>
        <button
          type="button"
          onClick={() => go(1)}
          tabIndex={-1}
          className={`hidden w-28 truncate text-left opacity-30 transition hover:opacity-70 sm:block ${labelFont}`}
        >
          {next.label}
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={`Next: ${next.label}`}
          className="px-2 py-3 opacity-60 transition hover:opacity-100"
        >
          →
        </button>
      </div>
    </div>
  );
}
