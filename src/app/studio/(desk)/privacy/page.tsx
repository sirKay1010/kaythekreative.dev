import PrivacyDesk from "@/components/studio/PrivacyDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { noteOf } from "@/lib/work";

export default async function PrivacyPage() {
  await requireKay();
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Privacy</h1>
      <p className="type-body mb-10 max-w-2xl text-kre-dim">
        The privacy note, as people read it. Type straight on it, and press Enter in a part to begin a new paragraph. It says what the site really does, so keep it true. The date changes by itself, and it goes live when you publish.
      </p>
      <PrivacyDesk note={noteOf(await readList("draft"))} />
    </>
  );
}
