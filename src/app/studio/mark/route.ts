import { makeMark } from "@/lib/studio/photos";
import { put } from "@/lib/studio/r2";
import { secret } from "@/lib/studio/remake";
import { turnAway } from "@/lib/studio/session";

/*
 * Takes Kay's watermark file and makes it ready, for him to try out. Nothing on the site changes
 * until he uses it (putWatermark). It has a public address because Mux fetches it from there.
 */

export const maxDuration = 30;

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  try {
    const file = new Uint8Array(await request.arrayBuffer());
    if (!file.length || file.length > 4_000_000) return Response.json({ error: "That file is too big. Under 4 MB is plenty for a watermark." }, { status: 400 });
    const { png, w, h, solid } = await makeMark(file);
    const key = `p/mark/${secret()}`;
    await put("media", `${key}.png`, new Uint8Array(png), "image/png", true);
    return Response.json({ key, w, h, solid });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "That file couldn't be read as a picture. A PNG or an SVG works best." }, { status: 400 });
  }
}
