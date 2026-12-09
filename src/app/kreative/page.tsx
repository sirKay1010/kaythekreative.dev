import type { Metadata } from "next";
import SideNav from "@/components/site/SideNav";
import InProgress from "@/components/kreative/InProgress";

/*
 * The kreative side, for now: Kay has paused it, so it shows the "Kreativity in progress" screen.
 * The real page is being built on the redesign/kreative branch, at /kreative/final there.
 */

export const metadata: Metadata = {
  title: "Kay the kreative",
  description:
    "kaythekreative: photography and film by Kayode Kolawole. African, based in Africa and open to travel. Kreativity in progress, and open for bookings.",
};

export default function KreativePage() {
  return (
    <div className="kreative min-h-svh bg-kre-bg text-kre-ink">
      <SideNav side="kreative" sections={false} />
      <InProgress />
    </div>
  );
}
