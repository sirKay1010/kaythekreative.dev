import { isLight } from "@/lib/theme";
import { clamp, fitCanvas } from "@/components/landing/kit";

/*
 * Kay, in the engineer's cyan pixels: the engine behind both of his figures on the engineer
 * side, the small one in the hero (ParticlePortrait) and the enlarged one in the about card
 * (AboutKay), which the particles fly out to.
 *
 * The points come from a photo, worked over once, offline (scripts/portrait/build.sh): cut
 * out of the backdrop, stippled by tone (dense where the light catches, a rim of light round
 * the silhouette, the shirt's lines and the chain picked out), then given depth by modelling
 * the face, afro, neck and shoulders as rounded forms. The face keeps its depth down to the
 * jaw angle (or its outline dents as it turns), the neck sits back under the real jawline,
 * and the neck, in the jaw's shadow, gets a floor of points and its true share by surface
 * area, so it holds together as the head turns. They ship as a small binary in public/kay:
 * x, y, depth and brightness packed into 4 bytes a point, after a header of 8 floats (count,
 * then the x, y and depth ranges). 20 KB for the small set, 40 KB for the large one.
 *
 * The head turns on one axis, toward the cursor, and only so far: a photo has no back, so it
 * never turns enough to show one. On touch it follows a finger on it, and otherwise looks
 * slowly about. A figure can assemble from a scatter the first time it shows, and can fly
 * from one place on screen to another, each particle on its own curved path, the head first.
 * Reduced motion gets still figures and no flights, and a loop sleeps while it is off screen.
 */

export const LOOK = 0.28; // radians the head turns toward a cursor at the edge of the screen (about 16°)
const LIMIT = 0.32; // and never past this, idle drift included
const INTRO_MS = 2200;
const CAM = 3.2; // camera distance, in portrait units
const TONES = ["#eaf7ff", "#a8e1ff", "#6fd3ff", "#3f6f88"];
const TONES_LIGHT = ["#00344d", "#004f73", "#0071a3", "#7aa9c4"]; // on paper, for the ink sets: deep cyan, darkest where the photo is darkest
const ALPHA = [0.5, 0.78, 1]; // far, middle, near

export const SMALL_SET = "/kay/kay-5000.bin";
export const LARGE_SET = "/kay/kay-10000.bin";

type Points = {
  n: number;
  fx: Float32Array;
  fy: Float32Array;
  fz: Float32Array;
  sx: Float32Array; // the scatter it assembles from
  sy: Float32Array;
  sz: Float32Array;
  tone: Uint8Array; // 0 brightest to 3 dimmest
  delay: Float32Array; // 0 to 1: when it sets off, the head before the shoulders
  seed: Float32Array;
  arc: Float32Array; // -1 to 1: which way, and how far, its flight bows
};

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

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
    delay: arr(),
    seed: arr(),
    arc: arr(),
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
    p.delay[i] = 0.55 * ((fy - y0) / (y1 - y0)) + 0.45 * Math.random();
    p.seed[i] = Math.random() * 100;
    p.arc[i] = Math.random() * 2 - 1;
  }
  return p;
}

/**
 * The set for the page's ground. The usual sets are stippled by light, which reads as a photo in
 * light on a dark ground but as a negative in ink on paper; on paper (light mode) each has an ink
 * twin, kay-ink-*, stippled where the photo is dark (scripts/portrait/ink.py).
 */
export const forGround = (url: string) => (isLight() ? url.replace("/kay-", "/kay-ink-") : url);

// each set is fetched and decoded once, however many figures use it
const sets = new Map<string, Promise<Points>>();
export function loadSet(base: string): Promise<Points> {
  const url = forGround(base);
  let p = sets.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then(build);
    p.catch(() => sets.delete(url));
    sets.set(url, p);
  }
  return p;
}

/** Where a figure sits: its centre and unit in canvas px, and its pixel size. */
export type Layout = { cx: number; cy: number; U: number; size: number };

/** A figure fitted to a box (x, y, w, h), in canvas px. */
export function fitLayout(x: number, y: number, w: number, h: number): Layout {
  const U = Math.min(h / 2.08, w / 1.78);
  return { cx: x + w / 2 + U * 0.04, cy: y + h / 2 + U * 0.02, U, size: clamp(U / 175, 1.05, 1.7) };
}

export type PortraitOptions = {
  canvas: HTMLCanvasElement;
  src: string;
  /** where the figure sits this frame, in canvas px */
  layout: (W: number, H: number) => Layout;
  /** watched for visibility: the loop sleeps while it is off screen */
  box: Element;
  /** a finger on this steers the head */
  touch: Element;
  /** assemble from a scatter the first time it shows */
  intro?: boolean;
  /** called once, when the figure starts to form */
  onForming?: () => void;
  /** the caption's readout of the turn */
  readout?: HTMLElement | null;
  /** start drawing straight away (default), or wait for setActive(true) */
  active?: boolean;
};

