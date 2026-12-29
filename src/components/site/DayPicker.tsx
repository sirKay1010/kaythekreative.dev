"use client";

import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";

/*
 * Picking a day, on the booking form (Kay, 29 December 2026: the browser's own was ugly). A leaf of a paper
 * calendar, the call sheet's paper in both modes: the month in italic, today marked with the rec red dot, the
 * days gone by faint, and the day picked ringed by hand in red pencil, as a shoot day is on a wall calendar.
 * The ring is drawn as it is picked, and then the leaf goes.
 *
 * A day is "2027-01-12" throughout, and is what the form sends. The keys are the usual ones for a grid of
 * days: the arrows, Home and End for the week, Page Up and Page Down for the month, Esc to leave it.
 */

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const AHEAD = 24; // months it goes on for
// two hand-drawn rings, so one day and the next aren't ringed alike (in a 100 by 100 box)
const RINGS = ["M30 14C52 2 88 12 93 42c4 28-18 50-46 50C20 92 3 70 8 44 12 22 34 8 66 10", "M70 9C94 18 99 52 84 74 68 96 30 97 14 76-1 54 6 22 32 11c18-7 40-4 52 8"];

const at = (day: string) => new Date(`${day}T12:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const add = (day: string, n: number) => {
  const d = at(day);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
// the same day some months on, or that month's last
const months = (day: string, n: number) => {
  const d = at(day);
  const was = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(was, last));
  return iso(d);
};
const said = (day: string, o: Intl.DateTimeFormatOptions) => at(day).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const weekday = (day: string) => (at(day).getUTCDay() + 6) % 7; // Monday is 0

type Props = {
  name: string;
  labelledBy: string;
  today: string; // "" until the page is in a browser
  value: string;
  onChange: (day: string) => void;
  className?: string; // the field's own look
};

export default function DayPicker({ name, labelledBy, today, value, onChange, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(""); // the day the keys are at; its month is the one showing
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLButtonElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const keyed = useRef(false); // the day moved by a key, so focus goes with it
  const going = useRef(0);
  useEffect(() => () => window.clearTimeout(going.current), []);

  const shut = (back = true) => {
    window.clearTimeout(going.current);
    setOpen(false);
    if (back) field.current?.focus({ preventScroll: true });
  };
  const show = () => {
    if (open) return shut();
    keyed.current = true;
    setOn(value && value >= today ? value : today);
    setOpen(true);
  };
  const pick = (day: string) => {
    onChange(day);
    setOn(day);
    // long enough to see it ringed
    going.current = window.setTimeout(shut, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 520);
  };

  useLayoutEffect(() => {
    if (!open || !keyed.current) return;
    keyed.current = false;
    leaf.current?.querySelector<HTMLElement>(`[data-day="${on}"]`)?.focus({ preventScroll: true });
  }, [open, on]);
  // all of it on the screen, and a press anywhere else puts it away
  useEffect(() => {
    if (!open) return;
    leaf.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    const away = (e: Event) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const last = today && months(today, AHEAD);
  const to = (day: string, key = false) => {
    keyed.current = key;
    setOn(day < today ? today : day > last ? last : day);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      return shut();
    }
    if (!(e.target as HTMLElement).dataset.day) return;
    const w = weekday(on);
    const next = { ArrowLeft: () => add(on, -1), ArrowRight: () => add(on, 1), ArrowUp: () => add(on, -7), ArrowDown: () => add(on, 7), Home: () => add(on, -w), End: () => add(on, 6 - w), PageUp: () => months(on, -1), PageDown: () => months(on, 1) }[e.key];
    if (!next) return;
    e.preventDefault();
    to(next(), true);
  };
  const onBlur = (e: FocusEvent) => {
    if (open && e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) shut(false);
  };

  const first = on && `${on.slice(0, 8)}01`;
  const days = first ? Array.from({ length: Number(months(first, 1) && at(add(months(first, 1), -1)).getUTCDate()) }, (_, i) => add(first, i)) : [];
  const turn = (n: 1 | -1) => (
    <button
      type="button"
      onClick={() => to(months(on, n))}
      disabled={n < 0 ? first <= today : months(first, 1) > last}
      aria-label={n < 0 ? "The month before" : "The next month"}
      className="grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-[#1d110b]/[0.07] disabled:pointer-events-none disabled:opacity-25"
    >
      <svg viewBox="0 0 12 12" aria-hidden className="size-3 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={n < 0 ? "M7.8 1.8 3.6 6l4.2 4.2" : "M4.2 1.8 8.4 6l-4.2 4.2"} />
      </svg>
    </button>
  );

  return (
    <div ref={root} onKeyDown={onKey} onBlur={onBlur} className="relative">
      <input type="hidden" name={name} value={value} />
      <button ref={field} type="button" id={`${labelledBy}-field`} aria-labelledby={`${labelledBy} ${labelledBy}-field`} aria-haspopup="dialog" aria-expanded={open} onClick={show} className={`flex w-full cursor-pointer items-center justify-between gap-2 whitespace-nowrap text-left tabular-nums ${className}`}>
        <span className={value ? "" : "font-normal opacity-60"}>{value ? said(value, { day: "numeric", month: "short", year: "numeric" }) : "Pick a day"}</span>
        <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 fill-none stroke-current opacity-70" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.2 3.4h11.6v10.4H2.2zM2.2 6.6h11.6M5.2 1.8v3M10.8 1.8v3" />
        </svg>
      </button>
      {open && (
        <div ref={leaf} role="dialog" aria-label="Pick the shoot day" data-cursor="" className="day-leaf absolute left-0 top-full z-30 mt-2 w-[min(19.5rem,calc(100vw-3.25rem))] scroll-mb-2 scroll-mt-16 bg-[#fbf4e6] px-3 pb-3 pt-2 max-[359px]:px-1.5 text-[#1d110b]">
          <div className="flex items-center justify-between">
            {turn(-1)}
            <p aria-live="polite" className="font-serif text-[21px] italic leading-none">
              {said(on, { month: "long" })} <span className="text-[#5b3a28]">{on.slice(0, 4)}</span>
            </p>
            {turn(1)}
          </div>
          <div aria-hidden className="mt-1 grid grid-cols-7 border-b border-[#1d110b]/20 pb-1.5 text-center font-mono text-[9.5px] uppercase tracking-[0.08em] text-[#5b3a28]">
            {WEEK.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div key={first} className="day-month mt-1.5 grid grid-cols-7">
            {days.map((d, i) => {
              const picked = d === value;
              const n = i + 1;
              return (
                <button
                  key={d}
                  type="button"
                  data-day={d}
                  tabIndex={d === on ? 0 : -1}
                  disabled={d < today || d > last}
                  aria-pressed={picked}
                  aria-current={d === today ? "date" : undefined}
                  aria-label={said(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  onClick={() => pick(d)}
                  className="day relative grid h-10 [@media(max-height:480px)]:h-8 cursor-pointer place-items-center text-[15px] tabular-nums outline-none disabled:cursor-default disabled:opacity-30"
                  style={i === 0 ? { gridColumnStart: weekday(d) + 1 } : undefined}
                >
                  <span className={picked ? "font-bold" : ""}>{n}</span>
                  {d === today && <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-rec" />}
                  <svg viewBox="0 0 100 100" aria-hidden className="day-ring pointer-events-none absolute left-1/2 top-1/2 size-[38px] -translate-x-1/2 -translate-y-1/2 overflow-visible fill-none" data-on={picked || undefined}>
                    <path d={RINGS[n % RINGS.length]} pathLength={1} stroke="#bd361a" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              onChange("");
              shut();
            }}
            className="mt-1.5 w-full cursor-pointer border-t border-[#1d110b]/20 pt-2.5 text-center text-[13px] font-semibold text-[#5b3a28] underline-offset-4 hover:underline"
          >
            Not sure yet
          </button>
        </div>
      )}
    </div>
  );
}
