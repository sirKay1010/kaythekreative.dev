import Link from "next/link";
import Logo from "./Logo";
import TurnLink from "./TurnLink";
import SectionNav from "./SectionNav";
import ThemeSwitch from "./ThemeSwitch";
import { person, sideNames, type Side } from "@/lib/content";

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
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-5 md:px-8">
        {/* the logo, small, then Kay and what Kay does on this side, as in the kit's email signature */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5" aria-label="Back to the start">
          <Logo variant="logo" size={32} />
          <span className="whitespace-nowrap leading-none">
            <span className="block text-[14px] font-semibold sm:text-[15px]">{person.name}</span>
            <span className={eng ? "mt-1 block type-label leading-none text-eng-dim max-[379px]:tracking-[0.08em]" : "mt-0.5 block font-serif text-sm italic leading-none text-kre-dim max-[479px]:hidden"}>
              {sideNames[side].label}
            </span>
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-5 md:gap-7">
          {sections && <SectionNav side={side} links={LINKS[side]} home={home} quiet={eng ? undefined : "work"} />}
          <ThemeSwitch className={`opacity-70 md:-mx-3 ${eng ? "text-eng-ink" : "text-kre-ink"}`} />
          <TurnLink
            to={other}
            // small, with room around it for a finger
            className={`group relative flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 transition after:absolute after:-inset-x-1 after:-inset-y-2.5 max-[479px]:gap-1 max-[479px]:px-2 ${
              eng
                ? "border-rec/60 font-serif text-[11px] italic leading-4 text-kre-gold hover:bg-rec hover:text-graphite"
                : "border-eng-accent/50 font-mono text-[9.5px] uppercase leading-4 tracking-[0.12em] text-eng-accent max-[479px]:tracking-[0.04em] hover:bg-eng-accent hover:text-eng-bg"
            }`}
          >
            {/* below 360px the words go, kept for screen readers */}
            <span aria-hidden className="inline-block transition-transform duration-500 group-hover:rotate-180">↻</span>
            <span className="max-[359px]:sr-only">{eng ? "turn it over" : "Turn it over"}</span>
          </TurnLink>
        </nav>
      </div>
    </header>
  );
}
