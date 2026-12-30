"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { addBrand, dropBrand, moveBrand, nameBrand, showBrand, sideBrand } from "@/app/studio/actions";
import { BRAND_SIDES, logoSize, logoSrc, onSide, type Brand } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Files, Light, Plain, solid, Sure, Words } from "./fields";
import { sendLogo } from "./upload";

/*
 * The logos of who Kay has worked with, a column for each side of the site in the order it shows
 * them. Each one can be renamed by typing on it, put on the site or away, moved, given to the other
 * side or both, given a new logo, or removed. A new one can come with its logo, or wait for it.
 */

type Side = "engineer" | "kreative";
const COLUMNS: [Side, string, string][] = [
  ["engineer", "Engineering", "Clients and teams, under the cover."],
  ["kreative", "Photo and film", "Brands I've worked with, under the viewfinder."],
];
const LOGOS = "image/png,image/svg+xml,image/jpeg,image/webp";
const pad = (n: number) => String(n).padStart(2, "0");
const small = "rounded-full border border-kre-ink/20 px-3 py-1.5 text-xs text-kre-ink transition hover:border-kre-gold hover:text-kre-gold";

// "MealPerfection Logo.jpeg" → "MealPerfection": a start, which Kay can type over
const fromFile = (name: string) =>
  name
    .replace(/\.\w+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(logo|logomark|wordmark|text|final|copy)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim() || "New brand";

export default function BrandsDesk({ brands }: { brands: Brand[] }) {
  const { run, say } = useDesk();
  const router = useRouter();
  const [sending, setSending] = useState<Record<string, number>>({}); // by brand, or "new-<side>"

  const send = async (slot: string, file: File | undefined, what: Parameters<typeof sendLogo>[2]) => {
    if (!file) return;
    const tell = (part: number) => setSending((s) => ({ ...s, [slot]: part }));
    tell(0);
    try {
      await sendLogo(file, tell, what);
      router.refresh();
      return true;
    } catch (e) {
      say(e instanceof Error && e.message ? e.message : "That logo didn't go through. Try it again.");
    } finally {
      setSending(({ [slot]: _, ...rest }) => rest);
    }
  };

  return (
    <div className="grid items-start gap-14 lg:grid-cols-2 lg:gap-10">
      {COLUMNS.map(([side, label, where]) => {
        const here = brands.filter((b) => onSide(b, side));
        const showing = here.filter((b) => b.shown && b.logo).length;
        return (
          <section key={side} aria-labelledby={`brands-${side}`}>
            <h2 id={`brands-${side}`} className="type-kre-h2">
              {label}
            </h2>
            <p className="mt-1 text-sm text-kre-dim">
              {where} <span className="text-kre-ink">{showing ? `${showing} on the site.` : "None on the site yet."}</span>
            </p>
            <ol className="mt-6 grid gap-3">
              {here.map((b, i) => (
                <Row
                  key={b.id}
                  brand={b}
                  n={i + 1}
                  first={i === 0}
                  last={i === here.length - 1}
                  sending={sending[b.id]}
                  onMove={(by) => run(() => moveBrand(b.id, side, by))}
                  onLogo={(f) => void send(b.id, f, { brand: b.id })}
                />
              ))}
            </ol>
            <AddForm side={side} sending={sending[`new-${side}`]} onLogo={(f, name) => send(`new-${side}`, f, { name: name || fromFile(f.name), side })} />
          </section>
        );
      })}
    </div>
  );
}

function Row({ brand: b, n, first, last, sending, onMove, onLogo }: { brand: Brand; n: number; first: boolean; last: boolean; sending?: number; onMove: (by: -1 | 1) => void; onLogo: (f: File) => void }) {
  const { run } = useDesk();
  const size = b.logo && logoSize(b.logo.w, b.logo.h);
  return (
    <li className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 rounded-xl border border-kre-ink/10 p-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
      {/* as the site shows it, and in its own colours on its own ground */}
      <div className="relative grid h-28 place-items-center overflow-hidden rounded-lg bg-kre-bg px-3 ring-1 ring-kre-ink/10">
        {b.logo && size ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- the logo as the store has it */}
            <img src={logoSrc(b.logo.key, "tone")} alt={`${b.name}, as the site shows it`} width={size.width} height={size.height} className={`logo-tone h-auto max-w-full ${b.shown ? "opacity-85" : "opacity-35"}`} style={{ width: size.width }} />
            <span className="absolute bottom-1.5 right-1.5 grid h-6 w-12 place-items-center rounded px-1 ring-1 ring-kre-ink/15" style={{ background: b.logo.ground }} title="In its own colours">
              {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
              <img src={logoSrc(b.logo.key, "colour")} alt="" className="max-h-4 max-w-full object-contain" />
            </span>
          </>
        ) : (
          <span className="text-center text-xs text-kre-dim">No logo yet</span>
        )}
      </div>
      <div className="grid min-w-0 content-start gap-2.5">
        <div className="flex items-center gap-2">
          <span className="type-label text-kre-dim">{pad(n)}</span>
          <Words value={b.name} onSave={(v) => nameBrand(b.id, v)} label="Its name" className="text-lg font-semibold" needed />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Light on={b.shown} onSave={(on) => showBrand(b.id, on)} label={`${b.name} on the site`} small />
          <div role="radiogroup" aria-label={`Which side ${b.name} is on`} className="flex rounded-full border border-kre-ink/15 p-0.5 text-xs max-sm:text-[11px]">
            {BRAND_SIDES.map(([s, name]) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={b.side === s}
                onClick={() => b.side !== s && run(() => sideBrand(b.id, s))}
                className={`whitespace-nowrap rounded-full px-2.5 py-1 transition max-sm:px-[7px] ${b.side === s ? "bg-kre-ink font-semibold text-kre-bg" : "text-kre-dim hover:text-kre-ink"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Plain onClick={() => onMove(-1)} disabled={first} label={`Move ${b.name} earlier`}>
            ↑ Earlier
          </Plain>
          <Plain onClick={() => onMove(1)} disabled={last} label={`Move ${b.name} later`}>
            ↓ Later
          </Plain>
          <Files accept={LOGOS} multiple={false} onFiles={([f]) => f && onLogo(f)} className={small}>
            {sending !== undefined ? `Sending, ${Math.round(sending * 100)}%` : b.logo ? "New logo" : "Add its logo"}
          </Files>
          <Sure ask="Remove" sure="Remove it for good" onSure={() => run(() => dropBrand(b.id))} />
        </div>
        {!b.logo && b.shown && <p className="text-xs text-kre-dim">It shows on the site once it has a logo.</p>}
        {b.logo && !b.logo.plain && (
          <p className="text-xs text-kre-dim">Its background wasn&apos;t one colour, so it may not have come out cleanly. A PNG or SVG with a see-through background works best.</p>
        )}
      </div>
    </li>
  );
}

function AddForm({ side, sending, onLogo }: { side: Side; sending?: number; onLogo: (f: File, name: string) => Promise<true | undefined> }) {
  const { run } = useDesk();
  const [name, setName] = useState("");
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) run(() => addBrand(name, side), () => setName(""));
  };
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl border-2 border-dashed border-kre-ink/20 p-4">
      <label htmlFor={id} className="type-label text-kre-dim">
        Add one
      </label>
      <input
        id={id}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Its name, as it should read"
        autoComplete="off"
        className="rounded-md border border-kre-ink/20 bg-transparent px-3 py-2 outline-none placeholder:text-kre-dim/70 focus:border-kre-gold"
      />
      <div className="flex flex-wrap gap-2">
        <Files accept={LOGOS} multiple={false} onFiles={([f]) => f && void onLogo(f, name.trim()).then((ok) => ok && setName(""))} className={solid}>
          {sending !== undefined ? `Sending, ${Math.round(sending * 100)}%` : "Choose its logo"}
        </Files>
        <button type="submit" disabled={!name.trim()} className={button}>
          Add it, logo to come
        </button>
      </div>
      <p className="text-sm text-kre-dim">A PNG or SVG with a see-through background works best. A JPEG on one plain colour works too: the background is taken out.</p>
    </form>
  );
}
