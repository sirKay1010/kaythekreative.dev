import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Logo from "@/components/site/Logo";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import HeadlineC from "./HeadlineC";

/*
 * SKETCHES for the landing's headline, for Kay to choose from: local only (npm run dev), never built
 * for the live site. The current "KAY THE / ENGINEER / kreative" uses retired names. Each sketch keeps
 * its case and scale: a small mono line, then the big word or words.
 */
export const metadata: Metadata =
  process.env.NODE_ENV === "production" ? {} : { title: "Headline sketches", robots: { index: false, follow: false } };

const top = "font-mono text-[clamp(15px,1.55vw,22px)] font-medium uppercase leading-none tracking-[0.32em]";
const eng = "font-mono text-[clamp(26px,6vw,92px)] font-medium uppercase leading-none tracking-[-0.06em]";
const kre = "font-serif text-[clamp(32px,7vw,108px)] italic leading-[0.9] tracking-[-0.02em]";

function Panel({ name, note, children }: { name: string; note: string; children: React.ReactNode }) {
  return (
    <section className="relative grid h-[620px] place-items-end overflow-hidden pb-[12svh]">
      <div aria-hidden className="blueprint absolute inset-y-0 left-0 w-1/2" />
      <div aria-hidden className="grain absolute inset-y-0 right-0 w-1/2 bg-kre-bg" />
      <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-cream/15" />
      <p className="absolute left-4 top-4 type-label text-cream md:left-6 md:top-6">
        {name} <span className="text-cream/60">· {note}</span>
      </p>
      <div className="relative w-full px-4">{children}</div>
    </section>
  );
}

// Read down the left: Kreative Engineer. Read down the right: Kreative with a K.
function Split({ framed = false }: { framed?: boolean }) {
  return (
    <h2 className="text-cream">
      <span className={`flex items-center justify-center ${top}`}>
        {framed ? (
          <>
            <Logo variant="logo-large" size={48} className="mr-[0.13em]" alt="K" />
            <span>reative</span>
          </>
        ) : (
          "Kreative"
        )}
      </span>
      <span className="mt-3 grid grid-cols-2 items-baseline gap-[clamp(16px,2.4vw,36px)]">
        <span className={`text-right ${eng}`}>Engineer</span>
        <span className={kre}>with a K</span>
      </span>
    </h2>
  );
}

export default function HeadlineSketches() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="text-cream">
      <div className="fixed right-4 top-3 z-10 text-cream">
        <ThemeSwitch />
      </div>
      <Panel name="A" note="KREATIVE across the middle, ENGINEER and with a K under it">
        <Split />
      </Panel>
      <Panel name="B" note="A, with the frame landing on the K of KREATIVE">
        <Split framed />
      </Panel>
      <Panel name="C" note="A, moving: KREATIVE stays, the word under it decodes as the mark turns">
        <HeadlineC />
      </Panel>
    </main>
  );
}
