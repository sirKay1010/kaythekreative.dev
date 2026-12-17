"use client";

import { addSet, moveSet, removeSet, saveSet } from "@/app/studio/actions";
import type { FilmSet, Video } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Plain, Words } from "./fields";
import VideoCards from "./VideoCards";

/* The filmmaking page, set by set: their names, their order, and the videos that hang in each */

type Group = { set: FilmSet; videos: { shoot: string; from: string; video: Video }[] };

export default function SetRows({ groups }: { groups: Group[] }) {
  const { run } = useDesk();
  const sets = groups.map((g) => g.set);
  return (
    <>
      {groups.map(({ set, videos }, i) => (
        <section key={set.id} className="border-t border-kre-ink/10 py-10">
          <div className="mb-8 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
            <div className="min-w-0 max-w-md flex-1 basis-72">
              <Words value={set.title} needed label={`Name of ${set.title}`} onSave={(title) => saveSet(set.id, { title })} className="type-kre-h2 !leading-[1.3]" />
              <Words value={set.sub} label={`Small line under ${set.title}`} placeholder="A small line under it" onSave={(sub) => saveSet(set.id, { sub })} className="text-base text-kre-dim" />
            </div>
            <span>
              <Plain disabled={i === 0} onClick={() => run(() => moveSet(set.id, sets[i - 1].id))}>
                Move up
              </Plain>
              <Plain disabled={i === sets.length - 1} onClick={() => run(() => moveSet(set.id, sets[i + 2]?.id ?? null))}>
                Move down
              </Plain>
              {!videos.length && <Plain onClick={() => run(() => removeSet(set.id))}>Remove</Plain>}
            </span>
          </div>
          {videos.length === 0 && <p className="text-sm text-kre-dim">Nothing in it yet, so the site leaves it out.</p>}
          <div className="grid gap-x-8 gap-y-10 lg:grid-cols-2">
            {videos.map(({ shoot, from, video }) => (
              <VideoCards key={video.id} shoot={shoot} videos={[video]} sets={sets} from={from} single />
            ))}
          </div>
        </section>
      ))}
      <form
        action={(form) => run(() => addSet(String(form.get("title"))))}
        className="flex flex-wrap items-center gap-3 border-t border-kre-ink/10 pt-8"
      >
        <input name="title" required maxLength={40} aria-label="Name of the new set" placeholder="A new set" className="w-56 border-b border-kre-ink/25 bg-transparent py-1.5 outline-none placeholder:text-kre-dim focus:border-kre-gold" />
        <button className={button}>Add it</button>
      </form>
    </>
  );
}
