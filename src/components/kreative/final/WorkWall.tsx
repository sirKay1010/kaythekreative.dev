"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useLayoutEffect, useRef, useState, ViewTransition, type KeyboardEvent, type MouseEvent } from "react";
import type { Shot, Work } from "@/lib/content";
import { pillTone } from "./WorkStory";

/*
 * The wall of one kind of work, after "Selected frames" on the first /kreative: everything at its
 * own shape, close together, named in a glowing pill when pointed at. Along the top are the
 * pills from the story, which have glided in from the scene; the lit one is the set on show, and
 * the rest of the wall closes up around it.
 *
 * Opening a shot lifts it off the wall, leaving its place empty until it goes back.
 * The set is in the address (?set=portraits), so a pill can open it and a link can be shared.
 */

// PLACEHOLDER tones until real pictures arrive
const TONES = [
  ["#5a2414", "#e0904f"],
  ["#2b1a2e", "#c0566e"],
  ["#3a2a18", "#f2b562"],
  ["#1d1a16", "#9a7a5c"],
  ["#43160f", "#ff7a4d"],
  ["#1a2024", "#6d8a96"],
];

// how many across, by what hangs on it: photos every shape, films wide, brand videos tall
const COLUMNS: Record<string, string> = {
  photography: "columns-2 md:columns-3 lg:columns-4",
  films: "columns-1 md:columns-2",
  "brand-videos": "columns-2 md:columns-3 lg:columns-4",
};
const SIZES: Record<string, string> = {
  photography: "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
  films: "(min-width: 768px) 50vw, 100vw",
  "brand-videos": "(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw",
};

// with the set from the address, once there is one to read
export function WorkWallFromAddress({ work }: { work: Work }) {
  const set = useSearchParams().get("set");
  return <WorkWall work={work} set={work.sets.some((s) => s.id === set) ? set : null} />;
}

export default function WorkWall({ work, set }: { work: Work; set: string | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const shots = set ? work.shots.filter((s) => s.set === set) : work.shots;
  const moving = work.slug !== "photography";
  const setName = (s: Shot) => work.sets.find((x) => x.id === s.set)?.title;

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
        {work.sets.map((s, j) => {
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
                    on ? "chip-rim text-[#ffb59a]" : "bg-kre-raise text-kre-ink/75 hover:text-kre-ink"
                  }`}
                >
                  <span className="size-8 rounded-md" style={{ background: pillTone(work.light, j) }} />
                  {s.title}
                </span>
              </button>
            </ViewTransition>
          );
        })}
        {set && (
          <button type="button" onClick={() => choose(null)} className="px-2 py-3 text-sm text-kre-dim underline-offset-4 hover:text-kre-gold hover:underline">
            Show everything
          </button>
        )}
      </div>

      <ul className={`gap-3 md:gap-4 ${COLUMNS[work.slug]}`}>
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
                      <Picture shot={s} sizes={SIZES[work.slug]} />
                    </span>
                    {moving && <Play />}
                    <span className="pointer-events-none absolute inset-x-3 bottom-3 flex translate-y-2 opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      <span className="chip-rim inline-flex flex-col px-3 py-2 text-left">
                        <span className="text-sm font-semibold text-[#ffb59a]">{s.title}</span>
                        <span className="text-xs text-kre-ink/60">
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

function Picture({ shot, sizes }: { shot: Shot; sizes: string }) {
  if (shot.src) return <Image src={shot.src} alt={shot.title} fill sizes={sizes} className="object-cover" />;
  const [dark, light] = TONES[shot.tone];
  return <span className="grain block size-full after:[animation:none]" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${light}, ${dark} 70%)` }} />;
}

const Play = () => (
  <svg viewBox="0 0 16 16" aria-hidden className="absolute right-3.5 top-3.5 size-5 fill-kre-ink/90 drop-shadow-[0_1px_6px_rgb(0_0_0/0.5)]">
    <path d="M4 2.5v11l9-5.5z" />
  </svg>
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
            <video key={shot.video} src={shot.video} poster={shot.src ?? undefined} controls autoPlay playsInline className="size-full object-contain" />
          ) : (
            <Picture shot={shot} sizes="92vw" />
          )}
          {moving && !shot.video && <Play />}
        </div>
      </ViewTransition>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-serif text-2xl italic">{shot.title}</p>
          <p className="text-sm text-kre-dim">
            {set}
            {!shot.src && " · placeholder"}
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
