import { isLight } from "@/lib/theme";
import { dark, light } from "@/lib/brand";
import { clamp, fitCanvas, glowSprite } from "@/components/landing/kit";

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
 *
 * The welcome (Welcome.tsx) uses it too, with Kay standing on the seam between his two sides: left of
 * the seam he is cyan pixels, right of it warm light (`seam`), as the landing's mark is. When a view is
 * picked his particles leave him for a place each (`gather`: the logo, or one straight line), and can
 * then be let go (`scatter`).
 */

export const LOOK = 0.28; // radians the head turns toward a cursor at the edge of the screen (about 16°)
const LIMIT = 0.32; // and never past this, idle drift included
const INTRO_MS = 2200;
const CAM = 3.2; // camera distance, in portrait units
const TONES = ["#eaf7ff", "#a8e1ff", "#6fd3ff", "#3f6f88"];
// The figure is drawn in light, so it always sits on a dark ground: on paper (light mode) it brings its
// own, cut out to his outline (`cutout` below). Only in flight between two places does it cross bare
// paper, and there it deepens toward these and back, so it can still be seen
const GROUND = "#0b0d0f";
// the vignette at the foot of the cut-out, in figure units: an oval from his brow down past his chest,
// clear inside `from` of its radius, gone by its edge
const FADE = { x: -0.03, y: -0.2, rx: 1.1, ry: 1.12, from: 0.7 };
const TONES_LIGHT = ["#00344d", "#004f73", "#0071a3", "#7aa9c4"];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const TONES_RGB = TONES.map(rgb);
const LIGHT_RGB = TONES_LIGHT.map(rgb);
const ALPHA = [0.5, 0.78, 1]; // far, middle, near
// past the seam: photo and film's light, and the same over bare paper
const WARM = ["#fff4e4", "#ffdcaa", "#f2b562", "#8f5c34"];
const WARM_RGB = WARM.map(rgb);
const WARM_LIGHT_RGB = ["#5f420f", "#95681b", "#c98c25", "#dcb87b"].map(rgb);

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
  edge: Float32Array; // his outline, as x, y, depth, clockwise from his top left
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
    edge: new Float32Array(0),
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
  p.edge = outline(p, x0, x1, y0, y1);
  return p;
}

