import HeroDesk from "@/components/studio/HeroDesk";
import { readList } from "@/lib/studio/catalogue";
import { heroOrder } from "@/lib/studio/types";
import { requireKay } from "@/lib/studio/session";

export default async function HeroPhotoPage() {
  await requireKay();
  const list = await readList("draft");
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Hero</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">The photos of you the kreative side goes through. Any photo works: a whole one fills the viewfinder, and one cut out of its background stands in front of the sun.</p>
      <HeroDesk heroes={list.heroes ?? []} order={heroOrder(list)} play={list.heroPlay ?? null} />
    </>
  );
}
