import type { Metadata } from "next";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/final/FocusHero";
import WorkStory from "@/components/kreative/final/WorkStory";
import Slates from "@/components/kreative/shoot/Slates";
import CallSheet from "@/components/kreative/shoot/CallSheet";

/*
 * The kreative side Kay is building, section by section, from /kreative and /kreative/shoot-day.
 * When it is done it becomes /kreative, and the other two go.
 * Settled so far: the hero, a viewfinder with Kay on a plain ground; then the work as a story,
 * whose pills open the photography, films and brand videos pages ([work]). The rest are
 * stand-ins from the shoot day until Kay gets to them.
 */

export const metadata: Metadata = {
  title: "Kay the kreative (in progress)",
  robots: { index: false, follow: false },
};

export default function KreativeFinalPage() {
  return (
    <>
      <FocusHero />
      <WorkStory />
      <Slates />
      <CallSheet />
      <SiteFooter side="kreative" />
    </>
  );
}
