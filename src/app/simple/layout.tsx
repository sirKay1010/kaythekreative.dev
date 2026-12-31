import KeepPictures from "@/components/site/KeepPictures";
import ViewTab from "@/components/site/ViewTab";

// The simple view: the same pages and words as ../(play), standing still. Its pages are reached at the
// full site's addresses (next.config.ts). Each page's own root carries the "simple" class, which stops
// any motion in what it borrows.
export default function SimpleLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <KeepPictures />
      <ViewTab view="simple" />
    </>
  );
}
