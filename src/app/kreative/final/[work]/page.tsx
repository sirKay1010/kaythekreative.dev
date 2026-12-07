import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteFooter from "@/components/site/SiteFooter";
import WorkBar from "@/components/kreative/final/WorkBar";
import WorkWall, { WorkWallFromAddress } from "@/components/kreative/final/WorkWall";
import { kreativeHome, kreativeWork, socials } from "@/lib/content";

/*
 * One kind of work on its own page: /photography, /films or /brand-videos. Reached from the
 * pills in the story, with the same tracking bar along the top.
 */

export const dynamicParams = false;
export const generateStaticParams = () => kreativeWork.map((w) => ({ work: w.slug }));

type Props = { params: Promise<{ work: string }> };

const find = async (params: Props["params"]) => {
  const { work } = await params;
  const at = kreativeWork.findIndex((w) => w.slug === work);
  return { at, work: kreativeWork[at], next: kreativeWork[(at + 1) % kreativeWork.length] };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await find(params);
  return { title: `${work.name}, Kay the kreative (in progress)`, robots: { index: false, follow: false } };
}

export default async function WorkPage({ params }: Props) {
  const { at, work, next } = await find(params);
  const instagram = socials.kreative.find((s) => s.shape === "instagram");
  return (
    <>
      <div className="px-4 pt-[3.75rem] md:px-8">
        <WorkBar at={at} />
      </div>
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-12 md:px-8 md:pt-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h1 className="font-serif text-[clamp(44px,6.4vw,92px)] italic leading-[0.92] tracking-[-0.01em] [font-variation-settings:'SOFT'_100]">{work.heading}</h1>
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
          <Link href={`${kreativeHome}/${next.slug}`} className="group font-serif text-[clamp(32px,4.4vw,60px)] italic leading-none text-[#ffb59a] hover:text-kre-gold">
            Next, {next.name.toLowerCase()} <span className="inline-block transition-transform duration-300 group-hover:translate-x-2">→</span>
          </Link>
          <Link href={`${kreativeHome}#contact`} className="rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
            Book a shoot
          </Link>
        </div>
      </main>
      <SiteFooter side="kreative" />
    </>
  );
}