// His outline, for the cut-out on paper. The points are spread onto a fine grid and blurred, and the
// edge of where they are is followed all the way round (Moore-neighbour tracing), so it holds whichever
// way it runs: down the sides, over the crown and along the shoulders alike. It sits a little out from
// him, as a cut-out print does, and is eased along its length so it runs smooth. It is kept as points
// in his own space, with the depth there, so it turns with him and flies with him.
function outline(p: Points, x0: number, x1: number, y0: number, y1: number): Float32Array {
  const C = 0.02; // a cell, in figure units
  const PAD = 0.14;
  const R = 2; // the blur, in cells, run twice
  const T = 0.15; // where the edge is, in points per cell (as if there were 10,000)
  const gx0 = x0 - PAD, gy0 = y0 - PAD;
  const nx = Math.ceil((x1 - x0 + 2 * PAD) / C) + 1;
  const ny = Math.ceil((y1 - y0 + 2 * PAD) / C) + 1;
  const cnt = new Float32Array(nx * ny), dep = new Float32Array(nx * ny);
  const w = 10000 / p.n;
  for (let i = 0; i < p.n; i++) {
    const k = Math.round((p.fy[i] - gy0) / C) * nx + Math.round((p.fx[i] - gx0) / C);
    cnt[k] += w;
    dep[k] += w * p.fz[i];
  }
  const blur = (a: Float32Array) => {
    let src = a;
    for (let pass = 0; pass < 4; pass++) {
      const out = new Float32Array(nx * ny);
      const across = pass % 2 === 0;
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          let sum = 0;
          for (let d = -R; d <= R; d++) {
            const xx = across ? x + d : x, yy = across ? y : y + d;
            if (xx >= 0 && yy >= 0 && xx < nx && yy < ny) sum += src[yy * nx + xx];
          }
          out[y * nx + x] = sum / (2 * R + 1);
        }
      src = out;
    }
    return src;
  };
  const f = blur(cnt), fz = blur(dep);
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < nx && y < ny && f[y * nx + x] > T;

  // from his top left, clockwise round him
  let sx = -1, sy = -1;
  find: for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++)
      if (inside(x, y)) {
        sx = x;
        sy = y;
        break find;
      }
  if (sx < 0) return new Float32Array(0);
  const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1]; // E, SE, S, ... NE
  const cells: number[] = [];
  for (let x = sx, y = sy, look = 7, steps = 0; steps < nx * ny; steps++) {
    cells.push(x, y);
    let d = -1;
    for (let k = 0; k < 8; k++) {
      const dd = (look + k) % 8;
      if (inside(x + DX[dd], y + DY[dd])) {
        d = dd;
        break;
      }
    }
    if (d < 0) break;
    x += DX[d];
    y += DY[d];
    look = (d + (d % 2 ? 6 : 7)) % 8;
    if (x === sx && y === sy) break;
  }

  // eased along its length (twice over nine cells), then every other point kept
  const m = cells.length / 2;
  let ex = new Float32Array(m), ey = new Float32Array(m), ez = new Float32Array(m);
  for (let j = 0; j < m; j++) {
    const k = cells[j * 2 + 1] * nx + cells[j * 2];
    ex[j] = gx0 + cells[j * 2] * C;
    ey[j] = gy0 + cells[j * 2 + 1] * C;
    ez[j] = fz[k] / f[k];
  }
  const ease = (a: Float32Array) => {
    const o = new Float32Array(m);
    for (let j = 0; j < m; j++) {
      let sum = 0;
      for (let d = -4; d <= 4; d++) sum += a[(j + d + m) % m];
      o[j] = sum / 9;
    }
    return o;
  };
  for (let pass = 0; pass < 2; pass++) [ex, ey, ez] = [ease(ex), ease(ey), ease(ez)];
  const e = new Float32Array(Math.floor(m / 2) * 3);
  for (let j = 0; j < e.length / 3; j++) e.set([ex[j * 2], ey[j * 2], ez[j * 2]], j * 3);
  return e;
}

// each set is fetched and decoded once, however many figures use it
const sets = new Map<string, Promise<Points>>();
export function loadSet(url: string): Promise<Points> {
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

/** Somewhere for every particle to go: a place each, in canvas px, and (for the logo) which part it is. */
export type Places = { x: Float32Array; y: Float32Array; part?: Uint8Array; size: number };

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
  /** a seam down the canvas (px): past it he is photo and film's warm light */
  seam?: (W: number) => number;
  /** drawn once and left, looking at nobody (the studio's previews of the welcome). setActive(true) draws it again */
  still?: boolean;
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
  /** every particle leaves for its own place. Resolves when they are there (at once if there is nothing to move) */
  gather: (to: (n: number, W: number, H: number) => Places, ms: number) => Promise<void>;
  /** and from there they are let go, drifting off and shrinking away */
  scatter: (ms: number) => void;
  /** load the points (once); resolves when they are in */
  prepare: () => Promise<void>;
  destroy: () => void;
};

