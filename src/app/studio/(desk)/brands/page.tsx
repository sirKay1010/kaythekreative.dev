import BrandsDesk from "@/components/studio/BrandsDesk";
import { readList } from "@/lib/studio/catalogue";
import { requireKay } from "@/lib/studio/session";

export default async function BrandsPage() {
  await requireKay();
  const list = await readList("draft");
  return (
    <>
      <h1 className="type-kre-h1 mb-4">Brands</h1>
      <p className="type-body mb-10 max-w-2xl text-kre-dim">
        The logos of who you&apos;ve worked with, in a strip just under each side&apos;s hero. One on the site shows there, in this order, once it has a logo.
      </p>
      <BrandsDesk brands={list.brands ?? []} />
    </>
  );
}
