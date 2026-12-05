"use client";

import { useEffect, useRef } from "react";
import { clamp, fitCanvas } from "@/components/landing/kit";
import { engineerPortrait as copy } from "@/lib/content";

/*
 * Kay, in the engineer's cyan pixels: a figure on the sheet, in front elevation.
 *
 * The points come from a photo, worked over once, offline (scripts/portrait/build.sh): cut
 * out of the backdrop, stippled by tone (dense where the light catches, a rim of light round
 * the silhouette, the shirt's lines and the chain picked out), then given depth by modelling
 * the face, afro, neck and shoulders as rounded forms. The face keeps its depth down to the
 * jaw angle (or its outline dents as it turns), the neck sits back under the real jawline,
 * and the neck, in the jaw's shadow, gets a floor of points and its true share by surface
 * area, so it holds together as the head turns. They ship
 * as a small binary in public/kay: x, y, depth and brightness packed into 4 bytes a point,
 * after a header of 8 floats (count, then the x, y and depth ranges). 20 KB on phones,
 * 40 KB on desktop.
 *
 * The particles assemble from a scatter, then the head turns on one axis, toward the cursor,
 * and only so far: a photo has no back, so it never turns enough to show one. On touch it
 * follows a finger on it, and otherwise looks slowly about. The caption reads out the turn.
 * Reduced motion gets the still portrait, and the loop sleeps while it is off screen.
 */

const LOOK = 0.28; // radians the head turns toward a cursor at the edge of the screen (about 16°)
const LIMIT = 0.32; // and never past this, idle drift included
const INTRO_MS = 2200;
const CAM = 3.2; // camera distance, in portrait units
const TONES = ["#eaf7ff", "#a8e1ff", "#6fd3ff", "#3f6f88"];
const ALPHA = [0.5, 0.78, 1]; // far, middle, near

type Points = {
  n: number;
  fx: Float32Array;
  fy: Float32Array;
  fz: Float32Array;
  sx: Float32Array; // the scatter it assembles from
  sy: Float32Array;
  sz: Float32Array;
  tone: Uint8Array; // 0 brightest to 3 dimmest
  introDelay: Float32Array;
  seed: Float32Array;
};

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

function build(buf: ArrayBuffer): Points {
  const v = new DataView(buf);
  const f = (i: number) => v.getFloat32(i * 4, true);
  const n = Math.round(f(0));
  const [x0, x1, y0, y1, z0, z1] = [f(1), f(2), f(3), f(4), f(5), f(6)];
  const arr = () => new Float32Array(n);
  const p: Points = {
    n,
    fx: arr(), fy: arr(), fz: arr(),
    sx: arr(), sy: arr(), sz: arr(),
    tone: new Uint8Array(n),
    introDelay: arr(),
    seed: arr(),
  };
  for (let i = 0; i < n; i++) {
    const w = v.getUint32(32 + i * 4, true);
    const fy = y0 + (((w >>> 11) & 2047) / 2047) * (y1 - y0);
    const b = w >>> 29;
    p.fx[i] = x0 + ((w & 2047) / 2047) * (x1 - x0);
    p.fy[i] = fy;
    p.fz[i] = z0 + (((w >>> 22) & 127) / 127) * (z1 - z0);
    p.tone[i] = b >= 6 ? 0 : b >= 4 ? 1 : b >= 2 ? 2 : 3;

    // where it assembles from: a loose shell around the figure
    const a = Math.random() * Math.PI * 2;
    const c = Math.random() * 2 - 1;
    const r = 0.9 + Math.random() * 0.8;
    const s = Math.sqrt(1 - c * c);
    p.sx[i] = Math.cos(a) * s * r;
    p.sy[i] = c * r;
    p.sz[i] = Math.sin(a) * s * r;
    // the head forms before the shoulders
    p.introDelay[i] = 0.55 * ((fy - y0) / (y1 - y0)) + 0.45 * Math.random();
    p.seed[i] = Math.random() * 100;
  }
  return p;
}

