"use client";

import { useEffect, useRef } from "react";
import { kreativeOffers, shootDay } from "@/lib/content";

/*
 * What Kay is booked for, each on its own clapperboard. The sticks rest open; pointing at a
 * board claps them shut, and on the way down the page each board claps once as it comes up (so
 * phones get it too). The last board is both sides of Kay: half of it is a blueprint, and so
 * are half its sticks. Styles: .slate in globals.css.
 */

export default function Slates() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: number[] = [];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const s = e.target as HTMLElement;
          io.unobserve(s);
          const wait = 250 + (Number(s.dataset.i) % 2) * 220;
          timers.push(window.setTimeout(() => (s.dataset.clap = ""), wait));
          timers.push(window.setTimeout(() => delete s.dataset.clap, wait + 1100));
        }
      },
      { threshold: 0.7 },
    );
    el.querySelectorAll(".slate").forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <section ref={root} id="book" className="mx-auto max-w-7xl scroll-mt-14 px-4 py-20 md:px-8 md:py-28">
      <h2 className="mb-24 font-serif text-[clamp(44px,7vw,104px)] italic leading-[0.88] tracking-[-0.02em] [font-variation-settings:'SOFT'_100] md:mb-32">
        What I&apos;m booked for
      </h2>
      <div className="grid gap-x-8 gap-y-20 md:grid-cols-2 md:gap-y-28">
        {kreativeOffers.map((o, i) => {
          const full = o.code === "K";
          const proof = o.proof.startsWith("PLACEHOLDER") ? null : o.proof;
          const cells: [string, string][] = [
            ["Scene", o.code],
            ["Take", "1"],
            ["Camera", "Kay"],
            full ? ["Code", "Kay"] : ["Director", "Kay"],
          ];
          return (
            <article key={o.code} data-i={i} className={`slate ${full ? "slate-both" : ""}`}>
              <div aria-hidden className="slate-sticks">
                <span className="slate-stick slate-top" />
                <span className="slate-stick slate-low" />
                <span className="slate-spark" />
              </div>
              <div className="slate-board">
                <div className="relative border-b border-kre-ink/20 px-5 pb-4 pt-4 md:px-7">
                  <p className="slate-label">Production</p>
                  <h3 className="mt-1 text-[clamp(22px,2.2vw,30px)] font-semibold leading-tight tracking-[-0.01em]">{o.title}</h3>
                </div>
                <dl className="relative grid grid-cols-4 divide-x divide-kre-ink/20 border-b border-kre-ink/20">
                  {cells.map(([k, v]) => (
                    <div key={k} className="px-3 pb-3 pt-2.5 first:pl-5 md:first:pl-7">
                      <dt className="slate-label">{k}</dt>
                      <dd className="mt-0.5 font-serif text-[clamp(24px,2.6vw,36px)] italic leading-none [font-variation-settings:'SOFT'_100]">{v}</dd>
                    </div>
                  ))}
                </dl>
                {full ? (
                  // each half of the offer on its own side of the seam
                  <div className="relative grid grid-cols-2 pb-6 pt-4 text-[15px] leading-relaxed md:text-base">
                    <p className="pl-5 pr-4 font-serif text-[1.3em] italic leading-tight md:pl-7">{shootDay.both.shoot}</p>
                    <p className="px-4 font-mono text-[0.9em] leading-snug text-eng-accent md:px-5">{shootDay.both.build}</p>
                    <p className="pl-5 pr-4 pt-4 text-kre-ink/85 md:pl-7">{shootDay.both.so}</p>
                    <p className="px-4 pt-4 text-kre-gold md:px-5">{o.proof}</p>
                  </div>
                ) : (
                  <div className="relative px-5 pb-6 pt-4 md:px-7">
                    <p className="max-w-[46ch] text-[15px] leading-relaxed text-kre-ink/85 md:text-base">{o.body}</p>
                    <p className={`mt-4 text-sm ${proof ? "text-kre-gold" : "text-kre-dim/70"}`}>
                      {proof ?? "Past client or shoot to go here"}
                    </p>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
