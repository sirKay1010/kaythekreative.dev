import Link from "next/link";
import ParticleK from "./ParticleK";
import TurnLink from "./TurnLink";
import SectionNav from "./SectionNav";
import type { Side } from "@/lib/content";

const LINKS: Record<Side, { href: string; label: string }[]> = {
  engineer: [
    { href: "#work", label: "Work" },
    { href: "#experience", label: "Experience" },
    { href: "#hire", label: "Hire" },
    { href: "#contact", label: "Contact" },
  ],
  kreative: [
    { href: "#work", label: "Work" },
    { href: "#book", label: "Book" },
    { href: "#contact", label: "Contact" },
  ],
};

// home: for a side with more than one page, the page its sections are on (e.g. "/kreative")
// sections: false for a page that is one screen, with nothing to jump to
export default function SideNav({ side, home, sections = true }: { side: Side; home?: string; sections?: boolean }) {
  const eng = side === "engineer";
  const other: Side = eng ? "kreative" : "engineer";
  return (
    <header
      style={{ viewTransitionName: "site-nav" }}
      className={`fixed inset-x-0 top-0 z-40 border-b backdrop-blur-md ${
        eng ? "border-eng-line bg-eng-bg/70 text-eng-ink" : "border-kre-ink/10 bg-kre-bg/60 text-kre-ink"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Back to the start">
          <ParticleK side={side} className="-ml-1 size-7" />
          <span className={`whitespace-nowrap ${eng ? "font-mono text-[11px] uppercase tracking-[0.25em] max-[379px]:tracking-[0.12em]" : "font-serif text-lg italic max-[379px]:text-base"}`}>
            {eng ? "Kay the Engineer" : "Kay the kreative"}
          </span>
        </Link>
        <nav className="flex items-center gap-5 md:gap-7">
          {sections && <SectionNav side={side} links={LINKS[side]} home={home} />}
          <TurnLink
            to={other}
            className={`group flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs transition max-[379px]:px-3 ${
              eng
                ? "border-kre-accent/50 font-serif italic text-kre-gold hover:bg-kre-accent hover:text-kre-bg"
                : "border-eng-accent/50 font-mono uppercase tracking-[0.15em] text-eng-accent max-[379px]:tracking-[0.04em] hover:bg-eng-accent hover:text-eng-bg"
            }`}
          >
            <span className="inline-block transition-transform duration-500 group-hover:rotate-180">↻</span>
            {eng ? "turn it over" : "Turn it over"}
          </TurnLink>
        </nav>
      </div>
    </header>
  );
}