export default function ParticlePortrait() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !box || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.matchMedia("(max-width: 767px)").matches;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let pts: Points | null = null;
    let loading = false;
    let visible = false;
    let raf = 0;
    let W = 0;
    let H = 0;
    let order = new Int32Array(0);
    let bucket = new Uint8Array(0);
    let offX = new Float32Array(0);
    let offY = new Float32Array(0);
    let screenX = new Float32Array(0);
    let screenY = new Float32Array(0);
    let scale = new Float32Array(0);
    const counts = new Int32Array(12);
    const starts = new Int32Array(12);

    const st = {
      look: 0,
      lookTo: 0,
      aimed: false, // a cursor or finger is steering it
      mx: -1e4, // cursor, in canvas px
      my: -1e4,
      introT0: -1,
      touch: null as null | number, // the finger on it
      shown: "",
    };

    const wake = () => {
      if (!raf && pts && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const draw = (now: number) => {
      const p = pts;
      if (!p) return;
      const n = p.n;
      const t = reduced ? 0 : now;
      ctx.clearRect(0, 0, W, H);

      // left alone it looks slowly about; steered, it follows, but only on the one axis
      const drift = reduced || st.aimed ? 0 : Math.sin(t / 4300) * 0.14 + Math.sin(t / 1900) * 0.03;
      st.look += (st.lookTo + drift - st.look) * (reduced ? 1 : 0.05);
      const yaw = clamp(st.look + (reduced ? 0 : Math.sin(t / 2700) * 0.02), -LIMIT, LIMIT);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const introAt = reduced ? INTRO_MS * 2 : st.introT0 < 0 ? 0 : now - st.introT0;
      const assembling = introAt < INTRO_MS * 1.2;
      const fade = reduced ? 1 : clamp(introAt / 700, 0, 1);

      // the drawing's own readout of the turn, in whole degrees
      const deg = Math.round((yaw * 180) / Math.PI);
      const shown = `${deg > 0 ? "+" : deg < 0 ? "−" : "±"}${Math.abs(deg)}°`;
      if (shown !== st.shown && readoutRef.current) {
        st.shown = shown;
        readoutRef.current.textContent = shown;
      }

      const U = Math.min(H / 2.08, W / 1.78);
      const cx = W / 2 + U * 0.04;
      const cy = H / 2 + U * 0.02;
      const size = clamp(U / 175, 1.05, 1.7);
      const repel = mouse ? 46 : 0;

      counts.fill(0);
      for (let i = 0; i < n; i++) {
        let x = p.fx[i];
        let y = p.fy[i];
        let z = p.fz[i];
        if (assembling) {
          const k = easeOut(clamp((introAt - p.introDelay[i] * 900) / 1300, 0, 1));
          x = p.sx[i] + (x - p.sx[i]) * k;
          y = p.sy[i] + (y - p.sy[i]) * k;
          z = p.sz[i] + (z - p.sz[i]) * k;
        }
        if (!reduced) {
          x += Math.sin(t / 900 + p.seed[i]) * 0.002;
          y += Math.cos(t / 1100 + p.seed[i]) * 0.002;
        }

        // the turn, about the vertical
        const rx = x * cyw + z * syw;
        const rz = -x * syw + z * cyw;
        const persp = CAM / (CAM - rz);
        let px = cx + rx * U * persp;
        let py = cy + y * U * persp;

        // the cursor nudges particles aside, and they ease back
        let pushX = 0, pushY = 0;
        if (repel) {
          const dx = px - st.mx, dy = py - st.my;
          const d2 = dx * dx + dy * dy;
          if (d2 < repel * repel) {
            const d = Math.sqrt(d2) || 1;
            const k = (1 - d / repel) * 14;
            pushX = (dx / d) * k;
            pushY = (dy / d) * k;
          }
        }
        offX[i] += (pushX - offX[i]) * 0.14;
        offY[i] += (pushY - offY[i]) * 0.14;
        px += offX[i];
        py += offY[i];

        screenX[i] = px;
        screenY[i] = py;
        scale[i] = persp;
        const b = p.tone[i] * 3 + (rz < -0.06 ? 0 : rz < 0.14 ? 1 : 2);
        bucket[i] = b;
        counts[b]++;
      }

      // group by colour and depth, far to near, so each group is one fillStyle
      let o = 0;
      for (let b = 0; b < 12; b++) {
        starts[b] = o;
        o += counts[b];
      }
      const fill = starts.slice();
      for (let i = 0; i < n; i++) order[fill[bucket[i]]++] = i;

      for (const depth of [0, 1, 2]) {
        for (let tone = 3; tone >= 0; tone--) {
          const b = tone * 3 + depth;
          if (!counts[b]) continue;
          ctx.fillStyle = TONES[tone];
          ctx.globalAlpha = ALPHA[depth] * fade;
          for (let k = starts[b], end = starts[b] + counts[b]; k < end; k++) {
            const i = order[k];
            // engineer pixels snap to a half pixel grid: tidy, mechanical
            const sz = size * (0.7 + 0.3 * scale[i]);
            ctx.fillRect(Math.round(screenX[i] * 2) / 2 - sz / 2, Math.round(screenY[i] * 2) / 2 - sz / 2, sz, sz);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!pts) return;
      if (st.introT0 < 0) {
        st.introT0 = now;
        // the hero's name line (TypedLine) types out while the figure forms
        window.dispatchEvent(new Event("kay:forming"));
      }
      draw(now);
      if (!reduced) wake();
    };

    const onData = (buf: ArrayBuffer) => {
      pts = build(buf);
      const n = pts.n;
      order = new Int32Array(n);
      bucket = new Uint8Array(n);
      offX = new Float32Array(n);
      offY = new Float32Array(n);
      screenX = new Float32Array(n);
      screenY = new Float32Array(n);
      scale = new Float32Array(n);
      if (reduced) draw(0);
      else wake();
    };

    const load = () => {
      if (loading) return;
      loading = true;
      fetch(small ? "/kay/kay-5000.bin" : "/kay/kay-10000.bin")
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then(onData)
        .catch(() => {
          /* the frame and caption stay; the figure just isn't drawn */
        });
    };

    const resize = () => {
      ({ W, H } = fitCanvas(canvas, ctx));
      if (reduced) draw(0);
      else wake();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          load();
          wake();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(box);

    // ---------- input: where to look ----------
    // the mouse, anywhere on the page: the head turns toward it
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      st.lookTo = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1) * LOOK;
      st.aimed = true;
      st.mx = e.clientX - r.left;
      st.my = e.clientY - r.top;
      if (reduced) draw(0);
      else wake();
    };
    const onLeave = () => {
      st.lookTo = 0;
      st.aimed = false;
      st.mx = st.my = -1e4;
    };
    // a finger on the portrait: the head follows it across, and lets go when it lifts
    const aimAt = (clientX: number) => {
      const r = canvas.getBoundingClientRect();
      st.lookTo = clamp((clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * LOOK;
      st.aimed = true;
      if (reduced) draw(0);
      else wake();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      st.touch = e.pointerId;
      aimAt(e.clientX);
    };
    const onTouchMove = (e: PointerEvent) => {
      if (e.pointerId === st.touch) aimAt(e.clientX);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== st.touch) return;
      st.touch = null;
      st.lookTo = 0;
      st.aimed = false;
      if (reduced) draw(0);
    };
    const onVisibility = () => wake();

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onTouchMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onTouchMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <figure className="relative mx-auto w-full max-w-[460px]">
      <div ref={boxRef} className="relative isolate aspect-[5/6]">
        {/* a soft dark clearing, so the figure reads off the grid */}
        <span
          aria-hidden
          className="absolute inset-[4%] -z-10 bg-[radial-gradient(closest-side,rgb(11_13_15/0.96),rgb(11_13_15/0.7)_60%,transparent)]"
        />
        <span aria-hidden className="brackets pointer-events-none absolute inset-0 text-eng-accent/50 [--b:14px]" />
        <canvas ref={canvasRef} role="img" aria-label={copy.alt} className="absolute inset-0 size-full touch-pan-y select-none" />
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
        <span className="bg-eng-bg px-2 py-1">
          <span className="text-eng-accent">{copy.fig}</span> · {copy.view}
        </span>
        <span aria-hidden className="bg-eng-bg px-2 py-1">
          {copy.rotation} <span ref={readoutRef} className="inline-block min-w-[4ch] text-right tabular-nums text-eng-ink">±0°</span>
        </span>
      </figcaption>
    </figure>
  );
}
