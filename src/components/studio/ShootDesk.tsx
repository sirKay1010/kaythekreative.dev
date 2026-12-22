"use client";

import { useEffect, useState } from "react";
import { removeShoot, saveShoot } from "@/app/studio/actions";
import type { FilmSet, Shoot } from "@/lib/studio/types";
import CreditFields from "./CreditFields";
import { useDesk } from "./Desk";
import { Files, Light, PHOTOS, Sure, Words } from "./fields";
import PhotoSheet from "./PhotoSheet";
import { SoonReady, SoonSide } from "./Soon";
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
              <Words value={s.sub} label="Small line under the title" placeholder={!s.soon ? String(s.year) : s.soon === "motion" ? "In the edit" : "In the darkroom"} onSave={(sub) => saveShoot(s.id, { sub })} className={small} />
            </span>
          </div>
          <div>
            <span className="block text-sm text-kre-dim">A note to yourself</span>
            <Words value={s.note} lines={2} label="A note to yourself" placeholder="Never shown on the site" onSave={(note) => saveShoot(s.id, { note })} className={`${small} resize-none`} />
          </div>
          {s.soon ? (
            <div className="grid justify-items-start gap-3 rounded-xl border border-kre-ink/15 p-4">
              <p className="text-sm">
                <span className="font-semibold text-rec-ink">Coming soon.</span> <span className="text-kre-dim">Its card floats on the site. Nothing you add here shows until you say it&apos;s ready.</span>
              </p>
              <SoonSide id={s.id} title={s.title} soon={s.soon} />
              <SoonReady id={s.id} title={s.title} full={s.photos.length + s.videos.length > 0} />
            </div>
          ) : (
            <span>
              <Light on={s.shown} label={`${s.title} on the site`} onSave={(shown) => saveShoot(s.id, { shown })} />
            </span>
          )}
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

      {s.videos.length > 0 && (
        <section className="mt-16">
          <h2 className="type-kre-h2">Credits</h2>
          <p className="mb-6 mt-1 text-sm text-kre-dim">Shown around its videos on the filmmaking page. One left empty doesn&apos;t show.</p>
          <CreditFields key={s.id} shoot={s.id} credits={s.credits} />
        </section>
      )}

      {!s.photos.length && !s.videos.length && !binned && (
        <div className="mt-16">
          <Sure ask="Delete this shoot" sure={`Yes, delete ${s.title}`} onSure={() => run(() => removeShoot(s.id))} />
        </div>
      )}
    </>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="filmstrip grid h-32 place-items-center text-center font-mono text-xs text-[#e6a24c] !shadow-none">{children}</p>;
