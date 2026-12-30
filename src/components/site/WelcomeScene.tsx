"use client";

import { useState, type CSSProperties, type MouseEvent, type ReactNode, type Ref } from "react";
import { viewNames, welcomeSaid } from "@/lib/content";
import { noteLines, shortNote, type Greeting } from "@/lib/studio/types";
import type { View } from "@/lib/view";
import Logo from "./Logo";
import { ViewIcon } from "./ViewTab";

/*
 * What the welcome looks like: the two grounds, Kay standing on the seam, and the note in front of him. The
 * welcome itself (Welcome.tsx) and the studio's previews of it both draw this, so what Kay sees in the studio
 * is what a first visit gets. It sizes itself to the box it is in (which sets container-type: size), not the
 * window, so a preview of a phone is laid out as a phone.
 *
 * It has three looks (Kay, 30 December 2026), picked in the studio, as its words are:
 *   note    his words written out, and a button for each view under them
 *   tiles   a tile for each view straight under the heading, to be read at a glance, and his words folded
 *           away behind a link
 * The buttons and the tiles are empty, each outlined in its own colour and cut as its side of the frame is:
 * square and cyan, round and gold (Kay's call).
 *   short   the first line or two of his words, a small link under them that opens the rest, and the buttons
 * In all of them, a line of the note begins where he pressed Enter. On a computer the first look widens so that each
 * of his lines stays on one row, as long as they are short enough to; longer ones wrap in the narrow box.
 */

const EACH_ON_A_ROW = 88; // letters in the longest line, at the most, for the box to widen to it

// Kay's place, from the room left over the note: a little low, his shoulders going down behind it. With hardly
// any room (a long note, a phone on its side) he goes up and out of the picture, not down to a speck
const ROOM = [110, 50]; // px: where he starts to leave, and where he is gone
export const standing = (x: number, y: number, w: number, h: number) => {
  const gone = Math.min(1, Math.max(0, (ROOM[0] - h) / (ROOM[0] - ROOM[1])));
  return [x, y + h * 0.05 - gone * (y + h * 1.1 + 20), w, h] as const;
};

type Props = {
  words: Greeting;
  pick: (view: View, e: MouseEvent) => void;
  canvas: Ref<HTMLCanvasElement>;
  slot: Ref<HTMLDivElement>; // where Kay stands
  note?: Ref<HTMLDivElement>;
  titleId?: string;
  unfold?: boolean; // the studio, while the note is being written
  onFold?: () => void;
};

