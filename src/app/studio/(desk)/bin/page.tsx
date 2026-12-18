import BinRows from "@/components/studio/BinRows";
import EmptyBin from "@/components/studio/EmptyBin";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";

export default async function Bin() {
  await requireKay();
  const { shoots } = await readList("draft");
  const bins = shoots
    .map((s) => ({ shoot: s.id, title: s.title, photos: s.photos.filter((p) => p.binned), videos: s.videos.filter((v) => v.binned) }))
    .filter((b) => b.photos.length || b.videos.length);
  return (
    <>
      <h1 className="type-kre-h1 mb-4">The bin</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">{bins.length ? "Off the site, but still kept. Deleting one takes it out of the store for good." : "It's empty."}</p>
      {bins.length > 1 && <EmptyBin count={bins.reduce((n, b) => n + b.photos.length + b.videos.length, 0)} />}
      <BinRows bins={bins} />
    </>
  );
}
