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
// `under`: the small one, already here from the wall, shows through until the big one has come
function Stored({ src, w = 2400, alt, sizes, colour, under }: { src: string; w?: number; alt: string; sizes: string; colour?: string; under?: boolean }) {
  const widths = widthsFor(w);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- as above
    <img
      src={at(src, widths[Math.min(2, widths.length - 1)])}
      srcSet={widths.map((x) => `${at(src, x)} ${Math.min(x, w)}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      loading="lazy"
      decoding="async"
      className="absolute inset-0 size-full object-cover"
      style={{ background: under ? `${colour ?? ""} url("${at(src, widths[Math.min(1, widths.length - 1)])}") center / cover` : colour }}
    />
  );
}

export function Picture({ shot, sizes, under }: { shot: Shot; sizes: string; under?: boolean }) {
  if (shot.src?.includes("{w}")) return <Stored src={shot.src} w={shot.w} alt={shot.alt ?? shot.title} sizes={sizes} colour={shot.colour} under={under} />;
  if (shot.src) return <Image src={shot.src} alt={shot.title} fill sizes={sizes} className="object-cover" />;
  const [dark, light] = TONES[shot.tone];
  return <span className="grain block size-full after:[animation:none]" style={{ background: `radial-gradient(120% 90% at 30% 20%, ${light}, ${dark} 70%)` }} />;
}

export const Play = ({ className = "right-3.5 top-3.5 size-5" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className={`absolute fill-kre-ink/90 [filter:drop-shadow(0_0_1.5px_rgb(0_0_0/0.75))_drop-shadow(0_1px_6px_rgb(0_0_0/0.6))] ${className}`}>
    <path d="M4 2.5v11l9-5.5z" />
  </svg>
);

export function Thumb({ cover, tone, className }: { cover?: Shot; tone: string; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-md ${className}`} style={{ background: tone }}>
      {cover?.src && <Picture shot={{ ...cover, title: "", alt: "" }} sizes="48px" />}
    </span>
  );
}
