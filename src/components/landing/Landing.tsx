"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { marks, samplePaths, shapePaths, shapeStroke } from "@/lib/shapes";
import type { Side } from "@/lib/content";
import ScrambleText from "@/components/ScrambleText";
import { Chrome, KayThe, clamp, easeInOut, fitCanvas, glowSprite, smooth } from "./kit";
import { getTiltMode, listenTilt, requestTiltPermission, type TiltMode } from "./tilt";

/*
 * The landing: "both worlds".
 * The split screen is the stage: blueprint on the left, ember on the right, so the two sides
 * read at first glance. One particle mark floats in the middle and turns over as you lean.
 * Its front is </>, its back a camera, and halfway round, edge on to the seam, the particles
 * stand up as the K: the hinge between the two sides.
 * Particles left of the seam are cyan pixels, right of it they glow like bokeh.
 *
 * On phones the turn follows tilt instead: tilt left for </>, right for the camera, level for
 * the K, then tap to go in. Tilting forward and back angles the mark, and the particles have a
 * little weight, so a quick tilt throws them toward the low side before they settle.
 */

const ENG = ["#eaf7ff", "#9fdcff", "#4b7a93"];
const KRE = ["#fff1df", "#f2b562", "#c2603a"];
const K_SCALE = 0.82; // the K is the hinge, not the hero
const MARK_SCALE = 0.8;

// Idle loop: [turn position, hold ms]. 0 = </>, 0.5 = K, 1 = camera.
const IDLE: [number, number][] = [
  [0.5, 2000],
  [0, 3600],
  [0.5, 1500],
  [1, 3600],
];
const IDLE_TOTAL = IDLE.reduce((t, [, ms]) => t + ms, 0);

// Tilt, in degrees from straight (sides level with the ground): nothing happens inside the
// dead zone, and the mark has fully turned to a side by TILT_FULL.
const TILT_DEAD = 6;
const TILT_FULL = 14;
// Particle weight: px of throw per degree of quick tilt, spring back, damping, and the furthest throw.
const SLOSH_KICK = 1.4;
const SLOSH_SPRING = 0.08;
const SLOSH_DAMP = 0.84;
const SLOSH_MAX = 42;

const noSubscribe = () => () => {};
const tiltOffOnServer = (): TiltMode => "off";

function idleTarget(t: number) {
  let m = t % IDLE_TOTAL;
  for (const [f, ms] of IDLE) {
    if (m < ms) return f;
    m -= ms;
  }
  return 0.5;
}

