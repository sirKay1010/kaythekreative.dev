import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { goodPass, newPass, PASS_SECONDS } from "./auth.ts";
import { HOME, put, r2, remove } from "./r2.ts";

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
// Only a scrambled form of their address is kept, and it goes when the right password comes in.
const MOST = 8;
const WAIT = 15 * 60 * 1000;
type Tries = { n: number; since: number };

export async function tries() {
  const h = await headers();
  const who = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "here";
  const file = `${HOME}/tries/${createHash("sha256").update(`${process.env.STUDIO_SECRET}.${who}`).digest("hex").slice(0, 32)}.json`;
  const r = await r2("GET", "private", file);
  const kept = r.ok ? ((await r.json()) as Tries) : null;
  const now = kept && Date.now() - kept.since < WAIT ? kept : { n: 0, since: Date.now() };
  return {
    tooMany: now.n >= MOST,
    minutes: Math.max(1, Math.ceil((now.since + WAIT - Date.now()) / 60000)),
    wrong: () => put("private", file, JSON.stringify({ n: now.n + 1, since: now.since }), "application/json"),
    right: async () => {
      if (kept) await remove("private", file);
    },
  };
}
