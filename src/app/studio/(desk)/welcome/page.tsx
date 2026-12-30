import WelcomeDesk from "@/components/studio/WelcomeDesk";
import { welcome } from "@/lib/content";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";

export default async function WelcomePage() {
  await requireKay();
  const { welcome: mine } = await readList("draft");
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Welcome</h1>
      <p className="type-body mb-10 max-w-xl text-kre-dim">What people meet on their first visit, once. Pick which of the two they get, and change the words whenever you like, for Christmas or a new year. It goes live when you publish.</p>
      <WelcomeDesk saved={{ ...welcome, ...mine }} />
    </>
  );
}