export default function Landing() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [word, setWord] = useState<Side>("engineer");
  const [entering, setEntering] = useState<Side | null>(null);

  const s = useRef({
    f: 0.5, // turn position, see IDLE
    target: 0.5,
    tiltTarget: 0,
    px: -1e4,
    py: -1e4,
    lastMove: -1e9,
    dragging: false,
    dragged: false,
    dragX: 0,
    dragF: 0.5,
    entering: null as Side | null,
    enterT0: 0,
    reduced: false,
    word: "engineer" as Side,
    // phone tilt: latest reading, smoothed value, and whether real readings have arrived
    tiltLive: false,
    rawX: 0,
    rawY: 0,
    tiltX: 0,
    tiltY: 0,
  });

  // "ask" on iPhone (needs a tap and a prompt), "auto" on Android, "off" on desktop or reduced motion
  const tiltMode = useSyncExternalStore(noSubscribe, getTiltMode, tiltOffOnServer);
  const [tiltGranted, setTiltGranted] = useState(false);
  const [tiltAsked, setTiltAsked] = useState(false);
  const [tiltLive, setTiltLive] = useState(false);
  const [pillFaded, setPillFaded] = useState(false);
  const tiltEnabled = tiltMode === "auto" || tiltGranted;

  useEffect(() => {
    if (!tiltEnabled) return;
    const st = s.current;
    return listenTilt((x, y) => {
      st.rawX = x;
      st.rawY = y;
      if (!st.tiltLive) {
        st.tiltLive = true;
        setTiltLive(true);
      }
    });
  }, [tiltEnabled]);

  // once tilt is allowed, the pill reads as plain instruction text for a moment, then fades
  useEffect(() => {
    if (!tiltGranted) return;
    const id = window.setTimeout(() => setPillFaded(true), 4200);
    return () => window.clearTimeout(id);
  }, [tiltGranted]);

  const askForTilt = async () => {
    const ok = await requestTiltPermission();
    setTiltAsked(true);
    if (ok) setTiltGranted(true);
  };

  const enter = useCallback(
    (side: Side) => {
      const st = s.current;
      if (st.entering) return;
      st.entering = side;
      st.enterT0 = performance.now();
      setEntering(side);
      setWord(side);
      window.setTimeout(() => router.push(`/${side}`), st.reduced ? 0 : 1150);
    },
    [router],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const el = root.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !el || !ctx) return;
    const st = s.current;
    st.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    router.prefetch("/engineer");
    router.prefetch("/kreative");

    const small = window.innerWidth < 768;
    const N = small ? 1500 : 2800;
    const A = samplePaths(marks.code, N, { stroke: 2.4, res: 180 });
    const B = samplePaths(marks.camera, N, { stroke: 1.8, res: 200 });
    const K = samplePaths(shapePaths.k, N, { stroke: shapeStroke.k ?? 3.4, res: 180 });

    // Three poses per particle, each stored so that the turn angle at that pose shows it face on:
    // </> at 0, K at a quarter turn, camera at a half turn.
    const ax = new Float32Array(N), ay = new Float32Array(N), az = new Float32Array(N);
    const kx = new Float32Array(N), ky = new Float32Array(N), kz = new Float32Array(N);
    const bx = new Float32Array(N), by = new Float32Array(N), bz = new Float32Array(N);
    const d1 = new Float32Array(N), d2 = new Float32Array(N), seed = new Float32Array(N);
    const swirl = new Float32Array(N * 3);
    const offX = new Float32Array(N), offY = new Float32Array(N);
    const weight = new Float32Array(N); // how far each particle gets thrown by a quick tilt
    for (let i = 0; i < N; i++) {
      ax[i] = A[i * 2] * MARK_SCALE;
      ay[i] = A[i * 2 + 1] * MARK_SCALE;
      az[i] = (Math.random() - 0.5) * 0.12;
      const kxl = K[i * 2] * K_SCALE;
      const kzl = (Math.random() - 0.5) * 0.26;
      kx[i] = -kzl; // pre-rotated a quarter turn back
      ky[i] = K[i * 2 + 1] * K_SCALE;
      kz[i] = kxl;
      bx[i] = -B[i * 2] * MARK_SCALE; // pre-mirrored for the half turn
      by[i] = B[i * 2 + 1] * MARK_SCALE;
      bz[i] = -(Math.random() - 0.5) * 0.12;
      // each half of the turn dissolves as a wave across the shape
      d1[i] = 0.04 + ((ax[i] + 1) / 2) * 0.3 + Math.random() * 0.1;
      d2[i] = 0.04 + ((1 - K[i * 2]) / 2) * 0.3 + Math.random() * 0.1;
      seed[i] = Math.random() * 1000;
      swirl[i * 3] = Math.random() - 0.5;
      swirl[i * 3 + 1] = Math.random() - 0.6;
      swirl[i * 3 + 2] = Math.random() - 0.5;
      weight[i] = 0.35 + Math.random() * 0.65;
    }

    const sprites = KRE.map((c) => glowSprite(c, 14));
    let W = 0, H = 0;
    const resize = () => ({ W, H } = fitCanvas(canvas, ctx));
    resize();
    window.addEventListener("resize", resize);

    const buckets: number[][] = Array.from({ length: 6 }, () => []);
    const sx = new Float32Array(N), sy = new Float32Array(N), ss = new Float32Array(N);
    let tilt = 0;
    const slosh = { x: 0, y: 0, vx: 0, vy: 0 };
    let raf = 0;
    const t0 = performance.now();

    const loop = (now: number) => {
      const mobile = W < 768;
      // with tilt the phone is the controller, so the idle loop stays off
      const idle = !st.tiltLive && now - st.lastMove > 3200 && !st.dragging;

      if (st.tiltLive) {
        const lastX = st.tiltX, lastY = st.tiltY;
        st.tiltX += (st.rawX - st.tiltX) * 0.35;
        st.tiltY += (st.rawY - st.tiltY) * 0.35;
        // particles have weight: a quick tilt throws them toward the low side, then they settle
        slosh.vx = (slosh.vx + (st.tiltX - lastX) * SLOSH_KICK - slosh.x * SLOSH_SPRING) * SLOSH_DAMP;
        slosh.vy = (slosh.vy + (st.tiltY - lastY) * SLOSH_KICK * 0.5 - slosh.y * SLOSH_SPRING) * SLOSH_DAMP;
        slosh.x = clamp(slosh.x + slosh.vx, -SLOSH_MAX, SLOSH_MAX);
        slosh.y = clamp(slosh.y + slosh.vy, -SLOSH_MAX, SLOSH_MAX);
      }

      let target = st.target;
      if (st.entering) target = st.entering === "engineer" ? 0 : 1;
      else if (st.tiltLive) {
        // tilt left: </> (0), level: the K (0.5), tilt right: camera (1)
        const t = st.tiltX;
        target = t < 0 ? 0.5 - 0.5 * smooth(TILT_DEAD, TILT_FULL, -t) : 0.5 + 0.5 * smooth(TILT_DEAD, TILT_FULL, t);
        // tipping the phone toward or away from you angles the mark, like an object in your hand
        st.tiltTarget = clamp(-st.tiltY / 40, -1, 1) * 0.45;
      } else if (idle && !st.reduced) target = idleTarget(now - t0);
      const ease = st.reduced ? 1 : st.dragging ? 0.25 : st.tiltLive ? 0.17 : 0.065;
      st.f += (target - st.f) * ease;
      tilt += ((idle ? 0 : st.tiltTarget) - tilt) * 0.06;
      const f = clamp(st.f, 0, 1);

      if (!st.entering) {
        // the word swaps as soon as the mark starts turning away from the K toward a side
        const next: Side | null = f < 0.44 ? "engineer" : f > 0.56 ? "kreative" : null;
        if (next && next !== st.word) {
          st.word = next;
          setWord(next);
        }
      }

      // the seam: leans so the face that is showing gets its whole world behind it
      const ek = st.entering ? clamp((now - st.enterT0) / 1000, 0, 1) : 0;
      const lean = (0.5 - f) * 2; // +1 engineer
      let split = 50 + lean * (mobile ? 32 : 17);
      if (st.entering) {
        const full = st.entering === "engineer" ? 100 : 0;
        split += (full - split) * smooth(0.2, 1, ek);
      }
      el.style.setProperty("--split", `${split.toFixed(2)}%`);
      const seamX = (split / 100) * W;

      // the turn, plus a little handheld sway
      const sway = st.reduced ? 0 : Math.sin((now - t0) / 2300) * 0.12;
      const a = f * Math.PI + sway;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ct = Math.cos(tilt), stl = Math.sin(tilt);

      const cx = W / 2;
      const cy = H * 0.4;
      const R = mobile ? Math.min(W * 0.48, H * 0.27) : Math.min(W * 0.3, H * 0.28);
      const blow = ek * ek * 9;
      const fade = 1 - smooth(0.35, 1, ek);
      const repelR = mobile || st.entering ? 0 : 80;
      const f2 = f * 2;

      for (const b of buckets) b.length = 0;
      for (let i = 0; i < N; i++) {
        let m1: number, m2: number;
        if (st.reduced) {
          m1 = f2 >= 0.5 ? 1 : 0;
          m2 = f2 - 1 >= 0.5 ? 1 : 0;
        } else {
          m1 = clamp((f2 - d1[i]) / 0.55, 0, 1);
          m2 = clamp((f2 - 1 - d2[i]) / 0.55, 0, 1);
        }
        const e1 = easeInOut(m1);
        const e2 = easeInOut(m2);
        const burst = (Math.sin(Math.PI * m1) + Math.sin(Math.PI * m2)) * 0.45 + blow;
        const x1 = ax[i] + (kx[i] - ax[i]) * e1;
        const y1 = ay[i] + (ky[i] - ay[i]) * e1;
        const z1 = az[i] + (kz[i] - az[i]) * e1;
        let x = x1 + (bx[i] - x1) * e2 + swirl[i * 3] * burst;
        let y = y1 + (by[i] - y1) * e2 + swirl[i * 3 + 1] * burst;
        const z = z1 + (bz[i] - z1) * e2 + swirl[i * 3 + 2] * burst;
        if (!st.reduced) {
          x += Math.sin(now / 900 + seed[i]) * 0.004;
          y += Math.cos(now / 1100 + seed[i]) * 0.004;
        }

        // rotate about Y (the turn), then X (cursor tilt)
        const rx = x * ca + z * sa;
        let rz = -x * sa + z * ca;
        const ry = y * ct - rz * stl;
        rz = y * stl + rz * ct;
        const persp = 3 / (3 + rz);
        if (persp <= 0) continue;
        let px = cx + rx * R * persp;
        let py = cy + ry * R * persp;

        // the cursor pushes particles aside, and they ease back
        let pushX = 0, pushY = 0;
        if (repelR) {
          const dx = px - st.px, dy = py - st.py;
          const d2q = dx * dx + dy * dy;
          if (d2q < repelR * repelR) {
            const d = Math.sqrt(d2q) || 1;
            const k = (1 - d / repelR) * 24;
            pushX = (dx / d) * k;
            pushY = (dy / d) * k;
          }
        }
        offX[i] += (pushX - offX[i]) * 0.14;
        offY[i] += (pushY - offY[i]) * 0.14;
        px += offX[i] + slosh.x * weight[i];
        py += offY[i] + slosh.y * weight[i];

        sx[i] = px;
        sy[i] = py;
        ss[i] = persp;
        const depth = rz < -0.08 ? 0 : rz < 0.08 ? 1 : 2;
        buckets[(px < seamX ? 0 : 3) + depth].push(i);
      }

      ctx.clearRect(0, 0, W, H);
      const alphas = [1, 0.82, 0.48];
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = ENG[b];
        ctx.globalAlpha = alphas[b] * fade;
        for (const i of buckets[b]) {
          // engineer pixels snap to a half pixel grid: tidy, mechanical
          const sz = 1 + ss[i] * 1.1;
          ctx.fillRect(Math.round(sx[i] * 2) / 2 - sz / 2, Math.round(sy[i] * 2) / 2 - sz / 2, sz, sz);
        }
      }
      ctx.globalCompositeOperation = "lighter";
      for (let b = 0; b < 3; b++) {
        ctx.globalAlpha = alphas[b] * fade * 0.9;
        for (const i of buckets[3 + b]) {
          const sz = 3.2 + ss[i] * 2.4;
          ctx.drawImage(sprites[b], sx[i] - sz / 2, sy[i] - sz / 2, sz, sz);
        }
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [router]);

  // ---------- input ----------
  const onPointerMove = (e: React.PointerEvent) => {
    const st = s.current;
    if (st.entering) return;
    const w = window.innerWidth;
    if (e.pointerType === "mouse") {
      st.px = e.clientX;
      st.py = e.clientY;
      st.lastMove = performance.now();
      // left third: </> (0), middle: the K (0.5), right third: camera (1). Continuous all the way.
      const x = e.clientX / w;
      st.target = x < 0.5 ? 0.5 * smooth(0.26, 0.46, x) : 0.5 + 0.5 * smooth(0.54, 0.74, x);
      st.tiltTarget = (e.clientY / window.innerHeight - 0.5) * -0.5;
    } else if (st.dragging) {
      const dx = e.clientX - st.dragX;
      if (Math.abs(dx) > 10) st.dragged = true;
      st.lastMove = performance.now();
      // with tilt on, the phone turns the mark, not the finger
      if (!st.tiltLive) st.target = clamp(st.dragF - (dx / w) * 0.9, 0, 1);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const st = s.current;
    st.dragging = true;
    st.dragged = false;
    st.dragX = e.clientX;
    st.dragF = st.f;
    st.lastMove = performance.now();
  };

  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    st.target = st.target < 0.3 ? 0 : st.target > 0.7 ? 1 : 0.5;
  };

  const onSideClick = (side: Side) => (e: React.MouseEvent) => {
    e.preventDefault();
    const st = s.current;
    if (st.dragged) {
      st.dragged = false;
      return;
    }
    // tilt, then tap: a tap anywhere goes into the side the phone is tilted to.
    // Level (the K showing), it goes into the half that was tapped.
    if (st.tiltLive) enter(st.f < 0.44 ? "engineer" : st.f > 0.56 ? "kreative" : side);
    else enter(side);
  };

  const onFocusSide = (side: Side) => () => {
    const st = s.current;
    st.lastMove = performance.now() + 1e6;
    st.target = side === "engineer" ? 0 : 1;
  };

  return (
    <main
      ref={root}
      className="fixed inset-0 overflow-hidden select-none touch-pan-y"
      style={{ ["--split" as string]: "50%" }}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => {
        s.current.lastMove = performance.now() - 2000;
        s.current.px = s.current.py = -1e4;
      }}
    >
      <Link
        href="/engineer"
        onClick={onSideClick("engineer")}
        onFocus={onFocusSide("engineer")}
        aria-label="Enter Kay the Engineer: software engineering work"
        className="absolute inset-y-0 left-0 overflow-hidden outline-none"
        style={{ width: "var(--split)" }}
      >
        <div className="blueprint absolute inset-y-0 left-0 w-screen">
          <p className="absolute left-5 top-1/2 hidden -translate-y-1/2 font-mono text-[11px] tracking-[0.3em] text-eng-accent md:block">
            ← ENGINEER
          </p>
          <p className="absolute left-4 top-1/2 -translate-y-1/2 rotate-180 font-mono text-[11px] uppercase tracking-[0.35em] text-eng-dim [writing-mode:vertical-rl] md:hidden">
            Engineer
          </p>
        </div>
      </Link>
      <Link
        href="/kreative"
        onClick={onSideClick("kreative")}
        onFocus={onFocusSide("kreative")}
        aria-label="Enter Kay the kreative: photography and film"
        className="kreative absolute inset-y-0 right-0 overflow-hidden outline-none"
        style={{ left: "var(--split)" }}
      >
        <div className="grain absolute inset-y-0 right-0 w-screen overflow-hidden bg-kre-bg">
          <div aria-hidden className="absolute inset-0">
            <span className="leak" style={{ left: "55%", top: "8%", width: "36vw", height: "36vw", background: "#ff7a4d", ["--dur" as string]: "17s" }} />
            <span className="leak" style={{ left: "72%", top: "50%", width: "28vw", height: "28vw", background: "#f2b562", ["--dur" as string]: "21s", ["--dx" as string]: "-10vw" }} />
            <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 75% 45%, transparent 30%, rgb(10 5 3 / 0.85) 100%)" }} />
          </div>
          <p className="absolute right-5 top-1/2 hidden -translate-y-1/2 font-serif text-lg italic text-kre-gold md:block">
            kreative →
          </p>
          <p className="absolute right-4 top-1/2 -translate-y-1/2 font-serif text-lg italic tracking-wide text-kre-ink/80 [writing-mode:vertical-rl] md:hidden">
            kreative
          </p>
        </div>
      </Link>

      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-cream/15" style={{ left: "var(--split)" }} />
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

      {/* iPhone: motion access needs a tap and a system prompt. Saying no keeps swipe.
          Once allowed, the pill turns into plain instruction text, then fades. */}
      {tiltMode === "ask" && !(tiltAsked && !tiltGranted) && (
        <button
          type="button"
          onClick={tiltGranted ? undefined : askForTilt}
          onPointerDown={(e) => {
            if (!tiltGranted) e.stopPropagation();
          }}
          tabIndex={tiltGranted ? -1 : 0}
          className={`absolute left-1/2 top-[11%] z-20 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border py-2 font-mono text-[10px] uppercase tracking-[0.25em] transition-all duration-700 ${
            tiltGranted
              ? "pointer-events-none border-transparent bg-transparent px-0 text-cream/60"
              : "border-cream/30 bg-black/35 pl-3 pr-4 text-cream backdrop-blur-sm"
          }`}
          style={{ opacity: entering || pillFaded ? 0 : 1 }}
        >
          {!tiltGranted && (
            <svg viewBox="0 0 24 24" className="size-4 animate-[rock_2.4s_ease-in-out_infinite]" aria-hidden>
              <rect x="7" y="2.5" width="10" height="19" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          )}
          <ScrambleText
            text={tiltGranted ? "Tilt to turn · tap a side" : "Tap for the immersive experience"}
            charset="mixed"
            duration={700}
          />
        </button>
      )}

      <KayThe word={word} hidden={!!entering} />
      <Chrome
        hint={{
          desktop: "← TURN IT OVER · CLICK A SIDE →",
          mobile: tiltLive ? "← TILT TO TURN · TAP A SIDE →" : "← SWIPE TO TURN · TAP A SIDE →",
        }}
      />
    </main>
  );
}
