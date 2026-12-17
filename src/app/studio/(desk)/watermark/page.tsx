import WatermarkDesk, { Leftover } from "@/components/studio/WatermarkDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { alive, marksOf, toMark } from "@/lib/studio/types";

export default async function WatermarkPage() {
  await requireKay();
  const list = await readList("draft");
  const photos = list.shoots.flatMap((s) => alive(s.photos));
  const videos = list.shoots.flatMap((s) => alive(s.videos));
  const want = list.watermark?.id ?? "";
  const all = toMark(list);
  const making = all.filter((x) => x.video && videos.find((v) => v.id === x.id)?.next?.mark === want).length;
  // one wide and one tall, to see it both ways
  const samples = [photos.find((p) => p.w > p.h), photos.find((p) => p.h > p.w)].flatMap((p) => (p ? [{ id: p.id, w: p.w, h: p.h, tone: p.tone }] : []));
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Watermark</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">Keep as many as you like and use one at a time. It goes into every photo and video on the site, and into whatever you add later. Your originals stay clean, so you can change it or take it off.</p>
      {!list.watermark && <Leftover left={all.length - making} />}
      <WatermarkDesk used={list.watermark ?? null} marks={marksOf(list)} samples={samples} photos={photos.length} videos={videos.length} left={all.length - making} making={making} />
    </>
  );
}
