"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { kreativeHero as hero, landingPeek } from "@/lib/content";
import type { HeroPlay } from "@/lib/studio/types";
import Lens, { SHUTTER } from "./Lens";
import { Figure, preload, Scene, type HeroPhoto } from "./HeroPicture";

/*
 * The kreative hero, seen through the viewfinder: a frame set inside the page (after the shoot
 * day's), with the thirds, the camera's marks, and a low sun behind Kay. The title is at the top,
 * Kay in the middle and the words below. The sun follows Kay at every size: it sits with him, and
 * a mat the colour of the page covers whatever of it falls outside the frame.
 *
 * Kay keeps the photos in the studio (HeroPicture.tsx). Cut out of its background, one stands in
 * front of the sun; a whole one fills the frame, its own light in the sun's place. It goes through them
 * (Kay's idea) in his order, or at random, or keeps to one, as he says on the studio's Hero page: each
 * time, the camera pulls focus off him onto the title, the next comes in soft, and it finds him again.
 * Saving data, it keeps to the first.
 *
 * The focus is real. It looks about, finds Kay, and everything comes up sharp. Now and then it
 * tries the sax (or what is behind Kay, or the K), then comes back. Tap a word of the title, the paragraph or the empty dark to
 * focus there instead, and Kay goes soft. It is all done on the DOM in one loop, which sleeps
 * while the hero is off screen. With reduced motion everything stands still, in focus on Kay.
 */

const WORDS = hero.title.split(" ");

const FPS = 24;
const HUNT_MS = 420; // from setting off to locking
const AWAY_MS = 2600; // how long it stays wherever it was tapped
const TRY_MS = 1900; // how long it stays on something else when it goes there by itself
const REST_MS = 7000; // how long it stays on Kay before it does
const TURN_MS = 5000; // with more than one photo: how long it stays on Kay before the next
const PULL_MS = 650; // how long the focus takes to come right off him
// a change, slowly (Kay's call): the focus goes to the title and lets Kay go soft, the photo goes, the next comes in soft, then the camera finds him
const BREATHE_MS = 1400; // on the title, Kay soft, before he goes right out
const CLEAR_MS = 450; // after the change, before the next starts to come back
const SOFT_MS = 1300; // after the change, before the camera goes to him

type Target = ({ on: "kay" } | { on: "sax" } | { on: "word"; i: number } | { on: "title" } | { on: "body" } | { on: "dark"; x: number; y: number }) & { own?: boolean };

const KAY: Target = { on: "kay" };
// the viewfinder's frame, inside the page: the mat and the camera's marks both sit on it
const FRAME = "absolute inset-x-2.5 bottom-2.5 top-[4.25rem] md:inset-x-6 md:bottom-6 md:top-[4.75rem]";
const pad = (n: number) => String(n).padStart(2, "0");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const shuffle = <T,>(xs: T[]) => {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
};

