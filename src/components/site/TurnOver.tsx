"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { marks, sampleLogo, samplePaths } from "@/lib/shapes";
import { dark } from "@/lib/brand";
import { isLight, tones } from "@/lib/theme";
import type { Side } from "@/lib/content";
import { clamp, easeInOut, fitCanvas, glowSprite, smooth } from "@/components/landing/kit";
import { TURN_EVENT, type TurnDetail } from "./TurnLink";

/*
 * Turning the page over, from one side to the other (any TurnLink: the nav's "turn it over",
 * the footer, the about card). It is the landing's move, played across the whole screen:
 *   1. the particles spark from where the link was clicked and gather in the middle as this
 *      side's mark (</> or the camera), while the page goes under this side's ground;
 *   2. the mark turns over, edge on through the K, to the other side's mark, and the ground
 *      turns with it: a seam sweeps across, the other side's ground behind it, and particles
 *      past the seam change from cyan pixels to warm light (or back);
 *   3. the other page loads underneath, and the particles glide off as the ground fades away
 *      to show it.
 * With reduced motion it simply goes to the page.
 */

const ENG = ["#eaf7ff", "#9fdcff", "#4b7a93"];
const KRE = ["#fff1df", "#f2b562", "#c2603a"];
const MARK_SCALE = 0.8;
const K_SCALE = 0.7;

const GATHER_MS = 420; // the particles' flight from the click to the mark
const TURN_AT = 360; // when the turn starts
const TURN_MS = 760;
const PUSH_AT = 820; // when the other page is asked for, so it is there by the time the turn ends
const HOLD_TO = 1180; // the earliest the reveal starts
const REVEAL_MS = 600;
const GIVE_UP = 4500; // reveal anyway if the page is slow to arrive

type Run = Required<TurnDetail> & { from: Side; t0: number; pushed: boolean; arrived: boolean; revealT0: number };

/** Every particle's three poses (as on the landing) and its own timings, built on the first turn. */
function build(small: boolean) {
  const N = small ? 1000 : 1800;
  const A = samplePaths(marks.code, N, { stroke: 2.4, res: 180 });
  const B = samplePaths(marks.camera, N, { stroke: 1.8, res: 200 });
  // the K is the kit's logo, frame and all; at the K each particle takes its part's colour (as on the landing)
  const logo = sampleLogo(N);
  const K = logo.pts;
  const f32 = () => new Float32Array(N);
  const p = {
    N,
    ax: f32(), ay: f32(), az: f32(), kx: f32(), ky: f32(), kz: f32(), bx: f32(), by: f32(), bz: f32(),
    d1: f32(), d2: f32(), seed: f32(), wx: f32(), wy: f32(),
    gather: f32(), leave: f32(), spread: f32(), curl: f32(), startX: f32(), startY: f32(),
    sx: f32(), sy: f32(), ss: f32(), sk: f32(),
    buckets: Array.from({ length: 7 }, () => [] as number[]),
    sprites: KRE.map((c) => glowSprite(c, 14)),
    spritesLight: tones.kre.light.map((c) => glowSprite(c, 14)),
    rec: glowSprite(dark.rec, 14),
    part: logo.part,
    kq: new Float32Array(N).map(() => 0.15 + Math.random() * 0.7),
  };
  for (let i = 0; i < N; i++) {
    // </> face on at no turn, the K at a quarter turn, the camera at a half turn
    p.ax[i] = A[i * 2] * MARK_SCALE;
    p.ay[i] = A[i * 2 + 1] * MARK_SCALE;
    p.az[i] = (Math.random() - 0.5) * 0.12;
    p.kx[i] = -(Math.random() - 0.5) * 0.26;
    p.ky[i] = K[i * 2 + 1] * K_SCALE;
    p.kz[i] = K[i * 2] * K_SCALE;
    p.bx[i] = -B[i * 2] * MARK_SCALE;
    p.by[i] = B[i * 2 + 1] * MARK_SCALE;
    p.bz[i] = -(Math.random() - 0.5) * 0.12;
    p.d1[i] = 0.04 + ((p.ax[i] + 1) / 2) * 0.3 + Math.random() * 0.1;
    p.d2[i] = 0.04 + ((1 - K[i * 2]) / 2) * 0.3 + Math.random() * 0.1;
    p.seed[i] = Math.random() * 1000;
    p.wx[i] = Math.random() - 0.5;
    p.wy[i] = Math.random() - 0.6;
    p.gather[i] = Math.random() * 160;
    p.leave[i] = (1 - Math.min(1, Math.hypot(K[i * 2], K[i * 2 + 1]))) * 160 + Math.random() * 100;
    p.spread[i] = 2 + Math.random() * 4;
    p.curl[i] = (Math.random() - 0.5) * 1.8;
  }
  return p;
}

