"use client";

import { emptyBin } from "@/app/studio/actions";
import { useDesk } from "./Desk";
import { Sure } from "./fields";

/* Everything in the bin, from every shoot, out of the stores for good */
export default function EmptyBin({ count }: { count: number }) {
  const { run } = useDesk();
  return (
    <div className="mb-12">
      <Sure ask={`Empty the bin (${count})`} sure={`Yes, delete all ${count} for good`} onSure={() => run(() => emptyBin(null))} />
    </div>
  );
}
