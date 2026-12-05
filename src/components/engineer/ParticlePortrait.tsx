"use client";

import { useEffect, useRef } from "react";
import { marks, samplePaths } from "@/lib/shapes";
import { clamp, easeInOut, fitCanvas, smooth } from "@/components/landing/kit";
import { engineerPortrait as copy } from "@/lib/content";

/*
 * Kay, in the engineer's cyan pixels: a figure on the sheet, in front elevation.
 *
 * The points come from a photo, worked over once, offline: cut out of the backdrop, stippled
 * by tone (dense where the light catches, sparse in shadow, a rim of light round the
 * silhouette, the shirt's line pattern and the chain picked out), then given depth by
 * modelling the face, afro, neck and shoulders as rounded forms. They ship as a small binary
 * in public/kay: x, y, depth and brightness packed into 4 bytes a point, after a header of
 * 8 floats (count, then the x, y and depth ranges). 18 KB on phones, 36 KB on desktop.
 *
 * Here the particles assemble from a scatter, the head turns a little toward the cursor, and
 * every so often the figure turns over: halfway round it dissolves and re-forms as </>, its
 * rear elevation. Same Kay, turned over. Drag to turn it, click or tap to turn it over.
 * Reduced motion gets the still portrait, and the loop sleeps while it is off screen.
 */

const LOOK_YAW = 0.42; // radians the head turns toward a cursor at the edge of the screen
const LOOK_PITCH = 0.16;
const FLIP_MS = 1900; // one turn over
const IDLE_EVERY = 11000; // ms between turns when it is left alone
const IDLE_HOLD = 3400; // ms the back stays showing
const QUIET = 6000; // ms after any input before it turns by itself
const INTRO_MS = 2200;
const CAM = 3.2; // camera distance, in portrait units
const TONES = ["#eaf7ff", "#a8e1ff", "#6fd3ff", "#3f6f88"];
const ALPHA = [0.5, 0.78, 1]; // far, middle, near
const BACK_SCALE = 0.55; // the </> against the bust
const BACK_Y = -0.12; // level with the head

type Points = {
  n: number;
  fx: Float32Array; // the face (front)
  fy: Float32Array;
  fz: Float32Array;
  bx: Float32Array; // the </> (back), already turned round so it reads at half a turn
  by: Float32Array;
  bz: Float32Array;
  sx: Float32Array; // the scatter it assembles from
  sy: Float32Array;
  sz: Float32Array;
  swirl: Float32Array;
  tone: Uint8Array; // 0 brightest to 3 dimmest
  btone: Uint8Array;
  turnDelay: Float32Array;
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
    bx: arr(), by: arr(), bz: arr(),
    sx: arr(), sy: arr(), sz: arr(),
    swirl: new Float32Array(n * 3),
    tone: new Uint8Array(n),
    btone: new Uint8Array(n),
    turnDelay: arr(),
    introDelay: arr(),
    seed: arr(),
  };
  const code = samplePaths(marks.code, n, { stroke: 2.4, res: 200 });
  for (let i = 0; i < n; i++) {
    const w = v.getUint32(32 + i * 4, true);
    const fx = x0 + ((w & 2047) / 2047) * (x1 - x0);
    const fy = y0 + (((w >>> 11) & 2047) / 2047) * (y1 - y0);
    const b = w >>> 29;
    p.fx[i] = fx;
    p.fy[i] = fy;
    p.fz[i] = z0 + (((w >>> 22) & 127) / 127) * (z1 - z0);
    p.tone[i] = b >= 6 ? 0 : b >= 4 ? 1 : b >= 2 ? 2 : 3;

    // the back: an extruded </>, mirrored so it reads the right way round once turned over
    const depth = (Math.random() - 0.5) * 0.16;
    p.bx[i] = -code[i * 2] * BACK_SCALE;
    p.by[i] = code[i * 2 + 1] * BACK_SCALE + BACK_Y;
    p.bz[i] = -depth;
    p.btone[i] = depth > 0.04 ? 0 : depth > -0.03 ? 1 : 2;

    // where it assembles from: a loose shell around the figure
    const a = Math.random() * Math.PI * 2;
    const c = Math.random() * 2 - 1;
    const r = 0.9 + Math.random() * 0.8;
    const s = Math.sqrt(1 - c * c);
    p.sx[i] = Math.cos(a) * s * r;
    p.sy[i] = c * r;
    p.sz[i] = Math.sin(a) * s * r;
    const sa = Math.random() * Math.PI * 2;
    const sc = Math.random() * 2 - 1;
    const ss = Math.sqrt(1 - sc * sc);
    // mostly sideways, so edge on, halfway round, it stays a slim column and never a cloud
    p.swirl[i * 3] = Math.cos(sa) * ss * 0.15;
    p.swirl[i * 3 + 1] = sc * 0.06;
    p.swirl[i * 3 + 2] = Math.sin(sa) * ss * 0.15;

    // the side turning away dissolves first; the head forms before the shoulders
    p.turnDelay[i] = 0.6 * (1 - (fx - x0) / (x1 - x0)) + 0.4 * Math.random();
    p.introDelay[i] = 0.55 * ((fy - y0) / (y1 - y0)) + 0.45 * Math.random();
    p.seed[i] = Math.random() * 100;
  }
  return p;
}

