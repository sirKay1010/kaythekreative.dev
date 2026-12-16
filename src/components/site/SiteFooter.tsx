import SocialMorph from "@/components/SocialMorph";
import TurnLink from "./TurnLink";
import FrameLands from "./FrameLands";
import MainLine from "./MainLine";
import { person, type Side } from "@/lib/content";

export default function SiteFooter({ side }: { side: Side }) {
  const eng = side === "engineer";
  const year = new Date().getFullYear();
  return (
    <footer className={`relative overflow-hidden pb-10 pt-8 md:pt-10 ${eng ? "border-t border-eng-line" : "border-t border-kre-ink/10"}`}>
      <p className={`mb-2 text-center ${eng ? "type-label text-eng-dim" : "font-serif text-lg italic text-kre-dim"}`}>
        Find me elsewhere
      </p>
      <SocialMorph side={side} />
      {/* the sign-off: the frame landing on the name, in this side's version, then the main line */}
      <FrameLands side={side} className="mx-auto mt-16 h-[96px] md:h-[120px]" />
      <MainLine side={side} className="mx-auto mt-8 max-w-3xl px-5" />
      <div
        className={`mx-auto mt-16 flex max-w-7xl flex-col items-center justify-between gap-4 px-5 font-mono text-xs uppercase tracking-[0.15em] md:flex-row md:px-8 ${
          eng ? "text-eng-dim" : "text-kre-dim"
        }`}
      >
        {/* the same on both sides, the engineer's mono (Kay's pick), as the camera's marks are on this side */}
        <p>
          © {year} {person.name}
        </p>
        <TurnLink to={eng ? "kreative" : "engineer"} className={eng ? "hover:text-kre-gold" : "hover:text-eng-accent"}>
          {eng ? "Now meet the photographer and filmmaker →" : "Now meet the software engineer →"}
        </TurnLink>
      </div>
    </footer>
  );
}
