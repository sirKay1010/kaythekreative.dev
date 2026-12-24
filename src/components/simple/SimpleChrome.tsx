import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/components/site/Logo";
import MainLine from "@/components/site/MainLine";
import SectionNav from "@/components/site/SectionNav";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import { person, sideNames, socials, type Side } from "@/lib/content";
import { logoSize } from "@/lib/studio/types";
import type { SiteBrand } from "@/lib/work";

/*
 * What the simple view's pages share: the bar, a section, the logos and the foot. The same pieces in the
 * same places as the full site, in the same type and colours, on a plain ground. Small motions only (Kay,
 * 24 December 2026: simple, not static): the marker slides along the menu and the page glides to the part
 * picked, a section rises a little as it comes up the screen, and the highlighter draws its stroke.
 */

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

export function SimpleNav({ side, home }: { side: Side; home?: string }) {
  const eng = side === "engineer";
  const other: Side = eng ? "kreative" : "engineer";
  return (
    <header className={`sticky top-0 z-40 border-b ${eng ? "border-eng-line bg-eng-bg text-eng-ink" : "border-kre-ink/10 bg-kre-bg text-kre-ink"}`}>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5" aria-label="Back to the start">
          <Logo variant="logo" size={32} />
          <span className="whitespace-nowrap leading-none">
            <span className="block text-[14px] font-semibold sm:text-[15px]">{person.name}</span>
            <span className={eng ? "mt-1 block type-label leading-none text-eng-dim max-[479px]:hidden" : "mt-0.5 block font-serif text-sm italic leading-none text-kre-dim max-[479px]:hidden"}>{sideNames[side].label}</span>
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4 lg:gap-7">
          <SectionNav side={side} links={LINKS[side]} home={home} />
          <ThemeSwitch className="opacity-70" />
          <Link
            href={`/${other}`}
            className={`whitespace-nowrap underline-offset-4 hover:underline ${eng ? "font-serif text-[15px] italic text-kre-gold" : "font-mono text-[11px] uppercase tracking-[0.08em] text-eng-accent sm:tracking-[0.15em]"}`}
          >
            {eng ? "Photo and film" : "Engineering"} <span className="simple-go">→</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export const wrap = "mx-auto w-full max-w-6xl px-4 md:px-8";

export function Section({ id, side, title, children }: { id: string; side: Side; title: ReactNode; children: ReactNode }) {
  const eng = side === "engineer";
  return (
    <section id={id} className={`${wrap} scroll-mt-14 border-t py-14 md:py-20 ${eng ? "border-eng-line" : "border-kre-ink/10"}`}>
      <h2 className={`rise mb-8 max-w-3xl md:mb-10 ${eng ? "type-eng-h1" : "type-kre-h1"}`}>{title}</h2>
      {children}
    </section>
  );
}

export function Logos({ brands, title, side }: { brands: SiteBrand[]; title: string; side: Side }) {
  if (!brands.length) return null;
  return (
    <section aria-labelledby={`${side}-brands`} className={`${wrap} border-t py-10 md:py-12 ${side === "engineer" ? "border-eng-line" : "border-kre-ink/10"}`}>
      <h2 id={`${side}-brands`} className={`text-center type-label ${side === "engineer" ? "text-eng-dim" : "text-kre-dim"}`}>
        {title}
      </h2>
      <ul className="rise mx-auto mt-7 flex max-w-5xl flex-wrap items-center justify-center gap-x-10 gap-y-7 md:mt-8 md:gap-x-14">
        {brands.map((b) => (
          <li key={b.id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- made at its size already, in the store */}
            <img src={b.tone} alt={b.name} width={b.w} height={b.h} loading="lazy" decoding="async" className="logo-tone h-auto max-w-none opacity-75 transition-opacity duration-300 hover:opacity-100" style={{ width: logoSize(b.w, b.h, 1.1).width }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SimpleFooter({ side }: { side: Side }) {
  const eng = side === "engineer";
  const other: Side = eng ? "kreative" : "engineer";
  return (
    <footer className={`border-t ${eng ? "border-eng-line" : "border-kre-ink/10"}`}>
      <div className={`${wrap} pb-10 pt-14`}>
        <MainLine side={side} className="mx-auto max-w-3xl" />
        <p className={`mt-12 text-center ${eng ? "type-label text-eng-dim" : "font-serif text-lg italic text-kre-dim"}`}>Find me elsewhere</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-x-7 gap-y-2">
          {socials[side]
            .filter((s) => s.shape !== "k" && !s.placeholder)
            .map((s) => (
              <li key={s.label}>
                <a href={s.href} {...(s.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={`underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current ${eng ? "text-eng-accent" : "text-kre-gold"}`}>
                  {s.label}
                </a>
              </li>
            ))}
        </ul>
        <div className={`mt-14 flex flex-col items-center gap-4 font-mono text-xs uppercase tracking-[0.15em] md:flex-row md:justify-between ${eng ? "text-eng-dim" : "text-kre-dim"}`}>
          <p>
            © {new Date().getFullYear()} {person.name}
          </p>
          <Link href={`/${other}`} className={`text-center transition-colors ${eng ? "hover:text-kre-gold" : "hover:text-eng-accent"}`}>
            {eng ? "Now meet the photographer and filmmaker" : "Now meet the software engineer"} <span className="simple-go">→</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
