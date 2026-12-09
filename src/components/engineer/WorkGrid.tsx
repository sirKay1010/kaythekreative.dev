"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import GtqrMock from "@/components/engineer/GtqrMock";
import { workReserved, type Project } from "@/lib/content";

/*
 * Selected work, at a glance: a grid of project cards (image, title, year, a short line,
 * the stack), each a small drawing with its own number, all the same size. The work fills
 * the top of its card, edge to edge and in full colour; pointing at a card lifts it and leans
 * in on the picture. The set ends on a
 * blank sheet held for the next build, which opens the request-for-build form.
 * Opening a card shows its detail drawing: the bigger picture and what was built.
 * Cards are solid plates, so text reads cleanly with the grid showing between them.
 */

function Picture({ p, sizes, className }: { p: Project; sizes: string; className: string }) {
  if (p.confidential) return <GtqrMock className={className} />;
  if (!p.image) return null;
  return (
    <div className={`relative aspect-[16/10] overflow-hidden ${className}`}>
      <Image
        src={p.image}
        alt={`${p.title} website`}
        fill
        sizes={sizes}
        className="object-cover object-top transition duration-700 ease-out group-hover:scale-[1.05]"
      />
    </div>
  );
}

const Corners = () => (
  <span
    aria-hidden
    className="brackets pointer-events-none absolute -inset-px text-eng-accent opacity-0 transition-opacity duration-300 [--b:12px] group-hover:opacity-100 group-focus-within:opacity-100"
  />
);