export default function ParticlePortrait() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sideRef = useRef<HTMLSpanElement>(null);
  const flipRef = useRef<() => void>(() => {});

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
      turn: 0, // radians; 0 shows the face, PI the back
      tween: null as null | { from: number; to: number; t0: number; dur: number },
      look: 0,
      lookTo: 0,
      pitch: 0,
      pitchTo: 0,
      mx: -1e4, // cursor, in canvas px
      my: -1e4,
      introT0: -1,
      lastInput: -1e9,
      nextIdle: 0,
      drag: null as null | { x: number; turn: number; moved: boolean; lastX: number; lastT: number; v: number },
      back: false,
    };

    const wake = () => {
      if (!raf && pts && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const turnTo = (to: number, now: number, dur = FLIP_MS) => {
      if (reduced) {
        st.turn = to;
        st.tween = null;
        draw(now);
        return;
      }
      st.tween = { from: st.turn, to, t0: now, dur };
    };
    // always turn the same way round, so it reads as turning over and not rocking back
    const flip = (now: number) => {
      const base = st.tween ? st.tween.to : Math.round(st.turn / Math.PI) * Math.PI;
      turnTo(base + Math.PI, now);
      st.lastInput = now;
      st.nextIdle = now + QUIET + IDLE_HOLD;
      wake();
    };
    flipRef.current = () => flip(performance.now());

    const draw = (now: number) => {
      const p = pts;
      if (!p) return;
      const n = p.n;
      const t = reduced ? 0 : now;
      ctx.clearRect(0, 0, W, H);

      st.look += (st.lookTo - st.look) * (reduced ? 1 : 0.05);
      st.pitch += (st.pitchTo - st.pitch) * (reduced ? 1 : 0.05);
      const yaw = st.turn + st.look + (reduced ? 0 : Math.sin(t / 2700) * 0.06);
      const pitch = st.pitch + (reduced ? 0 : Math.sin(t / 3500) * 0.025);
      const cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      // how far through the turn over: 0 face, 1 back (the cursor's look never dissolves it)
      const back = smooth(0.12, 0.88, 0.5 - 0.5 * Math.cos(st.turn));
      const introAt = reduced ? INTRO_MS * 2 : st.introT0 < 0 ? 0 : now - st.introT0;
      const assembling = introAt < INTRO_MS * 1.2;
      const fade = reduced ? 1 : clamp(introAt / 700, 0, 1);

      const U = Math.min(H / 2.08, W / 1.78);
      const cx = W / 2 + U * 0.04;
      const cy = H / 2 + U * 0.02;
      const size = clamp(U / 175, 1.05, 1.7);
      const repel = mouse && !st.drag ? 46 : 0;

      const showingBack = Math.cos(st.turn) < 0;
      if (showingBack !== st.back) {
        st.back = showingBack;
        if (sideRef.current) sideRef.current.textContent = showingBack ? copy.back : copy.front;
      }

      counts.fill(0);
      for (let i = 0; i < n; i++) {
        const m = back <= 0 ? 0 : back >= 1 ? 1 : clamp((back - p.turnDelay[i] * 0.45) / 0.55, 0, 1);
        const e = easeInOut(m);
        const burst = Math.sin(Math.PI * m);
        let x = p.fx[i] + (p.bx[i] - p.fx[i]) * e + p.swirl[i * 3] * burst;
        let y = p.fy[i] + (p.by[i] - p.fy[i]) * e + p.swirl[i * 3 + 1] * burst;
        let z = p.fz[i] + (p.bz[i] - p.fz[i]) * e + p.swirl[i * 3 + 2] * burst;
        if (assembling) {
          const k = easeOut(clamp((introAt - p.introDelay[i] * 900) / 1300, 0, 1));
          x = p.sx[i] + (x - p.sx[i]) * k;
          y = p.sy[i] + (y - p.sy[i]) * k;
          z = p.sz[i] + (z - p.sz[i]) * k;
        }
        if (!reduced) {
          x += Math.sin(t / 900 + p.seed[i]) * 0.0022;
          y += Math.cos(t / 1100 + p.seed[i]) * 0.0022;
        }

        // turn about the vertical (yaw), then nod (pitch)
        const rx = x * cyw + z * syw;
        let rz = -x * syw + z * cyw;
        const ry = y * cp - rz * sp;
        rz = y * sp + rz * cp;
        const persp = CAM / (CAM - rz);
        let px = cx + rx * U * persp;
        let py = cy + ry * U * persp;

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
        const depth = rz < -0.06 ? 0 : rz < 0.14 ? 1 : 2;
        const b = (m > 0.5 ? p.btone[i] : p.tone[i]) * 3 + depth;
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
      if (st.introT0 < 0) st.introT0 = now;
      if (st.tween) {
        const k = clamp((now - st.tween.t0) / st.tween.dur, 0, 1);
        st.turn = st.tween.from + (st.tween.to - st.tween.from) * easeInOut(k);
        if (k >= 1) st.tween = null;
      }
      // left alone, it turns over now and then, and comes back round
      const settled = now - st.introT0 > INTRO_MS;
      if (!reduced && settled && !st.drag && !st.tween && now > st.nextIdle && now - st.lastInput > QUIET) {
        const toBack = Math.cos(st.turn) > 0;
        turnTo(Math.round(st.turn / Math.PI) * Math.PI + Math.PI, now);
        st.nextIdle = now + FLIP_MS + (toBack ? IDLE_HOLD : IDLE_EVERY);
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
      st.nextIdle = performance.now() + INTRO_MS + IDLE_EVERY * 0.6;
      if (reduced) draw(0);
      else wake();
    };

    const load = () => {
      if (loading) return;
      loading = true;
      fetch(small ? "/kay/kay-4500.bin" : "/kay/kay-9000.bin")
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

    // ---------- input ----------
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      st.lookTo = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1) * LOOK_YAW;
      st.pitchTo = -clamp((e.clientY - (r.top + r.height * 0.4)) / (window.innerHeight / 2), -1, 1) * LOOK_PITCH;
      st.mx = e.clientX - r.left;
      st.my = e.clientY - r.top;
      wake();
    };
    const onLeave = () => {
      st.lookTo = 0;
      st.pitchTo = 0;
      st.mx = st.my = -1e4;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const now = performance.now();
      st.tween = null;
      st.drag = { x: e.clientX, turn: st.turn, moved: false, lastX: e.clientX, lastT: now, v: 0 };
      st.lastInput = now;
      canvas.setPointerCapture(e.pointerId);
    };
    const onDrag = (e: PointerEvent) => {
      const d = st.drag;
      if (!d) return;
      const now = performance.now();
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6) d.moved = true;
      if (!d.moved) return;
      st.turn = d.turn + (dx / Math.max(W, 1)) * Math.PI * 1.1;
      const dt = Math.max(now - d.lastT, 1);
      d.v = ((e.clientX - d.lastX) / Math.max(W, 1)) * Math.PI * 1.1 / dt; // radians per ms
      d.lastX = e.clientX;
      d.lastT = now;
      st.lastInput = now;
      if (reduced) draw(now);
      else wake();
    };
    // a tap turns it over; a scroll that started on it (pointercancel) does not
    const release = (tap: boolean) => {
      const d = st.drag;
      if (!d) return;
      st.drag = null;
      const now = performance.now();
      st.lastInput = now;
      if (!d.moved) {
        if (tap) flip(now);
        return;
      }
      // settle on whichever side is nearer, carried on a little by a flick
      const to = Math.round((st.turn + clamp(d.v * 240, -1.2, 1.2)) / Math.PI) * Math.PI;
      turnTo(to, now, 500 + (900 * Math.abs(to - st.turn)) / Math.PI);
      st.nextIdle = now + QUIET + IDLE_HOLD;
      wake();
    };
    const onUp = () => release(true);
    const onCancel = () => release(false);
    const onVisibility = () => wake();

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onDrag);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onDrag);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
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
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={copy.alt}
          className="absolute inset-0 size-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        />
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
        <span className="bg-eng-bg px-2 py-1">
          <span className="text-eng-accent">{copy.fig}</span> · <span ref={sideRef}>{copy.front}</span>
        </span>
        <button
          type="button"
          onClick={() => flipRef.current()}
          className="bg-eng-bg px-2 py-1 uppercase tracking-[0.2em] text-eng-ink transition hover:text-eng-accent"
        >
          {copy.turn} ↻
        </button>
      </figcaption>
    </figure>
  );
}
