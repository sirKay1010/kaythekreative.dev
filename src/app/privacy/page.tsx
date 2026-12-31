import Link from "next/link";
import Logo from "@/components/site/Logo";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import { mail, person, seamLinks } from "@/lib/content";
import { metaForNote } from "@/lib/meta";
import { paragraphs } from "@/lib/studio/types";
import { getNote } from "@/lib/work";

export const generateMetadata = async () => metaForNote((await getNote()).title);
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/*
 * The privacy note, one page for both views and both sides. On a shoot, people sign a release for the
 * photographer. This is that form the other way round: paper laid across the seam between Kay's two sides,
 * saying what he does with what a visitor gives him, and signed by him. Its words are Kay's in the studio,
 * under Privacy, and content.ts has the first ones. Every line says what the code does, so a change to the
 * forms, the counting or what the browser keeps needs a change to it too: tell him.
 */
export default async function Privacy() {
  const note = await getNote();
  const parts = note.parts.filter((p) => p.body); // one with no words yet waits in the studio
  const label = "text-[13px] font-semibold text-[#5b3a28]";
  return (
    <div className="relative isolate min-h-svh text-cream">
      <div aria-hidden className="fixed inset-0 -z-10 grid grid-cols-2">
        <span className="blueprint" />
        <span className="kreative grain relative overflow-hidden bg-kre-bg" />
      </div>
      <header className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[14px] font-semibold sm:text-[15px]">
          <Logo variant="logo" size={32} />
          {person.name}
        </Link>
        <ThemeSwitch className="opacity-80" />
      </header>

      <main className="mx-auto w-full max-w-3xl px-3 pb-16 pt-6 md:px-8 md:pb-24 md:pt-12">
        <article className="bg-[#f1e6d6] text-[#1d110b] shadow-[0_30px_80px_rgb(0_0_0/0.45)] [color-scheme:light]">
          <header className="border-b-2 border-[#1d110b] px-5 pb-5 pt-7 md:px-10 md:pt-9">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <h1 className="font-serif text-[clamp(38px,7vw,64px)] italic leading-[0.9]">{note.title}</h1>
              <p className="text-[13px] leading-snug text-[#5b3a28]">
                Last changed
                <time dateTime={note.changed} className="block font-semibold text-[#1d110b]">
                  {day.format(new Date(note.changed))}
                </time>
              </p>
            </div>
            {note.intro && <p className="mt-5 max-w-xl text-[17px] leading-relaxed">{note.intro}</p>}
          </header>
          <ol>
            {parts.map((c, i) => (
              <li key={c.id} className="grid gap-x-8 gap-y-2 border-b border-[#1d110b]/25 px-5 py-6 md:grid-cols-[11rem_1fr] md:px-10 md:py-7">
                <h2 className="text-[17px] font-semibold leading-snug">
                  <span aria-hidden className="mr-2 font-serif italic text-[#5b3a28]">
                    {i + 1}.
                  </span>
                  {c.title}
                </h2>
                <div className="grid gap-3 text-[16px] leading-relaxed">
                  {paragraphs(c.body).map((p, n) => (
                    <p key={n}>{p}</p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <footer className="flex flex-wrap items-end justify-between gap-x-8 gap-y-8 px-5 pb-8 pt-7 md:px-10 md:pb-10">
            <p className="grid gap-1 text-[15px]">
              <span className={label}>Ask me anything about it</span>
              {[mail.engineer.address, mail.kreative.address].map((a) => (
                <a key={a} href={`mailto:${a}`} className="w-fit py-0.5 underline underline-offset-4 hover:text-[#bd361a]">
                  {a}
                </a>
              ))}
            </p>
            {/* signed on the line, as the call sheet is (CallSheet.tsx) */}
            <div className="grid w-fit [--sign:29px]">
              <Logo variant="name-kreative-ink" ground="fixed" alt="kay.the.kreative" className="z-10 h-[var(--sign)] px-1.5" />
              <p className="-mt-[calc(var(--sign)*0.39)] border-t border-[#1d110b]/35 pt-[calc(var(--sign)*0.39)] text-[11px] text-[#5b3a28]">Signed, Kay</p>
            </div>
          </footer>
        </article>
        <nav aria-label="Ways on" className="mt-8 flex flex-wrap justify-center gap-x-3 gap-y-3 text-sm">
          {[
            ["/engineer", seamLinks.engineer],
            ["/", seamLinks.start],
            ["/kreative", seamLinks.kreative],
          ].map(([href, name]) => (
            <Link key={href} href={href} className="border border-cream/15 bg-eng-bg px-4 py-2.5 transition-colors hover:border-cream/50">
              {name}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
