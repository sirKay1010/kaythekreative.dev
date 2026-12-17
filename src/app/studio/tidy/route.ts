import { clearOld } from "@/lib/studio/remake";
import { turnAway } from "@/lib/studio/session";

/* Housekeeping, when the studio opens: clears some of what has been replaced, and says if there is more to clear */

export const maxDuration = 60;

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  try {
    return Response.json({ more: await clearOld() });
  } catch (e) {
    console.error(e);
    return Response.json({ more: false }); // it waits for the next visit
  }
}
