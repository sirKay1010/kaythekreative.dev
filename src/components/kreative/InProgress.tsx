"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import TurnLink from "@/components/site/TurnLink";
import { kreativeHome, kreativeInProgress as copy, landingPeek, person, socials } from "@/lib/content";

/*
 * The kreative side while it is being made: the camera is rolling, but it hasn't settled on its
 * picture yet. The whole screen is the viewfinder (on the page's own ground, so it follows light
 * and dark with the nav), and its focus goes from word to word, each
 * coming up sharp as the others go soft, and never rests. Tap a word to pull focus there. The
 * words that matter (what this is, how to book) are always sharp. It sleeps while the tab is
 * hidden; with reduced motion everything stands still and in focus.
 *
 * The red REC light is Kay's own way in to the side being built (kreativeHome). It looks like the
 * rest of the viewfinder: no link in the page, no pointer, nothing fetched ahead, out of the tab
 * order and hidden from screen readers. Its tap area reaches a little past the dot, for a thumb.
 */

const WORDS = copy.title.split(" ");
const FPS = 24;
const HUNT_MS = 380; // from setting off to locking
const HOLD_MS = 1700; // then how long before it changes its mind
const TAP_MS = 3200; // longer, when it was told where to look

const pad = (n: number) => String(n).padStart(2, "0");

