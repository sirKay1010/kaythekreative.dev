"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ScrambleText";
import { socials, type Side, type Social } from "@/lib/content";
import { runTable, SIDE, type TablePalette } from "./socialTable";
import { onBeat } from "./site/footerBeat";

/*
 * "Find me elsewhere": the socials as particle sculptures on a turntable, all on display at
 * once (socialTable.ts draws them). The one in focus stands in the middle, big; its neighbours
 * wait either side, smaller and further back. Next (an arrow, a click on a neighbour, or the
 * arrow keys) turns the table a stop and brings a neighbour forward. The name in focus sits in
 * the corner-bracket frame and scrambles to the next (after igloo.inc's footer), with each
 * neighbour's name under it. The table turns on its own, on the footer's beat (footerBeat.ts), until it is pointed
 * at, and holds still with reduced motion.
 */

const PALETTE: Record<Side, TablePalette> = {
  engineer: {
    near: "#eaf7ff", mid: "#9fdcff", far: "#4b7a93", ring: "rgba(111,211,255,0.35)", mono: true,
    light: { near: "#004a6b", mid: "#0071a3", far: "#8fb5cb", ring: "rgba(0,113,163,0.35)" },
  },
  kreative: {
    near: "#fff1df", mid: "#f2b562", far: "#8a4a2c", ring: "rgba(255,94,62,0.35)", mono: false,
    light: { near: "#95681b", mid: "#c98c25", far: "#debc84", ring: "rgba(201,140,37,0.4)" },
  },
};

const SIDE_PCT = `${Math.round((0.5 - SIDE) * 100)}%`; // where the neighbours stand, for their labels

const real = (side: Side): Social[] => socials[side].filter((s) => !s.placeholder);
const ITEMS: Record<Side, Social[]> = { engineer: real("engineer"), kreative: real("kreative") };

export default function SocialMorph({ side }: { side: Side }) {
  const items = ITEMS[side];
  const pal = PALETTE[side];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // where the table has turned to, counted on without wrapping, so it always turns the short way
  const [pos, setPos] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const engine = useRef<{ turnTo: (p: number) => void } | null>(null);
  const n = items.length;
  const index = ((pos % n) + n) % n;

  const go = useCallback((dir: number) => setPos((p) => p + dir), []);

  // the turntable itself (socialTable.ts)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const table = runTable({ canvas, shapes: items.map((it) => it.shape), pal, onSide: go, onVisible: setVisible });
    engine.current = table;
    return () => {
      table.destroy();
      engine.current = null;
    };
  }, [items, pal, go]);

  useEffect(() => {
    engine.current?.turnTo(pos);
  }, [pos]);

  useEffect(() => {
    if (paused || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // left alone, it turns a place as the frame-lands loop below moves, with the main line (footerBeat.ts)
    return onBeat((_, move) => move && go(1));
  }, [paused, visible, go]);

  const prev = items[(index - 1 + n) % n];
  const next = items[(index + 1) % n];
  const curItem = items[index];
  const external = curItem.href.startsWith("http");
  const labelFont = pal.mono ? "font-mono text-sm uppercase tracking-[0.2em]" : "font-serif text-xl italic";
  const sideFont = pal.mono ? "type-label" : "font-serif text-base italic";

  return (
    <div
      className="relative mx-auto w-full max-w-3xl"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <canvas ref={canvasRef} className="block h-[300px] w-full md:h-[400px]" aria-hidden />

      {/* the name in focus in its frame, and each neighbour's name under it */}
      <div className="relative -mt-16 flex min-h-12 items-center justify-center md:-mt-20">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label={`Previous: ${prev.label}`}
          style={{ left: SIDE_PCT }}
          className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap px-2 py-3 opacity-60 transition hover:opacity-100"
        >
          <span aria-hidden>←</span>
          <span aria-hidden className={`hidden sm:inline ${sideFont}`}>
            {prev.label}
          </span>
        </button>
        <a
          href={curItem.href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className={`brackets min-w-44 px-6 py-3 text-center ${labelFont}`}
          // read out as someone turns it, not each time it turns by itself
          aria-live={paused ? "polite" : "off"}
        >
          <ScrambleText text={curItem.label} charset={pal.mono ? "mixed" : "letters"} duration={520} />
        </a>
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={`Next: ${next.label}`}
          style={{ right: SIDE_PCT }}
          className="absolute top-1/2 flex -translate-y-1/2 translate-x-1/2 items-center gap-2 whitespace-nowrap px-2 py-3 opacity-60 transition hover:opacity-100"
        >
          <span aria-hidden className={`hidden sm:inline ${sideFont}`}>
            {next.label}
          </span>
          <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}
