import { revalidateTag } from "next/cache";
import { change } from "@/lib/studio/catalogue";
import { developLogo } from "@/lib/studio/logos";
import { get } from "@/lib/studio/r2";
import { retireLogo, secret } from "@/lib/studio/remake";
import { turnAway } from "@/lib/studio/session";
import { BRAND_SIDES, slug, unused, type BrandSide } from "@/lib/studio/types";
import { WORK_TAG } from "@/lib/work";

/*
 * A logo has reached the private bucket: make the site's two pictures of it, and give it to the
 * brand it is for (a new logo for one already there), or to a new brand.
 */

export const maxDuration = 60;

export async function POST(request: Request) {
  const no = await turnAway(request);
  if (no) return no;
  const { original, brand, name, side } = (await request.json()) as Record<string, string | undefined>;
  if (!original || !/^originals\/logos\/[a-z0-9-]+\.(jpg|png|webp|svg)$/.test(original)) return Response.json({ error: "Something was missing from that upload." }, { status: 400 });
  const called = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!brand && !called) return Response.json({ error: "Give it a name first." }, { status: 400 });
  try {
    const key = `l/${original.replace(/^originals\/logos\/|\.\w+$/g, "").replace(/-[a-f0-9]{12}$/, "")}-${secret()}`;
    const logo = { ...(await developLogo(await get("private", original), key)), original };
    const id = await change((list) => {
      const all = list.brands ?? [];
      const was = brand ? all.find((b) => b.id === brand) : undefined;
      if (brand && !was) throw new Error("That brand isn't in the studio any more.");
      if (was) {
        if (was.logo) retireLogo(list, was.logo);
        was.logo = logo;
        return was.id;
      }
      const made = { id: unused(slug(called) || "brand", all.map((b) => b.id)), name: called, side: (BRAND_SIDES.some(([s]) => s === side) ? side : "engineer") as BrandSide, shown: true, logo };
      list.brands = [...all, made];
      return made.id;
    });
    revalidateTag(WORK_TAG, { expire: 0 });
    return Response.json({ id });
  } catch (e) {
    console.error(e);
    const said = e instanceof Error && /logo|brand/i.test(e.message) ? e.message : "That logo could not be made. A PNG or SVG with a see-through background works best.";
    return Response.json({ error: said }, { status: 500 });
  }
}
