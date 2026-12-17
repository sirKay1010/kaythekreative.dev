"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { Box, Photo } from "@/lib/studio/types";

/*
 * Drawing what to blur, on the photo as it was taken: drag a box over a number plate or a face.
 * What is under a box looks blurred at once. The real blurring happens when it is saved.
 */
type Props = { photo: Photo; boxes: Box[]; onBoxes: (boxes: Box[]) => void };

const between = (from: { x: number; y: number }, to: { x: number; y: number }): Box => ({ x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(from.x - to.x), h: Math.abs(from.y - to.y) });
const pc = (n: number) => `${n * 100}%`;

export default function BlurBoxes({ photo, boxes, onBoxes }: Props) {
  const from = useRef<{ x: number; y: number } | null>(null);
  const [now, setNow] = useState<Box | null>(null);
  const [ready, setReady] = useState(false);
  const spot = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const part = (n: number) => Math.min(1, Math.max(0, n));
    return { x: part((e.clientX - r.left) / r.width), y: part((e.clientY - r.top) / r.height) };
  };
  const done = () => {
    if (now && now.w > 0.005 && now.h > 0.005) onBoxes([...boxes, now]);
    from.current = null;
    setNow(null);
  };
  return (
    <div className="absolute inset-0 grid place-items-center [container-type:size]">
      <div
        className="relative cursor-crosshair touch-none select-none"
        style={{ width: `min(100cqw, calc(100cqh * ${photo.w / photo.h}))`, aspectRatio: `${photo.w}/${photo.h}`, backgroundColor: photo.tone }}
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = spot(e);
        }}
        onPointerMove={(e) => from.current && setNow(between(from.current, spot(e)))}
        onPointerUp={done}
        onPointerCancel={() => {
          from.current = null;
          setNow(null);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- straight from the private store, for Kay only */}
        <img src={`/studio/photo?id=${photo.id}`} alt="" draggable={false} onLoad={() => setReady(true)} className={`size-full transition-opacity ${ready ? "" : "opacity-0"}`} />
        {!ready && <span className="wip-rec absolute inset-0 m-auto size-3 rounded-full bg-rec" />}
        {[...boxes, ...(now ? [now] : [])].map((b, i) => (
          <span key={i} className="absolute border border-dashed border-[#f2b562] backdrop-blur-md" style={{ left: pc(b.x), top: pc(b.y), width: pc(b.w), height: pc(b.h) }}>
            {i < boxes.length && (
              <button
                type="button"
                aria-label={`Take box ${i + 1} off`}
                onClick={() => onBoxes(boxes.filter((_, k) => k !== i))}
                className={`absolute right-0 grid size-6 place-items-center ${b.y > 0.08 ? "bottom-full" : "top-full"} bg-[#0b0604]/80 text-sm leading-none text-[#f3ede4] hover:bg-[#f2b562] hover:text-graphite pointer-coarse:size-9`}
              >
                ×
              </button>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
