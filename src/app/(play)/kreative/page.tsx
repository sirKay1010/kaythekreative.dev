import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/FocusHero";
import WorkStory from "@/components/kreative/WorkStory";
import Booked from "@/components/kreative/Booked";
import CallSheet from "@/components/kreative/CallSheet";
import Reframe from "@/components/kreative/Reframe";
import LogoStrip from "@/components/site/LogoStrip";
import { kreativeBrands } from "@/lib/content";
import { forStory, getBrands, getHeroes, getOffers, getWork } from "@/lib/work";

/*
 * The kreative side: the hero, a viewfinder framed inside the page with a low sun behind Kay; then
 * the brands he has worked with, in a strip; the work as a story, whose pills open the photography
 * and filmmaking pages ([work]); then what Kay is booked for, and the call sheet. Moving from one to
 * another (the nav, the hero's buttons, a booking card) is the camera reframing (Reframe).
 */

export const metadata: Metadata = {
  title: "Kreative with a K",
  description: "I'm Kay, a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work. Stills and stills in motion, and open for bookings.",
};

export default async function KreativePage() {
  const [{ photos, play, line }, work, brands, offers] = await Promise.all([getHeroes(), getWork(), getBrands("kreative"), getOffers()]);
  return (
    <>
      <FocusHero photos={photos} play={play} line={line} />
      <LogoStrip brands={brands} title={kreativeBrands.title} side="kreative" />
      <WorkStory work={forStory(work)} />
      <Booked offers={offers} />
      <CallSheet offers={offers} />
      <SiteFooter side="kreative" />
      {/* from section to section, the camera reframes */}
      <Reframe />
    </>
  );
}
