"use client";

import { useEffect, useOptimistic, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { firstWelcome, writeWelcome } from "@/app/studio/actions";
import { runPortrait, fitLayout, SMALL_SET, type Portrait } from "@/components/engineer/portrait";
import WelcomeScene, { standing } from "@/components/site/WelcomeScene";
import { WELCOME_MOST, type Greeting, type WelcomeLook, type WelcomeWord } from "@/lib/studio/types";
import { tryWelcome } from "@/lib/view";
import { useDesk } from "./Desk";
import { button, Sure, Words } from "./fields";

/*
 * The welcome (Kay, 30 December 2026): which of its looks a first visit gets, and every word in it. The
 * previews are the welcome itself at a computer's and a phone's size, and follow the typing letter by letter.
 * As a first visit never comes round again, it can be played here too, full size and from the start.
 */

const LOOKS: [WelcomeLook, string, string][] = [
  ["note", "The note", "Your words written out, with the two buttons under them."],
  ["tiles", "Two tiles", "A tile for each view, read at a glance. Your words fold open from a link."],
  ["short", "Short note", "The first line or two of your words, a small link that opens the rest, and the two buttons."],
];
const field = "!rounded-md border border-kre-ink/20 px-3 py-2 text-kre-ink focus:border-kre-gold focus:!shadow-none hover:!shadow-none hover:border-kre-ink/40";

export default function WelcomeDesk({ saved }: { saved: Greeting }) {
  const { run } = useDesk();
  const [look, setLook] = useOptimistic(saved.look);
  const [typing, setTyping] = useState<Partial<Greeting>>({}); // what is typed and not saved yet
  const [was, setWas] = useState(saved);
  const [again, setAgain] = useState(0); // the first words put back: the boxes start afresh, even over a save still on its way
  const [writing, setWriting] = useState(false); // in the note, so the previews that fold it hold it open
  if (was !== saved) {
    // a save has come back: what it holds no longer needs keeping here
    setWas(saved);
    setTyping((t) => Object.fromEntries(Object.entries(t).filter(([k]) => saved[k as WelcomeWord] === was[k as WelcomeWord])));
  }
  const words: Greeting = { ...saved, ...typing, look };

  const choose = (next: WelcomeLook) =>
    next !== look &&
    run(() => {
      setLook(next);
      return writeWelcome({ look: next });
    });
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    const [other] = LOOKS[(LOOKS.findIndex(([l]) => l === look) + by + LOOKS.length) % LOOKS.length];
    choose(other);
    (e.currentTarget.querySelector(`[data-look="${other}"]`) as HTMLElement | null)?.focus();
  };

  const word = (k: WelcomeWord, label: string, more: { needed?: boolean; lines?: number; className?: string } = {}) => (
    <div className="block min-w-0 text-sm text-kre-dim">
      <span aria-hidden className="mb-1.5 block">
        {label}
      </span>
      <Words key={again} value={saved[k]} label={label} most={WELCOME_MOST[k]} onSave={(v) => writeWelcome({ [k]: v })} onType={(v) => setTyping((t) => ({ ...t, [k]: v }))} {...more} className={`${field} ${more.className ?? ""}`} />
      {(typing[k] ?? saved[k]).length >= WELCOME_MOST[k] && <span className="mt-1.5 block text-xs text-kre-gold">That is as long as it goes: {WELCOME_MOST[k]} letters.</span>}
    </div>
  );

  return (
    <div className="grid items-start gap-x-12 gap-y-10 xl:grid-cols-[22rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
      <section>
        <h2 className="type-label mb-3 text-kre-dim">Which one people get</h2>
        <div role="radiogroup" aria-label="Which welcome people get" onKeyDown={onKey} className="grid grid-cols-3 gap-2.5">
          {LOOKS.map(([l, name]) => {
            const on = l === look;
            return (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={on}
                data-look={l}
                tabIndex={on ? 0 : -1}
                onClick={() => choose(l)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${on ? "border-kre-gold bg-kre-raise" : "border-kre-ink/15 hover:border-kre-ink/40"}`}
              >
                <Small look={l} />
                <span className="mt-2.5 block text-[15px] font-semibold">{name}</span>
                <span className="mt-0.5 flex items-center gap-2 text-xs text-kre-dim">
                  <span aria-hidden className={`size-2 rounded-full ${on ? "bg-rec" : "border border-kre-dim"}`} />
                  {on ? "In use" : "Use it"}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-kre-dim">{LOOKS.find(([l]) => l === look)![2]}</p>
      </section>

      <section aria-label="How it looks" className="min-w-0 xl:sticky xl:top-20 xl:col-start-2 xl:row-span-2 xl:row-start-1">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="type-label text-kre-dim">How it looks</h2>
          <button type="button" onClick={() => tryWelcome(words)} className={button}>
            Play it full size
          </button>
        </div>
        <div className="flex gap-4 max-sm:flex-col-reverse">
          <Shot name="On a computer" w={800} words={words} unfold={writing && look !== "note"} />
          <Shot name="On a phone" w={390} words={words} unfold={writing && look !== "note"} />
        </div>
        <p className="mt-3 text-sm text-kre-dim">It goes with light and dark: switch it at the top to see both.</p>
      </section>

      <section className="grid gap-6">
        <h2 className="type-label -mb-2 text-kre-dim">Its words</h2>
        {word("title", "The heading", { needed: true })}
        <div onFocus={() => setWriting(true)} onBlur={() => setWriting(false)}>
          {word("note", "The note", { lines: 7, className: "leading-relaxed [field-sizing:content] min-h-[11rem] resize-none" })}
          <p className="mt-2 text-sm text-kre-dim">
            Press Enter where you want a new line to begin. An empty line leaves a gap. By themselves, “kreativity” turns its c into a k, “Simple view” goes bold, and “click” says “tap” on phones.
          </p>
          {look === "short" && <p className="mt-2 text-sm text-kre-dim">In the short note the first two lines show, and the link opens the rest. To show only the first, leave an empty line after it.</p>}
        </div>
        {look === "short" && word("more", "The small link that opens the rest", { needed: true })}
        <fieldset className={look === "tiles" ? "grid min-w-0 gap-4" : "hidden"}>
          <legend className="type-label mb-3 text-kre-dim">Only on the tiles</legend>
          <div className="grid grid-cols-2 gap-3">
            {word("simple", "Left tile, its name", { needed: true })}
            {word("kreative", "Right tile, its name", { needed: true })}
            {word("simpleLine", "Left tile, the line under")}
            {word("kreativeLine", "Right tile, the line under")}
          </div>
          {word("read", "The link that opens the note", { needed: true })}
        </fieldset>
        <p className="text-sm text-kre-dim">Each one saves when you click away from it.</p>
        <div>
          <Sure ask="Put the first words back" sure="Yes, put them back" onSure={() => run(firstWelcome, () => (setTyping({}), setAgain((n) => n + 1)))} />
        </div>
      </section>
    </div>
  );
}

/* Each look in small: the logo's frame, and what is in it */
function Small({ look }: { look: WelcomeLook }) {
  const line = "h-[3px] rounded-full bg-kre-ink/35";
  return (
    <span aria-hidden className="relative grid h-[4.75rem] content-center gap-1 rounded-r-md bg-kre-ink/5 px-3">
      <span className="absolute left-0 top-0 size-3 border-l-2 border-t-2 border-eng-accent" />
      <span className="absolute bottom-0 left-0 size-3 border-b-2 border-l-2 border-eng-accent" />
      <span className="absolute right-0 top-0 size-3 rounded-tr-md border-r-2 border-t-2 border-kre-gold" />
      <span className="absolute bottom-0 right-0 size-3 rounded-br-md border-b-2 border-r-2 border-kre-gold" />
      <span className="mx-auto mb-1 h-1 w-1/2 rounded-full bg-kre-ink/70" />
      {look === "tiles" ? (
        <>
          <span className="flex gap-1">
            <span className="h-7 flex-1 border border-eng-accent" />
            <span className="h-7 flex-1 rounded-[4px] border border-kre-gold" />
          </span>
          <span className={`${line} mx-auto mt-0.5 w-2/5`} />
        </>
      ) : (
        <>
          {(look === "note" ? ["w-3/4", "", "", "w-3/5"] : ["mx-auto w-3/5", "mx-auto w-4/5", "mx-auto w-1/4 !h-0.5"]).map((w, i) => (
            <span key={i} className={`${line} ${w}`} />
          ))}
          <span className="mt-1 flex gap-1">
            <span className="h-2.5 w-1/3 border border-eng-accent" />
            <span className="h-2.5 flex-1 rounded-[3px] border border-kre-gold" />
          </span>
        </>
      )}
    </span>
  );
}

/* The welcome itself at a screen's own size, made small. Kay is drawn once, and again when his place changes */
const TALL = 844;
function Shot({ name, w, words, unfold }: { name: string; w: number; words: Greeting; unfold: boolean }) {
  const frame = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const box = frame.current!;
    const fit = new ResizeObserver(() => setScale(box.clientWidth / w));
    fit.observe(box);
    return () => fit.disconnect();
  }, [w]);

  useEffect(() => {
    const place = slot.current!;
    const full = screen.current!;
    const kay: Portrait = runPortrait({
      canvas: canvas.current!,
      src: SMALL_SET,
      layout: () => {
        const r = place.getBoundingClientRect();
        const f = full.getBoundingClientRect();
        const by = f.width / w || 1;
        return fitLayout(...standing((r.left - f.left) / by, (r.top - f.top) / by, r.width / by, r.height / by));
      },
      box: frame.current!,
      touch: place,
      seam: (W) => W / 2,
      still: true,
    });
    const again = new ResizeObserver(() => kay.setActive(true));
    again.observe(place);
    return () => {
      again.disconnect();
      kay.destroy();
    };
  }, [w]);

  return (
    <figure className="min-w-0" style={{ flex: `${w} 1 0` }}>
      <div ref={frame} className="relative overflow-hidden rounded-lg border border-kre-ink/15" style={{ aspectRatio: `${w}/${TALL}` }}>
        <div ref={screen} data-still className="welcome-shot absolute left-0 top-0 origin-top-left bg-eng-bg text-cream [container-type:size]" style={{ width: w, height: TALL, scale: scale || undefined, visibility: scale ? undefined : "hidden" } as CSSProperties}>
          <WelcomeScene words={words} pick={(_, e) => e.preventDefault()} canvas={canvas} slot={slot} unfold={unfold} />
        </div>
      </div>
      <figcaption className="mt-2 text-sm text-kre-dim">{name}</figcaption>
    </figure>
  );
}
