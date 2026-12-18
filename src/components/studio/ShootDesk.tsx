"use client";

import { useEffect, useState } from "react";
import { removeShoot, saveShoot } from "@/app/studio/actions";
import type { FilmSet, Shoot, Soon } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { Files, Light, PHOTOS, Sure, Words } from "./fields";
import PhotoSheet from "./PhotoSheet";
import VideoCards from "./VideoCards";

/* One shoot: its names at the top, then its photos and its videos. Files can be dropped anywhere */
export default function ShootDesk({ shoot: s, sets, binned }: { shoot: Shoot; sets: FilmSet[]; binned: number }) {
  const { add, say, run } = useDesk();
  const [over, setOver] = useState(false);

  useEffect(() => {
    let depth = 0;
    const files = (e: DragEvent) => e.dataTransfer?.types.includes("Files");
    const enter = (e: DragEvent) => files(e) && (depth++, setOver(true));
    const leave = (e: DragEvent) => files(e) && --depth <= 0 && ((depth = 0), setOver(false));
    const hover = (e: DragEvent) => files(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      depth = 0;
      setOver(false);
      const all = [...(e.dataTransfer?.files ?? [])];
      const fine = all.filter((f) => f.type.startsWith("video/") || PHOTOS.includes(f.type || "-"));
      if (fine.length < all.length) say("Some of those aren't photos or videos the site can use. Photos need to be JPEG, PNG or WebP.");
      if (fine.length) add(s.id, fine, sets[0].id);
    };
    const on = { dragenter: enter, dragleave: leave, dragover: hover, drop };
    for (const [k, f] of Object.entries(on)) window.addEventListener(k, f as EventListener);
    return () => {
      for (const [k, f] of Object.entries(on)) window.removeEventListener(k, f as EventListener);
    };
  }, [add, say, s.id, sets]);

  const small = "border-b border-kre-ink/15 py-1 text-base rounded-none";
  return (
    <>
      {over && (
        <div className="pointer-events-none fixed inset-4 z-50 grid place-items-center rounded-2xl border-2 border-dashed border-kre-gold bg-kre-bg/85">
          <p className="type-kre-h2">Let go to add them to {s.title}</p>
        </div>
      )}

      <header className="grid gap-x-12 gap-y-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <Words key={s.id} value={s.title} needed label="Title of the shoot" onSave={(title) => saveShoot(s.id, { title })} className="type-kre-h1 !leading-[1.3]" />
          <p className="mt-2 font-mono text-xs text-kre-dim">{s.id}</p>
        </div>
        <div className="grid content-start gap-4">
          <div className="flex items-end gap-4">
            <span className="w-16">
              <span className="block text-sm text-kre-dim">Year</span>
              <Words value={String(s.year)} needed numeric label="Year" onSave={(y) => saveShoot(s.id, { year: Number(y) })} className={small} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-kre-dim">Small line under it</span>
              <Words value={s.sub} label="Small line under the title" placeholder={String(s.year)} onSave={(sub) => saveShoot(s.id, { sub })} className={small} />
            </span>
          </div>
          <div>
            <span className="block text-sm text-kre-dim">A note to yourself</span>
            <Words value={s.note} lines={2} label="A note to yourself" placeholder="Never shown on the site" onSave={(note) => saveShoot(s.id, { note })} className={`${small} resize-none`} />
          </div>
          <span>
            <Light on={s.shown} label={`${s.title} on the site`} onSave={(shown) => saveShoot(s.id, { shown })} />
          </span>
          {/* a card on the site saying it is on its way, with none of it showing yet */}
          <div>
            <span className="block text-sm text-kre-dim">Coming soon</span>
            <div role="group" aria-label="Coming soon" className="mt-1.5 flex flex-wrap gap-1.5">
              {CHOICES.map(([soon, label]) => {
                const on = (s.soon ?? null) === soon;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => run(() => saveShoot(s.id, { soon: soon ?? undefined }))}
                    className={`rounded-full border px-3 py-1.5 text-xs transition ${on ? "border-kre-ink bg-kre-ink font-semibold text-kre-bg" : "border-kre-ink/20 hover:border-kre-gold hover:text-kre-gold"}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            {s.soon && <p className="mt-2 text-xs text-kre-dim">A card for it floats through My kreative place, in its own colours, out of focus. None of its photos or videos show until you turn this off.</p>}
          </div>
        </div>
      </header>

      <section className="mt-14">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-4">
          <h2 className="type-kre-h2">
            Photos <span className="text-kre-dim">{s.photos.length || ""}</span>
          </h2>
          <Files accept={PHOTOS} onFiles={(f) => add(s.id, f, "")}>
            Add photos
          </Files>
        </div>
        {s.photos.length ? <PhotoSheet shoot={s.id} photos={s.photos} cover={s.cover} /> : <Empty>No photos yet. Drop some here, or add them.</Empty>}
      </section>

      <section className="mt-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="type-kre-h2">
            Videos <span className="text-kre-dim">{s.videos.length || ""}</span>
          </h2>
          <Files accept="video/*" onFiles={(f) => add(s.id, f, sets[0].id)}>
            Add videos
          </Files>
        </div>
        {s.videos.length ? <VideoCards shoot={s.id} videos={s.videos} sets={sets} /> : <Empty>No videos yet. Drop one here, or add it.</Empty>}
      </section>

      {!s.photos.length && !s.videos.length && !binned && (
        <div className="mt-16">
          <Sure ask="Delete this shoot" sure={`Yes, delete ${s.title}`} onSure={() => run(() => removeShoot(s.id))} />
        </div>
      )}
    </>
  );
}

const CHOICES: [Soon | null, string][] = [
  [null, "Off"],
  ["stills", "On Stills"],
  ["motion", "On Stills in motion"],
  ["both", "On both"],
];

const Empty = ({ children }: { children: React.ReactNode }) => <p className="filmstrip grid h-32 place-items-center text-center font-mono text-xs text-[#e6a24c] !shadow-none">{children}</p>;