export default function TurnOver() {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run | null>(null);
  const parts = useRef<ReturnType<typeof build> | null>(null);
  const [active, setActive] = useState(false);

  // links can turn the page once this is here
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.turnReady = "";
    const onTurn = (e: Event) => {
      if (run.current) return;
      const d = (e as CustomEvent<TurnDetail>).detail;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(`/${d.to}`);
        return;
      }
      const from: Side = d.to === "engineer" ? "kreative" : "engineer";
      run.current = { ...d, from, t0: performance.now(), pushed: false, arrived: false, revealT0: 0 };
      setActive(true);
    };
    window.addEventListener(TURN_EVENT, onTurn);
    return () => {
      delete root.dataset.turnReady;
      window.removeEventListener(TURN_EVENT, onTurn);
    };
  }, [router]);

  // the other page has arrived under the turn
  useEffect(() => {
    const r = run.current;
    if (r && pathname === `/${r.to}`) r.arrived = true;
  }, [pathname]);

  // on either side, have the other one ready
  useEffect(() => {
    if (pathname === "/engineer") router.prefetch("/kreative");
    if (pathname === "/kreative") router.prefetch("/engineer");
  }, [pathname, router]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const el = rootRef.current;
    const ctx = canvas?.getContext("2d");
    const r = run.current;
    if (!canvas || !el || !ctx || !r) return;
    const p = (parts.current ??= build(window.innerWidth < 768));
    let { W, H } = fitCanvas(canvas, ctx);
    const onResize = () => ({ W, H } = fitCanvas(canvas, ctx));
    window.addEventListener("resize", onResize);

    // the particles start as a little cloud where the link was clicked
    for (let i = 0; i < p.N; i++) {
      p.startX[i] = r.x + (Math.random() - 0.5) * 40;
      p.startY[i] = r.y + (Math.random() - 0.5) * 16;
    }
    const fromF = r.from === "engineer" ? 0 : 1;
    const toF = 1 - fromF;
    const sweep = r.to === "engineer" ? 1 : -1; // the way the seam sweeps

    let raf = 0;
    const frame = (now: number) => {
      const t = now - r.t0;
      if (!r.pushed && t >= PUSH_AT) {
        r.pushed = true;
        router.push(`/${r.to}`);
      }
      if (!r.revealT0 && t >= HOLD_TO && (r.arrived || t > GIVE_UP)) r.revealT0 = now;
      const rvMs = r.revealT0 ? now - r.revealT0 : 0;
      const rv = rvMs / REVEAL_MS;

      // the turn, and the ground turning with it: this side's ground left of the seam
      const f = fromF + (toF - fromF) * easeInOut(clamp((t - TURN_AT) / TURN_MS, 0, 1));
      const split = (1 - f) * 100;
      el.style.setProperty("--turn-split", `${split.toFixed(2)}%`);
      el.style.setProperty("--turn-seam", smooth(0, 4, Math.min(split, 100 - split)).toFixed(2));
      el.style.setProperty("--turn-ground", (smooth(0, 320, t) * (1 - smooth(0.1, 1, rv))).toFixed(3));
      const seamX = (split / 100) * W;

      const mobile = W < 768;
      const R = mobile ? Math.min(W * 0.42, H * 0.25) : Math.min(W * 0.3, H * 0.28);
      const cx = W / 2;
      const cy = H / 2;
      const a = f * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const f2 = f * 2;
      const kNear = 1 - smooth(0.03, 0.11, Math.abs(f - 0.5)); // 1 with the K face on
      for (const b of p.buckets) b.length = 0;

      for (let i = 0; i < p.N; i++) {
        // the mark, mid-turn: the same dissolve and re-form as the landing
        const m1 = clamp((f2 - p.d1[i]) / 0.55, 0, 1);
        const m2 = clamp((f2 - 1 - p.d2[i]) / 0.55, 0, 1);
        const e1 = easeInOut(m1);
        const e2 = easeInOut(m2);
        const burst = (Math.sin(Math.PI * m1) + Math.sin(Math.PI * m2)) * 0.45;
        const x1 = p.ax[i] + (p.kx[i] - p.ax[i]) * e1;
        const y1 = p.ay[i] + (p.ky[i] - p.ay[i]) * e1;
        const z1 = p.az[i] + (p.kz[i] - p.az[i]) * e1;
        const x = x1 + (p.bx[i] - x1) * e2 + p.wx[i] * burst + Math.sin(now / 900 + p.seed[i]) * 0.004;
        const y = y1 + (p.by[i] - y1) * e2 + p.wy[i] * burst + Math.cos(now / 1100 + p.seed[i]) * 0.004;
        const z = z1 + (p.bz[i] - z1) * e2;
        const rx = x * ca + z * sa;
        const rz = -x * sa + z * ca;
        const persp = 3 / (3 + rz);
        let px = cx + rx * R * persp;
        let py = cy + y * R * persp;

        // gathering: from the click to the mark, quick off the mark and settling in. A particle
        // only shows once it sets off, small at first, so the stream grows out of the link
        // rather than sitting on it as a block
        if (t < p.gather[i]) continue;
        const g = clamp((t - p.gather[i]) / GATHER_MS, 0, 1);
        let sk = 1;
        if (g < 1) {
          const ge = 1 - (1 - g) * (1 - g) * (1 - g);
          px = p.startX[i] + (px - p.startX[i]) * ge;
          py = p.startY[i] + (py - p.startY[i]) * ge;
          sk = 0.3 + 0.7 * smooth(0, 0.4, g);
        }

        // the reveal: each particle lets go in turn and glides off, shrinking as it goes
        if (rvMs > 0) {
          const tl = clamp((rvMs - p.leave[i]) / (REVEAL_MS * 0.75), 0, 1);
          const o = 1 - (1 - tl) * (1 - tl) * (1 - tl);
          const th = o * p.curl[i];
          const c = Math.cos(th);
          const s = Math.sin(th);
          px += ((p.wx[i] * c - p.wy[i] * s) * p.spread[i] * o + sweep * o * 0.4) * R;
          py += (p.wx[i] * s + p.wy[i] * c) * p.spread[i] * o * R;
          sk = 1 - o * 0.6;
        }
        p.sk[i] = sk;

        p.sx[i] = px;
        p.sy[i] = py;
        p.ss[i] = persp;
        const depth = rz < -0.08 ? 0 : rz < 0.08 ? 1 : 2;
        const part = p.part[i];
        p.buckets[kNear > p.kq[i] ? (part === 2 ? 6 : part * 3 + depth) : (px < seamX ? 0 : 3) + depth].push(i);
      }

      ctx.clearRect(0, 0, W, H);
      const fade = 1 - smooth(0.45, 1, rv);
      const alphas = [1, 0.82, 0.48];
      const light = isLight();
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = (light ? tones.eng.light : ENG)[b];
        ctx.globalAlpha = alphas[b] * fade;
        for (const i of p.buckets[b]) {
          const sz = (1 + p.ss[i] * 1.1) * p.sk[i];
          ctx.fillRect(Math.round(p.sx[i] * 2) / 2 - sz / 2, Math.round(p.sy[i] * 2) / 2 - sz / 2, sz, sz);
        }
      }
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      for (let b = 0; b < 3; b++) {
        ctx.globalAlpha = alphas[b] * fade * 0.9;
        for (const i of p.buckets[3 + b]) {
          const sz = (3.2 + p.ss[i] * 2.4) * p.sk[i];
          ctx.drawImage((light ? p.spritesLight : p.sprites)[b], p.sx[i] - sz / 2, p.sy[i] - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = fade;
      for (const i of p.buckets[6]) {
        const sz = (3.6 + p.ss[i] * 2.4) * p.sk[i];
        ctx.drawImage(p.rec, p.sx[i] - sz / 2, p.sy[i] - sz / 2, sz, sz);
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      if (rv >= 1) {
        run.current = null;
        setActive(false);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [active, router]);

  return (
    <div ref={rootRef} aria-hidden className={`fixed inset-0 z-[100] ${active ? "" : "hidden"}`}>
      {/* the ground: this side's left of the seam, the other side's right of it */}
      <div className="absolute inset-0" style={{ opacity: "var(--turn-ground, 0)" }}>
        <div className="blueprint absolute inset-0" style={{ clipPath: "inset(0 calc(100% - var(--turn-split, 50%)) 0 0)" }} />
        <div
          className="absolute inset-0 bg-kre-bg"
          style={{
            clipPath: "inset(0 0 0 var(--turn-split, 50%))",
            backgroundImage: "radial-gradient(120% 90% at 70% 40%, color-mix(in srgb, var(--warm) 14%, transparent), transparent 60%)",
          }}
        />
        <div className="absolute inset-y-0 w-px bg-cream/25" style={{ left: "var(--turn-split, 50%)", opacity: "var(--turn-seam, 0)" }} />
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
