import Image from "next/image";
import type { Shot, Work } from "@/lib/content";
import { at, widthsFor } from "@/lib/studio/types";

/*
 * The pictures the story and the work pages share: a shot (or its stand-in), the play mark on
 * moving work, and a pill's little square, which shows its set's first picture once there is one.
 */

// PLACEHOLDER tones until real pictures arrive
const TONES = [
  ["#5a2414", "#e0904f"],
  ["#2a1610", "#c46a3c"],
  ["#3a2a18", "#f2b562"],
  ["#1d1a16", "#9a7a5c"],
  ["#43160f", "#ff5e3e"],
  ["#1a2024", "#6d8a96"],
];

export const aspect = (s: Shot) => {
  const [w, h] = s.ratio.split("/").map(Number);
  return w / h;
};

// a set's cover: the one Kay chose, or its first shot with a picture (a photo, or a video's poster)
export const coverOf = (work: Work, set: string) => {
  const chosen = work.sets.find((s) => s.id === set)?.cover;
  return work.shots.find((s) => s.id === chosen && s.src) ?? work.shots.find((s) => s.set === set && s.src);
};

// a pill's square until its set has a picture, in its place's light
export const pillTone = (light: string[], j: number) => `linear-gradient(135deg, ${light[j % 3]}, ${["#c46a3c", "#8a2c4e", "#d9a05b"][j % 3]} 60%, #2a1610)`;

// a picture from the store, at the width the screen asks for: its sizes are already made, so it
// comes straight from there rather than through Next's image service
// `under`: the small one, already here from the sheet, shows through until the big one has come.
// `eager`: wanted now, though it may not be in view yet (the frames either side of an open one)
type StoredProps = { src: string; w?: number; alt: string; sizes: string; colour?: string; under?: boolean; eager?: boolean };
// a film's still can be asked for at any width, so there is one more between the first two: it is half the weight on a phone
const widthsOf = (src: string, w: number) => (src.includes("image.mux.com") ? [...new Set([...widthsFor(w), 320])].sort((a, b) => a - b) : widthsFor(w));

function Stored({ src, w = 2400, alt, sizes, colour, under, eager }: StoredProps) {
  const widths = widthsOf(src, w);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- as above
    <img
      src={at(src, widths[Math.min(2, widths.length - 1)])}
      srcSet={widths.map((x) => `${at(src, x)} ${Math.min(x, w)}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="absolute inset-0 size-full object-cover"
      style={{ background: under ? `${colour ?? ""} url("${at(src, widths[Math.min(1, widths.length - 1)])}") center / cover` : colour }}
    />
  );
}

export function Picture({ shot, sizes, under, eager }: { shot: Shot; sizes: string; under?: boolean; eager?: boolean }) {
  if (shot.src?.includes("{w}")) return <Stored src={shot.src} w={shot.w} alt={shot.alt ?? shot.title} sizes={sizes} colour={shot.colour} under={under} eager={eager} />;
  if (shot.src) return <Image src={shot.src} alt={shot.title} fill sizes={sizes} className="object-cover" />;
  const [dark, light] = TONES[shot.tone];
  return <span className="grain block size-full after:[animation:none]" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${light}, ${dark} 70%)` }} />;
}

export const Play = ({ className = "right-3.5 top-3.5 size-5" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className={`absolute fill-kre-ink/90 [filter:drop-shadow(0_0_1.5px_rgb(0_0_0/0.75))_drop-shadow(0_1px_6px_rgb(0_0_0/0.6))] ${className}`}>
    <path d="M4 2.5v11l9-5.5z" />
  </svg>
);

// the logo's frame, locked on what is chosen: square cyan corners on the left, round gold ones on the right
export const Framed = ({ className = "-inset-[5px]" }: { className?: string }) => (
  <span aria-hidden className={`pointer-events-none absolute z-10 ${className}`}>
    <span className="absolute left-0 top-0 size-3 border-l-2 border-t-2 border-eng-accent/85" />
    <span className="absolute bottom-0 left-0 size-3 border-b-2 border-l-2 border-eng-accent/85" />
    <span className="absolute right-0 top-0 size-3 rounded-tr-md border-r-2 border-t-2 border-kre-gold" />
    <span className="absolute bottom-0 right-0 size-3 rounded-br-md border-b-2 border-r-2 border-kre-gold" />
  </span>
);

export function Thumb({ cover, tone, className }: { cover?: Shot; tone: string; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-md ${className}`} style={{ background: tone }}>
      {cover?.src && <Picture shot={{ ...cover, title: "", alt: "" }} sizes="48px" />}
    </span>
  );
}
