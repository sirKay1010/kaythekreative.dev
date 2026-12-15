import "../wip.css";
import SideNav from "@/components/site/SideNav";
import FrameCursor from "@/components/kreative/final/FrameCursor";
import { kreativeHome } from "@/lib/content";

// The nav stays put between the side's front page and its work pages
export default function KreativeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="kreative min-h-svh overflow-x-clip bg-kre-bg text-kre-ink">
      <SideNav side="kreative" home={kreativeHome} />
      {children}
      {/* the cursor's own light, from the logo (mouse only) */}
      <FrameCursor />
    </div>
  );
}
