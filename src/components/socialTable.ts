import type { SocialShape } from "@/lib/content";
import { sampleLogo, sampleShape } from "@/lib/shapes";
import { dark } from "@/lib/brand";
import { isLight } from "@/lib/theme";

/*
 * The turntable under "Find me elsewhere" (SocialMorph.tsx draws the labels and buttons; this
 * draws the sculptures). Every social is a particle sculpture, and all of them stand on the
 * table at once: the one in focus in the middle, big, on its pedestal; its neighbours either
 * side, smaller, further back, dimmer and turned a little toward it; any others out of sight
 * behind. turnTo() turns the table to a stop, counted on without wrapping, so it always turns
 * the short way. On the way the particles loosen, and they settle again on arrival (after
 * igloo.inc's dissolving sculptures). With reduced motion it goes straight to the stop.
 */

export type TablePalette = { near: string; mid: string; far: string; ring: string; mono: boolean; light?: Omit<TablePalette, "mono" | "light"> };

export const SIDE = 0.36; // where the neighbours stand: this share of the width either side of centre
const TURN_MS = 1150; // one stop of the table

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Options = {
  canvas: HTMLCanvasElement;
  shapes: SocialShape[];
  pal: TablePalette;
  /** a click on a neighbour: -1 the left one, 1 the right one */
  onSide: (dir: number) => void;
  /** whether the table is on screen (it only draws while it is) */
  onVisible: (on: boolean) => void;
};