export default function InProgress() {
  const root = useRef<HTMLElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const square = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const aim = useRef<(i: number) => void>(() => {});
  const router = useRouter();

  useEffect(() => {
    const el = root.current;
    const sq = square.current;
    const tc = code.current;
    const title = words.current.filter((w) => w !== null);
    if (!el || !sq || !tc || !title.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const box = (i: number) => {
      const o = el.getBoundingClientRect();
      const r = title[i].getBoundingClientRect();
      const air = r.height * 0.14;
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width + air * 2, h: r.height + air };
    };

    let on = 0;
    let since = 0;
    let hold = HOLD_MS;
    let locked = false;
    let last = 0;
    let seconds = 0;
    let raf = 0;
    const at = box(0);
    const look = (i: number, ms: number) => {
      on = i;
      hold = ms;
      since = performance.now();
      locked = false;
      sq.dataset.state = "hunt";
    };
    aim.current = (i) => look(i, TAP_MS);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      seconds += dt / 1000;
      const s = Math.floor(seconds);
      tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((seconds % 1) * FPS))}`;

      if (!since) look(0, HOLD_MS);
      else if (now - since > HUNT_MS + hold) look((on + 1) % title.length, HOLD_MS);
      if (!locked && now - since > HUNT_MS) {
        locked = true;
        sq.dataset.state = "lock";
        title.forEach((w, i) => {
          w.style.filter = i === on ? "" : `blur(${(0.012 + 0.012 * Math.abs(i - on)).toFixed(3)}em)`;
        });
      }

      // the square glides to it, a little wide until it locks
      const b = box(on);
      const k = 1 - Math.exp(-dt / (locked ? 45 : 85));
      const wide = locked ? 1 : 1.18;
      at.x += (b.x - at.x) * k;
      at.y += (b.y - at.y) * k;
      at.w += (b.w * wide - at.w) * k;
      at.h += (b.h * wide - at.h) * k;
      sq.style.width = `${at.w.toFixed(1)}px`;
      sq.style.height = `${at.h.toFixed(1)}px`;
      sq.style.transform = `translate3d(${(at.x - at.w / 2).toFixed(1)}px, ${(at.y - at.h / 2).toFixed(1)}px, 0)`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      aim.current = () => {};
    };
  }, []);

  const onTap = (e: MouseEvent<HTMLElement>) => {
    const i = words.current.findIndex((w) => w?.contains(e.target as Node));
    if (i >= 0) aim.current(i);
  };

  const instagram = socials.kreative.find((s) => s.shape === "instagram");
  // the frame's marks are the logo's: square crop marks in cyan on the left, round brackets in gold on the right
  const corner = "absolute size-7 md:size-11";
  const left = "border-eng-accent/75";
  const right = "border-kre-gold/85";
  const link = "underline decoration-kre-ink/30 underline-offset-4 transition hover:text-kre-gold hover:decoration-kre-gold";

  return (
    <main ref={root} onClick={onTap} className="relative h-svh min-h-[560px] overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- the camera's own marks ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 font-mono text-[10px] text-kre-ink/85 md:text-[11px]">
        <div className="absolute inset-x-4 bottom-4 top-[4.5rem] md:inset-x-8 md:bottom-7 md:top-[5.25rem]">
          <span className={`${corner} ${left} left-0 top-0 border-l-2 border-t-2`} />
          <span className={`${corner} ${right} right-0 top-0 rounded-tr-xl border-r-2 border-t-2`} />
          <span className={`${corner} ${left} bottom-0 left-0 border-b-2 border-l-2`} />
          <span className={`${corner} ${right} bottom-0 right-0 rounded-br-xl border-b-2 border-r-2`} />
          {/* the battery and the format top left; the REC light top right, under the round corner, as the
              logo's dot sits under its top-right bracket */}
          <span className="absolute left-4 top-4 flex items-center gap-3 md:left-6 md:top-6">
            <span className="relative flex h-3 w-6 items-center rounded-[2px] border border-kre-ink/80 p-[2px] after:absolute after:-right-[4px] after:h-1.5 after:w-[3px] after:bg-kre-ink/80">
              <span className="h-full w-3/4 bg-kre-ink/80" />
            </span>
            <span className="ml-1 hidden sm:inline">4K 24p</span>
          </span>
          <span className="absolute right-4 top-4 flex items-center gap-2 md:right-6 md:top-6">
            <span ref={code} className="mr-1 tabular-nums">00:00:00:00</span>
            REC
            <span onClick={() => router.push(kreativeHome)} className="pointer-events-auto relative z-10 -m-3.5 p-3.5">
              <span className="wip-rec block size-2.5 rounded-full bg-rec" />
            </span>
          </span>
          <span className="absolute bottom-6 left-6 hidden lg:block">{landingPeek.kreative.exif}</span>
        </div>
        <div ref={square} data-state="idle" className="wip-square absolute left-0 top-0">
          <span className="absolute left-0 top-0 size-3.5 border-l-2 border-t-2 border-current" />
          <span className="absolute right-0 top-0 size-3.5 border-r-2 border-t-2 border-current" />
          <span className="absolute bottom-0 left-0 size-3.5 border-b-2 border-l-2 border-current" />
          <span className="absolute bottom-0 right-0 size-3.5 border-b-2 border-r-2 border-current" />
        </div>
      </div>

      {/* ---------- the words ---------- */}
      <div className="relative flex h-full flex-col items-center justify-center px-8 pb-6 pt-14 text-center">
        <h1 className="max-w-[5.4em] font-serif text-[min(15.5vw,11svh)] italic leading-[0.98] tracking-[-0.02em] sm:max-w-none sm:text-[clamp(52px,min(7.6vw,16svh),132px)]">
          {WORDS.map((w, i) => (
            <span key={w}>
              {i > 0 && " "}
              <span
                ref={(n) => {
                  words.current[i] = n;
                }}
                className="inline-block cursor-crosshair transition-[filter] duration-300"
              >
                {w}
              </span>
            </span>
          ))}
        </h1>
        <p className="mt-9 max-w-[33rem] text-pretty type-body text-kre-ink/80 md:mt-11">{copy.body}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm">
          <a href={`mailto:${person.email}?subject=%5BKreate%5D%20`} className="rounded-full bg-kre-ink px-6 py-3 font-semibold text-kre-bg transition hover:bg-kre-gold hover:text-graphite">
            {copy.book}
          </a>
          {instagram && (
            <a href={instagram.href} target="_blank" rel="noopener noreferrer" className={`py-3 ${link}`}>
              {copy.instagram}
            </a>
          )}
        </div>
        <p className="mt-7 text-sm text-kre-dim">
          {copy.meanwhile}{" "}
          <TurnLink to="engineer" className={`text-kre-ink/85 ${link}`}>
            {copy.turn}
          </TurnLink>
        </p>
      </div>
      <p className="pointer-events-none absolute bottom-12 right-14 hidden font-mono text-[11px] text-kre-ink/85 lg:bottom-[3.25rem] lg:block">{landingPeek.kreative.reach}</p>
    </main>
  );
}
