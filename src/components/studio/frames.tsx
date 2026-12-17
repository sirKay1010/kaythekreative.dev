import { photoSrc, type Photo, type Shoot } from "@/lib/studio/types";

/* The bits of film the studio is made of */

// three loops, so no two picks are circled alike (drawn in a 120 x 80 box)
const LOOPS = [
  "M24 12C46 1 86 2 104 17c17 15 11 45-14 55-28 10-68 7-82-11C-5 43 2 21 27 10c13-6 29-7 43-4",
  "M96 9c16 9 24 31 14 48-12 19-50 23-77 18C8 70-2 49 6 30 14 11 44 2 70 3c16 1 30 6 38 15",
  "M14 28C22 8 60 0 88 7c25 7 33 30 23 49-10 19-47 25-75 20C10 71 0 54 8 33c3-8 10-15 19-20",
];

export const Circled = ({ n }: { n: number }) => (
  <svg aria-hidden viewBox="0 0 120 80" preserveAspectRatio="none" className="pointer-events-none absolute inset-[-4%] size-[108%] overflow-visible">
    <path d={LOOPS[n % LOOPS.length]} fill="none" stroke="var(--color-rec)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

export function Pic({ photo, width = 480, className = "", lazy = true, ground = photo.tone }: { photo: Pick<Photo, "key" | "tone">; width?: number; className?: string; lazy?: boolean; ground?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- its sizes are already made, in the store
    <img src={photoSrc(photo.key).replace("{w}", String(width))} alt="" loading={lazy ? "lazy" : undefined} decoding="async" draggable={false} className={`size-full object-cover ${className}`} style={{ backgroundColor: ground }} />
  );
}

export const counts = (s: Pick<Shoot, "photos" | "videos">) => {
  const of = (n: number, one: string) => (n ? [`${n} ${n === 1 ? one : `${one}s`}`] : []);
  const p = s.photos.filter((x) => !x.binned).length;
  const v = s.videos.filter((x) => !x.binned).length;
  return [...of(p, "photo"), ...of(v, "video")].join(", ") || "nothing in it yet";
};

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
