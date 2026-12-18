"use client";

import { useEffect, useRef, useState } from "react";
import type { Shot } from "@/lib/content";
import { aspect, Picture } from "./pictures";
import { isStream, stream, type Stream } from "./stream";

/*
 * What a floating pill carries on top. An album is a strip: photos side by side, and under the
 * pointer they drift slowly by, round and round, easing in and easing to a stop (Kay's call). A set of videos shows
 * one at a time, centred on black, a reel with bars either side (Kay's call); the story's arrows bring
 * on the next (`index`). It plays a few seconds of itself round and round, silent, as it floats by,
 * and plays on with its sound when that is wanted. `open` is the pointer or the keyboard on the pill; `live` is the story in view and playing.
 */

const GAP = 6; // px between pictures
const FULL = 1.55; // a strip's width over its height, unless one wide picture fills it
const MOST = 10; // pictures a strip goes through
const DRIFT = 0.16; // strip heights a second: slow enough to look at each one as it goes by
const EASE_MS = 600; // to get going, and to come to rest
const LOOP = 4.8; // seconds: just inside the five that come in one piece

type Cell = { shot: Shot; wide: number }; // wide: its width over the strip's height

// what fits, first to last, stretched a little if there is too little to fill it
const layout = (shots: Shot[]) => {
  const lead = aspect(shots[0]);
  const room = lead >= 1.4 ? Math.min(lead, 1.78) : FULL;
  const all = shots.slice(0, MOST);
  const total = all.reduce((n, s) => n + aspect(s), 0);
  const stretch = Math.max(1, room / total);
  const cells: Cell[] = all.map((shot) => ({ shot, wide: Math.min(aspect(shot), 1.78) * stretch }));
  let across = 0;
  const first = cells.findIndex((c) => (across += c.wide) >= room - 0.02) + 1 || cells.length; // how many show at first
  return { room, cells, first };
};

