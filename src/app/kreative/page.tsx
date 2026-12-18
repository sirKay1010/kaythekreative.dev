import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/FocusHero";
import WorkStory from "@/components/kreative/WorkStory";
import Booked from "@/components/kreative/Booked";
import CallSheet from "@/components/kreative/CallSheet";
import { forStory, getHeroes, getWork } from "@/lib/work";

/*
 * The kreative side: the hero, a viewfinder framed inside the page with a low sun behind Kay; then
 * the work as a story, whose pills open the photography and filmmaking pages ([work]); then what
 * Kay is booked for, and the call sheet.
 */

export const metadata: Metadata = {
  title: "Kreative with a K",
  description: "I'm Kay, a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work. Stills and stills in motion, and open for bookings.",
};

export default async function KreativePage() {
  const [photos, work] = await Promise.all([getHeroes(), getWork()]);
  return (
    <>
      <FocusHero photos={photos} />
      <WorkStory work={forStory(work)} />
      <Booked />
      <CallSheet />
      <SiteFooter side="kreative" />
    </>
  );
}
