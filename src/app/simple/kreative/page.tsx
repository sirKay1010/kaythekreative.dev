import type { Metadata } from "next";
import Link from "next/link";
import { coverOf, Framed, Picture, Play } from "@/components/kreative/pictures";
import { sources } from "@/components/kreative/HeroPicture";
import SimpleBooking from "@/components/simple/SimpleBooking";
import { Logos, Section, SimpleFooter, SimpleNav, wrap } from "@/components/simple/SimpleChrome";
import { kreativeBrands, kreativeHero as hero, kreativeHome, kreativeInProgress, kreativePlace } from "@/lib/content";
import { forStory, getBrands, getHeroes, getWork } from "@/lib/work";

export const metadata: Metadata = {
  title: "Kreative with a K",
  description: "I'm Kay, a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work. Stills and stills in motion, and open for bookings.",
  alternates: { canonical: "/kreative" },
};

/*
 * The kreative side in the simple view: Kay, the brands, the work, what he is booked for and the booking
 * form, in the full page's order and colours. One photo of him, and the story's sets as a grid that stays put.
 */
export default async function SimpleKreative() {
  const [{ photos }, all, brands] = await Promise.all([getHeroes(), getWork(), getBrands("kreative")]);
  const kay = photos[0];
  return (
    <div className="simple min-h-svh bg-kre-bg text-kre-ink">
      <SimpleNav side="kreative" />
      <main className="simple-fade">
        <section id="top" className={`simple-in ${wrap} grid items-center gap-10 py-14 md:grid-cols-[1.25fr_1fr] md:gap-16 md:py-20`}>
          <div>
            <h1 className="font-serif text-[clamp(52px,7.4vw,104px)] italic leading-[0.95] tracking-[-0.02em]">{hero.title}</h1>
            <p className="mt-7 type-kre-h2">{hero.lead}</p>
            <p className="mt-4 max-w-xl type-body text-kre-ink/80">{hero.body}</p>
            <p className="mt-4 font-mono text-[11px] leading-relaxed text-kre-ink/85">{hero.readout.join(" · ")}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="#contact" className="rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition-colors hover:bg-kre-gold hover:text-graphite">
                Book a shoot
              </a>
              <a href="#work" className="text-sm underline-offset-4 hover:underline">
                See the work
              </a>
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-lg bg-kre-raise">
            {/* eslint-disable-next-line @next/next/no-img-element -- its sizes are already made, in the store */}
            <img
              {...sources(kay)}
              sizes="(min-width: 768px) 420px, 100vw"
              alt={kay.alt}
              fetchPriority="high"
              className={`absolute inset-0 size-full ${kay.cut ? "object-contain object-bottom" : "object-cover"}`}
              style={kay.cut ? undefined : { objectPosition: `${kay.face[0] * 100}% ${kay.face[1] * 100}%` }}
            />
          </div>
        </section>

        <Logos brands={brands} title={kreativeBrands.title} side="kreative" />

        <Section id="work" side="kreative" title={
              // in the camera's own lettering, with the REC light, as on the full page
              <span className="flex items-center gap-3 font-mono text-sm uppercase not-italic leading-none tracking-[0.26em] text-kre-gold md:gap-3.5 md:text-base md:tracking-[0.32em]">
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-rec shadow-[0_0_10px_var(--color-rec)] md:size-[9px]" />
                {kreativePlace}
              </span>
            }>
          <div className="grid gap-16">
            {forStory(all).map((w) => {
              const page = `${kreativeHome}/${w.slug}`;
              return (
                <section key={w.slug} aria-labelledby={w.slug}>
                  <h3 id={w.slug} className="rise flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="relative px-3 py-1.5 text-xl font-semibold tracking-[-0.01em] md:text-2xl">
                      <Framed className="inset-0" />
                      {w.name}
                    </span>
                    <span className="font-serif text-[17px] italic text-kre-ink/70">{w.kind}</span>
                  </h3>
                  <p className="rise mt-4 max-w-2xl type-body text-kre-ink/80">
                    The {w.things.map((t, j) => `${j ? ", the " : ""}${t}`).join("")} {w.rest}.
                  </p>
                  <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3">
                    {w.sets.map((s) => {
                      const cover = coverOf(w, s.id) ?? w.shots.find((x) => x.set === s.id);
                      if (s.soon)
                        return (
                          <li key={s.id} className="rise">
                            <span className="grid aspect-[3/2] place-items-center rounded-lg border border-kre-ink/15 p-3 text-center text-sm text-kre-dim">{kreativeInProgress.title}</span>
                            <span className="mt-2 block font-semibold leading-snug">{s.title}</span>
                            <span className="block text-sm text-kre-dim">{kreativeInProgress.soon}</span>
                          </li>
                        );
                      return (
                        <li key={s.id} className="rise">
                          <Link href={`${page}?set=${s.id}`} className="simple-card group block">
                            <span className="relative block aspect-[3/2] overflow-hidden rounded-lg bg-kre-raise">
                              {cover && <Picture shot={{ ...cover, title: "", alt: "" }} sizes="(min-width: 768px) 360px, 45vw" />}
                              {w.moving && <Play className="right-2.5 top-2.5 size-4" />}
                            </span>
                            <span className="mt-2 block font-semibold leading-snug group-hover:underline">{s.title}</span>
                            <span className="block text-sm text-kre-dim">{s.sub}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <Link href={page} className="mt-8 inline-block rounded-full border border-kre-gold px-6 py-3 text-sm font-semibold text-kre-gold transition-colors hover:bg-kre-gold hover:text-graphite">
                    {w.open} <span className="simple-go">→</span>
                  </Link>
                </section>
              );
            })}
          </div>
        </Section>

        <SimpleBooking />
      </main>
      <SimpleFooter side="kreative" />
    </div>
  );
}