type Props = { shots: Shot[]; moving: boolean; index: number; open: boolean; live: boolean; loud: boolean; onBlocked: () => void };
export default function FloatCard({ shots, moving, index, open, live, loud, onBlocked }: Props) {
  const { room, cells, first } = layout(shots);
  const [all, setAll] = useState(false); // the rest of the pictures load the first time they are wanted
  const track = useRef<HTMLSpanElement>(null);
  const along = useRef(0); // px the strip has drifted
  const pace = useRef(0); // 0 at rest, 1 drifting
  const drifts = !moving && cells.length > 1;
  if (open && !all) setAll(true);

  useEffect(() => {
    const el = track.current;
    if (!drifts || !el) return;
    const want = open ? 1 : 0;
    let raf = 0;
    let last = 0;
    const frame = (t: number) => {
      const dt = last ? Math.min(t - last, 50) : 0;
      last = t;
      pace.current += (want - pace.current) * Math.min(1, (dt * 3) / EASE_MS);
      along.current += (pace.current * DRIFT * el.offsetHeight * dt) / 1000;
      // the first picture again, at the far end: back to the real one, unseen
      const again = el.children[cells.length] as HTMLElement | undefined;
      if (again && along.current >= again.offsetLeft) along.current -= again.offsetLeft;
      el.style.transform = `translate3d(${-along.current.toFixed(2)}px, 0, 0)`;
      if (want || pace.current > 0.005) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [open, drifts, cells.length]);

  if (moving) {
    // all wide, the frame is wide too; any upright one, and they all sit in the strip's own shape
    const room = shots.every((s) => aspect(s) >= 1.4) ? 1.78 : FULL;
    const shot = shots[index % shots.length];
    const fit = Math.min(aspect(shot), room);
    return (
      <span aria-hidden className="grid place-items-center overflow-hidden rounded-lg bg-black" style={{ width: `calc(var(--strip) * ${room})`, height: "var(--strip)" }}>
        <span key={shot.id} className="relative overflow-hidden [animation:fade-in_0.35s]" style={{ width: `calc(var(--strip) * ${fit.toFixed(3)})`, aspectRatio: aspect(shot) }}>
          <Picture shot={{ ...shot, alt: "", title: "" }} sizes={`${Math.round(fit * 240)}px`} />
          {shot.video && isStream(shot.video) && <Loop video={shot.video} from={shot.from ?? 0} playing={live || open} loud={loud} onBlocked={onBlocked} />}
        </span>
      </span>
    );
  }

  const picture = ({ shot, wide }: Cell, key: string) => (
    <span key={key} className="relative h-full shrink-0 overflow-hidden rounded-lg" style={{ width: `calc(var(--strip) * ${wide.toFixed(3)})` }}>
      <Picture shot={{ ...shot, alt: "", title: "" }} sizes={`${Math.round(wide * 170)}px`} />
    </span>
  );
  // past the last, the first ones again, for the strip to run on into
  const again = all && drifts ? cells.slice(0, first + 1) : [];
  return (
    <span aria-hidden className="block overflow-hidden rounded-lg" style={{ width: `calc(var(--strip) * ${room.toFixed(3)})`, height: "var(--strip)" }}>
      <span ref={track} className="relative flex h-full will-change-transform" style={{ gap: GAP }}>
        {cells.slice(0, all ? MOST : first).map((c) => picture(c, c.shot.id))}
        {again.map((c) => picture(c, `${c.shot.id}-again`))}
      </span>
    </span>
  );
}

// a shoot on its way: its own colours out of focus, and the camera hunting for it, never quite finding it
const LIGHTS: [x: number, y: number, size: number, delay: number][] = [
  [20, 34, 0.5, 0],
  [64, 26, 0.38, -1.2],
  [42, 64, 0.62, -2.4],
  [82, 62, 0.44, -0.6],
  [26, 80, 0.3, -3.1],
  [72, 44, 0.26, -1.8],
];
export function SoonCard({ colours }: { colours: string[] }) {
  return (
    <span aria-hidden className="soon relative block overflow-hidden rounded-lg bg-[#0b0604]" style={{ width: `calc(var(--strip) * ${FULL})`, height: "var(--strip)" }}>
      {LIGHTS.map(([x, y, r, d], i) => (
        <span key={i} className="soon-light absolute aspect-square rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `calc(var(--strip) * ${r})`, background: colours[i % colours.length], animationDelay: `${d}s` }} />
      ))}
      <span className="soon-square absolute left-1/2 top-[44%] h-[34%] w-[26%]">
        <span className="absolute left-0 top-0 size-2.5 border-l-2 border-t-2 border-current" />
        <span className="absolute right-0 top-0 size-2.5 border-r-2 border-t-2 border-current" />
        <span className="absolute bottom-0 left-0 size-2.5 border-b-2 border-l-2 border-current" />
        <span className="absolute bottom-0 right-0 size-2.5 border-b-2 border-r-2 border-current" />
      </span>
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-[#0b0604]/80 to-transparent" />
      <span className="absolute inset-x-0 bottom-[11%] flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-[#f3ede4] [text-shadow:0_1px_6px_rgb(11_6_4/0.9)] md:text-[11px]">
        <span className="vf-rec size-1.5 rounded-full bg-rec" />
        Coming soon
      </span>
    </span>
  );
}

/* A few silent seconds of a video, round and round, over its still. With `loud` it plays on from there, with its sound */
function Loop({ video, from, playing, loud, onBlocked }: { video: string; from: number; playing: boolean; loud: boolean; onBlocked: () => void }) {
  const el = useRef<HTMLVideoElement>(null);
  const run = useRef<Stream | null>(null);
  const on = useRef(false);
  const [near, setNear] = useState(false); // it has floated into view, so it is worth fetching
  const [going, setGoing] = useState(false);

  useEffect(() => {
    const v = el.current;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!v || saving || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true));
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const wanted = (near && playing) || loud;
  const [started, setStarted] = useState(false);
  if (wanted && !started) setStarted(true);
  useEffect(() => {
    const v = el.current;
    if (!v || !started) return;
    const s = (run.current = stream(v, video, { from, light: true }));
    const round = () => {
      if (!on.current && (v.currentTime > from + LOOP || v.currentTime < from - 1)) v.currentTime = from;
    };
    v.addEventListener("timeupdate", round);
    return () => {
      v.removeEventListener("timeupdate", round);
      s.stop();
      run.current = null;
    };
  }, [started, video, from]);

  useEffect(() => {
    const v = el.current;
    if (!v || !started) return;
    on.current = loud;
    if (!wanted) return v.pause();
    if (loud) run.current?.more();
    let raf = 0;
    const silent = () => {
      v.muted = true;
      v.play().catch(() => {}); // a phone saving its battery says no: the still stays
    };
    const go = () => {
      if (!loud) return silent();
      // the browser wants a click somewhere on the page before any sound. Asked without one, Chrome doesn't
      // refuse, it stops the video, so this looks first
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
        silent();
        return onBlocked();
      }
      v.volume = 0;
      v.muted = false;
      v.play().then(
        () => {
          const up = () => {
            v.volume = Math.min(0.85, v.volume + 0.04);
            if (v.volume < 0.85) raf = requestAnimationFrame(up);
          };
          up();
        },
        (e: DOMException) => {
          if (e.name !== "NotAllowedError") return;
          silent();
          onBlocked();
        },
      );
    };
    // a video just brought on has no stream yet: playing before it arrives is cancelled when it does
    if (v.readyState === 0) v.addEventListener("loadedmetadata", go, { once: true });
    else go();
    return () => {
      v.removeEventListener("loadedmetadata", go);
      cancelAnimationFrame(raf);
    };
  }, [started, wanted, loud, onBlocked]);

  return <video ref={el} muted loop playsInline preload="none" onPlaying={() => setGoing(true)} className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${going ? "" : "opacity-0"}`} />;
}
