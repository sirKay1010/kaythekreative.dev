import { useId } from "react";

/*
 * The booking button's lens, on the hero's "Book a shoot" and the call sheet's "Book the shoot", which are
 * one button (Kay, 27 December 2026). Its aperture stops down under the pointer, and shuts while the call
 * sheet is sending (`data-shut` on the button; .iris in wip.css).
 */
export const SHUTTER = "shutter flex w-fit items-center whitespace-nowrap gap-2.5 rounded-full bg-[#1d110b] py-1.5 pl-1.5 pr-5 text-sm font-semibold text-[#f1e6d6] transition-colors hover:bg-[#2c1a11]";

// the aperture: a six-sided opening, and each side's edge running on out to the rim
const R = 6.4;
const at = (k: number) => [R * Math.cos((k * Math.PI) / 3), R * Math.sin((k * Math.PI) / 3)];
const HEX = Array.from({ length: 6 }, (_, k) =>
  at(k)
    .map((v) => v.toFixed(2))
    .join(","),
).join(" ");
const EDGES = Array.from({ length: 6 }, (_, k) => {
  const [x0, y0] = at(k);
  const [x1, y1] = at(k + 1);
  const l = Math.hypot(x1 - x0, y1 - y0);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}l${(((x1 - x0) / l) * 400).toFixed(1)} ${(((y1 - y0) / l) * 400).toFixed(1)}`;
}).join("");

export default function Lens() {
  const barrel = useId(); // there are two on the page
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden className="size-8 shrink-0">
      <clipPath id={barrel}>
        <circle r="10" />
      </clipPath>
      <g clipPath={`url(#${barrel})`}>
        <circle r="10" fill="#4a2c1c" />
        <g className="iris">
          <polygon points={HEX} fill="#ffcf8f" />
          <path d={EDGES} stroke="#140a06" strokeWidth="0.7" />
        </g>
      </g>
      <circle r="10.6" fill="none" stroke="#f2b562" strokeWidth="1.2" />
    </svg>
  );
}
