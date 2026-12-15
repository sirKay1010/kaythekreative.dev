"use client";

import { useEffect, useRef, type RefObject } from "react";
import { fitLayout, runPortrait, SMALL_SET, type Portrait } from "./portrait";

/*
 * Kay, small, in the engineer hero: his figure in cyan pixels (the engine is portrait.ts). It
 * assembles from a scatter when the page opens, and as it starts to form it tells the name
 * line to start typing ("kay:forming", TypedLine). Then it looks toward the cursor. AboutKay
 * wraps it as the button that opens the about card, and uses `handleRef` to take the figure
 * away when the particles fly out to the card, and to put it back when they return.
 */

export type PortraitHandle = { portrait: Portrait | null; canvas: HTMLCanvasElement | null };

export default function ParticlePortrait({ handleRef }: { handleRef?: RefObject<PortraitHandle> }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const portrait = runPortrait({
      canvas,
      src: SMALL_SET,
      layout: (W, H) => fitLayout(0, 0, W, H),
      box,
      touch: canvas,
      intro: true,
      onForming: () => window.dispatchEvent(new Event("kay:forming")),
    });
    if (handleRef) handleRef.current = { portrait, canvas };
    return () => {
      portrait.destroy();
      if (handleRef) handleRef.current = { portrait: null, canvas: null };
    };
  }, [handleRef]);

  return (
    <div ref={boxRef} className="relative isolate aspect-[5/6]">
      {/* a soft dark clearing, so the figure reads off the grid */}
      <span
        aria-hidden
        className="absolute inset-[4%] -z-10 bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-eng-bg)_96%,transparent),color-mix(in_srgb,var(--color-eng-bg)_70%,transparent)_60%,transparent)]"
      />
      <span aria-hidden className="brackets pointer-events-none absolute inset-0 text-eng-accent/50 transition-colors [--b:12px] group-hover:text-eng-accent" />
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full touch-pan-y select-none" />
    </div>
  );
}
