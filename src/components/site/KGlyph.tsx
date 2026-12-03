import { kPath } from "@/components/hinge/kGeometry";

const D = kPath(7, 2, 20, 3.4, 43, 52);

export default function KGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d={D} fill="currentColor" />
    </svg>
  );
}
