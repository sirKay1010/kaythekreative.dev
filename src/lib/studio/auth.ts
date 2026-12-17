import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/*
 * Kay's sign-in. The password itself is never kept, only what scrypt makes of it
 * (STUDIO_PASSWORD_HASH, written by `npm run studio:password`). Signing in gives the browser a
 * signed pass that lasts 30 days; a new password makes every older pass worthless.
 */

const COST = 2 ** 16;
const DAYS = 30;

const stretch = (password: string, salt: Buffer, cost: number) =>
  new Promise<Buffer>((done, fail) => scrypt(password.normalize("NFKC"), salt, 32, { N: cost, r: 8, p: 1, maxmem: 256 * cost * 8 }, (e, k) => (e ? fail(e) : done(k))));

// "scrypt.65536.<salt>.<hash>": dots, as a $ in an .env file means something else
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return ["scrypt", COST, salt.toString("base64url"), (await stretch(password, salt, COST)).toString("base64url")].join(".");
}

export async function rightPassword(password: string, kept: string) {
  const [kind, cost, salt, hash] = kept.split(".");
  if (kind !== "scrypt" || !hash) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await stretch(password, Buffer.from(salt, "base64url"), Number(cost));
  return want.length === got.length && timingSafeEqual(want, got);
}

export const hasPassword = () => Boolean(process.env.STUDIO_PASSWORD_HASH && process.env.STUDIO_SECRET);

const key = () => createHash("sha256").update(`${process.env.STUDIO_SECRET}.${process.env.STUDIO_PASSWORD_HASH}`).digest();
const seal = (until: string) => createHmac("sha256", key()).update(`studio.${until}`).digest();

export const PASS_SECONDS = DAYS * 24 * 60 * 60;
export const newPass = () => {
  const until = String(Date.now() + PASS_SECONDS * 1000);
  return `${until}.${seal(until).toString("base64url")}`;
};
export const goodPass = (pass: string | undefined) => {
  if (!pass || !hasPassword()) return false;
  const [until, mark] = pass.split(".");
  if (!mark || !(Number(until) > Date.now())) return false;
  const want = seal(until);
  const got = Buffer.from(mark, "base64url");
  return want.length === got.length && timingSafeEqual(want, got);
};
