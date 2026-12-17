"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useLayoutEffect, useRef, useState, ViewTransition, type KeyboardEvent, type MouseEvent } from "react";
import type { Link as To, Shot, Work } from "@/lib/content";
import { at } from "@/lib/studio/types";
import { aspect, coverOf, Picture, pillTone, Play, Thumb } from "./pictures";
import Player from "./Player";

/*
 * The wall of one kind of work, after "Selected frames" on the first /kreative: everything at its
 * own shape, close together, named in a glowing pill when pointed at. Along the top are the
 * pills from the story, which have glided in from the scene; the lit one is the set on show, and
 * the rest of the wall closes up around it.
 *
 * Before a set is chosen the wall hangs the shots Kay circled in the studio, or all of them if
 * none are. A shoot with both photos and a video links the two: the album says "Watch the video",
 * the video says "See the photos".
 *
 * Opening a shot lifts it off the wall, leaving its place empty until it goes back.
 * What is on show is in the address, so a pill can open it and a link can be shared:
 *   ?set=portraits   a set     ?shoot=vintage   one shoot's videos     &open=<id>   a shot, opened
 */

// how many across, by what hangs on it: all wide (the films) two across at most, so they stay
// big enough to watch; any other mix, up to four
const WIDE = { columns: "columns-1 md:columns-2", sizes: "(min-width: 768px) 50vw, 100vw" };
const MIXED = { columns: "columns-2 md:columns-3 lg:columns-4", sizes: "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" };
const wide = (s: Shot) => aspect(s) > 1.2;

const quiet = "px-2 py-3 text-sm text-kre-dim underline-offset-4 hover:text-kre-gold hover:underline";
const FOLD = 6; // the pills the story shows; past a couple more, the rest wait behind "All 24"

// with what the address asks for, once there is one to read
export function WorkWallFromAddress({ work }: { work: Work }) {
  const asks = useSearchParams();
  const set = work.sets.find((s) => s.id === asks.get("set"))?.id ?? null;
  const shoot = work.shoots?.find((s) => s.id === asks.get("shoot"))?.id ?? null;
  return <WorkWall work={work} set={set} shoot={shoot} first={work.shots.find((s) => s.id === asks.get("open"))?.id} />;
}

type WallProps = { work: Work; set: string | null; shoot?: string | null; first?: string };

