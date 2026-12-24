import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/site/Logo";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import { landingHint, landingPeek, person, sideNames, taglines } from "@/lib/content";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// The landing, plainly: the two sides next to each other, both of the headline's words at once,
// the logo on the seam where the mark turns. Each half is the way in.
export default function SimpleHome() {
  const { engineer, kreative } = landingPeek;
  const half = "group relative transition-colors duration-500 flex flex-col justify-center gap-5 px-6 py-16 md:px-12 md:pb-20 md:pt-40";
  const kay = "block font-mono text-[15px] font-medium uppercase leading-none tracking-[0.32em] md:text-lg";
  return (
    <main className="simple relative grid min-h-svh text-cream md:grid-cols-2 md:grid-rows-[1fr_auto]">
      <h1 className="sr-only">Kay the Engineer, Kay the kreative</h1>
      <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4 md:p-6">
        <p className="flex items-center gap-2 type-label">
          {person.name}
          <ThemeSwitch className="-my-2 opacity-70" />
        </p>
        <Logo variant="name-kreative" alt="kay.the.kreative" className="h-[28px] md:h-[34px]" />
      </header>
      <Logo variant="logo-large" className="absolute left-1/2 top-[14%] z-10 h-24 -translate-x-1/2 max-md:hidden" />

      <Link href="/engineer" className={`${half} bg-eng-bg hover:bg-eng-raise max-md:pt-32 md:items-end md:text-right`}>
        <span aria-hidden className="simple-in">
          <span className={kay}>Kay the</span>
          <span className="mt-3 block font-mono text-[clamp(38px,5vw,76px)] font-medium uppercase leading-none tracking-[-0.06em]">Engineer</span>
        </span>
        <span className="simple-in type-body text-eng-ink/85 [animation-delay:90ms]">
          {taglines.engineer}
          <span className="block text-eng-dim">{engineer.open}</span>
        </span>
        <span className="font-semibold text-eng-accent underline-offset-4 group-hover:underline">{sideNames.engineer.label} <span className="simple-go">→</span></span>
      </Link>
      <Link href="/kreative" className={`${half} bg-kre-bg hover:bg-kre-raise`}>
        <span aria-hidden className="simple-in">
          <span className={kay}>Kay the</span>
          <span className="mt-3 flex h-[clamp(38px,5vw,76px)] items-center">
            <Logo variant="word-kreative" className="h-[clamp(46px,6vw,92px)]" />
          </span>
        </span>
        <span className="simple-in type-body text-kre-ink/85 [animation-delay:90ms]">
          {kreative.end}
          <span className="block text-kre-dim">{kreative.offers}</span>
        </span>
        <span className="font-semibold text-kre-gold underline-offset-4 group-hover:underline">{sideNames.kreative.label} <span className="simple-go">→</span></span>
      </Link>
      <p className="border-t border-cream/10 bg-eng-bg px-6 py-5 text-center text-sm text-cream/70 md:col-span-2">
        {landingHint.desktop.replace("Click", "Pick")}. {person.place}.
      </p>
    </main>
  );
}
