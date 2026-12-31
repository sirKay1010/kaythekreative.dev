"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { kreativePicks, type Shot, type Work } from "@/lib/content";
import { aspect, coverOf, Picture, Play } from "@/components/kreative/pictures";
import Player from "@/components/kreative/Player";
import { at, CREDIT_FIELDS } from "@/lib/studio/types";

/*
 * Photography and filmmaking in the simple view: a grid of albums, each opening on a plain wall of its
 * photos; the clips under their sets. A photo or a clip opens large, with previous and next. The addresses
 * are the full site's (?set=, ?shoot=, ?open=), so a link to an album or a clip works in either view.
 */

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
// how wide a tile asks for its picture: a little under its real width, as at that width a sharp phone's three dots
// to one land just past 480 and would bring the 960 instead, four times the weight for no difference anyone can see
const TILE = "(min-width: 1024px) 236px, 40vw";
const link = "text-kre-gold underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current";

export function WorkFromAddress({ work }: { work: Work }) {
  const asks = useSearchParams();
  const now = asks.toString();
  // from one album to another the new one settles in; the first comes in with the page
  const [first] = useState(now);
  const [moved, setMoved] = useState(false);
  if (now !== first && !moved) setMoved(true);
  return <SimpleWork key={now} work={work} settle={moved} set={asks.get("set")} shoot={asks.get("shoot")} open={asks.get("open")} />;
}

type Props = { work: Work; settle?: boolean; set?: string | null; shoot?: string | null; open?: string | null };

