"use client";

import { useEffect, useRef } from "react";
import type { Offer } from "@/lib/content";
import { booking } from "./booking";

/*
 * What Kay is booked for: four plain cards, the full Kay last. Their words are the studio's (Booking). Made a
 * little more of a camera: a card's letter is out of focus until the card is looked at, then it
 * pulls sharp as brackets close in on the card, the way the hero's square locks on Kay. On a
 * computer that is the card under the pointer; on a phone, the card crossing the middle of the
 * screen. The full Kay is both sides at once: the engineer's blueprint fading into the ember.
 * With reduced motion the letters are simply sharp.
 *
 * A card is also the way to book it: it leads to the call sheet, with itself written in as the shoot.
 */

// each corner, and which way is in
const CORNERS = [
  ["book-corner-l left-3 top-3 border-l-2 border-t-2", 1, 1],
  ["right-3 top-3 rounded-tr-lg border-r-2 border-t-2", -1, 1],
  ["book-corner-l bottom-3 left-3 border-b-2 border-l-2", 1, -1],
  ["bottom-3 right-3 rounded-br-lg border-b-2 border-r-2", -1, -1],
] as const;

export default function Booked({ offers }: { offers: Offer[] }) {
  const list = useRef<HTMLDivElement>(null);

  // phones have no pointer to look with: the card in the middle of the screen is the one in focus
  useEffect(() => {
    const el = list.current;
    if (!el || window.matchMedia("(hover: hover)").matches) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.toggleAttribute("data-focus", e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
    el.querySelectorAll("article").forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, []);

  return (
    <section id="book" className="mx-auto max-w-7xl scroll-mt-14 px-4 py-20 md:px-8 md:py-28">
      <h2 className="mb-12 max-w-3xl type-kre-h1 md:mb-14">What I&apos;m booked for</h2>
      <div ref={list} className="grid gap-4 md:grid-cols-2">
        {offers.map((o) => {
          const full = o.code === "K";
          return (
            <article
              key={o.code}
              className={`book-card relative overflow-hidden rounded-3xl border p-8 md:p-10 ${
                full ? "border-rec/50 bg-[radial-gradient(120%_120%_at_100%_0%,color-mix(in_srgb,var(--warm)_22%,transparent),transparent_60%)]" : "border-kre-ink/10 bg-kre-raise/60"
              }`}
            >
              {full && <span aria-hidden className="book-both absolute inset-0" />}
              {CORNERS.map(([at, x, y]) => (
                <span key={at} aria-hidden className={`book-corner absolute size-5 border-current text-kre-ink ${at}`} style={{ ["--x" as string]: x, ["--y" as string]: y }} />
              ))}
              <p aria-hidden className="book-letter relative font-serif text-6xl italic text-kre-gold/80">
                {o.code}
              </p>
              <h3 className="relative mt-4 type-kre-h2">
                {/* the whole card is the link */}
                <a href="#call-sheet" onClick={() => booking.fromCard(o.code)} aria-label={`${o.title}: put it on the call sheet`} data-cursor="Book this" className="rounded outline-offset-8 after:absolute after:-inset-x-10 after:-bottom-96 after:-top-40 after:z-10">
                  {o.title}
                </a>
              </h3>
              <p className="relative mt-3 type-body text-kre-ink/75">{o.body}</p>
              <p className="relative mt-6 flex items-baseline justify-between gap-6">
                <span className="font-serif text-sm italic text-kre-dim">{o.proof}</span>
                <span aria-hidden className="book-go whitespace-nowrap text-sm font-semibold text-kre-gold">
                  {full ? "Book both" : "Book this"} <span className="inline-block transition-transform">↓</span>
                </span>
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
