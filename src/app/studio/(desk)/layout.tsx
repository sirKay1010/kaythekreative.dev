import { signOut } from "@/app/studio/actions";
import Desk from "@/components/studio/Desk";
import TopBar from "@/components/studio/TopBar";
import { VideoWatch } from "@/components/studio/VideoCards";
import { readList } from "@/lib/studio/catalogue";
import { waiting } from "@/lib/studio/remake";
import { requireKay } from "@/lib/studio/session";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  await requireKay();
  const [draft, live] = await Promise.all([readList("draft"), readList("live")]);
  const binned = draft.shoots.reduce((n, s) => n + [...s.photos, ...s.videos].filter((x) => x.binned).length, 0);
  return (
    <Desk>
      <VideoWatch waiting={waiting(draft)} />
      <TopBar changes={draft.rev - live.rev} binned={binned} />
      <main className="mx-auto max-w-[96rem] px-4 pb-32 pt-24 md:px-8 md:pt-28">{children}</main>
      <footer className="px-4 pb-10 text-center text-sm md:px-8">
        <form action={signOut}>
          <button className="px-2 py-2 text-kre-dim underline-offset-4 hover:text-kre-gold hover:underline">Sign out</button>
        </form>
      </footer>
    </Desk>
  );
}
