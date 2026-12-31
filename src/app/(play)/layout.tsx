import TurnOver from "@/components/site/TurnOver";
import KeepPictures from "@/components/site/KeepPictures";
import ViewTab from "@/components/site/ViewTab";

// The kreative experience: the site as Kay made it. Its simple twin is in ../simple
export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <KeepPictures />
      <ViewTab view="kreative" />
      <TurnOver />
    </>
  );
}