export function runTable({ canvas, shapes: kinds, pal, onSide, onVisible }: Options) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { turnTo: () => {}, destroy: () => {} };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.innerWidth < 768;
  const N = small ? 1000 : 1900;
  const count = kinds.length;

  // every sculpture, sampled once. Kay's own is the kit's logo, frame and all, its dot in rec red.
  const parts = kinds.map((kind) => (kind === "k" ? sampleLogo(N) : null));
  const shapes = kinds.map((kind, k) => {
    const pts = parts[k]?.pts ?? sampleShape(kind as Exclude<typeof kind, "k">, N);
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      out[i * 3] = pts[i * 2];
      out[i * 3 + 1] = pts[i * 2 + 1];
      out[i * 3 + 2] = (Math.random() - 0.5) * (kind === "k" ? 0.34 : 0.22);
    }
    return out;
  });

  // each particle's own randomness: its drift, how it loosens in a turn, when it lets go, and
  // whether it is kept when its sculpture is small and far away
  const seed = new Float32Array(N);
  const keep = new Float32Array(N);
  const delay = new Float32Array(N);
  const swirl = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    seed[i] = Math.random() * 1000;
    keep[i] = Math.random();
    delay[i] = Math.random();
    swirl[i * 3] = Math.random() - 0.5;
    swirl[i * 3 + 1] = Math.random() - 0.65;
    swirl[i * 3 + 2] = Math.random() - 0.5;
  }

  let ph = 0; // the table's turn right now, in stops
  let from = 0;
  let target = 0;
  let t0 = -1e9;
  const turnTo = (p: number) => {
    from = ph;
    target = p;
    t0 = performance.now();
    if (reduced) ph = from = target;
  };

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

  // which neighbour a point on the canvas is over: -1 left, 1 right, 0 neither
  const sideAt = (clientX: number) => {
    const r = canvas.getBoundingClientRect();
    const dx = clientX - r.left - r.width / 2;
    return Math.abs(dx) > r.width * SIDE * 0.6 ? Math.sign(dx) : 0;
  };
  let mouseX = 0;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    canvas.style.cursor = sideAt(e.clientX) ? "pointer" : "";
  };
  // a click on a neighbour brings it forward
  const onClick = (e: MouseEvent) => {
    const s = sideAt(e.clientX);
    if (s) onSide(s);
  };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("click", onClick);

  const buckets: number[][] = [[], [], [], []];
  const dots: number[] = [];
  const sx = new Float32Array(N);
  const sy = new Float32Array(N);
  const ss = new Float32Array(N);
  const colorsDark = [pal.far, pal.far, pal.mid, pal.near];
  const lp = pal.light ?? pal;
  const colorsLight = [lp.far, lp.far, lp.mid, lp.near];
  let colors = colorsDark;
  const alphas = [0.35, 0.6, 0.85, 1];
  type Stop = { k: number; x: number; y: number; s: number; scale: number; alpha: number; yaw: number; depth: number };
  const stops: Stop[] = [];
  let raf = 0;
  let running = false;
  let rot = 0;

  const draw = (now: number) => {
    colors = isLight() ? colorsLight : colorsDark; // ink on paper in light mode
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H * 0.44;
    // on a narrow screen the one in focus stands a little smaller and its neighbours smaller
    // still, so all three fit with room between them
    const narrow = W < 560;
    const R = Math.min(W * (narrow ? 0.25 : 0.34), H * 0.36);
    const sideX = Math.min(W * SIDE, R * 2.2);
    const sideScale = narrow ? 0.36 : 0.42;

    // the turn: where the table is, and how far into the turn each particle is
    const since = now - t0;
    const turning = !reduced && since < TURN_MS * 1.3;
    ph = turning ? from + (target - from) * easeInOut(clamp(since / TURN_MS, 0, 1)) : target;

    const targetRot = Math.sin(now / 2600) * 0.45 + mouseX * 0.35;
    rot += (targetRot - rot) * 0.05;

    // each sculpture's place on the table: a quarter turn per stop, so the neighbours stand
    // either side and a fourth waits out of sight behind
    stops.length = 0;
    for (let k = 0; k < count; k++) {
      let d = (((k - ph) % count) + count) % count;
      if (d > count / 2) d -= count;
      const a = clamp(d * (Math.PI / 2), -Math.PI, Math.PI);
      const depth = Math.cos(a); // 1 in focus, 0 beside it, -1 behind
      const scale = depth >= 0 ? sideScale + (1 - sideScale) * depth : sideScale + 0.12 * depth;
      const alpha = depth >= 0 ? 0.5 + 0.5 * depth : 0.5 * (1 + depth) * (1 + depth);
      if (alpha < 0.02) continue;
      stops.push({
        k,
        x: cx + Math.sin(a) * sideX,
        y: cy - (1 - depth) * R * 0.1, // further back sits a little higher
        s: R * scale,
        scale,
        alpha,
        yaw: rot * (0.4 + 0.6 * Math.max(depth, 0)) - Math.sin(a) * 0.35, // turned toward the middle
        depth,
      });
    }
    stops.sort((p, q) => p.depth - q.depth); // back to front

    for (const st of stops) {
      // its pedestal
      ctx.save();
      ctx.strokeStyle = isLight() ? lp.ring : pal.ring;
      ctx.lineWidth = 1;
      if (pal.mono) ctx.setLineDash([2, 6]);
      const py = st.y + st.s * 1.17;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.ellipse(st.x, py, st.s * (0.9 + r * 0.32), st.s * (0.12 + r * 0.04), 0, 0, Math.PI * 2);
        ctx.globalAlpha = (1 - r * 0.3) * st.alpha;
        ctx.stroke();
      }
      ctx.restore();

      // its particles: fewer and finer the smaller it stands, so it reads as far away
      const pts = shapes[st.k];
      const cs = Math.cos(st.yaw);
      const sn = Math.sin(st.yaw);
      const kept = Math.pow(st.scale, 1.2);
      for (const b of buckets) b.length = 0;
      dots.length = 0;
      for (let i = 0; i < N; i++) {
        if (keep[i] > kept) continue;
        const j = i * 3;
        let x = pts[j];
        let y = pts[j + 1];
        let z = pts[j + 2];
        if (turning) {
          // loosen on the way, settle on arrival
          const q = clamp((since - delay[i] * TURN_MS * 0.3) / (TURN_MS * 0.9), 0, 1);
          const burst = Math.sin(Math.PI * q) * 0.42;
          x += swirl[j] * burst;
          y += swirl[j + 1] * burst;
          z += swirl[j + 2] * burst;
        }
        // idle breathing
        x += Math.sin(now / 900 + seed[i]) * 0.004;
        y += Math.cos(now / 1100 + seed[i]) * 0.004;
        const rx = x * cs - z * sn;
        const rz = x * sn + z * cs;
        const persp = 2.6 / (2.6 + rz);
        sx[i] = st.x + rx * st.s * persp;
        sy[i] = st.y + y * st.s * persp;
        ss[i] = persp;
        if (parts[st.k]?.part[i] === 2) dots.push(i);
        else buckets[rz < -0.12 ? 3 : rz < 0 ? 2 : rz < 0.12 ? 1 : 0].push(i);
      }
      const fine = 0.5 + 0.5 * st.scale;
      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = colors[b];
        ctx.globalAlpha = alphas[b] * st.alpha;
        for (const i of buckets[b]) {
          const s = (1.15 + ss[i] * 0.9 + (b === 3 ? 0.4 : 0)) * fine;
          ctx.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
        }
      }
      ctx.fillStyle = dark.rec;
      ctx.globalAlpha = st.alpha;
      for (const i of dots) {
        const s = (1.15 + ss[i] * 0.9) * fine;
        ctx.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
    if (running) raf = requestAnimationFrame(draw);
  };

  const io = new IntersectionObserver(([en]) => {
    onVisible(en.isIntersecting);
    if (en.isIntersecting && !running) {
      running = true;
      raf = requestAnimationFrame(draw);
    } else if (!en.isIntersecting) {
      running = false;
      cancelAnimationFrame(raf);
    }
  });
  io.observe(canvas);

  return {
    turnTo,
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("click", onClick);
    },
  };
}
