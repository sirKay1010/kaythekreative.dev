import type { CSSProperties, Ref } from "react";
import { at, widthsFor } from "@/lib/studio/types";

/*
 * Kay in the viewfinder, of two kinds. One cut out of its background stands in front of the low sun.
 * A whole photo fills the frame: his face goes to the same place whatever the photo's shape
 * (.hero-scene in wip.css works out the rest), and where the photo runs out, its own edges are drawn
 * out to the sides of the frame. The studio shows the same thing while he chooses.
 */
export type HeroPhoto = {
  src: string; // in /public, or in the store, with {w} where its width goes
  w: number;
  h: number;
  alt: string;
  cut: boolean; // cut out of its background
  face: [x: number, y: number, w: number]; // in parts of the picture: its middle, and its width
  sax?: [x: number, y: number, w: number]; // something else worth a look, if there is one
  close: number; // how near: for a whole photo, its height over the frame's
  tone?: string;
};

type Props = { photo: HeroPhoto; figure?: Ref<HTMLImageElement>; haze?: Ref<HTMLSpanElement>; first?: boolean };

export const sources = (p: HeroPhoto) => {
  if (!p.src.includes("{w}")) return { src: p.src };
  const widths = widthsFor(p.w).filter((x) => x > 160);
  return { src: at(p.src, widths[Math.min(1, widths.length - 1)]), srcSet: widths.map((x) => `${at(p.src, x)} ${Math.min(x, p.w)}w`).join(", ") };
};
const IMG = "absolute inset-0 size-full select-none transition-[filter] duration-300";
const FIGURE_SIZES = "(min-width: 768px) 420px, 320px";
// It fills the frame's height, and what is past its sides is never seen. A phone asks for a little less than its very sharp
// screen could show (0.6 of it): the difference can't be seen there, and it is half the data or better
const sceneSizes = (p: HeroPhoto) => {
  const wide = Math.ceil((p.w / p.h) * p.close * 100);
  return `(max-width: 767px) ${Math.ceil(wide * 0.6)}vh, ${wide}vh`;
};

// fetched and made ready ahead, so it can come in the moment its turn comes
export const preload = (p: HeroPhoto) => {
  const img = new Image();
  const s = sources(p);
  img.sizes = p.cut ? FIGURE_SIZES : sceneSizes(p);
  if (s.srcSet) img.srcset = s.srcSet;
  img.src = s.src;
  if (!p.cut && p.src.includes("{w}")) new Image().src = at(p.src, 160);
  return img.decode();
};

// whole: goes in the frame, behind everything
export function Scene({ photo: p, figure, haze, first }: Props) {
  const [x, y, w] = p.face;
  const r = p.w / p.h;
  const vars = { "--r": r, "--z": p.close, "--fx": x, "--fy": y, "--fade": p.close < 1 ? "12%" : "0%" } as CSSProperties;
  const small = p.src.includes("{w}") ? at(p.src, 160) : p.src; // plenty, this far out of focus
  return (
    <div className="hero-scene absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={vars}>
        {["hero-left", "hero-right"].map((side) => (
          <div key={side} aria-hidden className={`hero-side absolute overflow-hidden ${side}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
            <img src={small} alt="" draggable={false} className="absolute h-full max-w-none" />
          </div>
        ))}
        <div className="hero-photo absolute" style={{ background: p.tone }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- its sizes are already made, in the store */}
          <img ref={figure} {...sources(p)} sizes={sceneSizes(p)} alt={p.alt} draggable={false} fetchPriority={first ? "high" : undefined} className={`${IMG} object-cover`} />
          {/* Kay, out of focus, for when the camera looks past him */}
          <span ref={haze} aria-hidden className="hero-haze absolute" style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 480}%` }} />
        </div>
        <div className="hero-shade absolute inset-0" />
      </div>
    </div>
  );
}

// cut out: takes whatever height is between the title and the words, and fades out behind them
export function Figure({ photo: p, figure, first }: Props) {
  return (
    <>
      <div aria-hidden className="focus-sun absolute left-1/2 -translate-x-1/2" />
      <div className="focus-kay absolute left-1/2 -translate-x-1/2" style={{ aspectRatio: `${p.w}/${p.h}`, height: `${144 * p.close}%` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small already, or its sizes are made, in the store */}
        <img ref={figure} {...sources(p)} sizes={FIGURE_SIZES} alt={p.alt} draggable={false} fetchPriority={first ? "high" : undefined} className={IMG} />
      </div>
    </>
  );
}
