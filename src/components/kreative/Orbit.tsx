"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import type { Shot, Work } from "@/lib/content";
import { CREDIT_FIELDS } from "@/lib/studio/types";
import FilmControls from "./FilmControls";
import { aspect, coverOf, Framed, Picture } from "./pictures";
import { ShootsBar, ShootStack } from "./Shoots";
import { isStream, stream, type Stream } from "./stream";

/*
 * Filmmaking as an orbit (Kay's idea, 22 December 2026, from a cinematographer's site, simplified).
 * Down the left, the work: each set (Films, Reels, Brand ads, Behind the scenes) with its shoots
 * under it; on a phone, a bar along the top that opens them as a wall of stacks (Shoots.tsx). On the right, the set's videos float as stills on a sphere that turns slowly, the near
 * ones bigger and brighter; it stops under the pointer, and a drag turns it. One pressed, or a shoot
 * chosen on the left, glides to the middle and plays with its sound; the rest go soft behind it, and
 * around it are its details: the shoot, Kay's role, the crew, the kit (the studio's credits for that
 * shoot), and the slate. Esc, Close or a press on the soft ones behind send it back to its place.
 * Nothing streams until one is open.
 *   ?set=reels  that set    ?shoot=vintage  its first video, open    &open=<id>  that one, open
 */

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TURN = (2 * Math.PI) / 90000; // a full turn in a minute and a half
const TILT = 0.26;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const timecode = (t: number) => `${pad(t / 3600)}:${pad((t / 60) % 60)}:${pad(t % 60)}:${pad((t % 1) * 24)}`;
const length = (s?: number) => (s ? `${Math.floor(s / 60)}:${pad(s % 60)}` : "");
const clipsIn = (n: number) => `${n} ${n === 1 ? "clip" : "clips"}`;
const ASIDE_MS = 3000; // an open film's controls step aside after this long of playing untouched
const HOLD_MS = 350; // a finger held this long on the picture plays it at double speed
const FOOT = 34; // on a phone, a strip under the orbit for the words there
const label = Object.fromEntries(CREDIT_FIELDS.map(([f, l]) => [f, l])) as Record<string, string>;

// "1080/1920" → "9:16 · 1080p"
const format = (shot: Shot) => {
  const [w, h] = shot.ratio.split("/").map(Number);
  const r = w / h;
  const shape = Math.abs(r - 9 / 16) < 0.02 ? "9:16" : Math.abs(r - 16 / 9) < 0.03 ? "16:9" : Math.abs(r - 1) < 0.02 ? "1:1" : Math.abs(r - 4 / 5) < 0.02 ? "4:5" : `${w}×${h}`;
  return `${shape} · ${Math.min(w, h)}p`;
};

// where each one floats: spread evenly over a sphere
const sphere = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const y = n === 1 ? 0 : 1 - ((i + 0.5) * 2) / n;
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r] as const;
  });

type ShootInfo = NonNullable<Work["shoots"]>[number];
type Group = {
  id: string;
  title: string;
  clips: Shot[];
  shoots: { shoot: ShootInfo; clips: Shot[] }[];
};

type More = { href: string; label: string };

export function OrbitFromAddress({ work, more }: { work: Work; more?: More }) {
  const asks = useSearchParams();
  return <Orbit work={work} more={more} set={asks.get("set")} shoot={asks.get("shoot")} open={asks.get("open")} />;
}

type Props = {
  work: Work;
  more?: More;
  set?: string | null;
  shoot?: string | null;
  open?: string | null;
  still?: boolean;
};

