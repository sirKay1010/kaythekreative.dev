import "../wip.css";
import type { Metadata } from "next";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import StoryScene from "@/components/kreative/shoot/StoryScene";
import Viewfinder from "@/components/kreative/shoot/Viewfinder";
import ContactSheet from "@/components/kreative/shoot/ContactSheet";
import Slates from "@/components/kreative/shoot/Slates";
import CallSheet from "@/components/kreative/shoot/CallSheet";

/*
 * DRAFT of the kreative side as a shoot day, beside the current /kreative so Kay can compare the
 * two. When Kay settles on it, this becomes /kreative and this route goes.
 */

export const metadata: Metadata = {
  title: "Kay the kreative, shoot day (draft)",
  robots: { index: false, follow: false },
};

export default function ShootDayPage() {
  return (
    <div className="kreative min-h-svh overflow-x-clip bg-kre-bg text-kre-ink">
      <SideNav side="kreative" />
      <StoryScene />
      <Viewfinder />
      <ContactSheet />
      <Slates />
      <CallSheet />
      <SiteFooter side="kreative" />
    </div>
  );
}