export default function SimpleWork({ work, settle, set = null, shoot = null, open: asked = null }: Props) {
  const [open, setOpen] = useState<string | null>(() => work.shots.find((s) => s.id === asked)?.id ?? null);
  // brought here for one set, or one shoot, of the clips: go to it
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!work.moving || !(set || shoot)) return;
    list.current?.querySelector(set ? `#${CSS.escape(set)}` : `[data-shoot="${CSS.escape(shoot!)}"]`)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [work.moving, set, shoot]);

  const shot = work.shots.find((s) => s.id === open);
  const enter = settle ? "simple-in" : "";
  const viewer = (shots: Shot[]) => shot && <Viewer work={work} shots={shots} shot={shot} go={setOpen} />;

  if (work.moving) {
    // each set's clips, a shoot's together and in their order
    const sets = work.sets
      .map((s) => ({ ...s, shots: work.shots.filter((x) => x.set === s.id) }))
      .filter((s) => s.shots.length)
      .map((s) => ({ ...s, shots: [...new Set(s.shots.map((x) => x.shoot))].flatMap((id) => s.shots.filter((x) => x.shoot === id)) }));
    return (
      <div ref={list} className={enter}>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {sets.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className={link}>
                {s.title}
              </a>{" "}
              <span className="text-sm text-kre-dim">{s.shots.length}</span>
            </li>
          ))}
        </ul>
        {sets.map((s, n) => (
          <section key={s.id} id={s.id} className="scroll-mt-20 pt-12">
            <h2 className="type-kre-h2">{s.title}</h2>
            <p className="mt-1 text-sm text-kre-dim">{s.sub}</p>
            <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
              {s.shots.map((x, i) => (
                <li key={x.id} data-shoot={x.shoot} className="rise scroll-mt-24">
                  <button type="button" onClick={() => setOpen(x.id)} className="simple-card group block w-full text-left">
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-black">
                      <span className="absolute inset-y-0 left-1/2 max-w-full -translate-x-1/2" style={{ aspectRatio: x.ratio }}>
                        <Picture shot={{ ...x, title: "", alt: "" }} sizes={aspect(x) < 1 ? "(min-width: 1024px) 120px, 24vw" : TILE} eager={n === 0 && i < 4} />
                      </span>
                      <Play className="right-2.5 top-2.5 size-4" />
                    </span>
                    <span className="mt-2 block font-semibold leading-snug group-hover:underline">{x.title}</span>
                    <span className="block text-sm text-kre-dim">{[work.shoots?.find((h) => h.id === x.shoot && h.title !== x.title)?.title, x.seconds && time(x.seconds)].filter(Boolean).join(", ")}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {viewer(sets.find((s) => s.id === shot?.set)?.shots ?? [])}
      </div>
    );
  }

  // the circled ones first, as on the full page
  const picks = work.shots.filter((s) => s.pick);
  const albums = [
    ...(picks.length ? [{ id: "picks", title: kreativePicks.title, sub: "", other: undefined, shots: picks, cover: picks[0] as Shot | undefined }] : []),
    ...work.sets.map((s) => ({ ...s, cover: coverOf(work, s.id), shots: work.shots.filter((x) => x.set === s.id) })).filter((s) => s.shots.length),
  ];
  const k = albums.findIndex((a) => a.id === (set ?? shot?.set));
  const album = albums[k];
  if (!album)
    return (
      <ul className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 ${enter}`}>
        {albums.map((a, i) => (
          <li key={a.id} className="rise">
            <Link href={`?set=${a.id}`} className="simple-card group block">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-kre-raise">
                <Picture shot={{ ...(a.cover ?? a.shots[0]), title: "", alt: "" }} sizes={aspect(a.cover ?? a.shots[0]) < 1 ? TILE : "(min-width: 1024px) 420px, 62vw"} eager={i < 4} />
              </span>
              <span className="mt-2 block font-semibold leading-snug group-hover:underline">{a.title}</span>
              <span className="block text-sm text-kre-dim">{count(a.shots.length, "photo")}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  const next = albums[(k + 1) % albums.length];
  return (
    <div className={enter}>
      <Link href="?" className={link}>
        ← All the albums
      </Link>
      <h2 className="mt-6 type-kre-h2">{album.title}</h2>
      <p className="mt-1 text-sm text-kre-dim">
        {[album.sub, count(album.shots.length, "photo")].filter(Boolean).join(", ")}
        {album.other && (
          <Link href={album.other.href} className={`ml-4 ${link}`}>
            {album.other.label}
          </Link>
        )}
      </p>
      {/* rows of whole photos, each as wide as its shape asks */}
      <ul className="mt-6 flex flex-wrap gap-2 md:gap-3">
        {album.shots.map((x) => (
          <li key={x.id} className="rise [--row:150px] md:[--row:260px]" style={{ flexGrow: aspect(x) * 100, flexBasis: `calc(var(--row) * ${aspect(x)})`, maxWidth: `calc(var(--row) * ${aspect(x) * 1.7})` }}>
            <button type="button" onClick={() => setOpen(x.id)} aria-label={`Open ${x.alt ?? x.title}`} className="relative block w-full overflow-hidden rounded-md transition-opacity hover:opacity-85" style={{ aspectRatio: x.ratio }}>
              <Picture shot={x} sizes={`(min-width: 768px) ${Math.round(aspect(x) * 330)}px, ${Math.round(aspect(x) * 200)}px`} />
            </button>
          </li>
        ))}
      </ul>
      {albums.length > 1 && (
        <p className="mt-10">
          Next: <Link href={`?set=${next.id}`} className={link}>{next.title}</Link>
        </p>
      )}
      {viewer(album.shots)}
    </div>
  );
}

function Viewer({ work, shots, shot, go }: { work: Work; shots: Shot[]; shot: Shot; go: (id: string | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const from = useRef(0);
  const i = shots.findIndex((s) => s.id === shot.id);
  const step = (d: number) => go(shots[(i + d + shots.length) % shots.length].id);
  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const shoot = work.shoots?.find((s) => s.id === shot.shoot);
  const credits = CREDIT_FIELDS.flatMap(([key, name]) => {
    const said = shoot?.credits?.[key]?.trim();
    if (!said) return [];
    if (key !== "more") return [[key === "about" ? "" : name, said.split("\n").join(", ")]];
    return said.split("\n").map((l) => (l.includes(":") ? [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()] : ["", l]));
  });
  const a = aspect(shot);
  const button = "rounded-full border border-kre-ink/30 px-5 py-2.5 text-sm font-semibold transition-colors hover:border-kre-ink";
  return (
    <dialog
      ref={dialog}
      aria-label={shot.title}
      className="simple-viewer fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-kre-bg p-0 text-kre-ink"
      onCancel={(e) => {
        e.preventDefault();
        go(null);
      }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "VIDEO") return; // the arrows wind the video there
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      onTouchStart={(e) => (from.current = e.touches.length === 1 ? e.touches[0].clientX : NaN)}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - from.current;
        if (!shot.video && Math.abs(d) > 60) step(d < 0 ? 1 : -1);
      }}
    >
      <div className="mx-auto flex min-h-full max-w-6xl flex-col gap-4 px-4 py-4 md:px-8">
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 truncate">
            <span className="font-semibold">{shot.title}</span>
            <span className="ml-3 text-sm text-kre-dim">
              {i + 1} of {shots.length}
            </span>
          </p>
          <button type="button" onClick={() => go(null)} className={button}>
            Close
          </button>
        </div>
        <div className="grid flex-1 place-items-center">
          <div key={shot.id} className="simple-fade relative w-full overflow-hidden" style={{ aspectRatio: shot.ratio, maxWidth: `calc((100dvh - 11rem) * ${a})` }}>
            {shot.video ? (
              <Player key={shot.id} video={shot.video} poster={shot.src ? at(shot.src, 960) : undefined} label={shot.title} />
            ) : (
              <Picture key={shot.id} shot={shot} sizes={`min(100vw, ${Math.round(a * 85)}vh)`} under eager />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {shots.length > 1 && (
            <>
              <button type="button" onClick={() => step(-1)} className={button}>
                Previous
              </button>
              <button type="button" onClick={() => step(1)} className={button}>
                Next
              </button>
            </>
          )}
          {shot.other && (
            <Link href={shot.other.href} className={`px-2 ${link}`}>
              {shot.other.label}
            </Link>
          )}
        </div>
        {credits.length > 0 && (
          <dl className="mx-auto grid w-full max-w-2xl gap-2 border-t border-kre-ink/10 py-6 text-[15px]">
            {credits.map(([name, said], j) => (
              <div key={j} className="grid grid-cols-[130px_1fr] gap-4">
                <dt className="text-kre-dim">{name}</dt>
                <dd>{said}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </dialog>
  );
}
