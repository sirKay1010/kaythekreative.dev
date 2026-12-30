"use client";

import { useState } from "react";
import { firstOffers, writeOffer } from "@/app/studio/actions";
import type { Offer } from "@/lib/content";
import { OFFER_MOST, type OfferWord } from "@/lib/studio/types";
import { useDesk } from "./Desk";
import { Sure, Words } from "./fields";

/*
 * The cards in "What I'm booked for" (Kay, 30 December 2026: their words, and who each was for, are his to
 * change). They look as they do on the site, and he types on them. The letters stay, as the booking form knows
 * a card by its letter, and K is always the full Kay: both sides.
 */
const PROOF = { A: "A client, e.g. a brand you shot for", B: "A shoot, e.g. someone's portraits", C: "An event you covered", K: "A line about doing both" } as Record<string, string>;

export default function BookingDesk({ offers }: { offers: Offer[] }) {
  const { run } = useDesk();
  const [again, setAgain] = useState(0); // the first words put back: every box starts afresh
  const word = (o: Offer, k: OfferWord, label: string, more: { needed?: boolean; wrap?: boolean; placeholder?: string; className: string }) => (
    <Words key={`${k}${again}`} value={o[k]} label={`${label}, card ${o.code}`} most={OFFER_MOST[k]} onSave={(v) => writeOffer(o.code, { [k]: v })} {...more} />
  );
  return (
    <div className="grid gap-8">
      <ul className="grid gap-4 lg:grid-cols-2">
        {offers.map((o) => (
          <li key={o.code} className={`relative overflow-hidden rounded-3xl border p-7 md:p-9 ${o.code === "K" ? "border-rec/50" : "border-kre-ink/10 bg-kre-raise/60"}`}>
            {o.code === "K" && <span aria-hidden className="book-both absolute inset-0" />}
            <p aria-hidden className="relative font-serif text-6xl italic text-kre-gold/80">
              {o.code}
            </p>
            <div className="relative mt-4 grid gap-3">
              {word(o, "title", "Its name", { needed: true, wrap: true, className: "type-kre-h2 resize-none [field-sizing:content] min-h-0" })}
              {word(o, "body", "What it is", { needed: true, wrap: true, className: "type-body resize-none text-kre-ink/75 [field-sizing:content] min-h-[3.4em]" })}
              {word(o, "proof", "Who it was for", { placeholder: PROOF[o.code], className: "font-serif text-sm italic text-kre-dim" })}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-kre-dim">Each one saves when you press Enter or click away from it.</p>
      <div>
        <Sure ask="Put the first words back" sure="Yes, put them back" onSure={() => run(firstOffers, () => setAgain((n) => n + 1))} />
      </div>
    </div>
  );
}