export default function Orbit({ work, more, set: askedSet = null, shoot: askedShoot = null, open: askedOpen = null }: Props) {
  const groups = useMemo<Group[]>(
    () =>
      work.sets
        .map((s) => {
          const clips = work.shots.filter((x) => x.set === s.id);
          const shoots = (work.shoots ?? [])
            .map((shoot) => ({
              shoot,
              clips: clips.filter((c) => c.shoot === shoot.id),
            }))
            .filter((g) => g.clips.length);
          return { id: s.id, title: s.title, clips, shoots };
        })
        .filter((g) => g.clips.length),
    [work],
  );
  const [first] = useState(() => {
    const byOpen = work.shots.find((s) => s.id === askedOpen);
    const byShoot = work.shots.find((s) => s.shoot === askedShoot);
    const set = groups.find((g) => g.id === askedSet)?.id ?? byOpen?.set ?? byShoot?.set ?? groups[0]?.id ?? null;
    const open = byOpen?.set === set ? byOpen.id : byShoot?.set === set ? byShoot.id : null;
    return { set, open };
  });
  const [set, setSet] = useState(first.set); // the set open in the list
  const [ring, setRing] = useState(first.set); // the set in the orbit: it follows, once the last one's cards have gone
  const [swapping, setSwapping] = useState(false);
  const swap = useRef(0);
  useEffect(() => () => window.clearTimeout(swap.current), []);
  const [unfold, setUnfold] = useState(true); // the open set's shoots showing, or folded away
  const [open, setOpen] = useState<string | null>(first.open);
  const [leaving, setLeaving] = useState(false);
  const [caption, setCaption] = useState<Shot | null>(null);
  const group = groups.find((g) => g.id === ring) ?? groups[0];
  const active = groups.find((g) => g.id === set);
  const clips = useMemo(() => group?.clips ?? [], [group]);
  const k = clips.findIndex((c) => c.id === open);
  const shot = k >= 0 ? clips[k] : null;
  // the orbit mixes the shoots, for the look of it; stepping goes shoot by shoot, as the list has them, so a series plays in order
  const run = useMemo(() => (group ? [...group.shoots.flatMap((g) => g.clips), ...group.clips.filter((c) => !group.shoots.some((g) => g.shoot.id === c.shoot))] : []), [group]);
  const j = run.findIndex((c) => c.id === open);
  const mine = shot ? run.filter((c) => c.shoot === shot.shoot) : []; // its shoot's clips in this set, under the player
  const wide = shot ? aspect(shot) > 1.1 : false;
  const shootOf = (c: Shot | null) => (c ? work.shoots?.find((s) => s.id === c.shoot) : undefined);

  const say = (o: { set: string | null; open: string | null }) => {
    const q = new URLSearchParams();
    if (o.set) q.set("set", o.set);
    if (o.open) q.set("open", o.open);
    window.history.replaceState(null, "", q.size ? `?${q}` : window.location.pathname);
  };

  // ---------- the video in the middle: one element, kept, so the next plays with its sound ----------
  const video = useRef<HTMLVideoElement>(null);
  const live = useRef<{ video: string | null; s: Stream | null }>({
    video: null,
    s: null,
  });
  const [rolling, setRolling] = useState(false);
  const [showing, setShowing] = useState<string | null>(null);
  const [short, setShort] = useState(false); // it ran out of film, and waits for more
  const loading = short || !showing || showing !== shot?.video;
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  useEffect(() => {
    if (video.current) video.current.muted = muted;
  }, [muted]);
  // its controls: there while it waits, and for a moment after a touch or a move of the mouse
  const [awake, setAwake] = useState(false);
  const asleep = useRef(0);
  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(asleep.current);
    asleep.current = window.setTimeout(() => setAwake(false), ASIDE_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(asleep.current), []);
  // double speed: by its button, for this film and the ones after it, or while a finger is held on the picture
  const [fast, setFast] = useState(false);
  const [held, setHeld] = useState(false);
  const hold = useRef({ wait: 0, was: false, hidden: false });
  const quick = fast || held;
  useEffect(() => {
    const v = video.current;
    if (v) v.defaultPlaybackRate = v.playbackRate = quick ? 2 : 1; // the default too, as each new film starts from it
  }, [quick]);
  const unhold = () => {
    window.clearTimeout(hold.current.wait);
    setHeld(false);
  };
  const letGo = useCallback(() => {
    live.current.s?.stop();
    live.current = { video: null, s: null };
    const v = video.current;
    if (v) {
      v.pause();
      v.removeAttribute("src");
      v.load();
    }
    setShowing(null);
    setShort(false);
    setRolling(false);
    setTime(0);
  }, []);
  useEffect(() => letGo, [letGo]);
  // called straight from a press, so the browser lets it play with its sound
  const roll = (s: Shot) => {
    const v = video.current;
    if (!v || !s.video) return;
    if (live.current.video !== s.video) {
      letGo();
      live.current = {
        video: s.video,
        s: isStream(s.video) ? stream(v, s.video) : null,
      };
      if (!isStream(s.video)) v.src = s.video;
    }
    v.play().catch(() => {}); // not loaded yet: it starts when it can (onCanPlay)
    setRolling(true);
    wake();
  };

  // ---------- the orbit: drawn straight onto its cards, frame by frame, with no re-render ----------
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const player = useRef<HTMLDivElement>(null);
  const m = useRef({
    angle: 0.6,
    speed: TURN,
    hover: false,
    open: false,
    still: false,
    phone: false,
    fling: 0,
    spin: 0,
    to: null as number | null,
    dirty: true,
    dragged: false,
    drag: null as null | { from: number; x: number; t: number },
  });
  const points = useMemo(() => sphere(clips.length), [clips.length]);
  useEffect(() => void (m.current.open = open !== null), [open]);
  useEffect(() => void (m.current.dirty = true), [clips]);
  // turn it until this one is at the front (a card reached with the keyboard)
  const front = (i: number) => {
    const [x, , z] = points[i] ?? [0, 0, 1];
    const o = m.current;
    const want = Math.atan2(-x, z);
    o.to = o.angle + ((((want - o.angle) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  };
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
    const o = m.current;
    let w = el.clientWidth;
    const tall = () => el.clientHeight - (window.innerWidth < 1024 ? FOOT : 0);
    let h = tall();
    const ro = new ResizeObserver(() => {
      w = el.clientWidth;
      h = tall();
      o.phone = window.innerWidth < 1024;
      o.dirty = true;
    });
    ro.observe(el);
    const place = () => {
      const scale = Math.min(1.1, Math.max(0.62, w / 1000), Math.max(0.24, h / 460)); // smaller on a short screen, a phone held sideways
      const [rx, ry] = [w * 0.37, h * 0.32];
      const [ca, sa, ct, st] = [Math.cos(o.angle), Math.sin(o.angle), Math.cos(TILT), Math.sin(TILT)];
      points.forEach(([x, y, z], i) => {
        const card = cards.current[i];
        if (!card) return;
        const x1 = x * ca + z * sa;
        const z1 = -x * sa + z * ca;
        const y2 = y * ct - z1 * st;
        const d = (y * st + z1 * ct + 1) / 2; // 0 at the back, 1 at the front
        const [bw, bh] = [Number(card.dataset.w), Number(card.dataset.h)];
        card.style.transform = `translate3d(${w / 2 + x1 * rx - bw / 2}px, ${h / 2 + y2 * ry - bh / 2}px, 0) scale(${(0.42 + 0.72 * d) * scale})`;
        card.style.opacity = String(0.18 + 0.82 * d * d);
        card.style.zIndex = String(Math.round(d * 100));
      });
    };
    let raf = 0;
    let last = 0;
    let seen = false;
    let drawn = NaN;
    const frame = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      // it rests under the pointer and for reduced motion; slows behind an open one, and stops there on a phone
      const want = o.still || o.hover || o.drag || (o.open && o.phone) ? 0 : o.open ? TURN * 0.3 : TURN;
      o.speed += (want - o.speed) * 0.05;
      o.fling *= 0.93;
      if (Math.abs(o.fling) < 1e-6) o.fling = 0;
      // what the wheel asked for, eased in
      if (o.spin) {
        const s = o.still || Math.abs(o.spin) < 1e-4 ? o.spin : o.spin * 0.14;
        o.angle += s;
        o.spin -= s;
        o.to = null;
      }
      if (o.to !== null) {
        const d = o.to - o.angle;
        o.angle += o.still || Math.abs(d) < 0.002 ? d : d * 0.1;
        if (o.angle === o.to) o.to = null;
      } else o.angle += (o.speed + o.fling) * dt;
      if (o.angle !== drawn || o.dirty) {
        place();
        drawn = o.angle;
        o.dirty = false;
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
    place();
    el.dataset.ready = "";
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [points]);

  // the wheel turns it too (the page itself doesn't scroll); over an open one it is left to the details
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (m.current.open || e.ctrlKey) return;
      e.preventDefault();
      const px = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1;
      m.current.spin -= (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * px * 0.0024;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // a drag turns it, and lets it go on a little
  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    m.current.drag = { from: e.clientX, x: e.clientX, t: performance.now() };
    m.current.dragged = false;
  };
  const onMove = (e: PointerEvent) => {
    const d = m.current.drag;
    if (!d) return;
    const now = performance.now();
    const turn = (e.clientX - d.x) * 0.006;
    if (Math.abs(e.clientX - d.from) > 6) m.current.dragged = true;
    m.current.angle += turn;
    m.current.fling = turn / Math.max(8, now - d.t);
    d.x = e.clientX;
    d.t = now;
  };
  const onUp = () => (m.current.drag = null);

  // ---------- into the middle, and back ----------
  const fly = useRef<DOMRect | null>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  // where focus goes once it has opened or gone back: for whoever came by the keyboard, it follows
  const follow = useRef<"in" | number | null>(null);
  useEffect(() => {
    const to = follow.current;
    follow.current = null;
    if (to === "in" && open) playButton.current?.focus({ preventScroll: true });
    if (typeof to === "number" && !open) cards.current[to]?.focus({ preventScroll: true });
  }, [open]);
  const pick = (c: Shot, from?: Element | null) => {
    fly.current = from?.getBoundingClientRect() ?? null;
    if (from?.matches(":focus-visible") || document.activeElement?.matches(".orbit-card:focus-visible")) follow.current = "in";
    setLeaving(false);
    setOpen(c.id);
    say({ set, open: c.id });
    roll(c);
  };
  // from where it was to the middle: it is drawn there, then made to start where it was
  useLayoutEffect(() => {
    const from = fly.current;
    const el = player.current;
    fly.current = null;
    if (!from || !el || m.current.still) return;
    const to = el.getBoundingClientRect();
    el.animate(
      [
        {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transform: "none" },
      ],
      {
        duration: 650,
        easing: "cubic-bezier(.2,.8,.2,1)",
      },
    );
  }, [open]);
  const close = () => {
    if (!shot) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    letGo();
    say({ set, open: null });
    const el = player.current;
    const card = cards.current[k];
    if (document.activeElement?.closest(".orbit-focus")) follow.current = k;
    const back = () => {
      setOpen(null);
      setLeaving(false);
    };
    if (!el || !card || m.current.still) return back();
    setLeaving(true);
    const [from, to] = [el.getBoundingClientRect(), card.getBoundingClientRect()];
    el.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`,
        },
      ],
      {
        duration: 420,
        easing: "cubic-bezier(.4,0,.2,1)",
      },
    ).finished.then(back, back);
  };
  // full screen: the picture with its controls. An iPhone only lets a video itself fill the screen, with Apple's controls
  const [full, setFull] = useState(false);
  const left = useRef(0); // when it was left: the Esc that leaves it doesn't close the film too
  useEffect(() => {
    const on = () => {
      const now = document.fullscreenElement !== null && document.fullscreenElement === player.current;
      if (!now) left.current = performance.now();
      setFull(now);
    };
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const fill = () => {
    const el = player.current;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (v?.readyState) v.webkitEnterFullscreen?.();
  };
  const press = () => (rolling ? video.current?.pause() : shot && roll(shot));
  const go = (c: Shot, play: boolean) => {
    setOpen(c.id);
    say({ set, open: c.id });
    if (play) roll(c);
    else letGo();
  };
  const step = (d: 1 | -1, play = rolling) => run.length > 1 && go(run[(j + d + run.length) % run.length], play);
  // another set: it opens in the list, the orbit's cards shrink away and the new set's pop up in their place
  const chooseSet = (id: string) => {
    setUnfold(true);
    if (id === set && !open) return;
    letGo();
    setOpen(null);
    setSet(id);
    say({ set: id, open: null });
    window.clearTimeout(swap.current);
    if (id === ring) return setSwapping(false);
    if (m.current.still) return setRing(id);
    setSwapping(true);
    swap.current = window.setTimeout(() => {
      setRing(id);
      setSwapping(false);
    }, 360);
  };
  const chooseShoot = (g: Group, id: string, from: Element) => {
    const c = g.shoots.find((x) => x.shoot.id === id)?.clips[0];
    if (!c) return;
    window.clearTimeout(swap.current);
    setSwapping(false);
    setSet(g.id);
    setRing(g.id);
    pick(c, from);
    say({ set: g.id, open: c.id });
  };

  // a wide clip has its details under it: the picture gives them the room they need, down to a floor
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const g = grid.current;
    if (!g || !open || !wide) return;
    const parts = [...g.querySelectorAll<HTMLElement>(".orbit-about, .orbit-credits")];
    const fit = () => g.style.setProperty("--below", `${Math.max(...parts.map((n) => n.offsetHeight))}px`);
    fit();
    const ro = new ResizeObserver(fit);
    parts.forEach((n) => ro.observe(n));
    return () => ro.disconnect();
  }, [open, wide]);

  // Esc sends it back, the arrows go on or back
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && !document.fullscreenElement && performance.now() - left.current > 300) close();
      // the space bar plays and pauses, unless it is pressing a button
      if (e.key === " " && !(e.target as Element).closest?.("button, a, input")) {
        e.preventDefault();
        wake();
        press();
      }
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const credits = shootOf(shot)?.credits ?? {};
  const crew = [
    ...(["director", "producer", "cinematographer", "editor", "colour", "sound", "cast", "location"] as const).map((f) => [label[f], credits[f]] as const),
    ...(credits.more?.split("\n").map((l) => {
      const at = l.indexOf(":");
      return at > 0 ? ([l.slice(0, at).trim(), l.slice(at + 1).trim()] as const) : (["", l] as const);
    }) ?? []),
  ].filter(([, v]) => v);
  const kit = credits.gear?.split("\n").filter(Boolean) ?? [];
  const shoot = shootOf(shot);

  return (
    <div className="orbit grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-4 lg:grid-cols-[var(--work-list)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:gap-x-[var(--work-gap)] lg:gap-y-0">
      <h1 className="type-kre-h2 max-lg:sr-only lg:col-start-1 lg:row-start-1 lg:mb-5">{work.heading}</h1>

      {/* ---------- the work: the sets, and the shoots of the one open under it ---------- */}
      <nav aria-label="The work" className="orbit-list min-h-0 overflow-y-auto pr-2 max-lg:hidden lg:col-start-1 lg:row-start-2">
        {groups.map((g) => {
          const on = g.id === set;
          const shown = on && unfold;
          return (
            <section key={g.id} className="border-b border-kre-ink/10 last:border-b-0">
              <button
                type="button"
                onClick={() => (on ? setUnfold((x) => !x) : chooseSet(g.id))}
                aria-expanded={shown}
                aria-controls={`orbit-set-${g.id}`}
                aria-current={on || undefined}
                className={`flex w-full items-center gap-2.5 py-3 text-left type-label transition-colors ${on ? "text-rec-ink" : "text-kre-dim hover:text-kre-ink"}`}
              >
                <span aria-hidden className={`size-1.5 shrink-0 rounded-full transition-colors ${on ? "bg-rec shadow-[0_0_8px_var(--color-rec)]" : "bg-kre-dim/50"}`} />
                {g.title}
                <span className="ml-auto tabular-nums">{pad(g.clips.length)}</span>
                <svg viewBox="0 0 12 12" aria-hidden className="orbit-chev size-3 shrink-0 fill-none stroke-current stroke-[1.5]">
                  <path d="M2.5 4.5 6 8l3.5-3.5" />
                </svg>
              </button>
              <div id={`orbit-set-${g.id}`} className="orbit-fold" data-shut={!shown || undefined} inert={!shown}>
                <div>
                  <ul className="mb-3 border-l border-kre-ink/10 pl-3.5">
                    {g.shoots.map(({ shoot: s, clips: cs }, n) => {
                      const lit = shoot?.id === s.id && ring === g.id;
                      return (
                        <li key={s.id} className="orbit-shoot" style={{ "--n": n } as CSSProperties}>
                          <button
                            type="button"
                            aria-current={lit || undefined}
                            onClick={(e) => chooseShoot(g, s.id, e.currentTarget)}
                            className={`flex w-full items-baseline gap-2 py-[5px] text-left transition-colors ${lit ? "text-kre-gold" : "text-kre-ink/90 hover:text-kre-gold"}`}
                          >
                            <span className="min-w-0 truncate font-serif text-[17px] italic leading-snug">{s.title}</span>
                            {cs.length > 1 && (
                              <span className="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-kre-dim">
                                {cs.length}
                                <span className="sr-only"> clips</span>
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </section>
          );
        })}
      </nav>
      {more && (
        <a href={more.href} target="_blank" rel="noopener noreferrer" className="pt-3 text-sm text-kre-dim hover:text-kre-gold max-lg:hidden lg:col-start-1 lg:row-start-3">
          {more.label} ↗
        </a>
      )}

      {/* on a phone: the set showing, and the way to any other, or to a shoot in one, as photography has it */}
      {active && (
        <ShootsBar cover={coverOf(work, active.id)} tag={clipsIn(active.clips.length)} title={active.title} count={`${groups.reduce((n, g) => n + g.shoots.length, 0)} shoots, ${clipsIn(groups.reduce((n, g) => n + g.clips.length, 0))}`}>
          {/* the kinds of video first, all in sight: one pressed goes into the orbit */}
          <ul aria-label="The kinds of video" className="grid grid-cols-4 gap-x-2.5 border-b border-kre-ink/10 pb-4">
            {groups.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  aria-current={g.id === set || undefined}
                  aria-label={`${g.title}, ${clipsIn(g.clips.length)}`}
                  onClick={() => chooseSet(g.id)}
                  className="roll-link block w-full pt-1 text-left"
                >
                  <ShootStack of={{ id: g.id, title: g.title, shots: g.clips, cover: coverOf(work, g.id) }} lit={g.id === set} />
                  <span className={`mt-2 block text-[13px] font-semibold leading-tight ${g.id === set ? "text-kre-gold" : ""}`}>{g.title}</span>
                  <span className="mt-0.5 block whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.08em] text-kre-dim">{clipsIn(g.clips.length)}</span>
                </button>
              </li>
            ))}
          </ul>
          {groups.map((g) => (
            <section key={g.id} aria-label={g.title} className="border-b border-kre-ink/10 pb-5 pt-4 last-of-type:border-b-0">
              <h2 className={`flex items-center justify-between type-label ${g.id === set ? "text-rec-ink" : "text-kre-dim"}`}>
                {g.title}
                <span className="text-kre-dim">
                  {g.shoots.length} {g.shoots.length === 1 ? "shoot" : "shoots"}
                </span>
              </h2>
              <ul className="mt-1 grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
                {g.shoots.map(({ shoot: s, clips: cs }) => {
                  const on = shoot?.id === s.id && ring === g.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-current={on || undefined}
                        aria-label={`${s.title}, ${clipsIn(cs.length)}`}
                        onClick={(e) => chooseShoot(g, s.id, e.currentTarget)}
                        className="roll-link block w-full pt-1 text-left"
                      >
                        <ShootStack of={{ id: s.id, title: s.title, shots: cs, cover: cs.find((c) => c.src) ?? cs[0] }} lit={on} />
                        <span className={`mt-2 block truncate font-serif text-[15px] italic leading-tight ${on ? "text-kre-gold" : ""}`}>{s.title}</span>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-kre-dim">{cs.length > 1 ? clipsIn(cs.length) : length(cs[0].seconds) || clipsIn(1)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {more && (
            <a href={more.href} target="_blank" rel="noopener noreferrer" className="inline-block py-2 text-sm text-kre-dim">
              {more.label} ↗
            </a>
          )}
        </ShootsBar>
      )}

      {/* ---------- the orbit, and the one in the middle ---------- */}
      <div
        ref={stage}
        className="orbit-stage relative min-h-0 touch-pan-y select-none overflow-hidden overscroll-contain lg:isolate lg:col-start-2 lg:mt-[var(--work-bar)] lg:row-span-3 lg:row-start-1"
        data-cursor="Scroll or drag"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onUp}
      >
        <div className="orbit-ring absolute inset-0" data-soft={open ? "" : undefined} data-swap={swapping || undefined}>
          {clips.map((c, i) => {
            const r = aspect(c);
            const [bw, bh] = r < 1 ? [132, 132 / r] : [224, 224 / r];
            const s = shootOf(c);
            return (
              <button
                key={c.id}
                ref={(el) => void (cards.current[i] = el)}
                type="button"
                data-w={bw}
                data-h={bh}
                data-out={c.id === open || undefined}
                tabIndex={open ? -1 : 0}
                aria-label={`Play ${c.title}${s && s.title !== c.title ? `, ${s.title}` : ""}`}
                onPointerEnter={() => ((m.current.hover = true), setCaption(c))}
                onPointerLeave={() => ((m.current.hover = false), setCaption(null))}
                onFocus={(e) => {
                  setCaption(c);
                  if (e.currentTarget.matches(":focus-visible")) front(i);
                }}
                onBlur={() => setCaption(null)}
                onClick={(e: MouseEvent<HTMLButtonElement>) => (m.current.dragged ? (m.current.dragged = false) : pick(c, e.currentTarget))}
                className="orbit-card absolute left-0 top-0 origin-center"
                data-cursor="Play"
                style={{ width: bw, height: bh, "--i": i } as CSSProperties}
              >
                <span className="orbit-pop absolute inset-0 overflow-hidden rounded-[3px] bg-kre-raise shadow-[0_12px_40px_-12px_rgb(0_0_0/0.6)]">
                  <Picture shot={{ ...c, alt: "" }} sizes={r < 1 ? "160px" : "236px"} eager={i < 12} />
                </span>
              </button>
            );
          })}
        </div>

        {/* what is under the pointer, and how to turn it */}
        <p
          aria-live="polite"
          className={`pointer-events-none absolute bottom-3 left-0 z-[150] max-w-[60%] truncate font-serif text-lg italic transition-opacity ${open ? "opacity-0" : "opacity-100"}`}
        >
          {caption ? (
            <>
              {shootOf(caption)?.title ?? caption.title}
              {shootOf(caption) && shootOf(caption)?.title !== caption.title && <span className="text-kre-dim">, {caption.title}</span>}
            </>
          ) : (
            <span className="text-kre-dim">
              {group?.title} · {clipsIn(clips.length)}
            </span>
          )}
        </p>
        <p className={`pointer-events-none absolute bottom-3.5 right-0 z-[150] type-label text-kre-dim transition-opacity ${open ? "opacity-0" : "opacity-100"}`}>
          <span className="max-md:hidden">Scroll or drag to turn it</span>
          <span className="md:hidden">Swipe to turn it</span>
        </p>

        {/* ---------- the one in the middle, and its details around it ---------- */}
        <div
          className={`orbit-focus z-[200] overflow-y-auto overscroll-contain max-lg:fixed max-lg:inset-0 max-lg:bg-kre-bg/70 max-lg:backdrop-blur-xl lg:absolute lg:inset-0 ${open ? "" : "pointer-events-none invisible"}`}
          role="dialog"
          data-cursor="Close"
          aria-label={shot ? `${shoot?.title ?? shot.title}, ${shot.title}` : undefined}
          onClick={(e) => (e.target === e.currentTarget || (e.target as HTMLElement).dataset.backdrop !== undefined) && close()}
        >
          <div
            ref={grid}
            data-backdrop
            className="orbit-focus-grid"
            style={
              {
                "--strip": mine.length > 1 ? "1.5rem" : "0rem",
              } as CSSProperties
            }
            data-wide={wide || undefined}
            data-leaving={leaving || undefined}
          >
            {/* the shoot, and Kay's part in it */}
            <div key={`a${shot?.id}`} className="orbit-about orbit-detail" data-cursor="">
              {shot && (
                <>
                  <p className="type-label text-kre-dim">
                    {group?.title}
                    {shoot?.year ? ` · ${shoot.year}` : ""}
                  </p>
                  <h2 className="mt-2 type-kre-h2">{shoot?.title ?? shot.title}</h2>
                  {shoot && shoot.title !== shot.title && <p className="mt-1 font-serif text-xl italic text-kre-dim">{shot.title}</p>}
                  {credits.role && (
                    <div className="mt-6">
                      <p className="type-label text-kre-dim">{label.role}</p>
                      <p className="mt-1 font-serif text-2xl italic leading-tight text-kre-gold">{credits.role}</p>
                    </div>
                  )}
                  {credits.client && (
                    <div className="mt-4">
                      <p className="type-label text-kre-dim">{label.client}</p>
                      <p className="mt-1">{credits.client}</p>
                    </div>
                  )}
                  {credits.about && <p className="mt-5 text-[15px] leading-relaxed text-kre-ink/85">{credits.about}</p>}
                  {shot.other && (
                    <Link href={shot.other.href} className="mt-6 inline-block text-sm text-kre-gold underline-offset-4 hover:underline">
                      {shot.other.label} →
                    </Link>
                  )}
                </>
              )}
            </div>

            {/* the screen, with the camera's marks */}
            <div className="orbit-screen flex flex-col items-center gap-3" data-cursor="">
              <div
                ref={player}
                className="orbit-player relative overflow-hidden rounded-[4px] bg-black shadow-[0_40px_90px_-30px_rgb(0_0_0/0.8)]"
                style={{ "--r": shot ? aspect(shot) : 9 / 16 } as CSSProperties}
                data-bar={awake || !rolling || undefined}
                onPointerMove={(e) => e.pointerType === "mouse" && wake()}
              >
                {shot && <Picture key={shot.id} shot={{ ...shot, alt: "" }} sizes="(min-width: 1024px) 40vw, 90vw" eager />}
                <video
                  ref={video}
                  playsInline
                  preload="none"
                  className={`absolute inset-0 size-full object-contain transition-opacity duration-300 ${showing && showing === shot?.video ? "opacity-100" : "opacity-0"}`}
                  onPlaying={() => {
                    if (loading) wake(); // they stay a moment once it is really playing
                    setShowing(live.current.video);
                    setShort(false);
                  }}
                  onWaiting={() => setShort(true)}
                  onPlay={() => setRolling(true)}
                  onPause={() => setRolling(false)}
                  onCanPlay={(e) => rolling && e.currentTarget.paused && e.currentTarget.play().catch(() => {})}
                  onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                  onEnded={() => step(1, true)}
                />
                {/* the picture is the play button too, for a hand: the keyboard has the one in the controls. With a finger,
                    a tap brings the controls back first, and one held on it plays at double speed until it lets go */}
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  data-cursor={rolling ? "Pause" : "Play"}
                  onPointerDown={(e) => {
                    const h = hold.current;
                    h.was = false;
                    h.hidden = e.pointerType !== "mouse" && rolling && !awake;
                    if (e.pointerType === "mouse" || !rolling) return;
                    h.wait = window.setTimeout(() => {
                      h.was = true;
                      setHeld(true);
                    }, HOLD_MS);
                  }}
                  onPointerUp={unhold}
                  onPointerCancel={unhold}
                  onPointerLeave={unhold}
                  onContextMenu={(e) => hold.current.was && e.preventDefault()}
                  onClick={() => {
                    if (hold.current.was) return void (hold.current.was = false);
                    wake();
                    if (!hold.current.hidden) press();
                  }}
                  className="absolute inset-0 z-10 cursor-pointer touch-pan-y select-none [-webkit-touch-callout:none]"
                />
                <span aria-hidden className="pointer-events-none absolute inset-3 z-20">
                  <span className="absolute left-0 top-0 size-4 border-l-2 border-t-2 border-eng-accent/80" />
                  <span className="absolute bottom-0 left-0 size-4 border-b-2 border-l-2 border-eng-accent/80" />
                  <span className="absolute right-0 top-0 size-4 rounded-tr-md border-r-2 border-t-2 border-kre-gold" />
                  <span className="absolute bottom-0 right-0 size-4 rounded-br-md border-b-2 border-r-2 border-kre-gold" />
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute left-6 top-5 z-20 flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]"
                >
                  <span className={`size-2 rounded-full ${rolling ? "vf-rec bg-rec" : "bg-white/60"}`} />
                  {!rolling ? "STBY" : loading ? "LOADING" : "REC"} {timecode(time)}
                  {quick && <span className="text-[#f2b562]">2x</span>}
                </span>
                <span role="status" className="sr-only">
                  {rolling && loading ? "Loading" : ""}
                </span>
                {!rolling && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-1/2 z-20 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/45 backdrop-blur-sm"
                  >
                    <svg viewBox="0 0 16 16" className="ml-1 size-6 fill-white">
                      <path d="M4 2.5v11l9-5.5z" />
                    </svg>
                  </span>
                )}
                <FilmControls
                  filmRef={video}
                  playRef={playButton}
                  id={shot?.id}
                  seconds={shot?.seconds}
                  rolling={rolling}
                  muted={muted}
                  fast={quick}
                  full={full}
                  onPlay={press}
                  onMuted={setMuted}
                  onFast={() => setFast((x) => !x)}
                  onFull={fill}
                  onTouch={wake}
                />
              </div>
              <div className="flex w-full items-center justify-center gap-1 font-mono text-[12px] tracking-[0.14em] text-kre-dim [contain:inline-size]">
                <button type="button" onClick={() => step(-1)} disabled={run.length < 2} aria-label="The one before" className="shrink-0 px-2 py-1 hover:text-kre-gold disabled:opacity-30">
                  ←
                </button>
                {mine.length > 1 ? (
                  <ol aria-label={`The ${mine.length} clips of ${shoot?.title ?? "this shoot"}`} className="orbit-strip flex min-w-0 gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
                    {mine.map((c) => {
                      const here = c.id === shot?.id;
                      return (
                        <li key={c.id} className="shrink-0">
                          <button
                            type="button"
                            onClick={() => go(c, true)}
                            aria-current={here || undefined}
                            aria-label={`Play ${c.title}`}
                            className="orbit-thumb relative block h-11"
                            style={{ aspectRatio: c.ratio.replace("/", " / ") }}
                          >
                            <span className="absolute inset-0 overflow-hidden rounded-[2px] bg-kre-raise">
                              <Picture shot={{ ...c, alt: "" }} sizes="80px" />
                            </span>
                            {here && <Framed className="-inset-[3px]" />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <span className="px-2 tabular-nums">
                    {pad(j + 1)} / {pad(run.length)}
                  </span>
                )}
                <button type="button" onClick={() => step(1)} disabled={run.length < 2} aria-label="The next one" className="shrink-0 px-2 py-1 hover:text-kre-gold disabled:opacity-30">
                  →
                </button>
              </div>
            </div>

            {/* who made it, with what, and the slate */}
            <div key={`c${shot?.id}`} className="orbit-credits orbit-detail" data-cursor="">
              {crew.length > 0 && (
                <section>
                  <h3 className="type-label text-kre-dim">Credits</h3>
                  <dl className="orbit-crew mt-3 text-[15px]" data-many={crew.length > 5 || undefined}>
                    {crew.map(([role, name], i) => (
                      <div key={i} className="orbit-credit">
                        <dt className="text-kre-dim">{role}</dt>
                        <dd>{name}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              <div className="orbit-side">
                {kit.length > 0 && (
                  <section>
                    <h3 className="type-label text-kre-dim">{label.gear}</h3>
                    <ul className="mt-3 grid gap-1.5 font-mono text-[13px] leading-snug">
                      {kit.map((g, i) => (
                        <li key={i} className="flex gap-2.5">
                          <span aria-hidden className="mt-[0.45em] size-1.5 shrink-0 bg-eng-accent/70" />
                          {g}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {shot && (
                  <dl className="grid grid-cols-2 border border-kre-ink/15 font-mono text-[11px] uppercase tracking-[0.12em]">
                    {[
                      ["Set", group?.title],
                      ["Clip", `${pad(j + 1)} of ${pad(run.length)}`],
                      ["Length", length(shot.seconds)],
                      ["Format", format(shot)],
                    ].map(([a, b]) => (
                      <div key={a} className="border-kre-ink/15 px-3 py-2 [&:nth-child(-n+2)]:border-b [&:nth-child(odd)]:border-r">
                        <dt className="text-kre-dim">{a}</dt>
                        <dd className="mt-0.5 text-kre-ink">{b || "·"}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            className="absolute right-3 top-3 z-10 rounded-full border border-kre-ink/20 bg-kre-bg/70 px-3.5 py-1.5 type-label text-kre-ink backdrop-blur-sm hover:border-kre-gold hover:text-kre-gold lg:right-0 lg:top-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
