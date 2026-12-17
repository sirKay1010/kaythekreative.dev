import SetRows from "@/components/studio/SetRows";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { alive } from "@/lib/studio/types";

export default async function Film() {
  await requireKay();
  const { shoots, sets } = await readList("draft");
  const videos = shoots.flatMap((s) => alive(s.videos).map((video) => ({ shoot: s.id, from: s.shown ? s.title : `${s.title}, put away`, video })));
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Film</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">The sets on the filmmaking page, in the order it shows them. Add a video from inside its shoot.</p>
      <SetRows groups={sets.map((set) => ({ set, videos: videos.filter((v) => v.video.set === set.id) }))} />
    </>
  );
}
