import type { Greeting } from "./studio/types";

/*
 * The two views of the site (Kay's idea, 24 December 2026): the kreative experience, which is the site as
 * it is, and the simple view, the same pages and words with the fun and the motion taken out.
 *
 * The choice is a cookie, so the server can answer with the right pages at the same address: with
 * view=simple, next.config.ts sends /engineer to src/app/simple/engineer, and so on. The simple pages
 * are their own, not the full ones with things hidden, so they stay light. Without the cookie it is
 * someone's first visit, and the welcome shows (Welcome.tsx).
 */
export type View = "kreative" | "simple";

export const SHOWN = "kay:view-shown"; // a view's pages are on screen (ViewTab says so)

export const viewNow = (): View => (/(?:^|; )view=simple/.test(document.cookie) ? "simple" : "kreative");

// set here so the next page asked for is already the right one, and again by the server (/view), as
// Safari forgets a cookie a page sets by itself after a week
export const remember = (view: View) => {
  document.cookie = `view=${view}; path=/; max-age=31536000; samesite=lax`;
  fetch(`/view?to=${view}`, { method: "POST", keepalive: true }).catch(() => {});
};

/** Puts the other view's pages in place, at the same address and with no reload. Remember the choice first. */
export const swapTo = (view: View, refresh: () => void) =>
  new Promise<void>((arrived) => {
    const slow = window.setTimeout(() => window.location.reload(), 9000); // the choice is remembered, so this does it too
    const shown = (e: Event) => {
      if ((e as CustomEvent<View>).detail !== view) return;
      window.clearTimeout(slow);
      window.removeEventListener(SHOWN, shown);
      arrived();
    };
    window.addEventListener(SHOWN, shown);
    refresh();
  });

// the parts both views' pages have, to come back to the one being read
const PARTS = ["work", "experience", "hire", "book", "contact"];
const reading = () => PARTS.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4).pop();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** From one view to the other: the page breathes out, and its twin comes in at the same part of it. */
export const changeTo = async (view: View, refresh: () => void) => {
  const page = document.documentElement;
  if (page.dataset.swap) return;
  const part = reading();
  remember(view);
  page.dataset.swap = "out";
  await wait(180);
  await swapTo(view, refresh);
  const to = part && document.getElementById(part);
  if (to) to.scrollIntoView({ behavior: "instant" });
  else window.scrollTo({ top: 0, behavior: "instant" });
  page.dataset.swap = "in";
  await wait(420);
  delete page.dataset.swap;
};

// a first visit gets the welcome from the first paint, so the page never flashes before it. Not in the
// studio, on the old site, on the privacy note (one page for both views), or where cookies are blocked (it would come back on every page), and search
// engines get the page itself
export const welcomeScript = `try{if(navigator.cookieEnabled&&!/bot|crawl|spider/i.test(navigator.userAgent)&&!/(?:^|; )view=/.test(document.cookie)&&!/^\\/(studio|old|privacy)(\\/|$)/.test(location.pathname))document.documentElement.dataset.welcome="first"}catch(e){}`;

// the studio asks for the welcome, full size and from the start, with the words being tried
export const TRY_WELCOME = "kay:try-welcome";
export const tryWelcome = (words: Greeting) => window.dispatchEvent(new CustomEvent(TRY_WELCOME, { detail: words }));

/** What <html data-welcome> says: up (first), going (a view was picked), leaving (its ground is lifting). */
export type Phase = "first" | "going" | "leaving";
export const welcoming = () => document.documentElement.dataset.welcome as Phase | undefined;
