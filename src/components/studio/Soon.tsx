"use client";

import { useOptimistic, useState } from "react";
import { addSoon, saveShoot } from "@/app/studio/actions";
import { storySoon } from "@/lib/content";
import type { Soon } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Plain, solid } from "./fields";

/*
 * Shoots still to come. A new one is set here with a name and a side, and "Kreativity in progress"
 * floats through My kreative place for it. Its photos and videos can go in while it waits; when it
 * is ready it goes on the site like any other, and the card comes down.
 */

const SIDES: [Soon, string][] = [
  ["stills", "Stills"],
  ["motion", "Stills in motion"],
  ["both", "Both"],
];

function Sides({ on, onPick, label }: { on: Soon; onPick: (side: Soon) => void; label: string }) {
  return (
    <span role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {SIDES.map(([side, name]) => (
        <button
          key={side}
          type="button"
          aria-pressed={on === side}
          onClick={() => onPick(side)}
          className={`rounded-full border px-3 py-1.5 text-xs transition ${on === side ? "border-kre-ink bg-kre-ink font-semibold text-kre-bg" : "border-kre-ink/20 text-kre-ink hover:border-kre-gold hover:text-kre-gold"}`}
        >
          {name}
        </button>
      ))}
    </span>
  );
}

/* Which side a waiting shoot's card floats on, and the two ways out: onto the site, or put away */
export function SoonSide({ id, title, soon }: { id: string; title: string; soon: Soon }) {
  const { run } = useDesk();
  const [now, setNow] = useOptimistic(soon);
  return (
    <Sides
      label={`Where the card for ${title} floats`}
      on={now}
      onPick={(side) =>
        run(() => {
          setNow(side);
          return saveShoot(id, { soon: side });
        })
      }
    />
  );
}

// null, never undefined: React leaves an undefined field out on the way to the server, so nothing would change
export function SoonReady({ id, title, full }: { id: string; title: string; full: boolean }) {
  const { run, busy } = useDesk();
  return (
    <span className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
      {full && (
        <button type="button" disabled={busy} onClick={() => run(() => saveShoot(id, { soon: null, shown: true }))} aria-label={`${title} is ready: put it on the site`} className={`${button} whitespace-nowrap`}>
          It&apos;s ready, show it
        </button>
      )}
      <Plain disabled={busy} label={`Put ${title} away`} onClick={() => run(() => saveShoot(id, { soon: null, shown: false }))}>
        Put away
      </Plain>
    </span>
  );
}

export function NewSoon() {
  const { run, busy } = useDesk();
  const [title, setTitle] = useState("");
  const [side, setSide] = useState<Soon>("stills");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => addSoon(title, side),
          () => setTitle(""),
        );
      }}
      className="mb-8 rounded-xl border border-kre-ink/15 p-5 md:p-6"
    >
      <p className="max-w-2xl text-sm text-kre-dim">
        Working on something new? Name it and pick a side. A &ldquo;Kreativity in progress&rdquo; card floats through My kreative place for it until the shoot is ready. The first {storySoon} on each side show.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={80}
          aria-label="Name of the shoot to come"
          placeholder="Name of the shoot to come"
          className="w-64 border-b border-kre-ink/25 bg-transparent py-1.5 font-serif text-xl italic outline-none placeholder:text-kre-dim focus:border-kre-gold"
        />
        <Sides label="Where its card floats" on={side} onPick={setSide} />
        <button disabled={busy || !title.trim()} className={solid}>
          Add it
        </button>
      </div>
    </form>
  );
}
