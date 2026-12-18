"use client";

import { useEffect, useRef, useState } from "react";
import { kreativeInProgress, type Shot } from "@/lib/content";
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

/*
 * A shoot still being worked on: "Kreativity in progress" in small, the screen /kreative showed while
 * the side was being made (Kay's call). A viewfinder on the page's own ground, the logo's corners, the
 * timecode running, and the focus going from word to word, never resting. It runs while the story is
 * in view and playing; with reduced motion the story shows its plain pills instead.
 */
const SOON_WORDS = kreativeInProgress.title.split(" ");
const SOON_HUNT_MS = 380; // from setting off to locking
const SOON_HOLD_MS = 1700; // then how long before it changes its mind
const pad = (n: number) => String(n).padStart(2, "0");

export function SoonCard({ live }: { live: boolean }) {
  const root = useRef<HTMLSpanElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const square = useRef<HTMLSpanElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const run = useRef({ on: 0, since: 0, seconds: 0 }); // kept while it is paused

  useEffect(() => {
    const el = root.current;
    const sq = square.current;
    const tc = code.current;
    const title = words.current.filter((w) => w !== null);
    if (!live || !el || !sq || !tc || !title.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = run.current;
    // in the card's own pixels, so the pill's float and hover scale don't throw it
    const box = (i: number) => {
      const w = title[i];
      const air = w.offsetHeight * 0.14;
      return { x: w.offsetLeft + w.offsetWidth / 2, y: w.offsetTop + w.offsetHeight / 2, w: w.offsetWidth + air * 2, h: w.offsetHeight + air };
    };
    const at = box(r.on);
    let locked = false;
    let last = 0;
    let raf = 0;
    const look = (i: number) => {
      r.on = i;
      r.since = performance.now();
      locked = false;
      sq.dataset.state = "hunt";
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      r.seconds += dt / 1000;
      const s = Math.floor(r.seconds);
      tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((r.seconds % 1) * 24))}`;
      if (!r.since || now - r.since > SOON_HUNT_MS + SOON_HOLD_MS) look(r.since ? (r.on + 1) % title.length : r.on);
      if (!locked && now - r.since > SOON_HUNT_MS) {
        locked = true;
        sq.dataset.state = "lock";
        title.forEach((w, i) => (w.style.filter = i === r.on ? "" : `blur(${(0.016 + 0.014 * Math.abs(i - r.on)).toFixed(3)}em)`));
      }
      const b = box(r.on);
      const k = 1 - Math.exp(-dt / (locked ? 45 : 85));
      const wide = locked ? 1 : 1.18;
      at.x += (b.x - at.x) * k;
      at.y += (b.y - at.y) * k;
      at.w += (b.w * wide - at.w) * k;
      at.h += (b.h * wide - at.h) * k;
      sq.style.width = `${at.w.toFixed(1)}px`;
      sq.style.height = `${at.h.toFixed(1)}px`;
      sq.style.transform = `translate3d(${(at.x - at.w / 2).toFixed(1)}px, ${(at.y - at.h / 2).toFixed(1)}px, 0)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      r.since = 0; // it hunts again when it comes back
    };
  }, [live]);

  // the frame's marks are the logo's: square in cyan on the left, round in gold on the right
  const corner = "absolute size-3 md:size-3.5";
  return (
    <span ref={root} aria-hidden className="relative block overflow-hidden rounded-lg bg-kre-bg text-kre-ink" style={{ width: `calc(var(--strip) * ${FULL})`, height: "var(--strip)" }}>
      <span className="absolute inset-2 font-mono text-[8px] leading-none text-kre-ink/85 md:text-[9px]">
        <span className={`${corner} left-0 top-0 border-l-[1.5px] border-t-[1.5px] border-eng-accent/75`} />
        <span className={`${corner} right-0 top-0 rounded-tr-md border-r-[1.5px] border-t-[1.5px] border-kre-gold/85`} />
        <span className={`${corner} bottom-0 left-0 border-b-[1.5px] border-l-[1.5px] border-eng-accent/75`} />
        <span className={`${corner} bottom-0 right-0 rounded-br-md border-b-[1.5px] border-r-[1.5px] border-kre-gold/85`} />
        <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="relative flex h-[7px] w-3.5 items-center rounded-[1px] border border-kre-ink/80 p-px after:absolute after:-right-[3px] after:h-[3px] after:w-[2px] after:bg-kre-ink/80">
            <span className="h-full w-3/4 bg-kre-ink/80" />
          </span>
          <span className="max-sm:hidden">4K 24p</span>
        </span>
        <span className="absolute right-2.5 top-2.5 flex items-center gap-1">
          <span ref={code} className="tabular-nums">
            00:00:00:00
          </span>
          REC
          <span className="wip-rec size-1.5 rounded-full bg-rec" />
        </span>
        <span className="absolute bottom-2.5 left-2.5 uppercase tracking-[0.16em]">{kreativeInProgress.soon}</span>
      </span>
      <span className="absolute inset-0 grid place-items-center px-5 pb-1 text-center">
        <span className="max-w-[6.2em] font-serif italic leading-[0.98] tracking-[-0.02em]" style={{ fontSize: "calc(var(--strip) * 0.2)" }}>
          {SOON_WORDS.map((w, i) => (
            <span key={w}>
              {i > 0 && " "}
              <span
                ref={(n) => {
                  words.current[i] = n;
                }}
                className="inline-block transition-[filter] duration-300"
              >
                {w}
              </span>
            </span>
          ))}
        </span>
      </span>
      <span ref={square} data-state="idle" className="wip-square absolute left-0 top-0">
        <span className="absolute left-0 top-0 size-2 border-l-[1.5px] border-t-[1.5px] border-current" />
        <span className="absolute right-0 top-0 size-2 border-r-[1.5px] border-t-[1.5px] border-current" />
        <span className="absolute bottom-0 left-0 size-2 border-b-[1.5px] border-l-[1.5px] border-current" />
        <span className="absolute bottom-0 right-0 size-2 border-b-[1.5px] border-r-[1.5px] border-current" />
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
