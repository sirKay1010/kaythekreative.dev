"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { marks, sampleLogo, samplePaths } from "@/lib/shapes";
import { dark } from "@/lib/brand";
import { isLight, tones } from "@/lib/theme";
import { welcoming } from "@/lib/view";
import { landingHint, type Side } from "@/lib/content";
import ScrambleText from "@/components/ScrambleText";
import { Chrome, KayThe, Transport, clamp, easeInOut, fitCanvas, getStill, glowSprite, smooth, subscribeStill, type Word } from "./kit";
import { getTiltMode, listenTilt, requestTiltPermission, type TiltMode } from "./tilt";
import { EngineerWorld, KreativeWorld } from "./Peek";
import { K_SCALE, markAt } from "./mark";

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
 *
 * Both get a wider world than the screen. Leaning toward a side pans it, like looking past
 * the edge of a window: the grid or the light leaks slide over, the mark steps aside and
 * shrinks a little, and pieces of that side fade in at different depths as the view reaches
 * them (Peek.tsx). Leaning further keeps panning, out to three times as far. On desktop the
 * cursor leans: toward a side turns the mark, and on toward the edge goes further out.
 * A small gauge at the top shows the lean, as a phone on phones and a mouse on desktop, with
 * what to do under it (click a side, or tap one). The pause at the foot holds it all still: the mark settles on the nearest face and only turns
 * when it is leaned, and the sway, light, grain and timecode stop (kit.tsx, getStill).
 */

const ENG = tones.eng.dark;
const KRE = tones.kre.dark;
const MARK_SCALE = 0.8;
// Going in: the mark comes apart over ENTER_MS. Each particle leaves in turn (the outer edge
// first), flies FLY_MS: quick off the mark, then a long glide. The page is asked for at PUSH_MS,
// so it arrives as the last of the dust clears rather than after it.
const ENTER_MS = 1150;
const FLY_MS = 850;
const PUSH_MS = 950;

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

// The world is wider than the screen. PEEK is how far the view pans by the time the mark
// has fully turned (share of the screen width). Leaning further keeps panning, out to REACH
// peeks at TILT_FAR degrees, or with the cursor near the edge on desktop. On phones a swipe
// drags the world one to one with the finger.
// PAN_EASE keeps that slow and floaty, like a camera drifting, so the depth reads.
const PEEK = 0.38;
const PEEK_DESK = 0.22; // desktop screens are wide, so a smaller share goes a long way
const REACH = 3;
const PAN_EASE = 0.045;
const TILT_FAR = 38;
const SWIPE = 1 / PEEK; // travel, in peeks, per screen width of finger movement
// How far the seam moves at a full turn (% of the screen), and how the mark makes room:
// it follows the first peek a little, shrinks, then shrinks a touch more out in the world.
const SEAM_MOBILE = 45;
const MARK_FOLLOW = 0.38;
const MARK_SHRINK = 0.22;
const MARK_FAR_SHRINK = 0.1;
const GRID = 240; // the blueprint grid repeats every 240px, so it can pan forever

// Desktop has no tilt, so the cursor stands in: the gauge shows the lean as the tilt it would be.
const leanAsTilt = (travel: number) => {
  const a = Math.abs(travel);
  const deg = a <= 1 ? a * TILT_FULL : TILT_FULL + ((a - 1) / (REACH - 1)) * (TILT_FAR - TILT_FULL);
  return -Math.sign(travel) * deg; // the engineer side is a lean to the left
};

