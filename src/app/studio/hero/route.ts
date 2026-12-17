import { revalidateTag } from "next/cache";
import { change } from "@/lib/studio/catalogue";
import { developHero } from "@/lib/studio/photos";
import { get } from "@/lib/studio/r2";
import { secret } from "@/lib/studio/remake";
import { turnAway } from "@/lib/studio/session";
import { newHero } from "@/lib/studio/types";
import { WORK_TAG } from "@/lib/work";

/* A photo of Kay has reached the private bucket: make its sizes, and keep it as one the kreative side can open on */

export const maxDuration = 60;

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  const { key, original, name } = (await request.json()) as Record<string, string | undefined>;
  if (!key || !original || !/^p\/hero\/[a-z0-9-]+$/.test(key) || !/^originals\/hero\/[a-z0-9-]+\.(jpg|png|webp)$/.test(original))
    return Response.json({ error: "Something was missing from that upload." }, { status: 400 });
  try {
    const id = secret();
    const made = await developHero(await get("private", original), key);
    await change((list) => void (list.heroes = [...(list.heroes ?? []), newHero({ id, key, original, name: String(name ?? "").slice(0, 120), ...made })]), true);
    revalidateTag(WORK_TAG, { expire: 0 });
    return Response.json({ id });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "That photo could not be developed. A JPEG, PNG or WebP works best." }, { status: 500 });
  }
}