export type Portrait = {
  look: () => number;
  setLook: (v: number) => void;
  /** start drawing (and load), or stop and clear */
  setActive: (on: boolean) => void;
  /**
   * Fly between this figure's place and another (in this canvas's px): in from `other`, or,
   * with `back`, out to it. `done` runs when it lands. Reduced motion lands at once.
   */
  fly: (other: Layout, back: boolean, ms: number, done?: () => void) => void;
  /** load the points (once); resolves when they are in */
  prepare: () => Promise<void>;
  destroy: () => void;
};

export function runPortrait(o: PortraitOptions): Portrait {
  const { canvas } = o;
  const ctx = canvas.getContext("2d")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let pts: Points | null = null;
  let active = o.active ?? true;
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
  let sizes = new Float32Array(0);
  const counts = new Int32Array(12);
  const starts = new Int32Array(12);

  const st = {
    look: 0,
    lookTo: 0,
    aimed: false, // a cursor or finger is steering it
    mx: -1e4, // cursor, in canvas px
    my: -1e4,
    introT0: o.intro ? -1 : -2, // -1: waiting to start; -2: no intro
    touch: null as null | number, // the finger on it
    shown: "",
  };
  let flight: null | { other: Layout; back: boolean; t0: number; ms: number; done?: () => void } = null;

  const wake = () => {
    if (!raf && pts && active && (visible || flight) && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const still = () => {
    if (pts && active) draw(0);
  };
  const redraw = () => (reduced ? still() : wake());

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
    const introAt = reduced || st.introT0 === -2 ? INTRO_MS * 2 : st.introT0 < 0 ? 0 : now - st.introT0;
    const assembling = introAt < INTRO_MS * 1.2;
    const fade = reduced || st.introT0 === -2 ? 1 : clamp(introAt / 700, 0, 1);

    // the drawing's own readout of the turn, in whole degrees
    if (o.readout) {
      const deg = Math.round((yaw * 180) / Math.PI);
      const shown = `${deg > 0 ? "+" : deg < 0 ? "−" : "±"}${Math.abs(deg)}°`;
      if (shown !== st.shown) {
        st.shown = shown;
        o.readout.textContent = shown;
      }
    }

    // where it is, and, in flight, where it is going
    const here = o.layout(W, H);
    let A = here, B = here, mix = 1;
    if (flight) {
      mix = reduced ? 1 : clamp((now - flight.t0) / flight.ms, 0, 1);
      if (flight.back) B = flight.other;
      else A = flight.other;
    }
    const flying = mix < 1;
    // flights bow out to either side of the straight line between the two places
    const dx = B.cx - A.cx, dy = B.cy - A.cy;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist, ny = dx / dist;
    const repel = mouse && !flying ? 46 : 0;

    counts.fill(0);
    for (let i = 0; i < n; i++) {
      let x = p.fx[i];
      let y = p.fy[i];
      let z = p.fz[i];
      if (assembling) {
        const k = easeOut(clamp((introAt - p.delay[i] * 900) / 1300, 0, 1));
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
      let px = A.cx + rx * A.U * persp;
      let py = A.cy + y * A.U * persp;
      let size = A.size;
      if (flying) {
        // each particle sets off in its turn and travels on its own bow
        const k = easeInOut(clamp((mix - p.delay[i] * 0.35) / 0.65, 0, 1));
        const bow = Math.sin(Math.PI * k) * dist * 0.16 * p.arc[i];
        px += (B.cx + rx * B.U * persp - px) * k + nx * bow;
        py += (B.cy + y * B.U * persp - py) * k + ny * bow;
        size += (B.size - size) * k;
      } else if (B !== A) {
        px = B.cx + rx * B.U * persp;
        py = B.cy + y * B.U * persp;
        size = B.size;
      }

      // the cursor nudges particles aside, and they ease back
      let pushX = 0, pushY = 0;
      if (repel) {
        const ex = px - st.mx, ey = py - st.my;
        const d2 = ex * ex + ey * ey;
        if (d2 < repel * repel) {
          const d = Math.sqrt(d2) || 1;
          const k = (1 - d / repel) * 14;
          pushX = (ex / d) * k;
          pushY = (ey / d) * k;
        }
      }
      offX[i] += (pushX - offX[i]) * 0.14;
      offY[i] += (pushY - offY[i]) * 0.14;
      px += offX[i];
      py += offY[i];

      screenX[i] = px;
      screenY[i] = py;
      sizes[i] = size * (0.7 + 0.3 * persp);
      const b = p.tone[i] * 3 + (rz < -0.06 ? 0 : rz < 0.14 ? 1 : 2);
      bucket[i] = b;
      counts[b]++;
    }

    // group by colour and depth, far to near, so each group is one fillStyle
    let at = 0;
    for (let b = 0; b < 12; b++) {
      starts[b] = at;
      at += counts[b];
    }
    const fill = starts.slice();
    for (let i = 0; i < n; i++) order[fill[bucket[i]]++] = i;

    for (const depth of [0, 1, 2]) {
      for (let tone = 3; tone >= 0; tone--) {
        const b = tone * 3 + depth;
        if (!counts[b]) continue;
        ctx.fillStyle = (isLight() ? TONES_LIGHT : TONES)[tone];
        ctx.globalAlpha = ALPHA[depth] * fade;
        for (let k = starts[b], end = starts[b] + counts[b]; k < end; k++) {
          const i = order[k];
          // engineer pixels snap to a half pixel grid: tidy, mechanical
          const sz = sizes[i];
          ctx.fillRect(Math.round(screenX[i] * 2) / 2 - sz / 2, Math.round(screenY[i] * 2) / 2 - sz / 2, sz, sz);
        }
      }
    }
    ctx.globalAlpha = 1;

    if (flight && mix >= 1) {
      const done = flight.done;
      flight = null;
      done?.();
    }
  };

  const frame = (now: number) => {
    raf = 0;
    if (!pts || !active) return;
    if (st.introT0 === -1) {
      st.introT0 = now;
      o.onForming?.();
    }
    draw(now);
    if (!reduced) wake();
  };

  let held = ""; // the set pts holds: light, or its ink twin on paper
  const load = (): Promise<void> => {
    const src = forGround(o.src);
    return loadSet(o.src)
      .then((p): Promise<void> | void => {
        if (held === src) return;
        if (forGround(o.src) !== src) return load(); // the ground changed while it loaded
        const swap = !!pts;
        pts = p;
        held = src;
        const n = p.n;
        if (order.length !== n) {
          order = new Int32Array(n);
          bucket = new Uint8Array(n);
          offX = new Float32Array(n);
          offY = new Float32Array(n);
          screenX = new Float32Array(n);
          screenY = new Float32Array(n);
          sizes = new Float32Array(n);
        }
        // light or dark switched: a figure that formed on arrival forms again, in its new ink
        if (swap && st.introT0 >= 0) st.introT0 = performance.now();
        redraw();
      })
      .catch(() => {
        /* the frame and caption stay; the figure just isn't drawn */
      });
  };

  const resize = () => {
    ({ W, H } = fitCanvas(canvas, ctx));
    redraw();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible && active) {
        load();
        wake();
      }
    },
    { rootMargin: "200px 0px" },
  );
  io.observe(o.box);

  // light or dark switched: change sets (the next showing picks it up if it's off screen now)
  const ground = new MutationObserver(() => {
    if (pts && active && visible) load();
  });
  ground.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- input: where to look ----------
  // the mouse, anywhere on the page: the head turns toward it
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    const L = o.layout(W, H);
    st.lookTo = clamp((e.clientX - (r.left + L.cx)) / (window.innerWidth / 2), -1, 1) * LOOK;
    st.aimed = true;
    st.mx = e.clientX - r.left;
    st.my = e.clientY - r.top;
    redraw();
  };
  const onLeave = () => {
    st.lookTo = 0;
    st.aimed = false;
    st.mx = st.my = -1e4;
  };
  // a finger on the figure: the head follows it across, and lets go when it lifts
  const aimAt = (clientX: number) => {
    const r = o.touch.getBoundingClientRect();
    st.lookTo = clamp((clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * LOOK;
    st.aimed = true;
    redraw();
  };
  const onDown = (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === "mouse") return;
    st.touch = pe.pointerId;
    aimAt(pe.clientX);
  };
  const onTouchMove = (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerId === st.touch) aimAt(pe.clientX);
  };
  const onUp = (e: Event) => {
    if ((e as PointerEvent).pointerId !== st.touch) return;
    st.touch = null;
    st.lookTo = 0;
    st.aimed = false;
    if (reduced) still();
  };
  const onVisibility = () => wake();

  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  o.touch.addEventListener("pointerdown", onDown);
  o.touch.addEventListener("pointermove", onTouchMove);
  o.touch.addEventListener("pointerup", onUp);
  o.touch.addEventListener("pointercancel", onUp);
  document.addEventListener("visibilitychange", onVisibility);

  return {
    look: () => st.look,
    setLook: (v) => {
      st.look = v;
    },
    setActive: (on) => {
      active = on;
      if (on) {
        // it may only just have been laid out (an opened dialog), so measure now
        ({ W, H } = fitCanvas(canvas, ctx));
        load();
        redraw();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        flight = null;
        ctx.clearRect(0, 0, W, H);
      }
    },
    fly: (other, back, ms, done) => {
      flight = { other, back, t0: performance.now(), ms, done };
      if (reduced) {
        flight = null;
        still();
        done?.();
        return;
      }
      wake();
    },
    prepare: load,
    destroy: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      ground.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      o.touch.removeEventListener("pointerdown", onDown);
      o.touch.removeEventListener("pointermove", onTouchMove);
      o.touch.removeEventListener("pointerup", onUp);
      o.touch.removeEventListener("pointercancel", onUp);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