// The kreative side's running timecode, MM:SS:FF at 24 frames a second.
const timecode = (ms: number) => {
  const fr = Math.floor((ms * 24) / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(fr / 1440) % 60)}:${p(Math.floor(fr / 24) % 60)}:${p(fr % 24)}`;
};

const noSubscribe = () => () => {};
const tiltOffOnServer = (): TiltMode => "off";
const stillOffOnServer = () => false;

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
  const readoutRef = useRef<HTMLSpanElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const gaugeNeedleRef = useRef<SVGGElement>(null);
  const gaugeArcRef = useRef<SVGPathElement>(null);
  const [word, setWord] = useState<Word>("k");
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
    dragP: 0, // travel when the drag started
    // phones: how far past a full turn the view has panned (0 to REACH - 1 peeks), and the
    // signed total travel in peeks (+ engineer), which a drag starts from
    extra: 0,
    extraTarget: 0,
    travel: 0,
    entering: null as Side | null,
    enterT0: 0,
    reduced: false,
    still: false, // paused: nothing moves unless it is leaned
    word: "k" as Word,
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
  const still = useSyncExternalStore(subscribeStill, getStill, stillOffOnServer);

  // pausing settles the mark on the nearest face (</>, the K or the camera) and holds it there
  useEffect(() => {
    const st = s.current;
    if (still && !st.still) st.target = st.f < 0.25 ? 0 : st.f > 0.75 ? 1 : 0.5;
    st.still = still;
  }, [still]);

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
      window.setTimeout(() => router.push(`/${side}`), st.reduced ? 0 : PUSH_MS);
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
    st.still = getStill();
    router.prefetch("/engineer");
    router.prefetch("/kreative");

    const small = window.innerWidth < 768;
    const N = small ? 1500 : 2800;
    const A = samplePaths(marks.code, N, { stroke: 2.4, res: 180 });
    const B = samplePaths(marks.camera, N, { stroke: 1.8, res: 200 });
    // the K is the kit's logo, frame and all: as the mark reaches it, each particle takes its part's
    // colour (cyan stem and crop marks, gold "<" and brackets, the rec red dot), each at its own moment
    const logo = sampleLogo(N);
    const K = logo.pts;
    const kq = new Float32Array(N).map(() => 0.15 + Math.random() * 0.7);

    // Three poses per particle, each stored so that the turn angle at that pose shows it face on:
    // </> at 0, K at a quarter turn, camera at a half turn.
    const ax = new Float32Array(N), ay = new Float32Array(N), az = new Float32Array(N);
    const kx = new Float32Array(N), ky = new Float32Array(N), kz = new Float32Array(N);
    const bx = new Float32Array(N), by = new Float32Array(N), bz = new Float32Array(N);
    const d1 = new Float32Array(N), d2 = new Float32Array(N), seed = new Float32Array(N);
    const swirl = new Float32Array(N * 3);
    const offX = new Float32Array(N), offY = new Float32Array(N);
    const weight = new Float32Array(N); // how far each particle gets thrown by a quick tilt
    // going in: when each particle lets go, how far it flies, and how much its path curves
    const leave = new Float32Array(N), spread = new Float32Array(N), curl = new Float32Array(N);
    const sk = new Float32Array(N).fill(1); // its size as it flies off and shrinks away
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
      leave[i] = (1 - Math.min(1, Math.hypot(K[i * 2], K[i * 2 + 1]))) * 220 + Math.random() * 120;
      spread[i] = 2.5 + Math.random() * 4.5;
      curl[i] = (Math.random() - 0.5) * 1.8;
    }

    const sprites = KRE.map((c) => glowSprite(c, 14));
    const spritesLight = tones.kre.light.map((c) => glowSprite(c, 14)); // on paper: ink, not light
    let W = 0, H = 0;
    const resize = () => ({ W, H } = fitCanvas(canvas, ctx));
    resize();
    window.addEventListener("resize", resize);

    const buckets: number[][] = Array.from({ length: 7 }, () => []);
    const recSprite = glowSprite(dark.rec, 14);
    const sx = new Float32Array(N), sy = new Float32Array(N), ss = new Float32Array(N);
    let tilt = 0;
    const slosh = { x: 0, y: 0, vx: 0, vy: 0 };
    let raf = 0;
    let t0 = performance.now();
    // the motion that runs by itself (sway and shimmer) fades out when paused, and the
    // timecode only runs while it is playing
    let alive = st.reduced || st.still ? 0 : 1;
    let film = 0;
    let lastNow = t0;
    // CSS vars and readouts are only written when they change, to spare style work on phones
    const written: Record<string, string> = {};
    const setVar = (k: string, v: string) => {
      if (written[k] === v) return;
      written[k] = v;
      el.style.setProperty(k, v);
    };
    const setText = (node: HTMLElement | null, v: string) => {
      if (node && node.textContent !== v) node.textContent = v;
    };

    const loop = (now: number) => {
      // behind the welcome it waits, on the K: the welcome's particles have just become it as the
      // welcome lifts, and from there it starts its turns (Welcome.tsx)
      const greeting = welcoming();
      if (greeting) {
        t0 = lastNow = now;
        st.f = st.target = 0.5;
        st.extra = st.extraTarget = 0;
        st.lastMove = -1e9;
        if (greeting !== "leaving") {
          raf = requestAnimationFrame(loop);
          return;
        }
      }
      const mobile = W < 768;
      // with tilt the phone is the controller, so the idle loop stays off. Out in the wider
      // world the idle loop waits longer, so there is time to read.
      const idle = !st.tiltLive && now - st.lastMove > (st.extra > 0.1 ? 9000 : 3200) && !st.dragging;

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
        // past a full turn, leaning further keeps panning out into that side's world
        st.extraTarget = (REACH - 1) * clamp((Math.abs(t) - TILT_FULL) / (TILT_FAR - TILT_FULL), 0, 1);
        // tipping the phone toward or away from you angles the mark, like an object in your hand
        st.tiltTarget = clamp(-st.tiltY / 40, -1, 1) * 0.45;
      } else if (idle && !st.still) {
        st.extraTarget = 0;
        if (!st.reduced) target = idleTarget(now - t0);
      }
      const aim = st.reduced || st.still ? 0 : 1;
      alive += (aim - alive) * 0.05;
      if (Math.abs(aim - alive) < 0.002) alive = aim; // it lands, rather than easing forever
      if (!st.still) film += now - lastNow;
      lastNow = now;
      const ease = st.reduced ? 1 : st.dragging ? 0.25 : st.tiltLive ? 0.12 : 0.065;
      st.f += (target - st.f) * ease;
      st.extra += (st.extraTarget - st.extra) * (st.reduced ? 1 : st.dragging ? 0.25 : PAN_EASE);
      tilt += ((idle ? 0 : st.tiltTarget) - tilt) * 0.06;
      const f = clamp(st.f, 0, 1);

      if (!st.entering) {
        // the word follows the turn: a side's name as soon as the mark turns toward that side,
        // and on the way back to the K it scrambles to "...", until the mark turns again. The
        // gaps between the bands keep it from flickering when the lean rests near an edge
        const next: Word = f < 0.4 ? "engineer" : f > 0.6 ? "kreative" : Math.abs(f - 0.5) < 0.06 ? "k" : st.word;
        if (next !== st.word) {
          st.word = next;
          setWord(next);
        }
      }

      // entering: how far through the coming apart and the sweep into the chosen side
      const ekMs = st.entering ? now - st.enterT0 : 0;
      const ek = clamp(ekMs / ENTER_MS, 0, 1);
      const sweep = st.entering === "engineer" ? 1 : -1; // the way the seam is sweeping
      const lean = (0.5 - f) * 2; // +1 engineer

      // phones: the world is wider than the screen, and the lean pans it. Leaning toward the
      // engineer side slides everything right, so what lies past the left edge comes into view,
      // and leaning further keeps going. travel is in peeks, + toward the engineer side.
      // On desktop the cursor does the leaning (see onPointerMove).
      const travel = lean + Math.sign(lean) * st.extra * smooth(0.6, 1, Math.abs(lean));
      st.travel = travel;
      const peekFrac = mobile ? PEEK : PEEK_DESK;
      const peek = W * peekFrac;
      const pan = travel * peek;
      const reveal = smooth(0.15, 1, Math.abs(lean));
      setVar("--peek", `${peek.toFixed(1)}px`);
      const tvEng = Math.max(0, travel);
      const tvKre = Math.max(0, -travel);
      setVar("--pan", `${pan.toFixed(1)}px`);
      setVar("--grid-x", `${(((pan % GRID) + GRID) % GRID).toFixed(1)}px`);
      setVar("--tv-eng", tvEng.toFixed(3));
      setVar("--tv-kre", tvKre.toFixed(3));
      if (tvEng > 0.3) {
        setText(readoutRef.current, st.tiltLive ? `${Math.abs(st.tiltX).toFixed(1)}°` : "1:1");
        if (tvEng > 2.5) setText(clockRef.current, new Date().toISOString().slice(11, 16)); // The Gambia runs on GMT
      } else if (tvKre > 0.3) setText(timecodeRef.current, timecode(film));

      // the little phone at the top leans as the real one does, and the arc fills toward a side
      {
        const g = (st.tiltLive ? clamp(st.tiltX, -45, 45) : leanAsTilt(travel)).toFixed(1);
        if (gaugeNeedleRef.current && written.gauge !== g) {
          written.gauge = g;
          gaugeNeedleRef.current?.setAttribute("transform", `rotate(${g} 32 22)`);
          const arc = gaugeArcRef.current;
          if (arc) {
            const r = (clamp(+g, -TILT_FAR, TILT_FAR) * Math.PI) / 180;
            const end = `${(32 + 18 * Math.sin(r)).toFixed(2)} ${(22 - 18 * Math.cos(r)).toFixed(2)}`;
            arc.setAttribute("d", Math.abs(+g) < 0.5 ? "" : `M32 4A18 18 0 0 ${r > 0 ? 1 : 0} ${end}`);
            arc.style.stroke = r < 0 ? "var(--color-eng-accent)" : "var(--color-kre-gold)";
          }
        }
      }

      // the seam leans so the face that is showing gets its whole world behind it, and past a
      // full turn it rides off with the rest of the world
      let split = 50 + lean * (mobile ? SEAM_MOBILE : 17) + (travel - lean) * peekFrac * 100;
      if (st.entering) {
        const full = st.entering === "engineer" ? 100 : 0;
        split += (full - split) * smooth(0.2, 1, ek);
      }
      split = clamp(split, 0, 100);
      setVar("--split", `${split.toFixed(2)}%`);
      setVar("--seam", smooth(0, 1.5, Math.min(split, 100 - split)).toFixed(2));
      const seamX = (split / 100) * W;

      // the turn, plus a little handheld sway
      const sway = Math.sin((now - t0) / 2300) * 0.12 * alive;
      const a = f * Math.PI + sway;
      const ca = Math.cos(a), sa = Math.sin(a);
      const ct = Math.cos(tilt), stl = Math.sin(tilt);

      // the mark steps aside and shrinks to make room. Past a full turn it holds its place, like
      // the thing in your hand, while the world drifts on behind it.
      const mark = markAt(W, H);
      const cx = mark.cx + lean * peek * MARK_FOLLOW;
      const cy = mark.cy;
      const far = smooth(1, 2.5, Math.abs(travel));
      const R = mark.R * (1 - MARK_SHRINK * reveal - MARK_FAR_SHRINK * far);
      const fade = 1 - smooth(0.45, 1, ek);
      const repelR = mobile || st.entering ? 0 : 80;
      const f2 = f * 2;
      const kNear = 1 - smooth(0.03, 0.11, Math.abs(f - 0.5)); // 1 with the K face on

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
        const burst = (Math.sin(Math.PI * m1) + Math.sin(Math.PI * m2)) * 0.45;
        const x1 = ax[i] + (kx[i] - ax[i]) * e1;
        const y1 = ay[i] + (ky[i] - ay[i]) * e1;
        const z1 = az[i] + (kz[i] - az[i]) * e1;
        let x = x1 + (bx[i] - x1) * e2 + swirl[i * 3] * burst;
        let y = y1 + (by[i] - y1) * e2 + swirl[i * 3 + 1] * burst;
        const z = z1 + (bz[i] - z1) * e2 + swirl[i * 3 + 2] * burst;
        if (alive > 0.001) {
          x += Math.sin(now / 900 + seed[i]) * 0.004 * alive;
          y += Math.cos(now / 1100 + seed[i]) * 0.004 * alive;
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

        // going in: each particle lets go in turn and glides off on a curving path, drifting
        // the way the seam sweeps and shrinking as it goes
        if (st.entering && !st.reduced) {
          const tl = clamp((ekMs - leave[i]) / FLY_MS, 0, 1);
          const o = 1 - (1 - tl) * (1 - tl) * (1 - tl);
          const th = o * curl[i];
          const c = Math.cos(th), sn = Math.sin(th);
          const wx = swirl[i * 3], wy = swirl[i * 3 + 1];
          px += ((wx * c - wy * sn) * spread[i] * o + sweep * o * 0.5) * R;
          py += (wx * sn + wy * c) * spread[i] * o * R;
          sk[i] = 1 - o * 0.55;
        }

        sx[i] = px;
        sy[i] = py;
        ss[i] = persp;
        const depth = rz < -0.08 ? 0 : rz < 0.08 ? 1 : 2;
        const p = logo.part[i];
        buckets[kNear > kq[i] ? (p === 2 ? 6 : p * 3 + depth) : (px < seamX ? 0 : 3) + depth].push(i);
      }

      ctx.clearRect(0, 0, W, H);
      const alphas = [1, 0.82, 0.48];
      const light = isLight();
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = (light ? tones.eng.light : ENG)[b];
        ctx.globalAlpha = alphas[b] * fade;
        for (const i of buckets[b]) {
          // engineer pixels snap to a half pixel grid: tidy, mechanical
          const sz = (1 + ss[i] * 1.1) * sk[i];
          ctx.fillRect(Math.round(sx[i] * 2) / 2 - sz / 2, Math.round(sy[i] * 2) / 2 - sz / 2, sz, sz);
        }
      }
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      for (let b = 0; b < 3; b++) {
        ctx.globalAlpha = alphas[b] * fade * 0.9;
        for (const i of buckets[3 + b]) {
          const sz = (3.2 + ss[i] * 2.4) * sk[i];
          ctx.drawImage((light ? spritesLight : sprites)[b], sx[i] - sz / 2, sy[i] - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = fade;
      for (const i of buckets[6]) {
        const sz = (3.6 + ss[i] * 2.4) * sk[i];
        ctx.drawImage(recSprite, sx[i] - sz / 2, sy[i] - sz / 2, sz, sz);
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
      // closer to the edge than that is leaning further: it keeps panning out into that world
      st.extraTarget = (REACH - 1) * clamp(x < 0.5 ? (0.26 - x) / 0.22 : (x - 0.74) / 0.22, 0, 1);
      st.tiltTarget = (e.clientY / window.innerHeight - 0.5) * -0.5;
    } else if (st.dragging) {
      const dx = e.clientX - st.dragX;
      if (Math.abs(dx) > 10) st.dragged = true;
      st.lastMove = performance.now();
      // with tilt on, the phone turns the mark, not the finger. On phones the finger drags the
      // world: the first peek turns the mark, and past that it keeps panning out.
      if (!st.tiltLive) {
        const p = st.dragP + (dx / w) * (w < 768 ? SWIPE : 1.8);
        st.target = 0.5 - clamp(p, -1, 1) / 2;
        st.extraTarget = clamp(Math.abs(p) - 1, 0, REACH - 1);
      }
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    const st = s.current;
    st.dragging = true;
    st.dragged = false;
    st.dragX = e.clientX;
    st.dragP = st.travel || (0.5 - st.f) * 2;
    st.lastMove = performance.now();
  };

  const onPointerUp = () => {
    const st = s.current;
    if (!st.dragging) return;
    st.dragging = false;
    // out in the world the view stays where it was let go; nearer in it settles on a side or the K
    if (st.extraTarget < 0.05) {
      st.extraTarget = 0;
      st.target = st.target < 0.3 ? 0 : st.target > 0.7 ? 1 : 0.5;
    }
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
    st.extraTarget = 0;
  };

  return (
    <main
      ref={root}
      data-still={still || undefined}
      className="fixed inset-0 overflow-hidden select-none touch-pan-y"
      style={{ ["--split" as string]: "50%", ["--pan" as string]: "0px", ["--grid-x" as string]: "0px", ["--peek" as string]: `${PEEK * 100}vw` }}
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
        aria-label="Engineer: enter the engineering side, software engineering work"
        className="absolute inset-y-0 left-0 overflow-hidden outline-none"
        style={{ width: "var(--split)" }}
      >
        {/* the grid repeats every 240px, so a screen-sized strip shifted by the pan (mod 240)
            reads as an endless sheet without a huge layer */}
        <div
          aria-hidden
          className="blueprint absolute inset-y-0 -left-[240px] w-[calc(100vw+480px)] will-change-transform"
          style={{ transform: "translate3d(var(--grid-x), 0, 0)" }}
        />
        {/* the engineer world: it pans with the lean (--pan), and its pieces wait past the left edge */}
        <div
          className="absolute inset-y-0 left-0 w-screen will-change-transform"
          style={{ transform: "translate3d(var(--pan), 0, 0)", ["--tv" as string]: "var(--tv-eng)" }}
        >
          <p
            className="absolute left-5 top-1/2 hidden -translate-y-1/2 font-mono text-[11px] tracking-[0.3em] text-eng-accent md:block"
            style={{ opacity: "calc(1 - var(--tv-eng, 0) * 3)" }}
          >
            ← ENGINEER
          </p>
          <p
            className="absolute left-4 top-1/2 -translate-y-1/2 rotate-180 type-label text-eng-dim [writing-mode:vertical-rl] md:hidden"
            style={{ opacity: "calc(1 - var(--tv-eng, 0) * 3)" }}
          >
            Engineer
          </p>
          <EngineerWorld readoutRef={readoutRef} clockRef={clockRef} />
        </div>
      </Link>
      <Link
        href="/kreative"
        onClick={onSideClick("kreative")}
        onFocus={onFocusSide("kreative")}
        aria-label="kreative: enter the photo and film side, photography and filmmaking"
        className="kreative absolute inset-y-0 right-0 overflow-hidden outline-none"
        style={{ left: "var(--split)" }}
      >
        <div className="grain absolute inset-y-0 right-0 w-screen overflow-hidden bg-kre-bg">
          {/* the kreative world pans like the engineer one; the vignette and grain stay put, like the lens */}
          <div aria-hidden className="absolute inset-0 will-change-transform" style={{ transform: "translate3d(var(--pan), 0, 0)" }}>
            <span className="leak" style={{ left: "55%", top: "8%", width: "36vw", height: "36vw", background: "var(--warm)", ["--dur" as string]: "17s" }} />
            <span className="leak" style={{ left: "72%", top: "50%", width: "28vw", height: "28vw", background: "var(--color-kre-gold)", ["--dur" as string]: "21s", ["--dx" as string]: "-10vw" }} />
            {/* further out: soft, still glows (no blur filter, so they cost nothing to pan) */}
            <div
              className="absolute inset-y-0 left-full w-[200vw]"
              style={{
                background:
                  "radial-gradient(30vw 22vh at 14% 26%, color-mix(in srgb, var(--warm) 20%, transparent), transparent 70%), radial-gradient(28vw 20vh at 46% 68%, color-mix(in srgb, var(--color-kre-gold) 16%, transparent), transparent 70%), radial-gradient(34vw 26vh at 82% 34%, color-mix(in srgb, var(--warm) 15%, transparent), transparent 70%)",
              }}
            />
          </div>
          <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 75% 45%, transparent 30%, var(--vignette) 100%)" }} />
          <div
            className="absolute inset-0 will-change-transform"
            style={{ transform: "translate3d(var(--pan), 0, 0)", ["--tv" as string]: "var(--tv-kre)" }}
          >
            <p
              className="absolute right-5 top-1/2 hidden -translate-y-1/2 font-serif text-lg italic text-kre-gold md:block"
              style={{ opacity: "calc(1 - var(--tv-kre, 0) * 3)" }}
            >
              kreative →
            </p>
            <p
              className="absolute right-4 top-1/2 -translate-y-1/2 font-serif text-lg italic tracking-wide text-kre-ink/80 [writing-mode:vertical-rl] md:hidden"
              style={{ opacity: "calc(1 - var(--tv-kre, 0) * 3)" }}
            >
              kreative
            </p>
            <KreativeWorld timecodeRef={timecodeRef} />
          </div>
        </div>
      </Link>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-px bg-cream/15"
        style={{ left: "var(--split)", opacity: "var(--seam, 1)" }}
      />
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

      {/* A tiny gauge of the lean, a live hint of what to do: on phones with tilt it is a phone
          leaning as yours does, on desktop a mouse leaning with the cursor. Ticks mark the full
          turn (14 degrees), the dots the far ends of each world (38). Under it, the one thing to
          do: pick a side (Kay's call: the turning shows itself). It waits while the iPhone's
          motion pill is up, which says the same. Either side of the gauge, the pause and the light
          or dark switch. */}
      <div
        className="pointer-events-none absolute left-1/2 top-10 flex -translate-x-1/2 animate-[fade-in_0.8s_ease-out] flex-col items-center gap-2 transition-opacity duration-500 md:top-6"
        style={{ opacity: entering ? 0 : 1 }}
      >
        <div className="flex items-center gap-3 md:gap-4">
          <Transport still={still} side="pause" />
          <svg aria-hidden viewBox="0 0 64 26" className={`h-[26px] w-16 overflow-visible md:h-[32px] md:w-[79px] ${tiltLive ? "" : "max-md:hidden"}`} fill="none" strokeLinecap="round">
            <path d="M18.21 10.43A18 18 0 0 1 45.79 10.43" stroke="currentColor" className="text-cream/20" strokeWidth="1" />
            <path d="M28.25 6.96L27.28 3.08M35.75 6.96l.97-3.88" stroke="currentColor" className="text-cream/45" strokeWidth="1" />
            <circle cx="20.92" cy="7.82" r="1.4" className="fill-eng-accent" />
            <circle cx="43.08" cy="7.82" r="1.4" className="fill-kre-gold" />
            <path ref={gaugeArcRef} d="" strokeWidth="1.5" />
            <g ref={gaugeNeedleRef} stroke="currentColor" className="text-cream">
              <g className={tiltLive ? "" : "md:hidden"}>
                <rect x="28.5" y="9" width="7" height="12.5" rx="1.6" strokeWidth="1.1" />
                <path d="M31 19.3h2" strokeWidth="1" />
              </g>
              <g className={tiltLive ? "hidden" : "hidden md:inline"}>
                <rect x="28.25" y="10" width="7.5" height="11.5" rx="3.75" strokeWidth="1.1" />
                <path d="M32 12.4v2.2" strokeWidth="1.1" />
              </g>
            </g>
          </svg>
          <Transport still={still} side="theme" />
        </div>
        <p
          className="whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.25em] text-cream/60 transition-opacity duration-500"
          style={{ opacity: tiltMode === "ask" && !(tiltAsked && !tiltGranted) && !pillFaded ? 0 : 1 }}
        >
          <span className="hidden md:inline">{landingHint.desktop}</span>
          <span className="md:hidden">{landingHint.mobile}</span>
        </p>
      </div>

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
          className={`absolute left-1/2 top-[13%] z-20 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border py-2 type-label transition-all duration-700 max-md:tracking-[0.05em] max-md:[font-variation-settings:'wdth'_75] ${
            tiltGranted
              ? "pointer-events-none border-transparent bg-transparent px-0 text-cream/60"
              : "invite border-cream/30 bg-black/35 pl-3 pr-4 text-cream backdrop-blur-sm"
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
            text={tiltGranted ? "Tilt to turn · tap a side" : "Tap me for an immersive experience"}
            charset="mixed"
            duration={700}
          />
        </button>
      )}

      <KayThe word={word} hidden={!!entering} />
      <Chrome />
    </main>
  );
}
