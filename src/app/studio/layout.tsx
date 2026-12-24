import type { Metadata } from "next";
import "../(play)/kreative/wip.css";

/* Kay's own room: nothing on the site links to it, and search engines are told to leave it out */
export const metadata: Metadata = { title: { absolute: "Studio · kaythekreative" }, robots: { index: false, follow: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className="kreative min-h-svh bg-kre-bg text-kre-ink">{children}</div>;
}
