import { createHash, createHmac } from "node:crypto";

/*
 * Cloudflare R2, spoken to directly: it takes Amazon's S3 requests, signed (SigV4). Signing is
 * these few lines, so the site doesn't carry Amazon's whole library for five kinds of request.
 *   media     public, at media.kaythekreative.dev: the sizes the site shows
 *   private   originals and the studio's own files; only a signed request can read them
 */

export type Bucket = "media" | "private";

// the folder the studio keeps its own files in. Another name gives a second studio to test in, apart from Kay's
export const HOME = process.env.STUDIO_HOME ?? "studio";

const env = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is missing. It belongs in .env.local here, and in Vercel's environment variables.`);
  return v;
};
export const stored = () => Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

const bucketName = (b: Bucket) => env(b === "media" ? "R2_BUCKET_MEDIA" : "R2_BUCKET_PRIVATE");
const hash = (x: string | Uint8Array) => createHash("sha256").update(x).digest("hex");
const mac = (key: string | Uint8Array, x: string) => createHmac("sha256", key).update(x).digest();
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

type Query = Record<string, string>;
const queryOf = (q: Query) =>
  Object.entries(q)
    .map(([k, v]) => `${enc(k)}=${enc(v)}`)
    .sort()
    .join("&");

function sign(method: string, host: string, path: string, query: Query, headers: Query, body: string, now: string) {
  const day = now.slice(0, 8);
  const scope = `${day}/auto/s3/aws4_request`;
  const names = Object.keys(headers).sort();
  const asked = [method, path, queryOf(query), ...names.map((n) => `${n}:${headers[n].trim()}`), "", names.join(";"), body].join("\n");
  const key = ["auto", "s3", "aws4_request"].reduce<Uint8Array>((k, x) => mac(k, x), mac(`AWS4${env("R2_SECRET_ACCESS_KEY")}`, day));
  return Buffer.from(mac(key, ["AWS4-HMAC-SHA256", now, scope, hash(asked)].join("\n"))).toString("hex");
}

const stamp = () => new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
const credential = (now: string) => `${env("R2_ACCESS_KEY_ID")}/${now.slice(0, 8)}/auto/s3/aws4_request`;
const hostName = () => `${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`;
const pathOf = (bucket: Bucket, key: string) => `/${[bucketName(bucket), ...key.split("/").filter(Boolean)].map(enc).join("/")}`;

type Options = { query?: Query; headers?: Query; body?: string | Uint8Array<ArrayBuffer> };

/*
 * Connections drop, and the store has its moments: fetch, asked again a few times with a longer
 * wait each time. The whole answer is read here, so one cut off halfway counts as dropped too.
 */
const again = new Set([429, 500, 502, 503, 504]);
export async function steady(url: string, init: RequestInit, tries = 5): Promise<Response> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, init);
      const body = await r.arrayBuffer();
      if (!again.has(r.status) || i >= tries) return new Response(body.byteLength ? body : null, { status: r.status, headers: r.headers });
    } catch (e) {
      if (i >= tries) throw e;
    }
    await new Promise((done) => setTimeout(done, 250 * 2 ** i * (0.5 + Math.random())));
  }
}

export async function r2(method: "GET" | "PUT" | "DELETE" | "HEAD", bucket: Bucket, key: string, { query = {}, headers = {}, body }: Options = {}) {
  const host = hostName();
  const path = pathOf(bucket, key);
  const now = stamp();
  const sum = hash(body ?? "");
  const signed: Query = { host, "x-amz-content-sha256": sum, "x-amz-date": now, ...headers };
  const signature = sign(method, host, path, query, signed, sum, now);
  const sent = Object.fromEntries(Object.entries(signed).filter(([k]) => k !== "host")); // fetch sets that one itself
  const q = queryOf(query);
  // a save that only lands on a certain version isn't repeated blindly: the first may have landed (see change)
  const once = "if-match" in headers || "if-none-match" in headers;
  const url = `https://${host}${path}${q && `?${q}`}`;
  const init: RequestInit = {
    method,
    body,
    cache: "no-store",
    headers: { ...sent, authorization: `AWS4-HMAC-SHA256 Credential=${credential(now)}, SignedHeaders=${Object.keys(signed).sort().join(";")}, Signature=${signature}` },
  };
  return steady(url, init, once ? 1 : undefined);
}

export class StoreError extends Error {}
const ok = async (r: Response, what: string) => {
  if (!r.ok) throw new StoreError(`${what}: the store said ${r.status}. ${(await r.text()).match(/<Message>(.*?)<\/Message>/)?.[1] ?? ""}`.trim());
  return r;
};

export async function put(bucket: Bucket, key: string, body: string | Uint8Array<ArrayBuffer>, type: string, forever = false) {
  const headers: Query = { "content-type": type };
  if (forever) headers["cache-control"] = "public, max-age=31536000, immutable"; // a key is never used twice
  await ok(await r2("PUT", bucket, key, { body, headers }), `Saving ${key}`);
}
export const get = async (bucket: Bucket, key: string) => Buffer.from(await (await ok(await r2("GET", bucket, key), `Reading ${key}`)).arrayBuffer());
export const remove = async (bucket: Bucket, key: string) => void (await ok(await r2("DELETE", bucket, key), `Removing ${key}`));

// an address the browser can send one file to, for ten minutes
export function uploadAddress(bucket: Bucket, key: string, type: string) {
  const host = hostName();
  const path = pathOf(bucket, key);
  const now = stamp();
  const headers = { "content-type": type, host };
  const query: Query = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": credential(now),
    "X-Amz-Date": now,
    "X-Amz-Expires": "600",
    "X-Amz-SignedHeaders": Object.keys(headers).sort().join(";"),
  };
  const signature = sign("PUT", host, path, query, headers, "UNSIGNED-PAYLOAD", now);
  return `https://${host}${path}?${queryOf(query)}&X-Amz-Signature=${signature}`;
}
