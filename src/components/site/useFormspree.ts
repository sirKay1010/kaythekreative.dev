"use client";

import { useState, type FormEvent } from "react";

/*
 * Sends a form to Kay's inbox through Formspree, and says where it has got to. The subject is
 * worked out from what was filled in; `minMs` keeps "sending" up at least that long, for a form
 * that shows something while it sends.
 */

const FORMSPREE = "https://formspree.io/f/meozlqpg";

export type SendState = "idle" | "sending" | "sent" | "error";

export function useFormspree(subject: (data: FormData) => string, minMs = 0) {
  const [state, setState] = useState<SendState>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    data.set("_subject", subject(data).trim());
    setState("sending");
    const wait = new Promise((r) => setTimeout(r, minMs));
    try {
      const res = await fetch(FORMSPREE, { method: "POST", body: data, headers: { Accept: "application/json" } });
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
