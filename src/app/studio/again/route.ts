import { revalidateTag } from "next/cache";
import { remakePhoto, remakeVideo } from "@/lib/studio/remake";
import { turnAway } from "@/lib/studio/session";
import type { Box } from "@/lib/studio/types";
import { WORK_TAG } from "@/lib/work";

/* Makes one photo or video again from its original, with the blurs it is given and the watermark as it is now */

export const maxDuration = 60;

const part = (x: unknown) => Math.min(1, Math.max(0, Number(x) || 0));
const box = (b: Partial<Box>): Box => {
  const [x, y] = [part(b.x), part(b.y)];
  return { x, y, w: Math.min(1 - x, part(b.w)), h: Math.min(1 - y, part(b.h)) };
};

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  const { shoot, id, video, blurs } = (await request.json()) as { shoot?: string; id?: string; video?: boolean; blurs?: Partial<Box>[] };
  if (!shoot || !id) return Response.json({ error: "Which one was missing. Reload the page and try again." }, { status: 400 });
  try {
    if (video) await remakeVideo(shoot, id);
    else await remakePhoto(shoot, id, Array.isArray(blurs) ? blurs.slice(0, 40).map(box).filter((b) => b.w > 0.002 && b.h > 0.002) : undefined);
    revalidateTag(WORK_TAG, { expire: 0 });
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "That one could not be made again." }, { status: 500 });
  }
}
