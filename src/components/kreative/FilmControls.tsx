"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

/*
 * An open film's controls (Kay's yes to the drawing, 31 December 2026): play, a line to move through it, double
 * speed, sound, full screen. The line's dot is the logo's, the full screen button is its frame. They lie along the
 * foot of the picture and step aside after a few seconds of playing (Orbit.tsx keeps that time, and .film-bar in
 * wip.css draws it). The line and the time are written straight onto the page, with no re-render.
 */
type Props = {
  filmRef: RefObject<HTMLVideoElement | null>;
  playRef: RefObject<HTMLButtonElement | null>;
  id?: string; // which film, so the line starts again with the next
  seconds?: number; // how long the studio says it is, until the film itself says
  rolling: boolean;
  muted: boolean;
  fast: boolean;
  full: boolean;
  onPlay: () => void;
  onMuted: (muted: boolean) => void;
  onFast: () => void;
  onFull: () => void;
  onTouch: () => void; // it is being used: stay
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const SEEK_MS = 140; // while the dot is dragged, the picture follows this often: each one is fetched
const HOP = 5; // seconds an arrow key moves it

export default function FilmControls({ filmRef, playRef, id, seconds = 0, rolling, muted, fast, full, onPlay, onMuted, onFast, onFull, onTouch }: Props) {
  const line = useRef<HTMLInputElement>(null);
  const said = useRef<HTMLSpanElement>(null);
  const level = useRef<HTMLInputElement>(null);
  const drag = useRef({ on: false, at: 0, wait: 0 });

  // the dot and the time follow the film, and the hand while it holds the dot
  useEffect(() => {
    const v = filmRef.current;
    const el = line.current;
    const words = said.current;
    if (!v || !el || !words) return;
    const d = drag.current;
    let raf = 0;
    let was = "";
    const draw = () => {
      const all = v.duration > 0 && Number.isFinite(v.duration) ? v.duration : seconds;
      const at = d.on ? d.at : Math.min(v.currentTime, all);
      el.disabled = !(v.duration > 0);
      el.style.setProperty("--at", String(all ? at / all : 0));
      if (el.max !== String(all)) el.max = String(all);
      if (!d.on) el.value = String(at);
      const now = `${clock(at)} / ${clock(all)}`;
      if (now !== was) {
        was = now;
        words.firstElementChild!.textContent = clock(at);
        words.lastElementChild!.textContent = ` / ${clock(all)}`;
        el.setAttribute("aria-valuetext", `${clock(at)} of ${clock(all)}`);
      }
    };
    const loop = () => {
      draw();
      raf = v.paused && !d.on ? 0 : requestAnimationFrame(loop);
    };
    const wake = () => {
      cancelAnimationFrame(raf);
      loop();
    };
    const events = ["play", "pause", "seeking", "seeked", "durationchange", "loadedmetadata", "emptied", "timeupdate"];
    events.forEach((e) => v.addEventListener(e, wake));
    wake();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(d.wait);
      d.on = false;
      d.wait = 0;
      events.forEach((e) => v.removeEventListener(e, wake));
    };
  }, [filmRef, id, seconds]);

  const seek = (to: number) => {
    const v = filmRef.current;
    if (v && v.duration > 0) v.currentTime = Math.max(0, Math.min(to, v.duration - 0.1));
  };
  const onLine = () => {
    const d = drag.current;
    const el = line.current!;
    onTouch();
    d.at = Number(el.value);
    d.on = true;
    el.style.setProperty("--at", String(d.at / Number(el.max)));
    if (said.current) said.current.firstElementChild!.textContent = clock(d.at);
    if (!d.wait)
      d.wait = window.setTimeout(() => {
        d.wait = 0;
        if (d.on) seek(d.at);
      }, SEEK_MS);
  };
  const letGo = () => {
    const d = drag.current;
    if (!d.on) return;
    window.clearTimeout(d.wait);
    d.wait = 0;
    seek(d.at);
    d.on = false;
  };
  // the arrows move along the film here, and go to another film everywhere else (Orbit.tsx)
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowRight: HOP, ArrowUp: HOP, ArrowLeft: -HOP, ArrowDown: -HOP }[e.key];
    if (by) {
      e.preventDefault();
      seek((filmRef.current?.currentTime ?? 0) + by);
    }
    onTouch();
  };
  const quiet = (e: PointerEvent) => {
    e.stopPropagation(); // the orbit behind doesn't turn with it
    onTouch();
  };
  const icon = "size-[1.2rem] fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]";

  return (
    <div className="film-bar" onPointerDown={quiet} onFocus={onTouch} data-cursor="">
      <input
        ref={line}
        type="range"
        min={0}
        max={seconds}
        step="any"
        defaultValue={0}
        aria-label="Move through the film"
        className="film-line"
        onInput={onLine}
        onChange={() => {}}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onBlur={letGo}
        onKeyDown={onKey}
      />
      <div className="film-row">
        <button ref={playRef} type="button" onClick={onPlay} aria-label={rolling ? "Pause" : "Play"} className="film-button">
          <svg viewBox="0 0 20 20" aria-hidden className="size-[1.2rem] fill-current">
            {rolling ? <path d="M4.8 3h2.6a.8.8 0 0 1 .8.8v12.4a.8.8 0 0 1-.8.8H4.8a.8.8 0 0 1-.8-.8V3.8a.8.8 0 0 1 .8-.8zM12.6 3h2.6a.8.8 0 0 1 .8.8v12.4a.8.8 0 0 1-.8.8h-2.6a.8.8 0 0 1-.8-.8V3.8a.8.8 0 0 1 .8-.8z" /> : <path d="M5 3.2v13.6a.6.6 0 0 0 .9.5l11-6.8a.6.6 0 0 0 0-1l-11-6.8a.6.6 0 0 0-.9.5z" />}
          </svg>
        </button>
        <span ref={said} className="film-time">
          <span>0:00</span>
          <span className="film-all"> / {clock(seconds)}</span>
        </span>
        <button type="button" onClick={onFast} aria-pressed={fast} aria-label="2x, double speed" className="film-button ml-auto">
          <span aria-hidden className="film-fast">
            2x
          </span>
        </button>
        <span className="film-sound">
          <input
            ref={level}
            type="range"
            min={0}
            max={1}
            step={0.05}
            defaultValue={1}
            aria-label="Volume"
            className="film-level"
            style={{ "--at": 1 } as CSSProperties}
            onKeyDown={(e) => e.key.startsWith("Arrow") && e.stopPropagation()}
            onChange={(e) => {
              const v = filmRef.current;
              const to = Number(e.target.value);
              e.target.style.setProperty("--at", String(to));
              if (v) v.volume = to;
              onMuted(to === 0);
              onTouch();
            }}
          />
          <button
            type="button"
            onClick={() => {
              const v = filmRef.current;
              // turned right down with the slider: the button brings it back
              if (muted && v && !v.volume) {
                v.volume = 1;
                level.current!.value = "1";
                level.current!.style.setProperty("--at", "1");
              }
              onMuted(!muted);
            }}
            aria-label={muted ? "Sound on" : "Sound off"}
           
            className="film-button"
          >
            <svg viewBox="0 0 20 20" aria-hidden className={`${icon} stroke-[1.7]`}>
              <path d="M3 7.6v4.8h3.1L10.4 16V4L6.1 7.6z" className="fill-current" />
              {muted ? <path d="m13.2 7.7 4.6 4.6m0-4.6-4.6 4.6" /> : <path d="M13.2 7.4a3.7 3.7 0 0 1 0 5.2M15.7 5a7 7 0 0 1 0 10" />}
            </svg>
          </button>
        </span>
        <button type="button" onClick={onFull} aria-label={full ? "Leave full screen" : "Full screen"} className="film-button">
          <svg viewBox="0 0 20 20" aria-hidden className="size-[1.2rem] fill-none stroke-2">
            <path d={full ? "M3 7h4V3M3 13h4v4" : "M7 3H3v4M7 17H3v-4"} className="stroke-[#6fd3ff]" />
            <path d={full ? "M17 7h-2.2A1.8 1.8 0 0 1 13 5.2V3M17 13h-2.2a1.8 1.8 0 0 0-1.8 1.8V17" : "M13 3h2.2A1.8 1.8 0 0 1 17 4.8V7M13 17h2.2a1.8 1.8 0 0 0 1.8-1.8V13"} className="stroke-[#f2b562]" />
          </svg>
        </button>
      </div>
    </div>
  );
}
