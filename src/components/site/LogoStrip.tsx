import type { CSSProperties } from "react";
import { logoSize } from "@/lib/studio/types";
import type { SiteBrand } from "@/lib/work";

/*
 * The logos of who Kay has worked with, just under each side's hero: one line of heading, then a
 * strip that slides slowly sideways in one tone (cream on dark, ink on paper) and stops under the
 * pointer. The set is repeated so the strip is never short of a wide screen, and the second half
 * is the first again, so it loops without a seam. With reduced motion it stands still, centred.
 * The logos are the studio's (/studio/brands).
 */

const PER = 2.8; // seconds each logo takes to pass its own place

export default function LogoStrip({ brands, title, side }: { brands: SiteBrand[]; title: string; side: "engineer" | "kreative" }) {
  const n = brands.length;
  if (!n) return null;
  const sets = Math.max(1, Math.ceil(12 / n)); // in each half, so a half is wider than the screen
  const half = Array.from({ length: sets }, () => brands).flat();
  const eng = side === "engineer";
  return (
    <section aria-labelledby={`${side}-brands`} className={`logo-strip relative py-9 md:py-11 ${eng ? "border-y border-eng-accent/20 bg-eng-bg" : "border-y border-kre-ink/10"}`}>
      <h2 id={`${side}-brands`} className={`px-5 text-center type-label ${eng ? "text-eng-dim" : "text-kre-dim"}`}>
        {title}
      </h2>
      <div className="logo-strip-window mt-7 overflow-hidden md:mt-8" style={{ "--strip": `${sets * n * PER}s` } as CSSProperties}>
        <ul className="logo-strip-track flex items-center">
          {[...half, ...half].map((b, i) => {
            const size = logoSize(b.w, b.h, 1.2); // big enough that a logo's small lettering reads (Kay, 22 December 2026)
            const copy = i >= n; // the first set is the list; the rest repeat it for the eye only
            return (
              <li key={i} aria-hidden={copy || undefined} className="logo-strip-item shrink-0 px-8 md:px-11">
                {/* eslint-disable-next-line @next/next/no-img-element -- made at its size already, in the store */}
                <img src={b.tone} alt={copy ? "" : b.name} width={b.w} height={b.h} loading="lazy" decoding="async" className="logo-tone h-auto max-w-none" style={{ width: size.width }} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
