"use client";

import { useEffect, useOptimistic, useRef, useState, type KeyboardEvent } from "react";
import { movePhoto, savePhotos, saveShoot } from "@/app/studio/actions";
import { kreativePicks } from "@/lib/content";
import type { Box, Photo } from "@/lib/studio/types";
import BlurBoxes from "./BlurBoxes";
import { useDesk } from "./Desk";
import { button, Plain, solid, Words } from "./fields";
import { Circled, Pic } from "./frames";

/*
 * A shoot's photos as a contact sheet. Open one to look at it properly, name it, circle it, hide it
 * or blur part of it; tick several to do the same to all of them; drag one to move it along the roll.
 */

type Patch = Partial<Pick<Photo, "shown" | "pick" | "binned">>;
type Edit = { ids: string[]; patch: Patch } | { id: string; before: string | null };

export default function PhotoSheet({ shoot, photos, cover }: { shoot: string; photos: Photo[]; cover: string | null }) {
  const { run } = useDesk();
  const [ticked, setTicked] = useState<string[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [roll, change] = useOptimistic(photos, (now, e: Edit) => {
    if ("ids" in e) return now.map((p) => (e.ids.includes(p.id) ? { ...p, ...e.patch } : p)).filter((p) => !p.binned);
    const it = now.find((p) => p.id === e.id);
    const rest = now.filter((p) => p.id !== e.id);
    const to = e.before === null ? rest.length : rest.findIndex((p) => p.id === e.before);
    return it ? [...rest.slice(0, to), it, ...rest.slice(to)] : now;
  });
  const set = (ids: string[], patch: Patch) =>
    run(
      () => {
        change({ ids, patch });
        return savePhotos(shoot, ids, patch);
      },
      () => patch.binned && setTicked([]),
    );
  const move = (id: string, before: string | null) =>
    id !== before &&
    run(() => {
      change({ id, before });
      return movePhoto(shoot, id, before);
    });
  const tick = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const front = roll.find((p) => p.id === cover && p.shown)?.id ?? roll.find((p) => p.shown)?.id;
  const opened = roll.findIndex((p) => p.id === open);
  const chosen = roll.filter((p) => ticked.includes(p.id));

  return (
    <>
      <div className="sticky top-14 z-20 -mx-2 flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 bg-kre-bg/90 px-2 py-2 text-sm backdrop-blur">
        {chosen.length ? (
          <>
            <span className="mr-2 font-semibold">{chosen.length} ticked</span>
            <Plain onClick={() => set(ticked, { pick: !chosen.every((p) => p.pick) })}>{chosen.every((p) => p.pick) ? "Rub out the circle" : "Circle"}</Plain>
            <Plain onClick={() => set(ticked, { shown: !chosen.every((p) => p.shown) })}>{chosen.every((p) => p.shown) ? "Hide" : "Show"}</Plain>
            <Plain onClick={() => set(ticked, { binned: true })}>Move to the bin</Plain>
            {chosen.length < roll.length && <Plain onClick={() => setTicked(roll.map((p) => p.id))}>Tick all {roll.length}</Plain>}
            <Plain onClick={() => setTicked([])}>Untick</Plain>
          </>
        ) : (
          <>
            <span className="text-kre-dim">
              Open a frame to name it, circle it, hide it or blur part of it.<span className="pointer-coarse:hidden"> Drag one to move it.</span> Circled frames go in {kreativePicks.title}, first on the photography page.
            </span>
            <Plain onClick={() => setTicked(roll.map((p) => p.id))}>Tick them all</Plain>
          </>
        )}
      </div>
      <ol className="flex flex-wrap gap-x-3 gap-y-4 rounded-[3px] bg-[#0b0604] p-4 md:gap-x-4 md:p-6">
        {roll.map((p, i) => (
          <li
            key={p.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", p.id);
              setHeld(p.id);
            }}
            onDragEnd={() => {
              setHeld(null);
              setOver(null);
            }}
            onDragOver={(e) => {
              if (!held) return; // files dropped here are for the page, not for a frame
              e.preventDefault();
              e.stopPropagation();
              setOver(p.id);
            }}
            onDrop={(e) => {
              if (!held) return;
              e.preventDefault();
              e.stopPropagation();
              move(held, p.id);
            }}
            className={`group relative h-[150px] transition-opacity md:h-[190px] ${held === p.id ? "opacity-30" : ""}`}
            style={{ aspectRatio: `${p.w}/${p.h}` }}
          >
            {over === p.id && held !== p.id && <span className="absolute -left-2 inset-y-0 w-[3px] rounded bg-kre-gold" />}
            <button type="button" onClick={() => setOpen(p.id)} aria-label={`Open frame ${i + 1}${p.title ? `, ${p.title}` : ""}`} className="relative block size-full cursor-zoom-in text-[#f3ede4]">
              <Pic photo={p} className={`rounded-[2px] transition-opacity ${p.shown ? "" : "opacity-30"}`} />
              {p.pick && <Circled n={i} />}
            </button>
            <span aria-hidden className="pointer-events-none absolute -bottom-3.5 left-0 right-0 flex justify-between font-mono text-[9px] leading-none text-[#e6a24c]">
              <span>▸ {i + 1}</span>
              <span>{[p.id === front && "Cover", !p.shown && "Hidden"].filter(Boolean).join(", ")}</span>
            </span>
            <input
              type="checkbox"
              checked={ticked.includes(p.id)}
              onChange={() => tick(p.id)}
              aria-label={`Tick frame ${i + 1}`}
              className={`absolute left-2 top-2 size-5 accent-rec transition-opacity focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 ${ticked.length ? "opacity-100" : "opacity-0"}`}
            />
          </li>
        ))}
      </ol>

      {opened >= 0 && (
        <Loupe
          key={roll[opened].id}
          shoot={shoot}
          photo={roll[opened]}
          n={opened}
          of={roll.length}
          isCover={roll[opened].id === front}
          onSet={(patch) => set([roll[opened].id], patch)}
          onStep={(d) => setOpen(roll[(opened + d + roll.length) % roll.length].id)}
          onMove={(d) => move(roll[opened].id, roll[d < 0 ? opened - 1 : opened + 2]?.id ?? null)}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

type LoupeProps = { shoot: string; photo: Photo; n: number; of: number; isCover: boolean; onSet: (patch: Patch) => void; onStep: (d: number) => void; onMove: (d: number) => void; onClose: () => void };

function Loupe({ shoot, photo, n, of, isCover, onSet, onStep, onMove, onClose }: LoupeProps) {
  const { run, blur } = useDesk();
  const [boxes, setBoxes] = useState<Box[] | null>(null); // while Kay is drawing what to blur
  const had = photo.blurs?.length ?? 0;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  const onKey = (e: KeyboardEvent) => {
    if (boxes || (e.target as HTMLElement).tagName === "INPUT") return;
    if (e.key === "ArrowRight") onStep(1);
    if (e.key === "ArrowLeft") onStep(-1);
  };
  const words = "border-b border-kre-ink/20 py-1.5 text-base rounded-none";
  return (
    <dialog
      ref={dialog}
      aria-label={`Frame ${n + 1}`}
      onCancel={(e) => {
        e.preventDefault();
        if (boxes) setBoxes(null);
        else onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && !boxes && onClose()}
      onKeyDown={onKey}
      className="kreative m-auto max-h-[94svh] w-[min(94vw,1120px)] max-w-none overflow-y-auto rounded-xl bg-kre-bg p-0 text-kre-ink backdrop:bg-[#0c0604]/90"
    >
      <div className="grid md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="relative grid h-[52svh] place-items-center bg-[#0b0604] md:h-[80svh]">
          {boxes ? <BlurBoxes photo={photo} boxes={boxes} onBoxes={setBoxes} /> : <Pic photo={photo} width={photo.w > 960 ? 1600 : 960} lazy={false} ground="transparent" className="absolute inset-0 !object-contain" />}
        </div>
        <div className="flex flex-col gap-5 p-6">
          <div className="flex items-center justify-between">
            <p className="font-mono text-xs text-kre-dim">
              Frame {n + 1} of {of}
            </p>
            <span className="flex gap-1">
              <Plain label="Previous frame" onClick={() => onStep(-1)}>
                ←
              </Plain>
              <Plain label="Next frame" onClick={() => onStep(1)}>
                →
              </Plain>
              <Plain onClick={onClose}>Close</Plain>
            </span>
          </div>
          <div>
            <p className="text-sm text-kre-dim">Its own title, if it needs one</p>
            <Words value={photo.title} label="Title" placeholder="The shoot's title" onSave={(title) => savePhotos(shoot, [photo.id], { title })} className={words} />
          </div>
          <div>
            <p className="text-sm text-kre-dim">What is in it, for people who can&apos;t see it</p>
            <Words value={photo.alt} label="Description" placeholder="E.g. Two friends laughing by a yellow car" onSave={(alt) => savePhotos(shoot, [photo.id], { alt })} className={words} />
          </div>
          {boxes ? (
            <div className="grid gap-3 rounded-lg border border-kre-gold/50 p-4">
              <p className="text-sm">Drag a box over a number plate, a face or anything else that shouldn&apos;t be read. Draw as many as you need.</p>
              <span className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!boxes.length && !had}
                  onClick={() => {
                    blur(shoot, photo.id, boxes);
                    setBoxes(null);
                  }}
                  className={solid}
                >
                  {boxes.length || !had ? "Blur it" : "Take the blur off"}
                </button>
                <Plain onClick={() => setBoxes(null)}>Cancel</Plain>
              </span>
            </div>
          ) : (
            <button type="button" onClick={() => setBoxes(photo.blurs ?? [])} className={`${button} self-start`}>
              {had ? "Change the blur" : "Blur part of it"}
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={photo.pick} onClick={() => onSet({ pick: !photo.pick })} className={`${button} aria-pressed:border-rec-ink aria-pressed:text-rec-ink`}>
              {photo.pick ? "Rub out the circle" : "Circle it"}
            </button>
            <button type="button" disabled={isCover || !photo.shown} onClick={() => run(() => saveShoot(shoot, { cover: photo.id }))} className={button}>
              {isCover ? "This is the cover" : "Make it the cover"}
            </button>
            <button type="button" aria-pressed={!photo.shown} onClick={() => onSet({ shown: !photo.shown })} className={button}>
              {photo.shown ? "Hide it" : "Show it"}
            </button>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-kre-ink/10 pt-4">
            <span>
              <Plain disabled={n === 0} onClick={() => onMove(-1)}>
                Move earlier
              </Plain>
              <Plain disabled={n === of - 1} onClick={() => onMove(1)}>
                Move later
              </Plain>
            </span>
            <Plain
              onClick={() => {
                onClose();
                onSet({ binned: true });
              }}
            >
              Move to the bin
            </Plain>
          </div>
        </div>
      </div>
    </dialog>
  );
}
