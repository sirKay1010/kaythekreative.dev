import BookingDesk from "@/components/studio/BookingDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";
import { offersOf } from "@/lib/work";

export default async function BookingPage() {
  await requireKay();
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Booking</h1>
      <p className="type-body mb-10 max-w-2xl text-kre-dim">
        The four cards under “What I&apos;m booked for”. Type straight on one to change it. The small line at its foot is who you did it for, and doesn&apos;t show while it&apos;s empty. It goes live when you publish.
      </p>
      <BookingDesk offers={offersOf(await readList("draft"))} />
    </>
  );
}