// play: through them in Kay's order, or on in a new order each time round (the studio's Hero page)
export default function FocusHero({ photos, play = "random" }: { photos: HeroPhoto[]; play?: HeroPlay }) {
  const [shown, setShown] = useState(0);
  const [pulled, setPulled] = useState(false); // the focus right off, while the photo changes
  const photo = photos[shown];
  const order = useRef({ at: 0, next: [] as number[] }); // the rest, in a new order each time round
  const change = useRef<() => Promise<boolean>>(async () => false);
  const seconds = useRef(0); // the timecode runs on through the changes
  const spot = useRef<{ x: number; y: number; w: number; h: number } | null>(null); // where the square is, kept through them too
  const root = useRef<HTMLElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const figure = useRef<HTMLImageElement>(null);
  const haze = useRef<HTMLSpanElement>(null); // Kay gone soft in a whole photo, with what is behind him still sharp
  const body = useRef<HTMLParagraphElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const aim = useRef<(t: Target) => void>(() => {});
  const aimed = useRef<Target>(KAY); // what it is on, kept through a change
  // where the focus goes for a change: each word and the whole title, once a round, in a new order each time
  const deck = useRef<Target[]>([]);
  const draw = () => {
    if (!deck.current.length) {
      const was = aimed.current;
      const all = shuffle<Target>([...WORDS.map((_, i): Target => ({ on: "word", i, own: true })), { on: "title", own: true }]);
      const same = (t: Target) => t.on === was.on && (t.on !== "word" || (was.on === "word" && t.i === was.i));
      if (same(all[0])) all.push(all.shift()!); // never the same one twice running
      deck.current = all;
    }
    return deck.current.shift()!;
  };

  useEffect(() => {
    const el = root.current;
    const fig = figure.current;
    const mist = haze.current;
    const para = body.current;
    const sq = square.current;
    const tag = label.current;
    const tc = code.current;
    const title = words.current.filter((w) => w !== null); // kept, as the refs empty before the loop stops
    if (!el || !fig || !para || !sq || !tag || !tc) return;

    // what the square is on, in the hero's own pixels
    const box = (t: Target) => {
      if (t.on === "dark") return { x: t.x, y: t.y, w: 92, h: 92 };
      const o = el.getBoundingClientRect();
      if (t.on === "kay" || t.on === "sax") {
        const r = fig.getBoundingClientRect();
        const [x, y, w] = (t.on === "sax" && photo.sax) || photo.face;
        return { x: r.left - o.left + r.width * x, y: r.top - o.top + r.height * y, w: r.width * w, h: r.width * w };
      }
      if (t.on === "title") {
        const rs = title.map((w) => w.getBoundingClientRect());
        const [l, tp] = [Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top))];
        const [rt, bt] = [Math.max(...rs.map((r) => r.right)), Math.max(...rs.map((r) => r.bottom))];
        const air = (rs[0]?.height ?? 0) * 0.16;
        return { x: (l + rt) / 2 - o.left, y: (tp + bt) / 2 - o.top, w: rt - l + air * 2, h: bt - tp + air };
      }
      const r = (t.on === "word" ? title[t.i] : para).getBoundingClientRect();
      const air = t.on === "word" ? r.height * 0.16 : 28;
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width + air * 2, h: r.height + air };
    };

    // pull focus: how soft each thing is, for what the camera is looking at
    const soften = (t: Target) => {
      const soft = (n: HTMLElement, b: number) => {
        n.style.filter = b ? `blur(${b}px)` : "";
      };
      const near = t.on === "kay" || t.on === "sax";
      title.forEach((w, i) => soft(w, near || t.on === "title" ? 0 : t.on === "word" ? Math.abs(i - t.i) * 1.5 : t.on === "body" ? 5 : 8));
      const behind = t.on === "dark" && mist !== null; // looking past Kay, at the rest of the photo
      soft(fig, near || behind ? 0 : t.on === "dark" ? 8 : 5);
      if (mist) mist.style.opacity = behind ? "1" : "";
      soft(para, t.on === "dark" ? 3 : 0);
    };
    // how far off it is, as a lens would say; Kay it knows by name
    const name = (t: Target) => (t.on === "kay" ? "Kay, 2.0 m" : t.on === "sax" ? "1.8 m" : t.on === "word" ? `${(3.2 - t.i * 0.2).toFixed(1)} m` : t.on === "title" ? "3.1 m" : t.on === "body" ? "1.2 m" : "∞");

    let target: Target = KAY;
    const changed = spot.current !== null; // a new photo, not a new page
    const at = spot.current ?? box(target);
    spot.current = at;
    const place = () => {
      sq.style.width = `${at.w.toFixed(1)}px`;
      sq.style.height = `${at.h.toFixed(1)}px`;
      sq.style.transform = `translate3d(${(at.x - at.w / 2).toFixed(1)}px, ${(at.y - at.h / 2).toFixed(1)}px, 0)`;
    };

    if (still()) {
      const settle = () => {
        Object.assign(at, box(target));
        place();
      };
      tag.textContent = name(target);
      sq.dataset.on = target.on;
      sq.dataset.state = "lock";
      settle();
      document.fonts.ready.then(settle);
      window.addEventListener("resize", settle);
      return () => window.removeEventListener("resize", settle);
    }

    let since = 0; // when it was last given something to look at
    let locked = false;
    let looking = 0; // how many of its first looks it has had
    let raf = 0;
    let last = 0;
    let alive = true;
    let up = 0; // seconds since the page came on
    let changing = false;
    const turning = photos.length > 1 && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const set = (t: Target, now = performance.now()) => {
      target = aimed.current = t;
      since = now;
      locked = false;
      sq.dataset.state = "hunt";
      sq.dataset.on = t.on;
      tag.textContent = name(t);
    };
    aim.current = (t) => {
      looking = 9;
      set(t);
    };
    // a new photo: it comes in soft behind the title, and then the square comes down and finds him
    let back = 0;
    if (changed) {
      looking = 2;
      const was = aimed.current;
      if (was.on === "kay") set(KAY);
      else {
        set(was);
        changing = locked = true;
        sq.dataset.state = "lock";
        soften(was);
        back = performance.now() + SOFT_MS;
      }
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;
      seconds.current += dt / 1000;
      up += dt / 1000;
      const sec = seconds.current;
      const s = Math.floor(sec);
      tc.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor((sec % 1) * FPS))}`;

      const held = now - since;
      if (back && now >= back) {
        back = 0;
        changing = false;
        set(KAY, now);
      } else if (looking < 2) {
        // just switched on: it tries the dark, then finds Kay
        if (looking === 0 && up > 0.4) {
          set({ on: "dark", x: el.clientWidth * 0.2, y: el.clientHeight * 0.46 }, now);
          looking = 1;
        } else if (looking === 1 && held > 760) {
          set(KAY, now);
          looking = 2;
        }
      } else if (target.on === "kay") {
        if (turning && held > TURN_MS && !changing) {
          // onto the title, a word of it or all of it, and Kay goes soft: the photo changes behind that, and this loop starts again on the next
          changing = true;
          set(draw(), now);
          change.current().then((ok) => {
            if (ok || !alive) return;
            changing = false; // it couldn't be fetched: back to this one, and another time
            set(KAY);
          });
        } else if (!turning && held > REST_MS) set(photo.sax ? { on: "sax", own: true } : mist ? { on: "dark", x: el.clientWidth * 0.8, y: el.clientHeight * 0.4, own: true } : { on: "word", i: title.length - 1, own: true }, now);
      } else if (!changing && held > (target.own ? TRY_MS : AWAY_MS)) set(KAY, now);

      if (!locked && now - since > HUNT_MS) {
        locked = true;
        soften(target);
        sq.dataset.state = "lock";
      }

      // the square glides to it, a little wide until it locks
      const b = box(target);
      const k = 1 - Math.exp(-dt / (locked ? 45 : 85));
      const wide = locked ? 1 : 1.2;
      at.x += (b.x - at.x) * k;
      at.y += (b.y - at.y) * k;
      at.w += (b.w * wide - at.w) * k;
      at.h += (b.h * wide - at.h) * k;
      place();
    };

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      aim.current = () => {};
    };
  }, [photo, photos.length]);

  // the next photo comes down while this one shows, so the change doesn't wait on it. If it still
  // isn't here when its turn comes, this one stays, and it tries again next time
  useEffect(() => {
    const o = order.current;
    const ahead = new Map<number, Promise<boolean>>();
    const wait = (ms: number) => new Promise<"late">((r) => setTimeout(() => r("late"), ms));
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const upcoming = () => {
      if (!o.next.length) {
        const rest = photos.map((_, i) => (o.at + 1 + i) % photos.length).slice(0, -1); // the ones after it, in order
        o.next = play === "order" ? rest : shuffle(rest);
      }
      return o.next[0];
    };
    const fetch = (i: number) => {
      if (!ahead.has(i))
        ahead.set(
          i,
          preload(photos[i]).then(
            () => true,
            () => false,
          ),
        );
      return ahead.get(i)!;
    };
    let alive = true;
    let timer = 0;
    const soon = window.setTimeout(() => photos.length > 1 && !saving && fetch(upcoming()), 2500);
    change.current = async () => {
      const to = upcoming();
      if (to === undefined) return false;
      const coming = Promise.race([fetch(to), wait(BREATHE_MS + 2500)]);
      await wait(BREATHE_MS); // the focus on the title, and Kay soft, for a breath
      if (!alive) return false;
      setPulled(true);
      const [got] = await Promise.all([coming, wait(PULL_MS)]);
      if (!alive) return false;
      if (got !== true) {
        if (got === false) o.next.shift(); // it won't come: on past it
        setPulled(false);
        return false;
      }
      o.next.shift();
      o.at = to;
      setShown(to);
      timer = window.setTimeout(() => {
        setPulled(false);
        fetch(upcoming());
      }, CLEAR_MS);
      return true;
    };
    return () => {
      alive = false;
      clearTimeout(soon);
      clearTimeout(timer);
      change.current = async () => false;
    };
  }, [photos, play]);

  // tap to focus on whatever is under the finger
  const onTap = (e: MouseEvent<HTMLElement>) => {
    const el = root.current;
    if (!el || (e.target as Element).closest("a")) return;
    // in the picture: Kay is his head, and his shoulders and below. With the sax, that is the right of
    // it, below Kay's chin, and either side of the head is dark
    const inPicture = (): Target | null => {
      const r = figure.current?.getBoundingClientRect();
      if (!r) return null;
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (!photo.sax) {
        const [fx, fy, fw] = photo.face;
        const across = Math.abs(x - fx) / fw; // in widths of his face
        const down = ((y - fy) * r.height) / (fw * r.width);
        return (across < 0.75 && Math.abs(down) < 0.9) || (across < 1.5 && down > 0.5 && down < 4.5) ? KAY : null;
      }
      if (x < 0.03 || x > 0.98 || y < 0.02 || y > 0.76 || (y < 0.26 && (x < 0.33 || x > 0.67))) return null;
      return { on: x > 0.73 || (x > 0.55 && y > 0.56) ? "sax" : "kay" };
    };
    const over = (n: HTMLElement | null) => {
      const r = n?.getBoundingClientRect();
      return !!r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
    };
    const i = words.current.findIndex(over);
    const o = el.getBoundingClientRect();
    aim.current(i >= 0 ? { on: "word", i } : over(body.current) ? { on: "body" } : (inPicture() ?? { on: "dark", x: e.clientX - o.left, y: e.clientY - o.top }));
  };

  // the frame's marks are the logo's: square crop marks in cyan on the left, round brackets in gold on the right
  const corner = "absolute size-7 md:size-11";
  const left = "border-eng-accent/75";
  const right = "border-kre-gold/85";
  const line = "absolute bg-eng-accent/[0.15]"; // the thirds, a camera's grid in light cyan

  return (
    <section ref={root} onClick={onTap} data-own-focus data-cursor="Focus" data-pulled={pulled || undefined} className="grain relative h-svh min-h-[600px] cursor-crosshair overflow-hidden bg-[var(--focus-ground)] text-kre-ink">
      {!photo.cut && (
        <div className={`${FRAME} hero-pull`}>
          <Scene key={photo.src} photo={photo} figure={figure} haze={haze} first={shown === 0} />
        </div>
      )}
      {/* ---------- the frame: a mat the colour of the page all round it, the thirds inside ---------- */}
      <div aria-hidden className={`${FRAME} pointer-events-none z-[5] rounded-lg border border-kre-ink/[0.07] shadow-[0_0_0_100vmax_var(--kre-page)]`}>
        <span className={`${line} inset-y-0 left-1/3 w-px`} />
        <span className={`${line} inset-y-0 left-2/3 w-px`} />
        <span className={`${line} inset-x-0 top-1/3 h-px`} />
        <span className={`${line} inset-x-0 top-2/3 h-px`} />
      </div>

      {/* ---------- the camera's own marks ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20 font-mono text-[10px] text-kre-ink/85 md:text-[11px]">
        <div className={FRAME}>
          <div className="absolute inset-3 md:inset-5">
            <span className={`${corner} ${left} left-0 top-0 border-l-2 border-t-2`} />
            <span className={`${corner} ${right} right-0 top-0 rounded-tr-xl border-r-2 border-t-2`} />
            <span className={`${corner} ${left} bottom-0 left-0 border-b-2 border-l-2`} />
            <span className={`${corner} ${right} bottom-0 right-0 rounded-br-xl border-b-2 border-r-2`} />
            {/* the battery and the format top left; the REC light top right, under the round corner, as the
                logo's dot sits under its top-right bracket */}
            <span className="absolute left-4 top-4 flex items-center gap-3 md:left-6 md:top-6">
              <span className="relative flex h-3 w-6 items-center rounded-[2px] border border-kre-ink/80 p-[2px] after:absolute after:-right-[4px] after:h-1.5 after:w-[3px] after:bg-kre-ink/80">
                <span className="h-full w-3/4 bg-kre-ink/80" />
              </span>
              <span className="ml-1 hidden sm:inline">4K 24p</span>
            </span>
            <span className="absolute right-4 top-4 flex items-center gap-2 md:right-6 md:top-6">
              <span ref={code} className="mr-1 tabular-nums">
                00:00:12:08
              </span>
              REC
              <span className="vf-rec size-2.5 rounded-full bg-rec" />
            </span>
            <span className="absolute bottom-6 left-6 hidden items-end gap-6 lg:flex">
              {landingPeek.kreative.exif}
              {/* the exposure meter, its needle never quite still */}
              <svg viewBox="0 0 120 18" className="h-[18px] w-[120px] overflow-visible">
                {Array.from({ length: 13 }, (_, i) => (
                  <rect key={i} x={i * 9.6 + 1.8} y={i % 3 === 0 ? 0 : 3} width="1.4" height={i % 3 === 0 ? 8 : 5} className="fill-kre-ink" opacity={i === 6 ? 1 : 0.65} />
                ))}
                <path className="vf-needle" d="M60 11l3.6 6h-7.2z" fill="#f2b562" />
              </svg>
            </span>
          </div>
        </div>
        <div ref={square} data-state="idle" data-whole={!photo.cut || undefined} className="focus-square absolute left-0 top-0">
          <span className="absolute left-0 top-0 size-3.5 border-l-2 border-t-2 border-current" />
          <span className="absolute right-0 top-0 size-3.5 border-r-2 border-t-2 border-current" />
          <span className="absolute bottom-0 left-0 size-3.5 border-b-2 border-l-2 border-current" />
          <span className="absolute bottom-0 right-0 size-3.5 border-b-2 border-r-2 border-current" />
          <span ref={label} className="focus-label absolute whitespace-nowrap" />
        </div>
      </div>

      {/* ---------- the title, Kay, the words ---------- */}
      <div className="relative flex h-full flex-col items-center px-8 pb-[5.75rem] pt-[9.5rem] text-center max-md:[@media(max-height:740px)]:pt-[8.75rem] md:pb-28 md:pt-[8.75rem] lg:pb-[5.25rem] lg:pt-[7.5rem] md:[@media(max-height:740px)]:pt-[7rem]">
        <h1 className="focus-title relative z-10 font-serif italic leading-[0.88] tracking-[-0.02em]">
          {WORDS.map((w, i) => (
            <span key={i}>
              {i > 0 && " "}
              <span
                ref={(n) => {
                  words.current[i] = n;
                }}
                className="inline-block transition-[filter] duration-300"
              >
                {w}
              </span>
            </span>
          ))}
        </h1>
        {/* Kay takes whatever height is left, and fades out behind the words */}
        <div className="hero-pull relative min-h-0 w-full flex-1">{photo.cut && <Figure key={photo.src} photo={photo} figure={figure} first={shown === 0} />}</div>
        <p ref={body} className="relative z-10 max-w-[37rem] text-balance type-body font-medium text-kre-ink transition-[filter] duration-300 lg:max-w-[50rem]">
          {hero.line}
        </p>
        <div data-cursor="" className="relative z-10 mt-5 flex items-center justify-center gap-7 whitespace-nowrap max-[359px]:gap-3 md:mt-6">
          {/* the call sheet's own button, as it leads there */}
          <a href="#contact" className={`${SHUTTER} ring-1 ring-[#f2b562]/45`}>
            <Lens />
            Book a shoot
          </a>
          <a href="#work" className="py-3 text-sm text-kre-ink/80 underline-offset-4 hover:text-kre-ink hover:underline">
            See the work ↓
          </a>
        </div>
      </div>
      {/* on phones, one line at any width: the font's narrow cut, sized to the screen, over the frame's corners */}
      <ul className="pointer-events-none absolute inset-x-0 bottom-[3.6rem] z-10 flex justify-center font-mono text-[10px] text-kre-ink/85 max-md:text-[2.5vw] max-md:tracking-[-0.04em] max-md:[font-variation-settings:'wdth'_75] md:bottom-16 lg:inset-x-auto lg:bottom-[4.25rem] lg:right-[4.5rem] lg:text-[11px]">
        {hero.readout.map((r, i) => (
          <li key={r} className="whitespace-nowrap">
            {i > 0 && (
              <span aria-hidden className="mx-1.5 text-kre-gold md:mx-2">
                •
              </span>
            )}
            {r}
          </li>
        ))}
      </ul>
    </section>
  );
}
