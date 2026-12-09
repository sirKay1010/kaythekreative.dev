import type { Metadata } from "next";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";
import KreativeScene from "@/components/kreative/KreativeScene";
import { gallery, kreativeOffers, person, taglines } from "@/lib/content";

/*
 * The first version of the kreative side, kept so Kay can compare it with /kreative/shoot-day and
 * /kreative/final. Hidden like them: nothing links here and search engines are told to leave it out.
 */

export const metadata: Metadata = {
  title: "Kay the kreative, first version",
  robots: { index: false, follow: false },
};

// PLACEHOLDER tones until real photographs arrive
const TONES = [
  ["#5a2414", "#e0904f"],
  ["#2b1a2e", "#c0566e"],
  ["#3a2a18", "#f2b562"],
  ["#1d1a16", "#9a7a5c"],
  ["#43160f", "#ff7a4d"],
  ["#1a2024", "#6d8a96"],
];

export default function KreativeFirstPage() {
  return (
    <div className="kreative min-h-svh bg-kre-bg text-kre-ink">
      <SideNav side="kreative" />
      <KreativeScene />

      {/* ---------- INTRO ---------- */}
      <section className="mx-auto max-w-5xl px-6 py-28 text-center md:py-36">
        <p className="font-serif text-[clamp(44px,8vw,120px)] italic leading-[0.9] tracking-[-0.02em] [font-variation-settings:'SOFT'_100]">
          {taglines.kreative}
        </p>
        <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-kre-ink/75">
          {/* PLACEHOLDER wording: Kay to adjust */}
          Photographer and filmmaker working as <span className="text-kre-gold">kaythekreative</span>. I chase warm light,
          real moments and frames that feel like a memory you didn&apos;t know you kept. Based in {person.location}, happy to
          travel.
        </p>
      </section>

      {/* ---------- WORK ---------- */}
      <section id="work" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-28 md:px-8">
        <div className="mb-10 flex items-end justify-between gap-6">
          <h2 className="font-serif text-4xl italic md:text-6xl">Selected frames</h2>
          <a href="https://www.instagram.com/sir.kayy__" target="_blank" rel="noopener noreferrer" className="text-sm text-kre-dim hover:text-kre-gold">
            More on Instagram ↗
          </a>
        </div>
        <ul className="columns-2 gap-3 md:columns-3 md:gap-4 lg:columns-4">
          {gallery.map((g) => {
            const [a, b] = TONES[g.tone];
            return (
              <li key={g.id} className="group relative mb-3 break-inside-avoid overflow-hidden rounded-xl md:mb-4">
                <div
                  className="grain w-full transition duration-700 group-hover:scale-[1.04]"
                  style={{ aspectRatio: g.ratio, background: `radial-gradient(120% 90% at 30% 20%, ${b}, ${a} 70%)` }}
                />
                <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="chip-rim inline-flex flex-col px-3 py-2">
                    <span className="text-sm font-semibold text-[#ffb59a]">{g.title}</span>
                    <span className="text-xs text-kre-ink/60">{g.meta} · placeholder</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- BOOK ---------- */}
      <section id="book" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-24 md:px-8">
        <h2 className="mb-14 max-w-3xl font-serif text-4xl italic leading-tight md:text-6xl">What I&apos;m booked for</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {kreativeOffers.map((o) => {
            const full = o.code === "K";
            return (
              <article
                key={o.code}
                className={`relative overflow-hidden rounded-3xl border p-8 transition duration-500 hover:-translate-y-1 ${
                  full ? "border-kre-accent/50 bg-[radial-gradient(120%_120%_at_100%_0%,rgb(255_122_77/0.25),transparent_60%)]" : "border-kre-ink/10 bg-kre-raise/60"
                }`}
              >
                <p className="font-serif text-6xl italic text-kre-gold/80">{o.code}</p>
                <h3 className="mt-4 text-2xl font-semibold tracking-tight">{o.title}</h3>
                <p className="mt-3 leading-relaxed text-kre-ink/75">{o.body}</p>
                <p className="mt-6 font-serif text-sm italic text-kre-dim">{o.proof}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ---------- CONTACT ---------- */}
      <section id="contact" className="mx-auto grid max-w-7xl scroll-mt-20 gap-12 px-5 py-24 md:px-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="font-serif text-[clamp(44px,6vw,88px)] italic leading-[0.9] [font-variation-settings:'SOFT'_100]">
            Let&apos;s make <span className="text-kre-accent">something.</span>
          </h2>
          <p className="mt-6 max-w-md text-kre-ink/75">
            Shoots, short films and creative direction. Tell me the moment you want to keep.
          </p>
          <a href={`mailto:${person.email}?subject=%5BKreate%5D%20`} className="mt-6 inline-block font-serif text-lg italic text-kre-gold underline-offset-4 hover:underline">
            {person.email}
          </a>
        </div>
        <ContactForm side="kreative" />
      </section>

      <SiteFooter side="kreative" />
    </div>
  );
}
