"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import type { Link as To, Shot, Work } from "@/lib/content";
import { aspect, coverOf, Framed, Picture } from "./pictures";

/*
 * Photography as a roll of prints (Kay's idea, 22 December 2026, from jobenetuk.dev, done its own way).
 * Down the left the rolls, two by two, each a little stack of its prints with the cover in front. On the
 * right the roll's frames lie as small prints on a ring that turns slowly, each leaning a little along it;
 * a long roll has a second ring inside, turning the other way, as a lens has two. The roll's name is in
 * the hub. The print under the pointer lifts and straightens, as one picked up, and the ring rests while
 * the pointer is on it; the wheel or a drag spins it.
 *
 * A print pressed: the ring unrolls, every print gliding off it into a strip along the foot, and the one
 * pressed grows into the middle. The strip goes one after another (the arrows, the keys, the wheel, a
 * swipe); Esc or Close winds it back into the ring. Another roll: the prints shrink away and the next
 * roll's pop up.
 *   ?set=flut  a roll    &open=<id>  a frame of it, open
 */

export type Roll = { id: string; n: number | null; title: string; sub: string; other?: To; shots: Shot[]; cover?: Shot };
const pad = (n: number) => String(n).padStart(2, "0");
export const rollName = (r: Roll) => (r.n ? `Roll ${pad(r.n)}` : "Circled");
const NONE: Shot[] = [];

// a roll's cover, the logo's frame on it when it is the one being looked at; the picks carry Kay's red circle
export function RollCover({ roll: r, lit, className }: { roll: Roll; lit?: boolean; className: string }) {
  return (
    <span className={`relative block shrink-0 ${className}`}>
      <span className="absolute inset-0 block overflow-hidden rounded-[5px] bg-kre-raise">
        {r.cover && <Picture shot={{ ...r.cover, title: "", alt: "" }} sizes="120px" />}
        {!r.n && <span className="absolute bottom-1.5 left-1.5 size-3 rounded-full border-2 border-rec shadow-[0_0_4px_rgb(0_0_0/0.6)]" />}
      </span>
      {lit && <Framed />}
    </span>
  );
}

// a roll in the list: a little stack of its prints, three at most, the cover in front and the next ones
// peeking out above it; they fan out a little when looked at
function RollStack({ roll: r, lit }: { roll: Roll; lit: boolean }) {
  const back = r.shots.filter((s) => s.id !== r.cover?.id).slice(0, 2);
  return (
    <span className="roll-stack relative block aspect-[4/5]">
      {back
        .map((s, j) => (
          <span key={s.id} aria-hidden className="roll-back" data-d={j + 1}>
            <Picture shot={{ ...s, alt: "" }} sizes="120px" />
          </span>
        ))
        .reverse()}
      <span className="roll-front absolute inset-0">
        <RollCover roll={r} lit={lit} className="size-full" />
      </span>
    </span>
  );
}

// the circled frames first, as a roll of their own, then a roll for each shoot
const rollsOf = (work: Work): Roll[] => {
  const albums = work.sets
    .map((s) => ({ id: s.id, title: s.title, sub: s.sub, other: s.other, shots: work.shots.filter((x) => x.set === s.id) }))
    .filter((r) => r.shots.length)
    .map((r, k) => ({ ...r, n: k + 1, cover: coverOf(work, r.id) ?? r.shots[0] }));
  const picks = work.shots.filter((s) => s.pick);
  return picks.length ? [{ id: "picks", n: null, title: "The picks", sub: "circled", shots: picks, cover: picks[0] }, ...albums] : albums;
};

const UNIT = 120; // a print's long side as drawn; each is scaled to its place
const AIR = 1.22; // the room each print has along its ring, as a share of its size
const GAP = 1.5; // from one ring to the next, as a share of a print's size
const TURN = (2 * Math.PI) / 120000; // a full turn in two minutes
const UNROLL = 620; // ms for each print to glide between the ring and the strip
const box = (s: Shot): [number, number] => {
  const r = aspect(s);
  return r >= 1 ? [UNIT, UNIT / r] : [UNIT * r, UNIT];
};
const clock = () => performance.now();
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));

