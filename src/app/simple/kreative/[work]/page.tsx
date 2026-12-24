import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Framed } from "@/components/kreative/pictures";
import { SimpleNav, wrap } from "@/components/simple/SimpleChrome";
import SimpleWork, { WorkFromAddress } from "@/components/simple/SimpleWork";
import { kreativeHome, kreativeWork, socials } from "@/lib/content";
import { getWork } from "@/lib/work";

// Photography, and filmmaking, in the simple view: the full pages' work as plain grids (SimpleWork)

export const dynamicParams = false;
export const generateStaticParams = () => kreativeWork.map((w) => ({ work: w.slug }));

type Props = { params: Promise<{ work: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await params;
  return { title: `${kreativeWork.find((w) => w.slug === work)?.name}, Kreative with a K`, alternates: { canonical: `${kreativeHome}/${work}` } };
}

export default async function SimpleWorkPage({ params }: Props) {
  const { work: slug } = await params;
  const all = await getWork();
  const found = all.find((w) => w.slug === slug)!;
  const work = { ...found, sets: found.sets.filter((s) => !s.soon) };
  const instagram = socials.kreative.find((s) => s.shape === "instagram");
  return (
    <div className="simple min-h-svh bg-kre-bg text-kre-ink">
      <SimpleNav side="kreative" home={kreativeHome} />
      <main className={`simple-in ${wrap} pb-20 pt-12 md:pt-16`}>
        <nav aria-label="The two kinds of work" className="flex flex-wrap items-center gap-x-5 gap-y-3">
          {all.map((w) => (
            <Link key={w.slug} href={`${kreativeHome}/${w.slug}`} aria-current={w.slug === slug ? "page" : undefined} className={`relative flex items-center gap-2.5 rounded-r-lg border px-3.5 py-1.5 text-lg font-semibold tracking-[-0.01em] transition-colors md:text-xl ${w.slug === slug ? "border-kre-gold/40 bg-kre-gold/20" : "border-kre-ink/40 hover:border-kre-ink/70 hover:bg-kre-ink/10"}`}>
              {w.slug === slug && <Framed className="-inset-px" />}
              {w.slug === slug ? w.name : `View ${w.name.toLowerCase()}`}
              {w.slug !== slug && (
                <svg viewBox="0 0 8 12" aria-hidden className="simple-go h-3 w-2 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1.5 1.5 6 6l-4.5 4.5" />
                </svg>
              )}
            </Link>
          ))}
        </nav>
        <h1 className="mt-6 type-kre-h1">{work.heading}</h1>
        <p className="mb-10 mt-2 font-serif text-lg italic text-kre-ink/70">{work.kind}</p>
        <Suspense key={slug} fallback={<SimpleWork work={work} />}>
          <WorkFromAddress work={work} />
        </Suspense>
        {instagram && (
          <p className="mt-14 border-t border-kre-ink/10 pt-6">
            <a href={instagram.href} target="_blank" rel="noopener noreferrer" className="text-kre-gold underline underline-offset-4">
              More on Instagram
            </a>
          </p>
        )}
      </main>
    </div>
  );
}
