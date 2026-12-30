"use client";

import { useState, type FormEvent } from "react";
import { mail, type Side } from "@/lib/content";

/*
 * Sends a side's form to Kay's inbox through Formspree, and says where it has got to. The subject is that
 * side's word, then what is worked out from what was filled in; `minMs` keeps "sending" up at least that long, for a form
 * that shows something while it sends.
 */

// Which Formspree form each side sends to. Formspree decides the inbox, not this site: when the kreative side has a
// form of its own there, sending to kaythekreative1, its address goes here
const FORMS: Record<Side, string> = {
  engineer: "https://formspree.io/f/meozlqpg",
  kreative: "https://formspree.io/f/meozlqpg",
};

export type SendState = "idle" | "sending" | "sent" | "error";

export function useFormspree(side: Side, subject: (data: FormData) => string, minMs = 0) {
  const [state, setState] = useState<SendState>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    data.set("_subject", `${mail[side].subject} ${subject(data)}`.trim());
    setState("sending");
    const wait = new Promise((r) => setTimeout(r, minMs));
    try {
      const res = await fetch(FORMS[side], { method: "POST", body: data, headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      await wait;
      form.reset();
      setState("sent");
    } catch {
      await wait;
      setState("error");
    }
  }

  return { state, onSubmit };
}