export default function WorkGrid({ projects }: { projects: Project[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const p = open == null ? null : projects[open];

  // open the dialog once its content has rendered
  useEffect(() => {
    const d = dialog.current;
    if (open != null && d && !d.open) d.showModal();
  }, [open]);
  const show = (i: number) => setOpen(i);

  return (
    <>
      <ol className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {projects.map((p, i) => (
          <li
            key={p.slug}
            className="group relative flex flex-col border border-eng-line bg-eng-bg transition duration-300 hover:-translate-y-1 hover:border-eng-accent/40"
          >
            <Corners />
            <div className="relative">
              <Picture p={p} sizes="(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 100vw" className="border-b border-eng-line" />
              <span className="absolute left-3 top-3 bg-eng-bg/90 px-2 py-1 font-mono text-[10px] tracking-[0.16em] text-eng-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="absolute right-3 top-3 bg-eng-bg/90 px-2 py-1 font-mono text-[10px] tracking-[0.16em] text-eng-ink">
                {p.year}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5 pt-4 md:p-6 md:pt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim">{p.kind}</p>
              <h3 className="mt-2 text-2xl tracking-tight md:text-[28px]">{p.title}</h3>
              <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-eng-ink/85">{p.summary}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5 empty:hidden">
                {p.stack.slice(0, 4).map((t) => (
                  <li key={t} className="border border-eng-line px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-eng-ink/75">
                    {t}
                  </li>
                ))}
                {p.stack.length > 4 && <li className="px-1 py-1 font-mono text-[10px] text-eng-dim">+{p.stack.length - 4}</li>}
              </ul>
              <div className="mt-auto flex items-center gap-5 pt-6 font-mono text-[11px] uppercase tracking-[0.16em]">
                {/* the whole card opens the detail; the visit link sits above it */}
                <button
                  type="button"
                  onClick={() => show(i)}
                  className="text-eng-accent after:absolute after:inset-0 after:content-[''] hover:text-eng-ink"
                >
                  Details +
                </button>
                {p.href && (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="relative z-10 text-eng-ink/80 hover:text-eng-accent">
                    Visit ↗
                  </a>
                )}
                {p.stat && (
                  <span className="ml-auto normal-case tracking-normal text-eng-dim">
                    <span className="font-mono text-eng-accent">{p.stat.value}</span> {p.stat.label}
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}

        {/* the blank sheet at the end of the set, held for the next build */}
        <li className="group relative flex flex-col border border-dashed border-eng-accent/35 bg-eng-bg/80 transition duration-300 hover:-translate-y-1 hover:border-eng-mark/70">
          <Corners />
          <div className="relative">
            <div className="relative grid aspect-[16/10] place-items-center overflow-hidden border-b border-dashed border-eng-line">
              {/* an empty frame on the sheet: crossed through, waiting for its drawing */}
              <svg aria-hidden className="absolute inset-0 size-full text-eng-line" preserveAspectRatio="none" viewBox="0 0 160 100">
                <path d="M0 0 160 100M160 0 0 100" stroke="currentColor" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
              </svg>
              <span className="relative bg-eng-bg px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.25em] text-eng-mark">{workReserved.stamp}</span>
            </div>
            <span className="absolute left-3 top-3 bg-eng-bg/90 px-2 py-1 font-mono text-[10px] tracking-[0.16em] text-eng-mark">
              {String(projects.length + 1).padStart(2, "0")}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5 pt-4 md:p-6 md:pt-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim">{workReserved.kind}</p>
            <h3 className="mt-2 text-2xl tracking-tight md:text-[28px]">{workReserved.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-eng-ink/85">{workReserved.body}</p>
            <div className="mt-auto pt-6 font-mono text-[11px] uppercase tracking-[0.16em]">
              <a href="#contact" className="text-eng-mark after:absolute after:inset-0 after:content-[''] hover:text-eng-ink">
                {workReserved.cta}
              </a>
            </div>
          </div>
        </li>
      </ol>

      {/* the detail drawing for one project */}
      <dialog
        ref={dialog}
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        className="m-auto w-[min(100vw_-_24px,960px)] max-h-[min(100svh_-_24px,860px)] overflow-y-auto border border-eng-accent/40 bg-eng-bg p-0 text-eng-ink backdrop:bg-eng-bg/70 backdrop:backdrop-blur-sm"
      >
        {p && (
          <div className="relative">
            <span aria-hidden className="brackets pointer-events-none absolute inset-0 text-eng-accent [--b:14px]" />
            <header className="flex items-center justify-between border-b border-eng-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
              <span>
                <span className="text-eng-accent">Detail {String((open ?? 0) + 1).padStart(2, "0")}</span> · {p.title} · Scale 1:1
              </span>
              <button type="button" onClick={() => dialog.current?.close()} className="text-eng-ink hover:text-eng-accent" aria-label="Close">
                Close ×
              </button>
            </header>
            <div className="grid gap-8 p-5 md:grid-cols-[1.2fr_1fr] md:p-8">
              <Picture p={p} sizes="(min-width: 768px) 520px, 100vw" className="border border-eng-line" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim">
                  {p.kind} · {p.year}
                </p>
                <h3 className="mt-2 text-3xl tracking-tight md:text-4xl">{p.title}</h3>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-eng-accent">{p.role}</p>
                <p className="mt-4 leading-relaxed text-eng-ink/90">{p.summary}</p>
                <ul className="mt-5 flex flex-wrap gap-1.5 empty:hidden">
                  {p.stack.map((t) => (
                    <li key={t} className="border border-eng-line px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-eng-ink/80">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {p.details && (
              <div className="border-t border-eng-line p-5 md:p-8">
                <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-eng-accent">What I built</p>
                <ol className="grid gap-2 md:grid-cols-2">
                  {p.details.map((d, i) => (
                    <li key={d} className="flex gap-3 border border-eng-line p-3.5 text-[15px] leading-relaxed text-eng-ink/90">
                      <span className="font-mono text-[11px] leading-6 text-eng-accent">{String(i + 1).padStart(2, "0")}</span>
                      {d}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {p.href && (
              <div className="border-t border-eng-line px-5 py-4 md:px-8">
                <a
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-eng-accent px-5 py-3 font-mono text-xs font-medium uppercase tracking-[0.2em] text-eng-bg transition hover:bg-eng-ink"
                >
                  Visit {p.title} ↗
                </a>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