export default function WelcomeScene({ words, pick, canvas, slot, note, titleId, unfold = false, onFold }: Props) {
  const lines = noteLines(words.note);
  const tiles = words.look === "tiles";
  const [first, rest] = shortNote(lines);
  const wide = words.look === "note" && lines.length > 1 && Math.max(...lines.map((l) => l.words.length)) <= EACH_ON_A_ROW;
  // the heading, the lines and the buttons come in one after another, over the same third of a second however many there are
  const steps = tiles ? 2 : words.look === "short" ? first.length + 2 : lines.length + 1;
  const turn = (i: number) => ({ "--at": `${(1.1 + (0.3 * i) / steps).toFixed(3)}s` }) as CSSProperties;
  const to = (view: View) => ({ href: `/view?to=${view}`, rel: "nofollow", onClick: (e: MouseEvent) => pick(view, e), "data-pick": view === "simple" ? "left" : "right" });

  const corner = "welcome-corner absolute";
  return (
    <>
      <div aria-hidden className="welcome-ground absolute inset-0">
        <div className="blueprint absolute inset-y-0 left-0 w-1/2" />
        <div className="kreative grain absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-kre-bg" style={{ position: "absolute" }}>
          <span className="leak" style={{ left: "10%", top: "8%", width: "36cqw", height: "36cqw", background: "var(--warm)", ["--dur" as string]: "17s", opacity: 0.32 }} />
          <span className="leak" style={{ left: "44%", top: "50%", width: "28cqw", height: "28cqw", background: "var(--color-kre-gold)", ["--dur" as string]: "21s", ["--dx" as string]: "-10vw", opacity: 0.26 }} />
        </div>
        <span className="absolute inset-y-0 left-1/2 w-px bg-cream/15" />
      </div>
      <canvas ref={canvas} aria-hidden className="welcome-kay pointer-events-none absolute inset-0 size-full" />

      {/* on a screen too short for all of it (a long note, a phone on its side), Kay gives way first, and then it scrolls */}
      <div className="welcome-words absolute inset-0 flex flex-col items-center overflow-y-auto px-4 pb-[max(1.25rem,4cqh)] pt-14 [justify-content:safe_center]">
        <div ref={slot} role="img" aria-label={welcomeSaid.alt} className="max-h-[min(44cqh,23.5rem)] min-h-0 w-full max-w-md flex-1" />
        <div
          ref={note}
          tabIndex={-1}
          className={`welcome-note relative w-full max-w-[19.25rem] shrink-0 px-[18px] py-4 text-cream @3xl:px-6 @3xl:py-5 [@container_(max-height:700px)]:py-3.5 ${wide ? "@3xl:w-max @3xl:min-w-[26rem] @3xl:max-w-[38rem]" : words.look === "short" ? "@3xl:max-w-[29.5rem]" : "@3xl:max-w-[26rem]"}`}
          style={{ outline: "none" }}
        >
          <div aria-hidden className="welcome-plate">
            <span className={`${corner} left-0 top-0 border-l-2 border-t-2 border-eng-accent`} data-side="left" />
            <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2 border-eng-accent`} data-side="left" data-foot />
            <span className={`${corner} right-0 top-0 rounded-tr-lg border-r-2 border-t-2 border-kre-gold`} data-side="right" />
            <span className={`${corner} bottom-0 right-0 rounded-br-lg border-b-2 border-r-2 border-kre-gold`} data-side="right" data-foot />
            <span className="welcome-dot absolute right-2.5 top-2.5 size-[7px] rounded-full bg-rec" />
          </div>
          <Logo variant="logo" size={57} className="welcome-logo absolute" />
          <h2 id={titleId} style={turn(0)} className="welcome-line relative text-balance text-center text-[20px] font-semibold leading-tight tracking-[-0.01em] @3xl:text-[23px]">
            {words.title}
          </h2>

          {words.look === "note" && <Note lines={lines} turn={turn} />}
          {words.look === "short" && (
            <div className="text-balance text-center">
              <Note lines={first} turn={turn} />
              {rest.length > 0 && (
                <Folded link={[words.more, welcomeSaid.less]} unfold={unfold} onFold={onFold} style={turn(steps - 1)} fine>
                  <Note lines={rest} carriesOn spent={first.some((l) => KREATIVITY.test(l.words))} />
                </Folded>
              )}
            </div>
          )}
          {tiles ? (
            <>
              <div style={turn(1)} className="welcome-line relative mt-3.5 grid grid-cols-2 gap-2.5 @3xl:mt-4 @3xl:gap-3">
                <a {...to("simple")} className={`${TILE} border-eng-accent hover:bg-eng-accent/12`}>
                  <ViewIcon view="simple" className="size-[22px] text-eng-accent @3xl:size-6" />
                  <span className="min-w-0">
                    <b className={`block font-mono font-medium uppercase leading-6 tracking-[0.03em] [overflow-wrap:anywhere] @3xl:text-[14px] @3xl:tracking-[0.06em] ${long(words.simple) ? "text-[12px]" : "text-[13px]"}`}>{words.simple}</b>
                    <span className="block text-[12.5px] leading-snug text-cream/80">{words.simpleLine}</span>
                  </span>
                </a>
                <a {...to("kreative")} className={`${TILE} rounded-lg border-kre-gold hover:bg-kre-gold/12`}>
                  <ViewIcon view="kreative" className="size-[22px] text-kre-gold @3xl:size-6" />
                  <span className="min-w-0">
                    <b className={`block font-serif font-normal italic leading-6 [overflow-wrap:anywhere] ${long(words.kreative) ? "text-[16.5px] @3xl:text-[21px]" : "text-[21px] @3xl:text-[23px]"}`}>{words.kreative}</b>
                    <span className="block text-[12.5px] leading-snug text-cream/80">{words.kreativeLine}</span>
                  </span>
                </a>
              </div>
              {lines.length > 0 && (
                <Folded link={[words.read, welcomeSaid.fold]} unfold={unfold} onFold={onFold} style={turn(2)}>
                  <Note lines={lines} />
                </Folded>
              )}
            </>
          ) : (
            <div style={turn(steps)} className="welcome-line relative mx-auto mt-3.5 flex max-w-[23rem] items-stretch gap-2.5">
              <a {...to("simple")} className="grid place-items-center border-[1.5px] border-eng-accent px-3 py-2.5 text-center font-mono text-[9.5px] uppercase leading-tight tracking-[0.06em] transition-colors hover:bg-eng-accent/12 @3xl:px-4 @3xl:text-[10px] @3xl:tracking-[0.12em]">
                {viewNames.simple}
              </a>
              <a {...to("kreative")} className="flex-1 rounded-lg border-[1.5px] border-kre-gold px-3 py-3 text-center font-serif text-[15px] italic leading-none transition-colors hover:bg-kre-gold/12">
                The {viewNames.kreative.toLowerCase()}
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const long = (name: string) => name.length > 9; // "Kreative View": a little smaller, to stay on one row
const TILE = "grid border-[1.5px] transition-colors min-h-[6.5rem] content-between gap-4 px-3 pb-3 pt-3.5 text-left @3xl:min-h-[7.25rem] @3xl:px-4 @3xl:pb-3.5 @3xl:pt-4";

/* The note, or the rest of it, folded away behind a link: [to open it, to fold it]. It opens without the page's
   script too. `fine`: small, and once it is open the link goes to the foot of it, so the words read on */
type FoldedProps = { link: [string, string]; unfold: boolean; onFold?: () => void; style: CSSProperties; fine?: boolean; children: ReactNode };
function Folded({ link, unfold, onFold, style, fine, children }: FoldedProps) {
  const [open, setOpen] = useState(false);
  const shown = open || unfold;
  return (
    <details
      open={shown}
      onToggle={(e) => {
        if (!unfold) setOpen(e.currentTarget.open);
        onFold?.();
      }}
      style={style}
      className={`welcome-line welcome-fold fold relative ${fine ? "-mb-2 flex flex-col" : "-mb-2"}`}
    >
      <summary
        className={`mx-auto flex w-fit cursor-pointer list-none items-center px-3 underline decoration-cream/30 underline-offset-4 transition-colors hover:text-cream hover:decoration-cream/70 [&::-webkit-details-marker]:hidden ${
          fine ? "order-last gap-1 py-2 text-[11.5px] leading-4 text-cream/70" : "gap-1.5 pb-2 pt-3 text-[13px] leading-5 text-cream/85"
        }`}
      >
        {link[shown ? 1 : 0]}
        <svg viewBox="0 0 12 12" aria-hidden className={`shrink-0 fill-none stroke-current transition-transform duration-300 ${fine ? "size-2" : "size-2.5"} ${shown ? "rotate-180" : ""}`} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 4.2 6 8.2l4-4" />
        </svg>
      </summary>
      <div className={fine ? "" : "-mt-1 pb-2 text-balance"}>{children}</div>
    </details>
  );
}

/* Lines of the note. `carriesOn`: they follow others, so no gap of their own before them; `spent`: the k has turned in those */
type NoteProps = { lines: ReturnType<typeof noteLines>; turn?: (i: number) => CSSProperties; carriesOn?: boolean; spent?: boolean };
function Note({ lines, turn, carriesOn, spent }: NoteProps) {
  const turned = spent ? -1 : lines.findIndex((l) => KREATIVITY.test(l.words)); // only the first one turns over
  return lines.map((l, i) => (
    <p key={i} style={turn?.(i + 1)} className={`${turn ? "welcome-line relative" : ""} text-[14px] leading-[1.55] text-cream/85 @3xl:text-[14.5px] ${l.gap || (i === 0 && !carriesOn) ? "mt-2" : ""}`}>
      <Said words={l.words} turns={i === turned} />
    </p>
  ));
}

const KREATIVITY = /\bkreativity\b/i;
const SPECIAL = new RegExp(`(\\bkreativity\\b|\\bclick\\b|${viewNames.simple})`, "gi");

/* A line of the note, with what it does by itself: its c turns over into a k, once, as the words get to it; "click" is "tap" on a phone; the simple view's name stands out */
function Said({ words, turns }: { words: string; turns: boolean }) {
  const bits = words.split(SPECIAL);
  const k = turns ? bits.findIndex((b) => KREATIVITY.test(b)) : -1;
  return bits.map((b, i) => {
    if (i === k)
      return (
        <span key={i} className="whitespace-nowrap font-semibold text-cream">
          <span className="turn-k-letter">
            <span aria-hidden className="turn-k-c">
              {b[0] === "K" ? "C" : "c"}
            </span>
            <span className="turn-k-k text-kre-gold">{b[0]}</span>
          </span>
          {b.slice(1)}
        </span>
      );
    if (/^click$/i.test(b))
      return (
        <span key={i}>
          <span className="hidden @3xl:inline">{b}</span>
          <span className="@3xl:hidden">{b[0] === "C" ? "Tap" : "tap"}</span>
        </span>
      );
    if (b.toLowerCase() === viewNames.simple.toLowerCase())
      return (
        <b key={i} className="whitespace-nowrap font-semibold text-cream">
          {b}
        </b>
      );
    return b;
  });
}
