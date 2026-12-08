"use client";

import { useState } from "react";
import type { Side } from "@/lib/content";

const FORMSPREE = "https://formspree.io/f/meozlqpg";

const COPY: Record<Side, { prefix: string; ask: string; cta: string; placeholder: string; sent: string }> = {
  engineer: {
    prefix: "[Build]",
    ask: "What are we building?",
    cta: "Send the brief",
    placeholder: "E.g. a payments dashboard, a launch site, an assistant that answers on WhatsApp... Timeline and budget help.",
    sent: "Brief received. I'll reply within two working days.",
  },
  kreative: {
    prefix: "[Kreate]",
    ask: "What are we making?",
    cta: "Book the shoot",
    placeholder: "E.g. portraits, a product launch, an event, a short film... Dates and location help.",
    sent: "Got it. I'll be in touch about dates soon.",
  },
};

export default function ContactForm({ side }: { side: Side }) {
  const c = COPY[side];
  const eng = side === "engineer";
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    data.set("_subject", `${c.prefix} ${data.get("name") ?? ""}`.trim());
    setState("sending");
    try {
      const res = await fetch(FORMSPREE, { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setState("sent");
    } catch {
      setState("error");
    }
  }

  const field = eng
    ? "w-full border border-eng-line bg-eng-raise/60 px-4 py-3.5 font-mono text-sm text-eng-ink placeholder:text-eng-dim/70 focus:border-eng-accent focus:outline-none"
    : "w-full rounded-2xl border border-kre-ink/15 bg-kre-raise/70 px-4 py-3.5 text-base text-kre-ink placeholder:text-kre-dim/70 focus:border-kre-gold focus:outline-none";
  const label = eng ? "mb-2 block font-mono text-[11px] uppercase tracking-[0.2em] text-eng-dim" : "mb-2 block text-sm text-kre-dim";

  if (state === "sent") {
    return (
      <p role="status" className={eng ? "border border-eng-accent/50 p-6 font-mono text-sm text-eng-accent" : "rounded-2xl border border-kre-gold/40 p-6 font-serif text-xl italic text-kre-gold"}>
        {c.sent}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label>
          <span className={label}>Name</span>
          <input required name="name" maxLength={100} autoComplete="name" className={field} />
        </label>
        <label>
          <span className={label}>Email</span>
          <input required type="email" name="email" maxLength={200} autoComplete="email" className={field} />
        </label>
      </div>
      <label>
        <span className={label}>{c.ask}</span>
        <textarea required name="message" rows={5} maxLength={5000} placeholder={c.placeholder} className={`${field} resize-y`} />
      </label>
      <input type="hidden" name="side" value={side} />
      {/* a trap for bots: people never see it, and Formspree drops any message that fills it in */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={state === "sending"}
          className={
            eng
              ? "bg-eng-mark px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-eng-bg transition hover:bg-eng-ink disabled:opacity-60"
              : "rounded-full bg-kre-ink px-7 py-3.5 text-sm font-medium text-kre-bg transition hover:bg-kre-gold disabled:opacity-60"
          }
        >
          {state === "sending" ? "Sending..." : c.cta}
        </button>
        {state === "error" && (
          <p role="alert" className="text-sm text-[#ff8a7a]">
            That didn&apos;t send. Email me directly at sirkay1001@gmail.com.
          </p>
        )}
      </div>
    </form>
  );
}
