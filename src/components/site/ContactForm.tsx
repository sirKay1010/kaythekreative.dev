"use client";

import Link from "next/link";
import { mail, privacyLinks } from "@/lib/content";
import { useFormspree } from "./useFormspree";

const COPY = {
  ask: "What are we building?",
  cta: "Send the brief",
  placeholder: "E.g. a payments dashboard, a launch site, an assistant that answers on WhatsApp... Timeline and budget help.",
  sent: "Brief received. I'll reply within two working days.",
};

/* The engineering side's request for a build. The kreative side has the call sheet (CallSheet.tsx) */
export default function ContactForm() {
  const c = COPY;
  const { state, onSubmit } = useFormspree("engineer", (data) => String(data.get("name") ?? ""));

  const field = "w-full border border-eng-line bg-eng-raise/60 px-4 py-3.5 font-mono text-sm text-eng-ink placeholder:text-eng-dim focus:border-eng-accent focus:outline-none";
  const label = "mb-2 block type-label text-eng-dim";

  if (state === "sent") {
    return (
      <p role="status" className="border border-eng-accent/50 p-6 font-mono text-sm text-eng-accent">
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
      <input type="hidden" name="side" value="engineer" />
      {/* a trap for bots: people never see it, and Formspree drops any message that fills it in */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={state === "sending"}
          className="bg-eng-mark px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-graphite transition hover:bg-eng-ink disabled:opacity-60"
        >
          {state === "sending" ? "Sending..." : c.cta}
        </button>
        {state === "error" && (
          <p role="alert" className="text-sm text-rec-ink">
            That didn&apos;t send. Email me directly at {mail.engineer.address}.
          </p>
        )}
      </div>
      <Link href="/privacy" className="w-fit text-xs text-eng-dim underline underline-offset-4 hover:text-eng-accent">
        {privacyLinks.form}
      </Link>
    </form>
  );
}
