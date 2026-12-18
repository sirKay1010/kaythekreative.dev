"use client";

import Link from "next/link";
import { useOptimistic, useState, type DragEvent } from "react";
import { addShoot, moveShoot, saveShoot } from "@/app/studio/actions";
import { storyPills } from "@/lib/content";
import { at, stillSrc, type Photo, type Soon, type Video } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Light, Plain, solid, Words } from "./fields";
import { Circled, Pic } from "./frames";
import { NewSoon, SoonReady, SoonSide } from "./Soon";

/*
 * Every shoot as a strip of film, in the order the site shows them. The title is typed straight
 * onto the page. A line marks where the story's six pills end. A shoot is in one of three places: on
 * the site, coming soon (Soon.tsx), or put away.
 */

export type Row = {
  id: string;
  title: string;
  sub: string;
  year: number;
  shown: boolean;
  soon: Soon | null; // still to come: where its card floats
  count: string;
  note: string;
  inStory: boolean; // has photos people can see, so it can be one of the story's six
  frames: (Pick<Photo, "id" | "key" | "tone" | "w" | "h" | "pick" | "shown"> | { id: string; video: Video })[];
};

const VIEWS = { all: "All", on: "On the site", soon: "Coming soon", off: "Put away" } as const;
const placeOf = (r: Row) => (r.soon ? "soon" : r.shown ? "on" : "off");

