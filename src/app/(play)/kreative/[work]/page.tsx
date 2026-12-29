import type { Metadata } from "next";
import { Suspense } from "react";
import WorkBar from "@/components/kreative/WorkBar";
import Reel, { ReelFromAddress } from "@/components/kreative/Reel";
import Orbit, { OrbitFromAddress } from "@/components/kreative/Orbit";
import WorkPan from "@/components/kreative/WorkPan";
import { kreativeWork, socials } from "@/lib/content";
import { getWork } from "@/lib/work";

/*
 * One kind of work on its own page, each made for what it holds: photography as a roll of prints on a
 * turning ring (Reel), filmmaking as an orbit of its clips around the one playing (Orbit). Reached from the pills in the
 * story, with the same two buttons, small, over the part they change. From one to the other the camera pans and pulls
 * focus (WorkPan).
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
  return { at, work: w && { ...w, sets: w.sets.filter((s) => !s.soon) } };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { work } = await find(params);
  return { title: `${work.name}, Kreative with a K` };
}

export default async function WorkPage({ params }: Props) {
  const { at, work } = await find(params);
  const instagram = socials.kreative.find((s) => s.shape === "instagram");
  const more = instagram && { href: instagram.href, label: "More on Instagram" };
  // the works and nothing else (Kay, 22 December 2026): no footer on these pages. Each fits the screen, with no
  // scrolling of the page: the list scrolls in itself, and the wheel turns the orbit or the ring.
  // On a computer the bar sits over the right side only, which is the part its buttons change (.work-page in
  // wip.css lays it there), and the list has the left to itself; on a phone it goes above it all
  return (
    <div className={`work-page flex h-svh flex-col px-4 pt-[5.5rem] md:px-8 md:pt-[4.5rem] ${work.moving ? "orbit-page" : "reel-page"}`}>
      <WorkBar at={at} />
      <WorkPan key={work.slug}>
        <main className="mx-auto flex min-h-0 w-full max-w-[100rem] flex-1 flex-col pb-3 pt-4 lg:pb-5 lg:pt-6">
          {work.moving ? (
            <Suspense fallback={<Orbit work={work} more={more} still />}>
              <OrbitFromAddress work={work} more={more} />
            </Suspense>
          ) : (
            <Suspense fallback={<Reel work={work} more={more} />}>
              <ReelFromAddress work={work} more={more} />
            </Suspense>
          )}
        </main>
      </WorkPan>
    </div>
  );
}
