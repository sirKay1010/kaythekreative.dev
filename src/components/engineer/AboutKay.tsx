"use client";

import { useEffect, useRef } from "react";
import TurnLink from "@/components/site/TurnLink";
import ParticlePortrait, { type PortraitHandle } from "./ParticlePortrait";
import { withTicks } from "./Tick";
import { fitLayout, LARGE_SET, loadSet, runPortrait, SMALL_SET, type Portrait } from "./portrait";
import { engineerAbout as about, engineerPortrait as copy, person } from "@/lib/content";

/*
 * Kay, small in the hero, and his about card.
 *
 * On a drawing, a circled letter on a small part points to a detail drawn larger elsewhere on
 * the sheet. The small figure carries that callout (A). Click it and Detail A opens in the
 * middle of the screen: the particles leave the small figure, each on its own curved path, the
 * head first, and form Kay again at full size inside the card, beside a few words about him.
 * Close it (the button, Escape, or a click outside) and they fly back to where he stood.
 *
 * The card's figure is drawn on a canvas over the whole screen, so the particles can travel
 * anywhere on it; the card holds an empty frame (the slot) that the figure is fitted to. The
 * card's text scrolls on its own, so the frame never moves while the figure is in it. The
 * enlarged set of points is fetched once the name line has typed out, or when the small
 * figure is pointed at. A link to /engineer#about opens the card on arrival. Reduced motion
 * opens and closes the card without the flight.
 */

const OUT_MS = 1150; // the flight out to the card
const BACK_MS = 850; // and home again

