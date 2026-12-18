import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteFooter from "@/components/site/SiteFooter";
import WorkBar from "@/components/kreative/final/WorkBar";
import WorkWall, { WorkWallFromAddress } from "@/components/kreative/final/WorkWall";
import { kreativeHome, kreativeWork, socials } from "@/lib/content";
import { getWork } from "@/lib/work";

/*
 * One kind of work on its own page: /photography or /filmmaking. Reached from the
 * pills in the story, with the same tracking bar along the top.
 */

export const dynamicParams = false;
export const generateStaticParams = () => kreativeWork.map((w) => ({ work: w.slug }));

type Props = { params: Promise<{ work: string }> };

const find = async (params: Props["params"]) => {
  const { work } = await params;
  const all = await getWork();
  const at = all.findIndex((w) => w.slug === work);
  const w = all[at];
  // a shoot coming soon has a card in the story, but nothing to open here yet
  return { at, work: w && { ...w, sets: w.sets.filter((s) => !s.soon) }, next: all[(at + 1) % all.length] };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await find(params);
  return { title: `${work.name}, Kreative with a K (in progress)`, robots: { index: false, follow: false } };
}

export default async function WorkPage({ params }: Props) {
  const { at, work, next } = await find(params);
  const instagram = socials.kreative.find((s) => s.shape === "instagram");
  return (
    <>
      <div className="px-4 pt-[4.5rem] md:px-8">
        <WorkBar at={at} />
      </div>
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-12 md:px-8 md:pt-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h1 className="type-kre-h1">{work.heading}</h1>
          {instagram && (
            <a href={instagram.href} target="_blank" rel="noopener noreferrer" className="py-1 text-sm text-kre-dim hover:text-kre-gold">
              More on Instagram ↗
            </a>
          )}
        </div>
        <Suspense fallback={<WorkWall work={work} set={null} />}>
          <WorkWallFromAddress work={work} />
        </Suspense>
        <div className="mt-20 flex flex-wrap items-center justify-between gap-x-8 gap-y-6 md:mt-28">
          <Link href={`${kreativeHome}/${next.slug}`} className="group font-serif text-[clamp(32px,4.4vw,60px)] italic leading-none text-kre-gold hover:text-kre-gold">
            Next, {next.name.toLowerCase()} <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">→</span>
          </Link>
          <Link href={`${kreativeHome}#contact`} className="rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold hover:text-graphite">
            Book a shoot
          </Link>
        </div>
      </main>
      <SiteFooter side="kreative" />
    </>
  );
}
