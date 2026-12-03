import Link from "next/link";
import KGlyph from "./KGlyph";
import type { Side } from "@/lib/content";

const LINKS: Record<Side, { href: string; label: string }[]> = {
  engineer: [
    { href: "#work", label: "Work" },
    { href: "#hire", label: "Hire" },
    { href: "#experience", label: "Experience" },
    { href: "#contact", label: "Contact" },
  ],
  kreative: [
    { href: "#work", label: "Work" },
    { href: "#book", label: "Book" },
    { href: "#contact", label: "Contact" },
  ],
};

export default function SideNav({ side }: { side: Side }) {
  const eng = side === "engineer";
  const other: Side = eng ? "kreative" : "engineer";
  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b backdrop-blur-md ${
        eng ? "border-eng-line bg-eng-bg/70 text-eng-ink" : "border-kre-ink/10 bg-kre-bg/60 text-kre-ink"
      }`}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Back to the hinge">
          <KGlyph className="size-5" />
          <span className={eng ? "font-mono text-[11px] uppercase tracking-[0.25em]" : "font-serif text-lg italic"}>
            {eng ? "Kay the Engineer" : "Kay the kreative"}
          </span>
        </Link>
        <nav className="flex items-center gap-5 md:gap-7">
          <ul className={`hidden gap-6 md:flex ${eng ? "font-mono text-[11px] uppercase tracking-[0.2em]" : "text-sm"}`}>
            {LINKS[side].map((l) => (
              <li key={l.href}>
                <a href={l.href} className={eng ? "hover:text-eng-accent" : "hover:text-kre-gold"}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Link
            href={`/${other}`}
            className={`group flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition ${
              eng
                ? "border-kre-accent/50 font-serif italic text-kre-gold hover:bg-kre-accent hover:text-kre-bg"
                : "border-eng-accent/50 font-mono uppercase tracking-[0.15em] text-eng-accent hover:bg-eng-accent hover:text-eng-bg"
            }`}
          >
            <span className="inline-block transition-transform duration-500 group-hover:rotate-180">↻</span>
            {eng ? "turn it over" : "Turn it over"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
