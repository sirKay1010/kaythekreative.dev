import Link from "next/link";
import SocialMorph from "@/components/SocialMorph";
import { person, taglines, type Side } from "@/lib/content";

export default function SiteFooter({ side }: { side: Side }) {
  const eng = side === "engineer";
  const year = new Date().getFullYear();
  return (
    <footer className={`relative overflow-hidden pb-10 pt-8 md:pt-10 ${eng ? "border-t border-eng-line" : "border-t border-kre-ink/10"}`}>
      <p className={`mb-2 text-center ${eng ? "font-mono text-[11px] uppercase tracking-[0.3em] text-eng-dim" : "font-serif text-lg italic text-kre-dim"}`}>
        Find me elsewhere
      </p>
      <SocialMorph side={side} />
      <div
        className={`mx-auto mt-16 flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-xs md:flex-row md:px-8 ${
          eng ? "font-mono uppercase tracking-[0.15em] text-eng-dim" : "text-kre-dim"
        }`}
      >
        <p>
          © {year} {person.name}
        </p>
        <p className={eng ? "" : "font-serif text-sm italic"}>{taglines.turnOver}</p>
        <Link href={`/${eng ? "kreative" : "engineer"}`} className={eng ? "hover:text-kre-gold" : "hover:text-eng-accent"}>
          {eng ? "Now meet Kay the kreative →" : "Now meet Kay the Engineer →"}
        </Link>
      </div>
    </footer>
  );
}
