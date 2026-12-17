import Link from "next/link";
import { notFound } from "next/navigation";
import ShootDesk from "@/components/studio/ShootDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { alive } from "@/lib/studio/types";

export default async function ShootPage({ params }: { params: Promise<{ shoot: string }> }) {
  await requireKay();
  const { shoot: id } = await params;
  const { shoots, sets } = await readList("draft");
  const s = shoots.find((x) => x.id === id);
  if (!s) notFound();
  const photos = alive(s.photos);
  const videos = alive(s.videos);
  return (
    <>
      <Link href="/studio" className="mb-6 inline-block py-1 text-sm text-kre-dim hover:text-kre-gold">
        ← Every shoot
      </Link>
      <ShootDesk shoot={{ ...s, photos, videos }} sets={sets} binned={s.photos.length + s.videos.length - photos.length - videos.length} />
    </>
  );
}
