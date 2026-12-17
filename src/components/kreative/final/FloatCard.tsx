"use client";

import { useEffect, useRef, useState } from "react";
import type { Shot } from "@/lib/content";
import { aspect, Picture } from "./pictures";
import { isStream, stream, type Stream } from "./stream";

/*
 * What a floating pill carries on top: a strip of its set. Photos sit side by side, and under the
 * pointer they move on one at a time, as if somebody were swiping through them. A video plays a few
 * seconds of itself round and round, silent, as it floats by, and plays on with its sound when that
 * is wanted. `open` is the pointer or the keyboard on the pill; `live` is the story in view and playing.
 */

const GAP = 6; // px between pictures
const FULL = 1.55; // a strip's width over its height, unless one wide picture fills it
const MOST = 10; // pictures a strip goes through
const SWIPE_MS = 1500;
const FLICK = "transform 0.55s cubic-bezier(0.2, 0.85, 0.25, 1)"; // as a thumb lets go
const LOOP = 4.8; // seconds: just inside the five that come in one piece

type Cell = { shot: Shot; wide: number }; // wide: its width over the strip's height

// what fits, first to last, stretched a little if there is too little to fill it
const layout = (shots: Shot[]) => {
  const lead = aspect(shots[0]);
  const room = lead >= 1.4 ? Math.min(lead, 1.78) : FULL;
  // a video alone in its set is kept company by other moments of itself
  const all = [...shots, ...(shots.length < 3 ? (shots[0].frames ?? []).map((src, i): Shot => ({ ...shots[0], id: `${shots[0].id}-${i}`, src, video: null })) : [])].slice(0, MOST);
  const total = all.reduce((n, s) => n + aspect(s), 0);
  const stretch = Math.max(1, room / total);
  const cells: Cell[] = all.map((shot) => ({ shot, wide: Math.min(aspect(shot), 1.78) * stretch }));
  let across = 0;
  const first = cells.findIndex((c) => (across += c.wide) >= room - 0.02) + 1 || cells.length; // how many show at first
  return { room, cells, first };
};

export default function FloatCard({ shots, moving, open, live, loud, onBlocked }: { shots: Shot[]; moving: boolean; open: boolean; live: boolean; loud: boolean; onBlocked: () => void }) {
  const { room, cells, first } = layout(shots);
  const [all, setAll] = useState(false); // the rest of the pictures load the first time they are wanted
  const track = useRef<HTMLSpanElement>(null);
  const step = useRef(0);
  const swipes = !moving && cells.length > 1;
  if (open && !all) setAll(true);

  useEffect(() => {
    const el = track.current;
    if (!open || !swipes || !el) return;
    let back = 0;
    const go = () => {
      step.current++;
      const to = el.children[step.current] as HTMLElement | undefined;
      if (!to) return;
      el.style.transition = FLICK;
      el.style.transform = `translateX(${-to.offsetLeft}px)`;
      if (step.current < cells.length) return;
      // that was the first picture again, at the far end: back to the real one, unseen
      back = window.setTimeout(() => {
        step.current = 0;
        el.style.transition = "none";
        el.style.transform = "";
      }, 620);
    };
    const start = window.setTimeout(go, 450);
    const on = window.setInterval(go, SWIPE_MS);
    return () => {
      clearTimeout(start);
      clearInterval(on);
      if (back && step.current >= cells.length) {
        clearTimeout(back);
        step.current = 0;
        el.style.transition = "none";
        el.style.transform = "";
      }
    };
  }, [open, swipes, cells.length]);

  const picture = ({ shot, wide }: Cell, key: string, lead = false) => (
    <span key={key} className="relative h-full shrink-0 overflow-hidden rounded-lg" style={{ width: `calc(var(--strip) * ${wide.toFixed(3)})` }}>
      <Picture shot={{ ...shot, alt: "", title: "" }} sizes={`${Math.round(wide * 170)}px`} />
      {lead && shot.video && isStream(shot.video) && <Loop video={shot.video} from={shot.from ?? 0} playing={live || open} loud={loud} onBlocked={onBlocked} />}
    </span>
  );
  // past the last, the first ones again, for the strip to run on into
  const again = all && swipes ? cells.slice(0, first + 1) : [];
  return (
    <span aria-hidden className="block overflow-hidden rounded-lg" style={{ width: `calc(var(--strip) * ${room.toFixed(3)})`, height: "var(--strip)" }}>
      <span ref={track} className="relative flex h-full" style={{ gap: GAP }}>
        {cells.slice(0, all ? MOST : first).map((c, i) => picture(c, c.shot.id, moving && i === 0))}
        {again.map((c) => picture(c, `${c.shot.id}-again`))}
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
    const silent = () => {
      v.muted = true;
      v.play().catch(() => {}); // a phone saving its battery says no: the still stays
    };
    if (!loud) return silent();
    // the browser wants a click somewhere on the page before any sound. Asked without one, Chrome doesn't
    // refuse, it stops the video, so this looks first
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      silent();
      return onBlocked();
    }
    run.current?.more();
    v.volume = 0;
    v.muted = false;
    let raf = 0;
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
    return () => cancelAnimationFrame(raf);
  }, [started, wanted, loud, onBlocked]);

  return <video ref={el} muted loop playsInline preload="none" onPlaying={() => setGoing(true)} className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${going ? "" : "opacity-0"}`} />;
}
