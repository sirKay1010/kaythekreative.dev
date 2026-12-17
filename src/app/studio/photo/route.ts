import { revalidateTag } from "next/cache";
import { change, readList } from "@/lib/studio/catalogue";
import { clean, develop } from "@/lib/studio/photos";
import { get } from "@/lib/studio/r2";
import { retire } from "@/lib/studio/remake";
import { isKay, turnAway } from "@/lib/studio/session";
import { unused } from "@/lib/studio/types";
import { WORK_TAG } from "@/lib/work";

/*
 * A photo's original has reached the private bucket: make the site's sizes from it, with the
 * watermark, and put it in its shoot, or on a video as its cover. A route of its own rather than
 * an action, because the browser runs actions one at a time and photos are developed a few at once.
 */

export const maxDuration = 60;

const KEY = /^p\/[a-z0-9-]+\/[a-z0-9-]+$/;
const ORIGINAL = /^originals\/[a-z0-9-]+\/[a-z0-9-]+\.(jpg|png|webp)$/;

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  const { shoot, key, original, video, turn: sent } = (await request.json()) as Record<string, string | undefined>;
  const turn = Number(sent) || Date.now() * 1000;
  if (!shoot || !key || !original || !KEY.test(key) || !ORIGINAL.test(original)) return Response.json({ error: "Something was missing from that upload." }, { status: 400 });

  try {
    const watermark = (await readList("draft")).watermark ?? null;
    const mark = watermark?.id ?? "";
    const { w, h, tone } = await develop(await get("private", original), key, { mark: watermark });
    await change((list) => {
      const s = list.shoots.find((x) => x.id === shoot);
      if (!s) throw new Error("That shoot isn't in the studio any more.");
      if (video) {
        const v = s.videos.find((x) => x.id === video);
        if (!v) throw new Error("That video isn't in the studio any more.");
        if (v.poster) retire(list, { key: v.poster.key, w: v.poster.w, original: v.poster.original });
        v.poster = { key, w, original, mark };
        return;
      }
      const n = s.photos.length + 1;
      const id = unused(`${s.id}-${String(n).padStart(2, "0")}`, s.photos.map((p) => p.id));
      let to = s.photos.length;
      while (to > 0 && (s.photos[to - 1].turn ?? 0) > turn) to--;
      s.photos.splice(to, 0, { id, key, original, w, h, tone, title: "", alt: "", shown: true, pick: false, binned: false, turn, mark });
    });
    revalidateTag(WORK_TAG, { expire: 0 });
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "That photo could not be developed." }, { status: 500 });
  }
}

// a photo as Kay took it, with no blur and no watermark: what he blurs on, and tries a watermark on
export async function GET(request: Request) {
  if (!(await isKay())) return new Response("Sign in again.", { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  const photo = (await readList("draft")).shoots.flatMap((s) => s.photos).find((p) => p.id === id);
  if (!photo) return new Response("That photo isn't in the studio.", { status: 404 });
  return new Response(new Uint8Array(await clean(await get("private", photo.original))), { headers: { "content-type": "image/webp", "cache-control": "private, max-age=3600" } });
}
