/*
 * Remembers which view of the site someone picked (src/lib/view.ts). The page posts here once it has
 * switched by itself. The welcome's choices are also plain links to here, so a press before the page's
 * script has arrived, on a slow line, still works: it sets the choice and goes back to the same page.
 */
const cookie = (request: Request) => {
  const view = new URL(request.url).searchParams.get("to") === "simple" ? "simple" : "kreative";
  return `view=${view}; Path=/; Max-Age=31536000; SameSite=Lax`;
};

export function POST(request: Request) {
  return new Response(null, { status: 204, headers: { "Set-Cookie": cookie(request), "Cache-Control": "no-store" } });
}

export function GET(request: Request) {
  // back to where they were, if that was on this site
  let back = "/";
  try {
    const from = new URL(request.headers.get("referer") ?? "");
    if (from.host === request.headers.get("host") && !from.pathname.startsWith("//")) back = from.pathname + from.search;
  } catch {}
  return new Response(null, { status: 303, headers: { Location: back, "Set-Cookie": cookie(request), "Cache-Control": "no-store" } });
}
