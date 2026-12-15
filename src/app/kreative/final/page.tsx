import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/final/FocusHero";
import WorkStory from "@/components/kreative/final/WorkStory";
import Booked from "@/components/kreative/final/Booked";
import CallSheet from "@/components/kreative/shoot/CallSheet";

/*
 * The kreative side Kay is building, section by section, from /kreative and /kreative/shoot-day.
 * When it is done it becomes /kreative, and the other two go.
 * Settled so far: the hero, a viewfinder framed inside the page with a low sun behind Kay; then
 * the work as a story, whose pills open the photography and filmmaking pages ([work]); then what
 * Kay is booked for, from the first version. The call sheet after it is a stand-in from the
 * shoot day until Kay gets to it.
 */

export const metadata: Metadata = {
  title: "Kreative with a K (in progress)",
  robots: { index: false, follow: false },
};

export default function KreativeFinalPage() {
  return (
    <>
      <FocusHero />
      <WorkStory />
      <Booked />
      <CallSheet />
      <SiteFooter side="kreative" />
    </>
  );
}