export function runPortrait(o: PortraitOptions): Portrait {
  const { canvas } = o;
  const ctx = canvas.getContext("2d")!;
  const reduced = o.still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  // by colour and depth: his four tones at three depths, the same again past the seam, then the logo's three parts
  const counts = new Int32Array(27);
  const starts = new Int32Array(27);
  const glows = o.seam ? WARM.map((c) => glowSprite(c, 12)) : [];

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
  let going: null | { to: Places; t0: number; ms: number; done?: () => void; loose?: { t0: number; ms: number } } = null;

  const wake = () => {
    if (!raf && pts && active && (visible || flight || going) && !document.hidden) raf = requestAnimationFrame(frame);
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
    const repel = mouse && !flying && !going ? 46 : 0;
    const gone = going ? clamp((now - going.t0) / going.ms, 0, 1) : 0; // how far through leaving for their places
    const seamX = o.seam ? o.seam(W) : Infinity;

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
      size *= 0.7 + 0.3 * persp;

      // leaving him for a place of its own, on a bow, in its turn
      let part = -1;
      if (going) {
        const { to, loose } = going;
        const k = easeInOut(clamp((gone - p.delay[i] * 0.4) / 0.6, 0, 1));
        const ex = to.x[i] - px, ey = to.y[i] - py;
        const bow = Math.sin(Math.PI * k) * 0.2 * p.arc[i];
        px += ex * k - ey * bow;
        py += ey * k + ex * bow;
        size += (to.size - size) * k;
        if (to.part && k > 0.35 + 0.5 * (p.seed[i] / 100)) part = to.part[i];
        // let go: off on its own way, shrinking as it goes
        if (loose) {
          const q = easeOut(clamp((now - loose.t0) / loose.ms - p.seed[i] * 0.003, 0, 1));
          const th = p.seed[i] * 6.283 + q * p.arc[i];
          px += Math.cos(th) * q * W * (0.05 + 0.16 * p.delay[i]);
          py += Math.sin(th) * q * W * (0.05 + 0.13 * p.delay[i]);
          size *= 1 - q;
        }
      }

      screenX[i] = px;
      screenY[i] = py;
      sizes[i] = size;
      const b = part >= 0 ? 24 + part : (px > seamX ? 12 : 0) + p.tone[i] * 3 + (rz < -0.06 ? 0 : rz < 0.14 ? 1 : 2);
      bucket[i] = b;
      counts[b]++;
    }

    // group by colour and depth, far to near, so each group is one fillStyle
    let at = 0;
    for (let b = 0; b < counts.length; b++) {
      starts[b] = at;
      at += counts[b];
    }
    const fill = starts.slice();
    for (let i = 0; i < n; i++) order[fill[bucket[i]]++] = i;

    // On paper, his own dark ground, cut out round him a little wide, as a print is cut out: a smooth
    // curve through his outline (each point a control point, through the midpoints). It turns with him
    // and fades in as he forms, and in flight it leaves with him from one place and settles under him at
    // the other. The foot of it, with him, is dissolved into the paper after he is drawn (vignette)
    let underA = 0, underB = 0;
    if (isLight() && p.edge.length) {
      const formed = reduced || st.introT0 === -2 ? 1 : easeOut(clamp((introAt - 500) / 1400, 0, 1));
      underA = flying ? 1 - clamp(mix / 0.4, 0, 1) : 0;
      underB = (flying ? clamp((mix - 0.6) / 0.4, 0, 1) : formed) * (1 - clamp(gone / 0.35, 0, 1));
    }
    const cutout = (L: Layout, alpha: number) => {
      if (alpha < 0.01) return;
      const e = p.edge, m = e.length / 3;
      const at = (j: number, xy: 0 | 1) => {
        const k = (j % m) * 3;
        const ex = e[k] * cyw + e[k + 2] * syw;
        const persp = CAM / (CAM - (-e[k] * syw + e[k + 2] * cyw));
        return xy ? L.cy + e[k + 1] * L.U * persp : L.cx + ex * L.U * persp;
      };
      ctx.beginPath();
      ctx.moveTo((at(0, 0) + at(1, 0)) / 2, (at(0, 1) + at(1, 1)) / 2);
      for (let j = 1; j <= m; j++) ctx.quadraticCurveTo(at(j, 0), at(j, 1), (at(j, 0) + at(j + 1, 0)) / 2, (at(j, 1) + at(j + 1, 1)) / 2);
      ctx.closePath();
      ctx.fillStyle = GROUND;
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    if (underA) cutout(A, underA);
    if (underB) cutout(B, underB);

    // over bare paper in flight: deeper toward the middle of the trip, light again as it lands
    const paper = !isLight() ? 0 : flying ? Math.sin(Math.PI * mix) : going ? clamp(gone / 0.4, 0, 1) : 0;
    const deepen = (from: number[][], to: number[][]) => from.map((c, k) => `rgb(${c.map((v, j) => Math.round(v + (to[k][j] - v) * paper)).join(" ")})`);
    const tones = paper ? deepen(TONES_RGB, LIGHT_RGB) : TONES;
    const warm = paper ? deepen(WARM_RGB, WARM_LIGHT_RGB) : WARM;
    for (const depth of [0, 1, 2]) {
      for (let tone = 3; tone >= 0; tone--) {
        const b = tone * 3 + depth;
        if (!counts[b]) continue;
        ctx.fillStyle = tones[tone];
        ctx.globalAlpha = ALPHA[depth] * fade;
        for (let k = starts[b], end = starts[b] + counts[b]; k < end; k++) {
          const i = order[k];
          // engineer pixels snap to a half pixel grid: tidy, mechanical
          const sz = sizes[i];
          ctx.fillRect(Math.round(screenX[i] * 2) / 2 - sz / 2, Math.round(screenY[i] * 2) / 2 - sz / 2, sz, sz);
        }
      }
      // past the seam: soft round light (over bare paper, plain ink)
      for (let tone = 3; tone >= 0 && o.seam; tone--) {
        const b = 12 + tone * 3 + depth;
        if (!counts[b]) continue;
        ctx.fillStyle = warm[tone];
        ctx.globalAlpha = ALPHA[depth] * fade;
        for (let k = starts[b], end = starts[b] + counts[b]; k < end; k++) {
          const i = order[k];
          const sz = sizes[i] * (paper ? 1 : 2.1);
          if (paper) ctx.fillRect(screenX[i] - sz / 2, screenY[i] - sz / 2, sz, sz);
          else ctx.drawImage(glows[tone], screenX[i] - sz / 2, screenY[i] - sz / 2, sz, sz);
        }
      }
    }
    // those that have become the logo, each in its part's colour
    (isLight() ? [light.deepCyan, light.amber, light.rec] : [dark.cyan, dark.gold, dark.rec]).forEach((colour, part) => {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 1;
      for (let k = starts[24 + part], end = k + counts[24 + part]; k < end; k++) {
        const i = order[k];
        ctx.fillRect(screenX[i] - sizes[i] / 2, screenY[i] - sizes[i] / 2, sizes[i], sizes[i]);
      }
    });
    ctx.globalAlpha = 1;

    // the vignette: below his chest and out past his shoulders, the ground and he fade into the paper
    // together, on an oval, as an old portrait is vignetted (on paper only)
    const vignette = (L: Layout, alpha: number) => {
      if (alpha < 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = alpha;
      ctx.translate(L.cx + FADE.x * L.U, L.cy + FADE.y * L.U);
      ctx.scale(FADE.rx * L.U, FADE.ry * L.U);
      const g = ctx.createRadialGradient(0, 0, FADE.from, 0, 0, 1);
      g.addColorStop(0, "rgb(0 0 0 / 0)");
      g.addColorStop(0.45, "rgb(0 0 0 / 0.3)");
      g.addColorStop(1, "#000");
      ctx.fillStyle = g;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    };
    if (underA) vignette(A, underA);
    if (underB) vignette(B, underB);

    if (flight && mix >= 1) {
      const done = flight.done;
      flight = null;
      done?.();
    }
    if (going?.done && gone >= 1) {
      const done = going.done;
      going.done = undefined;
      done();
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

  const load = (): Promise<void> =>
    loadSet(o.src)
      .then((p) => {
        if (pts) return;
        pts = p;
        const n = p.n;
        order = new Int32Array(n);
        bucket = new Uint8Array(n);
        offX = new Float32Array(n);
        offY = new Float32Array(n);
        screenX = new Float32Array(n);
        screenY = new Float32Array(n);
        sizes = new Float32Array(n);
        redraw();
      })
      .catch(() => {
        /* the frame and caption stay; the figure just isn't drawn */
      });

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

  // a switch of light or dark brings the cut-out in or out, still figures included
  const ground = new MutationObserver(redraw);
  ground.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- input: where to look ----------
  // the mouse, anywhere on the page: the head turns toward it
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || o.still) return;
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
    if (pe.pointerType === "mouse" || o.still) return;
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
        flight = going = null;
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
    gather: (to, ms) =>
      new Promise((done) => {
        if (reduced || !pts || !active) return done();
        going = { to: to(pts.n, W, H), t0: performance.now(), ms, done };
        wake();
      }),
    scatter: (ms) => {
      if (going) going.loose = { t0: performance.now(), ms };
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