export default function ShootRows({ rows }: { rows: Row[] }) {
  const { run } = useDesk();
  const [view, setView] = useState<keyof typeof VIEWS>("all");
  const [find, setFind] = useState("");
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [order, setOrder] = useOptimistic(rows, (now, { id, before }: { id: string; before: string | null }) => {
    const it = now.find((r) => r.id === id);
    const rest = now.filter((r) => r.id !== id);
    const to = before === null ? rest.length : rest.findIndex((r) => r.id === before);
    return it ? [...rest.slice(0, to), it, ...rest.slice(to)] : now;
  });
  const move = (id: string, before: string | null) =>
    id !== before &&
    run(() => {
      setOrder({ id, before });
      return moveShoot(id, before);
    });

  const asked = find.trim().toLowerCase();
  const seen = order.filter((r) => (view === "all" || placeOf(r) === view) && (!asked || `${r.title} ${r.id} ${r.sub} ${r.year}`.toLowerCase().includes(asked)));
  const whole = seen.length === order.length; // moving only makes sense with every row in sight
  const story = order.filter((r) => r.inStory);
  const last = story.length > storyPills ? story[storyPills - 1].id : null;
  const coming = order.filter((r) => r.soon).length;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <div role="group" aria-label="Show" className="flex gap-1">
          {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] transition sm:px-3.5 sm:text-sm ${view === v ? "bg-kre-ink text-kre-bg" : "text-kre-dim hover:text-kre-ink"}`}>
              {VIEWS[v]}
              {v === "soon" && coming > 0 && <span className="ml-1.5 tabular-nums opacity-70">{coming}</span>}
            </button>
          ))}
        </div>
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Find a shoot" placeholder="Find a shoot" className="w-44 border-b border-kre-ink/20 bg-transparent py-1.5 text-sm outline-none placeholder:text-kre-dim focus:border-kre-gold" />
        {view !== "soon" && <NewShoot />}
      </div>
      {view === "soon" && <NewSoon />}

      <ol>
        {seen.map((r) => {
          const i = order.indexOf(r);
          return (
            <li
              key={r.id}
              onDragOver={(e) => {
                if (!held || !whole) return;
                e.preventDefault();
                setOver(r.id);
              }}
              onDrop={(e: DragEvent) => {
                e.preventDefault();
                if (held) move(held, r.id);
                setHeld(null);
                setOver(null);
              }}
              className={`border-t py-5 transition-opacity ${over === r.id && held !== r.id ? "border-kre-gold" : "border-kre-ink/10"} ${held === r.id ? "opacity-40" : ""}`}
            >
              <div className="grid items-center gap-x-6 gap-y-3 md:grid-cols-[minmax(15rem,22rem)_minmax(0,1fr)_auto]">
                <div className="flex items-start gap-3">
                  <span
                    draggable={whole}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", r.id);
                      setHeld(r.id);
                    }}
                    onDragEnd={() => {
                      setHeld(null);
                      setOver(null);
                    }}
                    title={whole ? "Drag to move" : undefined}
                    aria-hidden
                    className={`mt-2 hidden select-none font-mono text-xs text-kre-dim md:block ${whole ? "cursor-grab" : "opacity-40"}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Words value={r.title} needed label={`Title of ${r.title}`} onSave={(title) => saveShoot(r.id, { title })} className="font-serif text-[26px] italic leading-[1.35]" />
                    <p className="mt-1 text-sm text-kre-dim">
                      {r.year} · {r.count}
                      {r.soon && <span className="ml-2 rounded-full border border-rec-ink/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-rec-ink">Coming soon</span>}
                    </p>
                    {r.note && <p className="mt-1 line-clamp-2 text-sm text-rec-ink">{r.note}</p>}
                    {r.soon && (
                      <div className="mt-3">
                        <SoonSide id={r.id} title={r.title} soon={r.soon} />
                      </div>
                    )}
                  </div>
                </div>

                <Link href={`/studio/${r.id}`} aria-label={`Open ${r.title}`} className="group block min-w-0 overflow-hidden rounded-[3px]">
                  <span className={`filmstrip flex h-[118px] gap-2 !shadow-none transition-opacity ${placeOf(r) === "off" ? "opacity-55" : ""} group-hover:opacity-100`}>
                    {r.frames.length === 0 && <span className="m-auto font-mono text-[11px] text-[#e6a24c]">{r.soon ? "Still to come. Open it to add photos or video when you have them" : "Unexposed. Open it to add photos or video"}</span>}
                    {r.frames.map((f, n) =>
                      "video" in f ? (
                        <span key={f.id} className="relative block h-full shrink-0 overflow-hidden rounded-[2px] bg-[#1b110b]" style={{ aspectRatio: `${f.video.w}/${f.video.h}` }}>
                          {f.video.state === "ready" && (
                            // eslint-disable-next-line @next/next/no-img-element -- a still from Mux
                            <img src={at(stillSrc(f.video), 480)} alt="" loading="lazy" className="size-full object-cover" />
                          )}
                          <svg viewBox="0 0 10 10" aria-hidden className="absolute bottom-1.5 left-1.5 size-3 fill-[#f3ede4] drop-shadow">
                            <path d="M1.5 0.5v9l8-4.5z" />
                          </svg>
                        </span>
                      ) : (
                        <span key={f.id} className="relative block h-full shrink-0" style={{ aspectRatio: `${f.w}/${f.h}` }}>
                          <Pic photo={f} className={`rounded-[2px] ${f.shown ? "" : "opacity-30"}`} />
                          {f.pick && <Circled n={n} />}
                        </span>
                      ),
                    )}
                  </span>
                </Link>

                <div className="flex items-center gap-2 md:flex-col md:items-end">
                  {r.soon ? <SoonReady id={r.id} title={r.title} full={r.frames.length > 0} /> : <Light small on={r.shown} label={`${r.title} on the site`} onSave={(shown) => saveShoot(r.id, { shown })} />}
                  {whole && (
                    <span className="flex">
                      <Plain label={`Move ${r.title} up`} disabled={i === 0} onClick={() => move(r.id, order[i - 1].id)}>
                        ↑
                      </Plain>
                      <Plain label={`Move ${r.title} down`} disabled={i === order.length - 1} onClick={() => move(r.id, order[i + 2]?.id ?? null)}>
                        ↓
                      </Plain>
                    </span>
                  )}
                </div>
              </div>
              {whole && r.id === last && (
                <p className="mt-6 flex items-center gap-4 text-sm text-kre-gold">
                  <span className="h-px flex-1 bg-kre-gold/40" />
                  The first six drift through My kreative place. The rest wait on the photography page
                  <span className="h-px flex-1 bg-kre-gold/40" />
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {seen.length === 0 && <p className="border-t border-kre-ink/10 py-16 text-center text-kre-dim">{!rows.length ? "The table is clear. Start with your first shoot." : view === "soon" && !asked ? "Nothing on its way yet. Add the first one above." : "No shoot matches that."}</p>}
    </>
  );
}

function NewShoot() {
  const { run } = useDesk();
  const [open, setOpen] = useState(false);
  const field = "border-b border-kre-ink/25 bg-transparent py-1.5 text-sm outline-none placeholder:text-kre-dim focus:border-kre-gold";
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${solid} ml-auto`}>
        New shoot
      </button>
    );
  return (
    <form action={(form) => run(() => addShoot(form))} className="flex flex-wrap items-center gap-3 md:ml-auto">
      <input name="title" required autoFocus maxLength={80} aria-label="Name of the shoot" placeholder="Name of the shoot" className={`${field} w-52`} />
      <input name="year" required inputMode="numeric" pattern="[0-9]{4}" defaultValue={new Date().getFullYear()} aria-label="Year" className={`${field} w-14`} />
      <button className={solid}>Add it</button>
      <button type="button" onClick={() => setOpen(false)} className={button}>
        Cancel
      </button>
    </form>
  );
}
