"use client";

import { useActionState } from "react";
import { signIn } from "@/app/studio/actions";

/*
 * The way in: the logo's frame, with its square cyan corners and its round gold ones, around one
 * field, and its red dot for the button. The frame is out of focus until there is something typed.
 */
export default function Door({ ready }: { ready: boolean }) {
  const [wrong, act, busy] = useActionState(signIn, null);
  const corner = "pointer-events-none absolute size-7 transition-[inset] duration-300";
  return (
    <main className="grid min-h-svh place-items-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="type-kre-h1 mb-10 text-center">Studio</h1>
        {ready ? (
          <form action={act}>
            <div className="group relative px-8 py-7">
              <span className={`${corner} -left-2 -top-2 border-l-2 border-t-2 border-eng-accent group-focus-within:left-0 group-focus-within:top-0`} />
              <span className={`${corner} -bottom-2 -left-2 border-b-2 border-l-2 border-eng-accent group-focus-within:bottom-0 group-focus-within:left-0`} />
              <span className={`${corner} -right-2 -top-2 rounded-tr-xl border-r-2 border-t-2 border-kre-gold group-focus-within:right-0 group-focus-within:top-0`} />
              <span className={`${corner} -bottom-2 -right-2 rounded-br-xl border-b-2 border-r-2 border-kre-gold group-focus-within:bottom-0 group-focus-within:right-0`} />
              <label className="block text-sm text-kre-dim" htmlFor="password">
                Password
              </label>
              <div className="flex items-center gap-3">
                <input id="password" name="password" type="password" required autoComplete="current-password" aria-describedby="wrong" className="min-w-0 flex-1 border-b border-kre-ink/25 bg-transparent py-2 text-lg outline-none focus:border-kre-gold" />
                <button disabled={busy} aria-label="Go in" className="grid size-11 shrink-0 place-items-center rounded-full border border-kre-ink/20 transition hover:border-rec-ink">
                  <span className={`size-3.5 rounded-full bg-rec ${busy ? "wip-rec" : ""}`} />
                </button>
              </div>
            </div>
            <p id="wrong" role="alert" className="mt-6 min-h-6 text-center text-sm text-rec-ink">
              {wrong}
            </p>
          </form>
        ) : (
          <p className="type-body text-center text-kre-dim">
            It has no password yet. In the project, run <code className="font-mono text-sm text-kre-ink">npm run studio:password</code>, then reload this page.
          </p>
        )}
      </div>
    </main>
  );
}
