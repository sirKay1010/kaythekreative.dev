"use client";

import { creditShoot } from "@/app/studio/actions";
import { CREDIT_FIELDS, type Credits } from "@/lib/studio/types";
import { Words } from "./fields";

/* The credits shown around a shoot's videos on the filmmaking page. Each saves as Kay leaves it; one left empty doesn't show */
export default function CreditFields({ shoot, credits = {} }: { shoot: string; credits?: Credits }) {
  const line = "border-b border-kre-ink/15 py-1 text-base rounded-none";
  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
      {CREDIT_FIELDS.map(([field, label, hint, lines]) => (
        <div key={field} className={lines > 1 ? "sm:col-span-2 lg:col-span-1" : ""}>
          <span className="block text-sm text-kre-dim">{label}</span>
          <Words
            value={credits[field] ?? ""}
            label={label}
            placeholder={hint || "Left empty, it doesn't show"}
            lines={lines > 1 ? lines : undefined}
            onSave={(v) => creditShoot(shoot, field, v || null)}
            className={`${line} ${lines > 1 ? "resize-none" : ""}`}
          />
        </div>
      ))}
    </div>
  );
}