export default function AboutKay() {
  const small = useRef<PortraitHandle>({ portrait: null, canvas: null });
  const dialogRef = useRef<HTMLDialogElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const bigRef = useRef<HTMLCanvasElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const big = useRef<Portrait | null>(null);
  const busy = useRef(false);
  const largeSet = useRef(LARGE_SET);

  useEffect(() => {
    const canvas = bigRef.current;
    const slot = slotRef.current;
    if (!canvas || !slot) return;
    largeSet.current = window.matchMedia("(max-width: 767px)").matches ? SMALL_SET : LARGE_SET;
    const portrait = runPortrait({
      canvas,
      src: largeSet.current,
      // fitted to the empty frame in the card, wherever that is on screen
      layout: () => {
        const r = slot.getBoundingClientRect();
        return fitLayout(r.left, r.top, r.width, r.height);
      },
      box: slot,
      touch: slot,
      readout: readoutRef.current,
      active: false,
    });
    big.current = portrait;

    // fetch the enlarged set ahead of the click: once the name has typed out, or soon anyway
    const prefetch = () => void loadSet(largeSet.current).catch(() => {});
    window.addEventListener("kay:typed", prefetch, { once: true });
    const t = window.setTimeout(prefetch, 6000);

    // arriving on /engineer#about opens the card
    if (window.location.hash === "#about") buttonRef.current?.click();
    return () => {
      portrait.destroy();
      big.current = null;
      window.removeEventListener("kay:typed", prefetch);
      window.clearTimeout(t);
    };
  }, []);

  // where the small figure is, in screen px, for the particles to leave from or return to
  const home = () => {
    const r = small.current.canvas!.getBoundingClientRect();
    return fitLayout(r.left, r.top, r.width, r.height);
  };

  const open = async () => {
    const d = dialogRef.current;
    const b = big.current;
    const s = small.current.portrait;
    if (!d || !b || !s || busy.current || d.open) return;
    busy.current = true;
    await b.prepare();
    d.dataset.phase = "opening";
    d.showModal();
    b.setActive(true);
    b.setLook(s.look());
    const from = home();
    s.setActive(false);
    b.fly(from, false, OUT_MS, () => {
      busy.current = false;
    });
    // let the card be laid out at nothing first, so it fades in from there
    void d.offsetWidth;
    d.dataset.phase = "open";
  };

  // put everything back as it was: the card shut, Kay small in the hero
  const settle = () => {
    const d = dialogRef.current;
    const b = big.current;
    const s = small.current.portrait;
    b?.setActive(false);
    if (s && b) s.setLook(b.look());
    s?.setActive(true);
    if (d) {
      d.dataset.phase = "closed";
      if (d.open) d.close();
    }
    if (window.location.hash === "#about") history.replaceState(null, "", window.location.pathname + window.location.search);
    busy.current = false;
  };

  const close = () => {
    const d = dialogRef.current;
    const b = big.current;
    if (!d || !b || d.dataset.phase === "closing") return;
    busy.current = true;
    d.dataset.phase = "closing";
    b.fly(home(), true, BACK_MS, settle);
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={open}
        onPointerEnter={() => void loadSet(largeSet.current).catch(() => {})}
        aria-haspopup="dialog"
        aria-label={copy.openLabel}
        className="group relative block w-full text-left outline-offset-4"
      >
        <ParticlePortrait handleRef={small} />
        {/* the detail callout: a dashed ring round the head, a leader, and the circled letter */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-[22%] top-[5%] size-[58%] rounded-full border border-dashed border-eng-mark/35 transition-colors duration-300 group-hover:border-eng-mark group-focus-visible:border-eng-mark"
        />
        <span aria-hidden className="pointer-events-none absolute right-[4%] top-[9%] h-px w-[16%] origin-right -rotate-[28deg] bg-eng-mark/60" />
        <span
          aria-hidden
          className="pointer-events-none absolute -right-2 top-0 grid size-7 place-items-center rounded-full border border-eng-mark bg-eng-bg font-mono text-[11px] text-eng-mark transition-colors duration-300 group-hover:bg-eng-mark group-hover:text-eng-bg"
        >
          {copy.tag}
        </span>
        <span className="mt-3 flex items-center justify-end gap-3 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.16em] text-eng-dim sm:justify-between sm:tracking-[0.2em]">
          <span className="hidden bg-eng-bg px-2 py-1 sm:inline">
            <span className="text-eng-accent">{copy.fig}</span>
          </span>
          <span className="bg-eng-bg px-2 py-1 text-eng-mark transition-colors group-hover:text-eng-ink">{copy.open} ↗</span>
        </span>
      </button>

      <dialog
        ref={dialogRef}
        data-phase="closed"
        aria-labelledby="about-name"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => {
          // closed by the browser itself (a second Escape): no flight, just put things back
          if (dialogRef.current?.dataset.phase !== "closed") settle();
        }}
        className="about fixed inset-0 m-0 h-svh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-eng-ink backdrop:bg-transparent"
      >
        <div aria-hidden className="about-veil blueprint absolute inset-0 bg-eng-bg/80 backdrop-blur-[3px]" />
        <div
          className="absolute inset-0 grid place-items-center p-3 md:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <article className="about-card relative flex max-h-full w-full max-w-[1040px] flex-col border border-eng-accent/40 bg-eng-bg">
            <span aria-hidden className="brackets pointer-events-none absolute inset-0 text-eng-accent [--b:14px]" />
            <header className="flex items-center justify-between gap-4 border-b border-eng-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
              <span>
                <span className="text-eng-mark">{about.detail}</span> · {about.heading}
                <span className="hidden sm:inline"> · {about.scale}</span>
              </span>
              <button type="button" onClick={close} className="whitespace-nowrap text-eng-ink hover:text-eng-accent">
                {about.close} ×
              </button>
            </header>
            <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)] md:grid-rows-1">
              {/* the empty frame the enlarged figure is drawn into */}
              <div className="flex flex-col items-center border-b border-eng-line p-4 md:border-b-0 md:border-r md:p-6">
                <div
                  ref={slotRef}
                  role="img"
                  aria-label={copy.alt}
                  className="relative isolate aspect-[5/6] w-[min(100%,calc(36svh*0.833))] touch-pan-y select-none md:w-[min(400px,calc((100svh_-_210px)*0.833))]"
                >
                  <span
                    aria-hidden
                    className="absolute inset-[4%] -z-10 bg-[radial-gradient(closest-side,rgb(18_24_30/0.9),transparent)]"
                  />
                  <span aria-hidden className="brackets pointer-events-none absolute inset-0 text-eng-accent/50 [--b:12px]" />
                </div>
                <p className="mt-3 flex w-full items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
                  <span>
                    <span className="text-eng-accent">{copy.fig}</span>
                    <span className="hidden sm:inline"> · {copy.view}</span>
                  </span>
                  <span aria-hidden className="whitespace-nowrap">
                    {copy.rotation}{" "}
                    <span ref={readoutRef} className="inline-block min-w-[4ch] text-right tabular-nums text-eng-ink">
                      ±0°
                    </span>
                  </span>
                </p>
              </div>
              {/* the words, which scroll on their own if they must */}
              <div className="min-h-0 overflow-y-auto p-5 md:p-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-eng-accent">{about.kicker}</p>
                <h2 id="about-name" className="mt-3 text-3xl leading-tight tracking-tight md:text-4xl">
                  {about.name}
                  <span className="block text-eng-ink/60">{about.aka}</span>
                </h2>
                {about.body.map((p) => (
                  <p key={p} className="mt-4 leading-relaxed text-eng-ink/90">
                    {p}
                  </p>
                ))}
                <dl className="mt-6 border-t border-eng-line font-mono text-[11px]">
                  {about.facts.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[128px_1fr] gap-3 border-b border-eng-line py-2.5">
                      <dt className="uppercase tracking-[0.18em] text-eng-dim">{k}</dt>
                      <dd className="text-eng-ink/90">{withTicks(v)}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="#contact"
                    onClick={settle}
                    className="bg-eng-mark px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.2em] text-eng-bg transition hover:bg-eng-ink"
                  >
                    Start a build →
                  </a>
                  <a
                    href={person.cv}
                    target="_blank"
                    rel="noopener"
                    className="border border-eng-mark px-5 py-3 font-mono text-xs uppercase tracking-[0.2em] transition hover:bg-eng-mark/10"
                  >
                    Download CV
                  </a>
                  <TurnLink
                    to="kreative"
                    onTurn={settle}
                    className="flex items-center gap-2 rounded-full border border-kre-accent/50 px-4 py-2 font-serif text-sm italic text-kre-gold transition hover:bg-kre-accent hover:text-kre-bg"
                  >
                    ↻ {about.turnOver}
                  </TurnLink>
                </div>
              </div>
            </div>
          </article>
        </div>
        {/* the enlarged figure, over the whole screen so the particles can travel */}
        <canvas ref={bigRef} aria-hidden className="pointer-events-none fixed inset-0 size-full" />
      </dialog>
    </>
  );
}
