import HeroDesk from "@/components/studio/HeroDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";

export default async function HeroPhotoPage() {
  await requireKay();
  const { heroes = [], hero = null } = await readList("draft");
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Hero</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">The photo of you the kreative side opens on. Any photo works: a whole one fills the viewfinder, and one cut out of its background stands in front of the sun.</p>
      <HeroDesk heroes={heroes} used={heroes.some((h) => h.id === hero) ? hero : null} />
    </>
  );
}