export default function WorkWall({ work, set, shoot = null, first }: WallProps) {
  const [open, setOpen] = useState<string | null>(first ?? null);
  const [unfolded, setUnfolded] = useState(false);
  const picks = work.shots.filter((s) => s.pick);
  const shots = set ? work.shots.filter((s) => s.set === set) : shoot ? work.shots.filter((s) => s.shoot === shoot) : picks.length ? picks : work.shots;
  const { moving } = work;
  const folds = work.sets.length > FOLD + 2;
  const pills = folds && !unfolded ? work.sets.filter((s, j) => j < FOLD || s.id === set) : work.sets;
  const chosen = work.sets.find((s) => s.id === set);
  const from = work.shoots?.find((s) => s.id === shoot);
  const hang = shots.length && shots.every(wide) ? WIDE : MIXED;
  // what it belongs to; a photo named after its album says the line under the album's name instead
  const setName = (s: Shot) => {
    const of = work.sets.find((x) => x.id === s.set);
    return of?.title === s.title ? of.sub : of?.title;
  };

  const show = (id: string | null) =>
    startTransition(() => {
      addTransitionType("lift"); // only the one shot moves, not the wall
      setOpen(id);
    });
  const choose = (id: string | null) => window.history.replaceState(null, "", id ? `?set=${id}` : window.location.pathname);
  // stepping on is a plain change: only opening and closing lift a shot off the wall
  const step = (d: number) => setOpen((id) => shots[(shots.findIndex((s) => s.id === id) + d + shots.length) % shots.length].id);
  const opened = shots.find((s) => s.id === open);

  return (
    <>
      <div role="group" aria-label="Show" className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-3 md:mb-10">
        {pills.map((s) => {
          const j = work.sets.indexOf(s);
          const on = s.id === set;
          return (
            <ViewTransition key={s.id} name={`pill-${s.id}`} share="glide" default="none">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => choose(on ? null : s.id)}
                className="isolate rounded-[14px]"
              >
                <span
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-[14px] py-2 pl-2 pr-4 text-sm font-semibold transition-colors ${
                    on ? "chip-rim text-kre-gold" : "bg-kre-raise text-kre-ink/75 hover:text-kre-ink"
                  }`}
                >
                  <Thumb cover={coverOf(work, s.id)} tone={pillTone(work.light, j)} className="size-8" />
                  {s.title}
                </span>
              </button>
            </ViewTransition>
          );
        })}
        {folds && (
          <button type="button" aria-expanded={unfolded} onClick={() => setUnfolded(!unfolded)} className={quiet}>
            {unfolded ? "Fewer" : `All ${work.sets.length}`}
          </button>
        )}
        {from && <p className="px-2 text-sm font-semibold text-kre-gold">{from.title}</p>}
        {(set || shoot) && (
          <button type="button" onClick={() => choose(null)} className={quiet}>
            {picks.length ? `Back to ${work.heading.toLowerCase()}` : "Show everything"}
          </button>
        )}
        {chosen?.other && <Other to={chosen.other} moving={moving} />}
      </div>

      <ul className={`gap-3 md:gap-4 ${hang.columns}`}>
        {shots.map((s) => (
          <li key={s.id} className="mb-3 break-inside-avoid md:mb-4">
            <button
              type="button"
              onClick={() => show(s.id)}
              aria-label={`Open ${s.title}`}
              className="group relative block w-full rounded-xl bg-kre-raise/50"
              style={{ aspectRatio: s.ratio }}
            >
              {open !== s.id && (
                <ViewTransition name={`shot-${s.id}`} share="glide" update={{ lift: "none", default: "glide" }} enter="develop" default="none">
                  <span className="absolute inset-0 block overflow-hidden rounded-xl">
                    <span className="absolute inset-0 block transition duration-700 group-hover:scale-[1.04]">
                      <Picture shot={s} sizes={hang.sizes} />
                    </span>
                    {moving && <Play />}
                    <span className="pointer-events-none absolute inset-x-3 bottom-3 flex translate-y-2 opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      <span className="chip-rim inline-flex flex-col px-3 py-2 text-left">
                        <span className="text-sm font-semibold text-kre-gold">{s.title}</span>
                        <span className="text-xs text-kre-dim">
                          {setName(s)}
                          {!s.src && " · placeholder"}
                        </span>
                      </span>
                    </span>
                  </span>
                </ViewTransition>
              )}
            </button>
          </li>
        ))}
      </ul>

      {opened && <Lifted shot={opened} set={setName(opened)} moving={moving} onStep={step} onClose={() => show(null)} />}
    </>
  );
}

// from a shoot's photos to its video, or back again
const Other = ({ to, moving }: { to: To; moving: boolean }) => (
  <Link href={to.href} className="inline-flex items-center gap-2 whitespace-nowrap py-2 text-sm font-semibold text-kre-gold underline-offset-4 hover:underline">
    {!moving && (
      <svg viewBox="0 0 10 10" aria-hidden className="size-2.5 fill-current">
        <path d="M1.5 0.5v9l8-4.5z" />
      </svg>
    )}
    {to.label}
  </Link>
);

type LiftedProps = { shot: Shot; set?: string; moving: boolean; onStep: (d: number) => void; onClose: () => void };

function Lifted({ shot, set, moving, onStep, onClose }: LiftedProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [first] = useState(shot.id);

  // before paint, so the shot can be seen gliding from the wall to here
  useLayoutEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => {
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
    };
  }, []);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") onStep(1);
    if (e.key === "ArrowLeft") onStep(-1);
  };
  const onBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };
  const [w, h] = shot.ratio.split("/").map(Number);
  const round = "grid size-11 place-items-center rounded-full border border-kre-ink/25 text-kre-ink transition hover:border-kre-gold hover:text-kre-gold";

  return (
    <dialog
      ref={dialog}
      aria-label={shot.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={onKey}
      onClick={onBackdrop}
      className="kreative m-auto max-h-none max-w-none bg-transparent p-0 text-kre-ink outline-none backdrop:bg-[#0c0604]/[0.94]"
      style={{ width: `max(min(92vw, 20rem), min(92vw, 1180px, ${((76 * w) / h).toFixed(2)}svh))` }}
    >
      <ViewTransition key={shot.id} name={`shot-${shot.id}`} share="glide" default="none">
        <div
          className={`relative mx-auto max-h-[76svh] overflow-hidden rounded-xl ${shot.id === first ? "" : "loupe-in"}`}
          style={{ aspectRatio: shot.ratio }}
        >
          {shot.video ? (
            <Player key={shot.video} video={shot.video} poster={shot.src ? at(shot.src, 960) : undefined} label={shot.title} />
          ) : (
            <Picture shot={shot} sizes={`(max-aspect-ratio: ${shot.ratio}) 92vw, ${Math.round((76 * w) / h)}vh`} under />
          )}
          {moving && !shot.video && <Play />}
        </div>
      </ViewTransition>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="line-clamp-2 font-serif text-2xl italic">{shot.title}</p>
          <p className="flex flex-wrap items-center gap-x-4 text-sm text-kre-dim">
            {set}
            {!shot.src && " · placeholder"}
            {shot.other && (
              <Other to={shot.other} moving={moving} />
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => onStep(-1)} aria-label="Previous" className={round}>
            ←
          </button>
          <button type="button" onClick={() => onStep(1)} aria-label="Next" className={round}>
            →
          </button>
          <button type="button" onClick={onClose} aria-label="Put it back" className={round}>
            <svg viewBox="0 0 12 12" aria-hidden className="size-3 stroke-current" strokeWidth="1.6" strokeLinecap="round">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </div>
      </div>
    </dialog>
  );
}
