"use client";

import { deleteForGood, savePhotos, saveVideo } from "@/app/studio/actions";
import { at, stillSrc, type Photo, type Video } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { button, Sure } from "./fields";
import { Pic } from "./frames";

/* What has been taken off the table. It can all go back, until it is deleted for good */

export type Binned = { shoot: string; title: string; photos: Photo[]; videos: Video[] };

export default function BinRows({ bins }: { bins: Binned[] }) {
  const { run } = useDesk();
  return (
    <ul className="grid gap-12">
      {bins.map((b) => (
        <li key={b.shoot}>
          <h2 className="mb-4 font-serif text-2xl italic">{b.title}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...b.photos, ...b.videos].map((x) => (
              <li key={x.id} className="flex items-center gap-4">
                <span className="size-24 shrink-0 overflow-hidden rounded-[3px] bg-[#0b0604]">
                  {"key" in x ? (
                    <Pic photo={x} />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element -- a still from Mux
                    x.state === "ready" && <img src={at(stillSrc(x), 480)} alt="" className="size-full object-cover" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="mb-2 block truncate text-sm">{x.title || x.id}</span>
                  <span className="flex flex-wrap gap-2">
                    <button type="button" className={button} onClick={() => run(() => ("key" in x ? savePhotos(b.shoot, [x.id], { binned: false }) : saveVideo(b.shoot, x.id, { binned: false })))}>
                      Put it back
                    </button>
                    <Sure ask="Delete" sure="Yes, for good" onSure={() => run(() => deleteForGood(b.shoot, x.id))} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
