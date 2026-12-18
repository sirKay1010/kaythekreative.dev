import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/final/FocusHero";
import WorkStory from "@/components/kreative/final/WorkStory";
import Booked from "@/components/kreative/final/Booked";
import CallSheet from "@/components/kreative/final/CallSheet";
import { getHeroes, getWork } from "@/lib/work";

/*
 * The kreative side Kay is building, section by section. When it is done it becomes /kreative.
 * Settled so far: the hero, a viewfinder framed inside the page with a low sun behind Kay; then
 * the work as a story, whose pills open the photography and filmmaking pages ([work]); then what
 * Kay is booked for. The call sheet after it is a stand-in until Kay gets to it.
 */

export const metadata: Metadata = {
  title: "Kreative with a K (in progress)",
  robots: { index: false, follow: false },
};

export default async function KreativeFinalPage() {
  const [photos, work] = await Promise.all([getHeroes(), getWork()]);
  return (
    <>
      <FocusHero photos={photos} />
      <WorkStory work={work} />
      <Booked />
      <CallSheet />
      <SiteFooter side="kreative" />
    </>
  );
}
