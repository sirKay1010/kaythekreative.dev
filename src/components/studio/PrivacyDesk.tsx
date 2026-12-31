"use client";

import { useState, type CSSProperties } from "react";
import { addPart, firstNote, movePart, removePart, writeNote, writePart } from "@/app/studio/actions";
import { NOTE_MOST, type Note } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Plain, Sure, Words } from "./fields";

/*
 * The privacy note, typed on as it looks on the site (Kay, 31 December 2026: its words his to edit, and parts
 * his to add). The paper is the same in light and dark, so the studio's own colours are set to its inks here.
 */
const PAPER = { "--color-kre-bg": "#f1e6d6", "--color-kre-ink": "#1d110b", "--color-kre-dim": "#5b3a28", "--color-kre-gold": "#8a5a12", "--color-rec-ink": "#bd361a" } as CSSProperties;
const grows = "resize-none [field-sizing:content]";

export default function PrivacyDesk({ note }: { note: Note }) {
  const { run } = useDesk();
  const [again, setAgain] = useState(0); // the first words put back: every box starts afresh
  const { parts } = note;
  return (
    <div className="grid max-w-4xl gap-8">
      <article key={again} style={PAPER} className="bg-kre-bg text-kre-ink [color-scheme:light]">
        <div className="border-b-2 border-kre-ink px-5 pb-5 pt-7 md:px-10 md:pt-9">
          <Words value={note.title} label="The note's title" needed most={NOTE_MOST.title} onSave={(title) => writeNote({ title })} className="font-serif text-[clamp(34px,6vw,56px)] italic !leading-[1.35]" />
          <div className="mt-2 max-w-xl">
            <Words value={note.intro} label="The words under the title" wrap most={NOTE_MOST.intro} placeholder="A few words to begin, or none" onSave={(intro) => writeNote({ intro })} className={`text-[17px] leading-relaxed ${grows}`} />
          </div>
        </div>
        <ol>
          {parts.map((p, i) => (
            <li key={p.id} className="grid gap-x-8 gap-y-3 border-b border-kre-ink/25 px-5 py-6 md:grid-cols-[13rem_1fr] md:px-10 md:py-7">
              <div className="flex gap-2 text-[17px] leading-snug">
                <span aria-hidden className="font-serif italic text-kre-dim">
                  {i + 1}.
                </span>
                <Words value={p.title} label={`Heading of part ${i + 1}`} needed wrap most={NOTE_MOST.name} onSave={(title) => writePart(p.id, { title })} className={`font-semibold leading-snug ${grows}`} />
              </div>
              <div className="min-w-0">
                <Words value={p.body} label={`Words of part ${i + 1}`} lines={2} most={NOTE_MOST.body} placeholder="What it says" onSave={(body) => writePart(p.id, { body })} className={`text-[16px] leading-relaxed ${grows}`} />
                {!p.body && <p className="mt-1 text-sm text-kre-dim">No words in it yet, so the site leaves it out.</p>}
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2">
                  <Plain label={`Move part ${i + 1} up`} disabled={i === 0} onClick={() => run(() => movePart(p.id, parts[i - 1].id))}>
                    Move up
                  </Plain>
                  <Plain label={`Move part ${i + 1} down`} disabled={i === parts.length - 1} onClick={() => run(() => movePart(p.id, parts[i + 2]?.id ?? null))}>
                    Move down
                  </Plain>
                  <Sure ask="Take it out" sure="Yes, take it out" onSure={() => run(() => removePart(p.id))} />
                </div>
              </div>
            </li>
          ))}
        </ol>
        {parts.length < NOTE_MOST.parts && (
          <form action={(form) => run(() => addPart(String(form.get("title"))))} className="flex flex-wrap items-center gap-3 px-5 py-7 md:px-10">
            <input name="title" required maxLength={NOTE_MOST.name} aria-label="Heading of the new part" placeholder="A new part's heading" className="w-64 max-w-full border-b border-kre-ink/40 bg-transparent py-1.5 outline-none placeholder:text-kre-dim focus:border-kre-gold" />
            <button className={button}>Add it</button>
          </form>
        )}
      </article>
      <p className="text-sm text-kre-dim">Each one saves when you click away from it. Your two emails and your name stay at its foot.</p>
      <div>
        <Sure ask="Put the first words back" sure="Yes, put them back" onSure={() => run(firstNote, () => setAgain((n) => n + 1))} />
      </div>
    </div>
  );
}