// where each print lies: one ring, or more for a long roll, sharing its frames by their length. As many rings
// as make the prints bigger, while the middle keeps room for the roll's name. A tall screen draws them as ovals
type Spot = { ring: number; at: number; r: number; s: number; tilt: number };
type Geo = { cx: number; cy: number; ey: number; spots: Spot[]; inner: number; size: number };
function layout(n: number, w: number, h: number): Geo {
  const cx = w / 2;
  const cy = h / 2;
  const phone = w < 640;
  const edge = phone ? 30 : 50; // room for a print and its lean; a lifted one keeps itself inside
  const R = Math.max(70, Math.min(w, h) / 2 - edge);
  const ey = h > w ? Math.min(1.45, (h / 2 - edge) / R) : 1;
  const hub = phone ? 0 : 106; // the name in the middle; on a phone it is in the bar above
  const k = (Math.PI * (1 + ey)) / AIR; // a ring's length over its radius, with room between the prints
  let count = 1;
  let size = 0;
  for (let c = 1; c <= 4; c++) {
    const z = Math.min(130, (k * c * R) / (n + ((k * GAP) / 2) * c * (c - 1)));
    const inner = R - (c - 1) * GAP * z;
    if (c > 1 && (inner - z / 2 < Math.max(hub, z * 0.6) || z < size * 1.08)) break;
    count = c;
    size = z;
  }
  const radii = Array.from({ length: count }, (_, j) => R - j * GAP * size);
  // a short roll draws its ring in, keeping room in the middle
  if (count === 1) radii[0] = Math.min(R, Math.max((n * size * 1.1) / k, size / 2 + Math.max(hub, size * 0.6) + 24));
  const total = radii.reduce((a, r) => a + r, 0);
  let left = n;
  const spots: Spot[] = [];
  radii.forEach((r, j) => {
    const m = j === count - 1 ? left : Math.round((n * r) / total);
    left -= m;
    for (let q = 0; q < m; q++) spots.push({ ring: j, at: (q / m) * 2 * Math.PI + j * 0.37, r, s: size / UNIT, tilt: ((spots.length * 37) % 7) - 3 });
  });
  return { cx, cy, ey, spots, inner: radii[count - 1], size };
}

type Pose = { x: number; y: number; rot: number; s: number };
// is the point on this print, as drawn (centred on x, y, turned by rot, at s times its box)
const hits = (q: Pose, bw: number, bh: number, p: { x: number; y: number }) => {
  const a = (q.rot * Math.PI) / 180;
  const [dx, dy] = [p.x - q.x, p.y - q.y];
  return Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) <= (bw * q.s) / 2 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) <= (bh * q.s) / 2;
};

export function ReelFromAddress({ work, more }: { work: Work; more?: To }) {
  const asks = useSearchParams();
  return <Reel work={work} more={more} set={asks.get("set")} open={asks.get("open")} />;
}

type Props = { work: Work; more?: To; set?: string | null; open?: string | null };

