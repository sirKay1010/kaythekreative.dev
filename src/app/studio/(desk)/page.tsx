import ShootRows, { type Row } from "@/components/studio/ShootRows";
import { counts } from "@/components/studio/frames";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { alive } from "@/lib/studio/types";

const ON_STRIP = 9; // as many frames as a wide screen has room for

export default async function Shoots() {
  await requireKay();
  const { shoots } = await readList("draft");
  const rows = shoots.map((s): Row => {
    const photos = alive(s.photos);
    const cover = photos.find((p) => p.id === s.cover);
    const front = cover ? [cover, ...photos.filter((p) => p !== cover)] : photos;
    return {
      id: s.id,
      title: s.title,
      sub: s.sub,
      year: s.year,
      shown: s.shown,
      soon: Boolean(s.soon),
      count: counts(s),
      note: s.note,
      inStory: s.shown && !s.soon && photos.some((p) => p.shown),
      frames: [
        ...front.slice(0, ON_STRIP).map(({ id, key, tone, w, h, pick, shown }) => ({ id, key, tone, w, h, pick, shown })),
        ...alive(s.videos)
          .slice(0, Math.max(0, ON_STRIP - front.length))
          .map((video) => ({ id: video.id, video })),
      ],
    };
  });
  return (
    <>
      <h1 className="type-kre-h1 mb-8">On the table</h1>
      <ShootRows rows={rows} />
    </>
  );
}
