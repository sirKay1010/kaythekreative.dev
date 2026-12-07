import type { Metadata } from "next";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import FocusHero from "@/components/kreative/final/FocusHero";
import StoryScene from "@/components/kreative/shoot/StoryScene";
import ContactSheet from "@/components/kreative/shoot/ContactSheet";
import Slates from "@/components/kreative/shoot/Slates";
import CallSheet from "@/components/kreative/shoot/CallSheet";

/*
 * The kreative side Kay is building, section by section, from /kreative and /kreative/shoot-day.
 * When it is done it becomes /kreative, and the other two go.
 * Settled so far: the hero, then "Your kreative place" (the story, its light taken down so the
 * hero stays the bright one). The rest are stand-ins from the shoot day until Kay gets to them.
 */

export const metadata: Metadata = {
  title: "Kay the kreative (in progress)",
  robots: { index: false, follow: false },
};

export default function KreativeFinalPage() {
  return (
    <div className="kreative min-h-svh overflow-x-clip bg-kre-bg text-kre-ink">
      <SideNav side="kreative" />
      <FocusHero />
      <StoryScene dim />
      <ContactSheet />
      <Slates />
      <CallSheet />
      <SiteFooter side="kreative" />
    </div>
  );
}