export default function Reel({ work, more, set: asked = null, open: askedOpen = null }: Props) {
  const rolls = useMemo(() => rollsOf(work), [work]);
  const [first] = useState(() => {
    const named = rolls.find((r) => r.id === asked);
    const holding = rolls.find((r) => (!named || r === named) && r.shots.some((s) => s.id === askedOpen));
    const roll = (named ?? holding ?? rolls[0])?.id ?? null;
    return { roll, open: holding && holding.id === roll ? askedOpen : null };
  });
  const [lit, setLit] = useState(first.roll); // the roll chosen in the list
  const [shown, setShown] = useState(first.roll); // the roll on the ring: it follows once the last one's prints have gone
  const [swapping, setSwapping] = useState(false);
  const swap = useRef(0);
  useEffect(() => () => window.clearTimeout(swap.current), []);
  const [open, setOpen] = useState<string | null>(first.open);
  const [unrolled, setUnrolled] = useState(first.open !== null); // the strip along the foot is the real one now
  const [caption, setCaption] = useState<number | null>(null);
  const roll = rolls.find((r) => r.id === shown) ?? rolls[0];
  const frames = roll ? roll.shots : NONE;
  const k = frames.findIndex((s) => s.id === open);
  const shot = k >= 0 ? frames[k] : null;

  const say = (o: { set: string | null; open: string | null }) => {
    const q = new URLSearchParams();
    if (o.set) q.set("set", o.set);
    if (o.open) q.set("open", o.open);
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
  };

  // ---------- the ring: drawn straight onto its prints, frame by frame, with no re-render ----------
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const strip = useRef<HTMLOListElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const geo = useMemo(() => layout(frames.length, size.w, size.h), [frames.length, size.w, size.h]);
  const g = useRef(geo);
  const m = useRef({
    angle: 0,
    speed: TURN,
    spin: 0,
    fling: 0,
    still: false,
    hover: false,
    hidden: first.open !== null,
    p: null as null | { x: number; y: number },
    focus: null as number | null,
    drag: null as null | { a: number; t: number },
    dragged: false,
    lens: [] as number[],
    hot: -1, // the print the pointer is on: it alone lifts
    drawn: [] as Pose[],
    wheel: 0, // the wheel's travel, over an open print, until it is a step along the strip
    wheelAt: 0,
    stepAt: 0,
    dirty: true, // something to draw though the ring hasn't turned: the pointer moved, a print is still easing
    busy: false,
    last: NaN,
    lit: -1, // the one open: it keeps its full light in the strip, the rest dim a little
    mix: null as null | { to: 0 | 1; t0: number },
    strip: [] as Pose[],
    done: () => {},
  });
  const draw = useRef<(now: number) => void>(() => {});
  useLayoutEffect(() => {
    g.current = geo;
    m.current.dirty = true;
  }, [geo]);
  useLayoutEffect(() => {
    m.current.lens = [];
    m.current.hot = -1;
    m.current.dirty = true;
  }, [shown]);
  useEffect(() => {
    m.current.done = () => setUnrolled(true);
  }, []);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => (m.current.still = q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const o = m.current;
    const ringPose = (i: number): Pose | null => {
      const L = g.current.spots[i];
      if (!L) return null;
      const th = L.at + o.angle * (L.ring % 2 ? -0.75 : 1);
      return { x: g.current.cx + L.r * Math.sin(th), y: g.current.cy - L.r * g.current.ey * Math.cos(th), rot: Math.sin(th) * 13 + L.tilt, s: L.s };
    };
    const dims = (i: number): [number, number] => [Number(cards.current[i]?.dataset.w ?? UNIT), Number(cards.current[i]?.dataset.h ?? UNIT)];
    const place = (now: number) => {
      const n = cards.current.length;
      const stagger = Math.min(16, 520 / Math.max(1, n));
      let finished = true;
      o.busy = false;
      const { cx, cy, size } = g.current;
      // the print under the pointer lifts, and only that one: lifted, it keeps the pointer while it is anywhere on it
      const lift = Math.min(2.6, Math.max(1.6, 190 / Math.max(1, size)));
      let hot = -1;
      if (o.p && !o.mix) {
        if (o.hot >= 0 && o.drawn[o.hot] && hits(o.drawn[o.hot], ...dims(o.hot), o.p)) hot = o.hot;
        else {
          let best = Infinity;
          for (let i = 0; i < n; i++) {
            const q = ringPose(i);
            const d = q ? Math.hypot(q.x - o.p.x, q.y - o.p.y) : Infinity;
            if (q && d < best && hits(q, ...dims(i), o.p)) [hot, best] = [i, d];
          }
        }
      }
      if (hot !== o.hot) {
        o.hot = hot;
        setCaption(hot >= 0 ? hot : null);
      }
      for (let i = 0; i < n; i++) {
        const card = cards.current[i];
        const ring = ringPose(i);
        if (!card || !ring) continue;
        const [bw, bh] = dims(i);
        let pose = ring;
        let lensTo = 1;
        let fade = 1;
        if (o.mix && o.strip[i]) {
          const u = o.still ? 1 : ease((now - o.mix.t0 - i * stagger) / UNROLL);
          if (u < 1) finished = false;
          const t = o.mix.to ? u : 1 - u;
          const s = o.strip[i];
          pose = { x: ring.x + (s.x - ring.x) * t, y: ring.y + (s.y - ring.y) * t, rot: ring.rot * (1 - t), s: ring.s + (s.s - ring.s) * t };
          if (i !== o.lit) fade = 1 - 0.45 * t;
        } else if (i === hot || (hot < 0 && o.focus === i)) lensTo = lift;
        const lens = (o.lens[i] ??= 1);
        o.lens[i] = o.still || Math.abs(lensTo - lens) < 0.002 ? lensTo : lens + (lensTo - lens) * 0.2;
        if (o.lens[i] !== lensTo) o.busy = true;
        // lifting, it straightens up and keeps itself inside the frame
        const up = Math.min(1, Math.max(0, (o.lens[i] - 1) / (lift - 1)));
        if (up > 0 && !o.mix) {
          const half = (Math.max(bw, bh) * ring.s * o.lens[i]) / 2 + 6;
          const keep = (v: number, mid: number) => (mid > half ? Math.min(2 * mid - half, Math.max(half, v)) : mid);
          pose = { x: ring.x + (keep(ring.x, cx) - ring.x) * up, y: ring.y + (keep(ring.y, cy) - ring.y) * up, rot: ring.rot * (1 - up), s: ring.s };
        }
        o.drawn[i] = { ...pose, s: pose.s * o.lens[i] };
        card.style.transform = `translate3d(${pose.x - bw / 2}px, ${pose.y - bh / 2}px, 0) rotate(${pose.rot}deg) scale(${pose.s * o.lens[i]})`;
        // gliding to the strip they pass under the print opening in the middle
        card.style.zIndex = String(o.mix ? 20 + Math.min(i, 150) : 100 + Math.round((o.lens[i] - 1) * 50));
        card.style.opacity = String(fade);
        card.style.visibility = "visible";
      }
      if (o.mix && finished) {
        const to = o.mix.to;
        o.mix = null;
        if (to) {
          o.hidden = true;
          o.done();
        }
      }
    };
    draw.current = place;
    let raf = 0;
    let last = 0;
    let seen = false;
    const frame = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      const want = o.still || o.hover || o.drag || o.hidden || o.mix || o.focus !== null ? 0 : TURN;
      o.speed = o.still ? 0 : o.speed + (want - o.speed) * 0.05;
      if (!want && Math.abs(o.speed) < TURN / 100) o.speed = 0;
      o.fling *= 0.93;
      if (Math.abs(o.fling) < 1e-6) o.fling = 0;
      if (o.spin) {
        const s = o.still || Math.abs(o.spin) < 1e-4 ? o.spin : o.spin * 0.14;
        o.angle += s;
        o.spin -= s;
      }
      o.angle += (o.speed + o.fling) * dt;
      if (!o.hidden && (o.dirty || o.busy || o.mix || o.angle !== o.last)) {
        o.dirty = false;
        o.last = o.angle;
        place(now);
      }
      raf = seen ? requestAnimationFrame(frame) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);
    el.dataset.ready = "";
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  // the wheel spins it; with a print open it goes along the strip, a frame a notch
  const stepping = useRef<(d: 1 | -1) => void>(() => {});
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const o = m.current;
      if (e.ctrlKey) return;
      const px = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * px;
      if (el.dataset.open !== undefined) {
        e.preventDefault();
        if (o.mix) return;
        if (e.timeStamp - o.wheelAt > 260) o.wheel = 0;
        o.wheelAt = e.timeStamp;
        o.wheel = Math.max(-180, Math.min(180, o.wheel + d));
        if (Math.abs(o.wheel) < 60 || e.timeStamp - o.stepAt < 110) return;
        const way = o.wheel > 0 ? 1 : -1;
        o.wheel -= way * 90;
        o.stepAt = e.timeStamp;
        stepping.current(way);
        return;
      }
      if (o.hidden || o.mix) return;
      e.preventDefault();
      o.spin -= d * 0.0016;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // the pointer: the print under it lifts, and a drag round the hub spins the ring
  const at = (e: PointerEvent) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const around = (p: { x: number; y: number }) => Math.atan2(p.x - g.current.cx, -(p.y - g.current.cy) / g.current.ey);
  const onMove = (e: PointerEvent) => {
    const o = m.current;
    if (o.hidden) return;
    const p = at(e);
    o.p = p;
    o.dirty = true;
    const d = Math.hypot(p.x - g.current.cx, (p.y - g.current.cy) / g.current.ey);
    o.hover = d > g.current.inner - g.current.size && d < (g.current.spots[0]?.r ?? 0) + g.current.size;
    if (!o.drag || d < 40) return;
    const a = around(p);
    let turn = a - o.drag.a;
    if (turn > Math.PI) turn -= 2 * Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    const now = performance.now();
    o.angle += turn;
    o.fling = turn / Math.max(8, now - o.drag.t);
    if (Math.abs(turn) * d > 2) o.dragged = true;
    o.drag = { a, t: now };
  };
  const onDown = (e: PointerEvent) => {
    if (m.current.hidden || (e.pointerType === "mouse" && e.button !== 0)) return;
    m.current.drag = { a: around(at(e)), t: performance.now() };
    m.current.dragged = false;
  };
  const onUp = () => (m.current.drag = null);
  const onLeave = () => {
    m.current.dirty = true;
    m.current.drag = null;
    m.current.p = null;
    m.current.hover = false;
  };

  // ---------- open: the ring unrolls into the strip, the print grows into the middle ----------
  const photo = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const fly = useRef<DOMRect | null>(null);
  const was = useRef<string | null>(first.open);
  const follow = useRef<"in" | number | null>(null);
  const quick = () => m.current.still || window.innerWidth < 1024; // a phone opens over the page, with no unrolling
  // where each print sits in the strip, as the ring sees it
  const measure = () => {
    const s = stage.current!.getBoundingClientRect();
    m.current.strip = [...(strip.current?.querySelectorAll<HTMLElement>("[data-i]") ?? [])].map((t, i) => {
      const r = t.getBoundingClientRect();
      const bw = Number(cards.current[i]?.dataset.w ?? UNIT);
      return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top, rot: 0, s: r.width / bw };
    });
  };
  const pick = (i: number, from: Element) => {
    const s = frames[i];
    if (!s) return;
    fly.current = from.getBoundingClientRect();
    m.current.lit = i;
    if (from.matches(":focus-visible")) follow.current = "in";
    setCaption(null);
    setOpen(s.id);
    setUnrolled(quick());
    say({ set: lit, open: s.id });
  };
  useLayoutEffect(() => {
    const opening = was.current === null && open !== null;
    was.current = open;
    if (!opening) return;
    const o = m.current;
    // the strip with the chosen one in its middle, then each print's place in it
    const l = strip.current;
    const t = l?.querySelector<HTMLElement>("[aria-current]");
    if (l && t) l.scrollLeft = t.offsetLeft - l.clientWidth / 2 + t.offsetWidth / 2;
    if (quick()) {
      o.hidden = true;
    } else {
      measure();
      o.p = null;
      o.mix = { to: 1, t0: clock() };
    }
    const from = fly.current;
    const el = photo.current;
    fly.current = null;
    if (!from || !el || o.still) return;
    const to = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px, ${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${from.width / to.width})`, opacity: 0.6 }, { transform: "none", opacity: 1 }], {
      duration: 640,
      easing: "cubic-bezier(.2,.8,.2,1)",
    });
  }, [open]);
  useEffect(() => {
    const to = follow.current;
    follow.current = null;
    if (to === "in" && open) closeButton.current?.focus({ preventScroll: true });
    if (typeof to === "number" && !open) cards.current[to]?.focus({ preventScroll: true });
  }, [open]);

  const close = () => {
    if (!open) return;
    const o = m.current;
    if (document.activeElement?.closest(".reel-view")) follow.current = k;
    o.lit = k;
    if (!quick() && unrolled) {
      measure();
      // the open one shrinks from the middle back into its place on the ring
      const p = photo.current?.getBoundingClientRect();
      const s = stage.current!.getBoundingClientRect();
      const bw = Number(cards.current[k]?.dataset.w ?? UNIT);
      if (p && o.strip[k]) o.strip[k] = { x: p.left + p.width / 2 - s.left, y: p.top + p.height / 2 - s.top, rot: 0, s: p.width / bw };
      o.mix = { to: 0, t0: performance.now() };
    } else o.mix = null;
    o.hidden = false;
    draw.current(performance.now());
    setOpen(null);
    setUnrolled(false);
    say({ set: lit, open: null });
  };
  const go = (i: number) => {
    const s = frames[(i + frames.length) % frames.length];
    if (!s) return;
    setOpen(s.id);
    say({ set: lit, open: s.id });
  };
  const step = (d: 1 | -1) => frames.length > 1 && go(k + d);
  useEffect(() => {
    stepping.current = step;
  });

  // the strip keeps the one open in its middle
  useEffect(() => {
    const l = strip.current;
    const t = l?.querySelector<HTMLElement>("[aria-current]");
    if (!open || !l || !t) return;
    l.scrollTo({ left: t.offsetLeft - l.clientWidth / 2 + t.offsetWidth / 2, behavior: m.current.still ? "auto" : "smooth" });
  }, [open]);

  // Esc winds it back, the arrows go on or back
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("dialog")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // a swipe on the print, on a phone
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onSwipeDown = (e: PointerEvent) => void (e.pointerType !== "mouse" && (swipe.current = { x: e.clientX, y: e.clientY }));
  const onSwipeUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  };

  // another roll: its prints shrink away and the next roll's pop up in their place
  const chooseRoll = (id: string) => {
    const o = m.current;
    if (open) {
      o.mix = null;
      o.hidden = false;
      setOpen(null);
      setUnrolled(false);
    }
    setLit(id);
    say({ set: id, open: null });
    window.clearTimeout(swap.current);
    if (id === shown) return setSwapping(false);
    if (o.still) return setShown(id);
    setSwapping(true);
    swap.current = window.setTimeout(() => {
      setShown(id);
      setSwapping(false);
    }, 360);
  };

  const near = shot ? [frames[(k - 1 + frames.length) % frames.length], frames[(k + 1) % frames.length]].filter((s) => s.id !== shot.id) : [];
  const hub = geo.inner - geo.size / 2 - 14;

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-4 lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-x-10 lg:gap-y-0 xl:grid-cols-[18rem_minmax(0,1fr)]">
      <h1 className="type-kre-h2 max-lg:sr-only lg:col-start-1 lg:row-start-1 lg:mb-5">{work.heading}</h1>
      <Rolls rolls={rolls} lit={lit} onGo={chooseRoll} />
      {more && (
        <a href={more.href} target="_blank" rel="noopener noreferrer" className="pt-3 text-sm text-kre-dim hover:text-kre-gold max-lg:hidden lg:col-start-1 lg:row-start-3">
          {more.label} ↗
        </a>
      )}

      {/* ---------- the ring, and the print open over it ---------- */}
      <div
        ref={stage}
        className="reel-stage relative min-h-0 touch-none select-none overflow-hidden lg:isolate lg:col-start-2 lg:row-span-3 lg:row-start-1"
        data-cursor="Scroll or drag"
        data-open={open ? "" : undefined}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onLeave}
      >
        {/* the hub: the roll's name, in the middle of its ring */}
        {roll && hub > 70 && (
          <div data-cursor="" className="reel-hub pointer-events-none absolute grid justify-items-center text-center" style={{ left: geo.cx, top: geo.cy, width: Math.min(hub * 2, 300) }}>
            <p className="type-label text-kre-gold">{rollName(roll)}</p>
            <h2 key={roll.id} className="reel-hub-title mt-2 font-serif text-[clamp(22px,2.3vw,32px)] italic leading-[1.1]">
              {roll.title}
            </h2>
            <p className="mt-2 type-label text-kre-dim">
              {roll.n ? `${roll.sub} · ` : ""}
              {frames.length} {frames.length === 1 ? "frame" : "frames"}
            </p>
            {roll.other && (
              <Link href={roll.other.href} className="pointer-events-auto mt-3 text-sm text-kre-gold underline-offset-4 hover:underline">
                {roll.other.label} →
              </Link>
            )}
          </div>
        )}

        <div className="reel-ring absolute inset-0" data-swap={swapping || undefined} data-gone={unrolled || undefined}>
          {frames.map((s, i) => {
            const [bw, bh] = box(s);
            return (
              <button
                key={`${roll?.id}/${s.id}`}
                ref={(el) => void (cards.current[i] = el)}
                type="button"
                data-w={bw}
                data-h={bh}
                tabIndex={open ? -1 : 0}
                aria-label={`Frame ${pad(i + 1)} of ${roll?.title}${s.pick ? ", circled" : ""}`}
                onFocus={(e) => {
                  setCaption(i);
                  if (e.currentTarget.matches(":focus-visible")) m.current.focus = i;
                  m.current.dirty = true;
                }}
                onBlur={() => {
                  setCaption(null);
                  m.current.focus = null;
                  m.current.dirty = true;
                }}
                onClick={(e: MouseEvent<HTMLButtonElement>) => (m.current.dragged ? (m.current.dragged = false) : pick(i, e.currentTarget))}
                className="reel-card absolute left-0 top-0 origin-center"
                data-cursor="View"
                style={{ width: bw, height: bh, "--d": `${Math.round(i * Math.min(28, 900 / frames.length))}ms` } as CSSProperties}
              >
                <span className="reel-pop reel-print absolute inset-0 rounded-[2px] p-[3px]">
                  <span className="relative block size-full overflow-hidden bg-kre-raise">
                    <Picture shot={{ ...s, alt: "" }} sizes="80px" />
                  </span>
                  {s.pick && roll?.n !== null && <span aria-hidden className="absolute -right-1 -top-1 size-3.5 rounded-full border-2 border-rec" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* what is under the pointer, and how to turn it */}
        <p aria-live="polite" className="reel-quiet pointer-events-none absolute bottom-3 left-0 z-[195] max-w-[60%] truncate font-serif text-lg italic">
          {caption !== null && (
            <>
              Frame {pad(caption + 1)} <span className="text-kre-dim">of {frames.length}</span>
            </>
          )}
        </p>
        <p className="reel-quiet pointer-events-none absolute bottom-3.5 right-0 z-[195] type-label text-kre-dim">
          <span className="max-md:hidden">Scroll or drag to turn it</span>
          <span className="md:hidden">Swipe to turn it</span>
        </p>

        {/* ---------- open: the print in the middle, the roll along the foot ---------- */}
        {shot && roll && (
          <div className="reel-view z-[200] flex flex-col max-lg:fixed max-lg:inset-0 max-lg:bg-kre-bg max-lg:px-4 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-lg:pt-4 lg:absolute lg:inset-0" role="dialog" data-cursor="" aria-label={`${roll.title}, frame ${k + 1} of ${frames.length}`}>
            <div className="reel-head flex items-center justify-between gap-6 pb-3">
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="truncate font-serif text-[26px] italic leading-tight">{roll.title}</h2>
                <p className="type-label text-kre-gold">
                  {rollName(roll)} · Frame {pad(k + 1)} <span className="text-kre-dim">/ {pad(frames.length)}</span>
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4">
                {roll.other && (
                  <Link href={roll.other.href} className="text-sm text-kre-gold underline-offset-4 hover:underline max-sm:hidden">
                    {roll.other.label} →
                  </Link>
                )}
                <button ref={closeButton} type="button" onClick={close} className="rounded-full border border-kre-ink/20 px-3.5 py-1.5 type-label text-kre-ink hover:border-kre-gold hover:text-kre-gold">
                  Close
                </button>
              </div>
            </div>

            <div className="reel-area relative grid min-h-0 flex-1 place-items-center" onPointerDown={onSwipeDown} onPointerUp={onSwipeUp} onPointerCancel={() => (swipe.current = null)}>
              <div ref={photo} className="reel-photo reel-print relative p-1.5 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.85)] md:p-2" style={{ "--r": aspect(shot) } as CSSProperties}>
                <span className="relative block size-full overflow-hidden bg-kre-raise">
                  <Picture key={shot.id} shot={shot} sizes="(min-width: 1024px) 62vw, 100vw" eager under />
                </span>
              </div>
              {/* the ones either side, fetched while this one is looked at */}
              <div aria-hidden className="pointer-events-none absolute size-px overflow-hidden opacity-0">
                {near.map((s) => (
                  <span key={s.id} className="relative block size-[60vw]">
                    <Picture shot={{ ...s, alt: "" }} sizes="(min-width: 1024px) 62vw, 100vw" eager />
                  </span>
                ))}
              </div>
              <button type="button" onClick={() => step(-1)} disabled={frames.length < 2} tabIndex={-1} aria-hidden data-cursor="Previous" className="reel-side absolute inset-y-0 left-0 w-1/4 max-md:hidden" />
              <button type="button" onClick={() => step(1)} disabled={frames.length < 2} tabIndex={-1} aria-hidden data-cursor="Next" className="reel-side absolute inset-y-0 right-0 w-1/4 max-md:hidden" />
            </div>

            <div className="flex items-center gap-1 pt-3 font-mono text-[12px] text-kre-dim">
              <button type="button" onClick={() => step(-1)} disabled={frames.length < 2} aria-label="The frame before" className="shrink-0 px-2 py-1 hover:text-kre-gold disabled:opacity-30">
                ←
              </button>
              <ol ref={strip} aria-label={`The frames of ${roll.title}`} className="reel-strip flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]" data-shown={unrolled || undefined}>
                {frames.map((s, i) => {
                  const here = i === k;
                  return (
                    <li key={s.id} className="shrink-0">
                      <button type="button" data-i={i} onClick={() => go(i)} aria-current={here || undefined} aria-label={`Frame ${pad(i + 1)}`} className="reel-thumb reel-print relative block h-14 rounded-[2px] p-[2px] md:h-[3.75rem]" style={{ aspectRatio: aspect(s) }}>
                        <span className="relative block size-full overflow-hidden bg-kre-raise">
                          <Picture shot={{ ...s, alt: "" }} sizes="80px" />
                        </span>
                        {here && <Framed className="-inset-[4px]" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" onClick={() => step(1)} disabled={frames.length < 2} aria-label="The next frame" className="shrink-0 px-2 py-1 hover:text-kre-gold disabled:opacity-30">
                →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* The rolls by their covers, as before: down the left on a computer, the one being looked at framed. On a
   phone, a bar along the top with that roll, which opens them all as a wall of covers */
function Rolls({ rolls, lit, onGo }: { rolls: Roll[]; lit: string | null; onGo: (id: string) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const now = rolls.find((r) => r.id === lit);
  const frames = rolls.reduce((n, r) => n + (r.n ? r.shots.length : 0), 0);
  const count = rolls.length - (rolls[0]?.n ? 0 : 1);

  // the lit one stays in view in a long list
  useEffect(() => {
    const l = list.current;
    const on = l?.querySelector<HTMLElement>("[aria-current=true]");
    if (l && on && (on.offsetTop < l.scrollTop || on.offsetTop + on.offsetHeight > l.scrollTop + l.clientHeight)) l.scrollTo({ top: on.offsetTop - l.clientHeight / 3 });
  }, [lit]);

  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    sheet.current?.close();
    onGo(id);
  };

  return (
    <>
      <nav aria-label="The rolls" className="hidden min-h-0 lg:col-start-1 lg:row-start-2 lg:flex lg:flex-col">
        <p className="type-label mb-2 flex justify-between text-kre-dim">
          <span>{count} rolls</span>
          <span>{frames} frames</span>
        </p>
        <ol ref={list} className="relative -mx-2 grid min-h-0 grid-cols-2 content-start gap-x-3.5 gap-y-3 overflow-y-auto px-2 pb-3 [scrollbar-width:thin]">
          {rolls.map((r) => {
            const on = r.id === now?.id;
            return (
              <li key={r.id}>
                <a href={`?set=${r.id}`} aria-current={on} aria-label={`${rollName(r)}, ${r.title}, ${r.shots.length} ${r.shots.length === 1 ? "frame" : "frames"}`} onClick={go(r.id)} className="roll-link group block pt-1">
                  <RollStack roll={r} lit={on} />
                  <span aria-hidden className={`mt-2 block truncate font-serif text-[13.5px] italic leading-tight transition-colors ${on ? "text-kre-gold" : "text-kre-ink/70 group-hover:text-kre-ink"}`}>{r.title}</span>
                  <span aria-hidden className="mt-0.5 block font-mono text-[9.5px] uppercase tabular-nums tracking-[0.14em] text-kre-dim">
                    {r.n ? pad(r.n) : "Circled"} · {r.shots.length}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* on a phone: where you are, and the way to anywhere else */}
      <div className="-mx-4 border-b border-kre-ink/10 px-4 pb-2 md:-mx-8 md:px-8 lg:hidden">
        <button type="button" onClick={() => sheet.current?.showModal()} aria-haspopup="dialog" className="flex w-full items-center gap-3 text-left">
          {now && (
            <>
              <RollCover roll={now} className="h-10 w-8" />
              <span className="min-w-0 flex-1">
                <span className="type-label block text-[10px] text-kre-gold">{rollName(now)}</span>
                <span className="block truncate font-serif text-lg italic leading-tight">{now.title}</span>
              </span>
            </>
          )}
          <span className="type-label ml-auto flex shrink-0 items-center gap-2 rounded-full border border-kre-ink/20 px-3 py-1.5">
            Rolls
            <svg viewBox="0 0 10 10" aria-hidden className="size-2 fill-none stroke-current" strokeWidth="1.6">
              <path d="M1 3l4 4 4-4" />
            </svg>
          </span>
        </button>
      </div>
      <dialog
        ref={sheet}
        aria-label="The rolls"
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
        className="kreative mb-0 mt-auto max-h-[86svh] w-full max-w-none rounded-t-2xl bg-kre-bg p-0 text-kre-ink backdrop:bg-black/60 lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-kre-ink/10 px-5 py-4">
          <p className="type-label text-kre-dim">
            {count} rolls, {frames} frames
          </p>
          <button type="button" onClick={() => sheet.current?.close()} aria-label="Close" className="-mr-2 grid size-10 place-items-center">
            <svg viewBox="0 0 12 12" aria-hidden className="size-3 stroke-current" strokeWidth="1.6" strokeLinecap="round">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </div>
        <ol className="grid max-h-[calc(86svh-4.5rem)] grid-cols-3 gap-x-3 gap-y-4 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 sm:grid-cols-4">
          {rolls.map((r) => {
            const on = r.id === now?.id;
            return (
              <li key={r.id}>
                <a href={`?set=${r.id}`} aria-current={on} onClick={go(r.id)} className="roll-link block pt-1">
                  <RollStack roll={r} lit={on} />
                  <span className={`mt-2 block truncate font-serif text-[15px] italic leading-tight ${on ? "text-kre-gold" : ""}`}>{r.title}</span>
                  <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-kre-dim">
                    {r.n ? pad(r.n) : "Circled"} · {r.shots.length}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </dialog>
    </>
  );
}
