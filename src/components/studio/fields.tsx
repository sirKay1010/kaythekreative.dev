"use client";

import { useOptimistic, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Done } from "@/app/studio/actions";
import { useDesk } from "./Desk";

type Save<T> = (value: T) => Promise<Done<unknown>>;

/*
 * Words you change by typing straight on them: a title looks like the title. It saves when you
 * press Enter or click away; Escape puts back what was there. `wrap` is for a sentence: it shows
 * whole, over two lines if it needs them, and Enter still saves; with `lines`, Enter begins a new line.
 * `most` is as many letters as it takes. `onType` hears every letter, for a preview.
 */
type WordsProps = { value: string; onSave: Save<string>; label: string; placeholder?: string; className?: string; needed?: boolean; numeric?: boolean; lines?: number; wrap?: boolean; most?: number; onType?: (value: string) => void };

export function Words({ value, onSave, label, placeholder, className = "", needed, numeric, lines, wrap, most, onType }: WordsProps) {
  const { run } = useDesk();
  const [typed, setTyped] = useState(value);
  const [was, setWas] = useState(value);
  const [saved, setSaved] = useState(false);
  if (was !== value) {
    // a save elsewhere, or our own coming back
    setWas(value);
    setTyped(value);
  }
  const type = (next: string) => {
    setTyped(next);
    onType?.(next);
  };
  const keep = () => {
    const next = typed.trim();
    if (next === value || (needed && !next)) return typed === value || type(value);
    run(
      () => onSave(next).then((d) => (d.ok ? d : (type(value), d))),
      () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1600);
      },
    );
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && !lines) {
      e.preventDefault();
      e.currentTarget.blur();
    }
    if (e.key === "Escape") {
      e.stopPropagation();
      type(value);
    }
  };
  const shared = {
    value: typed,
    "aria-label": label,
    placeholder,
    maxLength: most,
    onBlur: keep,
    onKeyDown: onKey,
    className: `w-full min-w-0 rounded-md bg-transparent outline-none transition-shadow placeholder:text-kre-dim/70 hover:shadow-[0_1px_0_var(--color-kre-dim)] focus:shadow-[0_2px_0_var(--color-kre-gold)] ${className}`,
  };
  return (
    <span className="relative block w-full min-w-0">
      {lines || wrap ? (
        <textarea {...shared} rows={lines ?? 2} onChange={(e) => type(e.target.value)} />
      ) : (
        <input {...shared} type="text" inputMode={numeric ? "numeric" : undefined} autoComplete="off" onChange={(e) => type(e.target.value)} />
      )}
      <span role="status" className={`pointer-events-none absolute -top-3 right-0 rounded bg-kre-gold px-1.5 text-[11px] font-semibold text-graphite transition-opacity ${saved ? "opacity-100" : "opacity-0"}`}>
        {saved ? "Saved" : ""}
      </span>
    </span>
  );
}

/* On the site or put away: the REC light, lit when people can see it */
export function Light({ on, onSave, label, small }: { on: boolean; onSave: Save<boolean>; label: string; small?: boolean }) {
  const { run } = useDesk();
  const [now, setNow] = useOptimistic(on);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={now}
      aria-label={label}
      onClick={() =>
        run(() => {
          setNow(!now);
          return onSave(!now);
        })
      }
      className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 transition-colors ${small ? "text-xs" : "text-sm"} ${now ? "border-rec-ink/50 text-kre-ink" : "border-kre-ink/15 text-kre-dim hover:text-kre-ink"}`}
    >
      <span aria-hidden className={`size-2 rounded-full transition-colors ${now ? "bg-rec shadow-[0_0_8px_var(--color-rec)]" : "border border-kre-dim"}`} />
      {now ? "On the site" : "Put away"}
    </button>
  );
}

export const button = "rounded-full border border-kre-ink/20 px-4 py-2 text-sm text-kre-ink transition hover:border-kre-gold hover:text-kre-gold disabled:opacity-40";
export const solid = "rounded-full bg-kre-ink px-5 py-2.5 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold hover:text-graphite disabled:opacity-40";

export function Plain({ onClick, children, disabled, label }: { onClick: () => void; children: ReactNode; disabled?: boolean; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="rounded px-1.5 py-1 text-sm text-kre-dim underline-offset-4 hover:text-kre-gold hover:underline disabled:pointer-events-none disabled:opacity-35">
      {children}
    </button>
  );
}

/* Something that can't be undone takes two presses, and the second says what it will do */
export function Sure({ ask, sure, onSure }: { ask: string; sure: string; onSure: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (armed) onSure();
        setArmed(!armed);
      }}
      className={`rounded-full border px-4 py-2 text-sm transition ${armed ? "border-rec-ink bg-rec-ink font-semibold text-kre-bg" : "border-kre-ink/20 text-kre-ink hover:border-rec-ink hover:text-rec-ink"}`}
    >
      {armed ? sure : ask}
    </button>
  );
}

/* Files, picked or dropped */
export function Files({ accept, onFiles, children, className = solid, multiple = true }: { accept: string; onFiles: (files: File[]) => void; children: ReactNode; className?: string; multiple?: boolean }) {
  return (
    <label className={`inline-block cursor-pointer focus-within:outline focus-within:outline-[1.5px] focus-within:outline-offset-[3px] ${className}`}>
      {children}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </label>
  );
}
export const PHOTOS = "image/jpeg,image/png,image/webp";
