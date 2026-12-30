import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { goodPass, newPass, PASS_SECONDS } from "./auth.ts";
import { HOME, r2, remove, StoreError } from "./r2.ts";

/*
 * Who is at the studio's door. Every studio page, action and upload asks here for itself
 * (requireKay, or isKay where a redirect makes no sense): hiding a button is not a lock.
 */

const secure = process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL);
const COOKIE = secure ? "__Host-studio" : "studio";

export const isKay = async () => goodPass((await cookies()).get(COOKIE)?.value);
export async function requireKay() {
  if (!(await isKay())) redirect("/studio/sign-in");
}
// the same for the studio's own addresses, which only its own pages may call
export async function turnAway(request: Request) {
  if (!(await isKay())) return Response.json({ error: "Sign in again." }, { status: 401 });
  const from = request.headers.get("origin");
  return from && new URL(from).host !== request.headers.get("host") ? Response.json({ error: "Not from here." }, { status: 403 }) : null;
}
export async function letIn() {
  (await cookies()).set(COOKIE, newPass(), { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: PASS_SECONDS });
}
export async function letOut() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: 0 });
}

// Guessing is slowed down: after eight wrong passwords, a visitor waits out a quarter of an hour.
// A guess is counted before it is looked at, and a count only lands on the one it was made from, so
// a hundred sent at the same moment are a hundred guesses and not one. Only a scrambled form of
// their address is kept, and it goes when the right password comes in.
const MOST = 8;
const WAIT = 15 * 60 * 1000;
type Tries = { n: number; since: number };

export async function guess(): Promise<{ wait: string } | { right: () => Promise<void> }> {
  const h = await headers();
  const who = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "here";
  const file = `${HOME}/tries/${createHash("sha256").update(`${process.env.STUDIO_SECRET}.${who}`).digest("hex").slice(0, 32)}.json`;
  for (let i = 0; i < 4; i++) {
    const r = await r2("GET", "private", file);
    if (!r.ok && r.status !== 404) throw new StoreError(`Counting the tries: the store said ${r.status}.`);
    const tag = r.ok ? (r.headers.get("etag")?.replace(/^W\//, "") ?? null) : null;
    const kept = r.ok ? ((await r.json()) as Tries) : null;
    const now = kept && Date.now() - kept.since < WAIT ? kept : { n: 0, since: Date.now() };
    if (now.n >= MOST) {
      const minutes = Math.max(1, Math.ceil((now.since + WAIT - Date.now()) / 60000));
      return { wait: `Too many wrong passwords. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` };
    }
    const counted = await r2("PUT", "private", file, {
      body: JSON.stringify({ n: now.n + 1, since: now.since }),
      headers: { "content-type": "application/json", ...(tag ? { "if-match": tag } : { "if-none-match": "*" }) },
    });
    if (counted.ok) return { right: () => remove("private", file) };
    if (counted.status !== 412 && counted.status !== 409) throw new StoreError(`Counting the tries: the store said ${counted.status}.`);
    await new Promise((done) => setTimeout(done, 80 * (i + 1) * (0.5 + Math.random())));
  }
  return { wait: "Too many tries at once. Give it a moment and try again." };
}
