"use client";

import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import { landingPeek, shootDay } from "@/lib/content";

/*
 * The intro, seen through the camera: corner brackets, a running timecode, the exposure meter,
 * and an autofocus square that hunts, finds Kay and locks on. Tap anywhere in the frame to focus
 * there instead, as on a phone: the picture softens, then pulls sharp, and the square goes back
 * to Kay. The timecode only runs while the frame is on screen. With reduced motion the square
 * is simply on Kay and the timecode stands still.
 */

const HUNT_MS = 520; // one step of the hunt
const BACK_MS = 2600; // after a tap, how long before it goes back to Kay
const FPS = 24;

const pad = (n: number) => String(n).padStart(2, "0");

export default function Viewfinder() {
  const { title, body, readout } = shootDay.intro;
  const photo = landingPeek.kreative.photo;
  const frame = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);

  // where Kay's face is in the frame: the right third on desktop, the top middle on phones
  const face = () => ((frame.current?.clientWidth ?? 1000) < 768 ? { x: 50, y: 31 } : { x: 70, y: 36 });

  const focus = (x: number, y: number, found = true) => {
    const s = square.current;
    const p = picture.current;
    if (!s || !p) return;
    s.style.left = `${x}%`;
    s.style.top = `${y}%`;
    s.dataset.state = "hunt";
    p.dataset.soft = "";
    timers.current.push(
      window.setTimeout(() => {
        if (found) s.dataset.state = "lock";
        delete p.dataset.soft;
      }, HUNT_MS * 0.8),
    );
  };

  useEffect(() => {
    const el = frame.current;
    const tc = code.current;
    if (!el || !tc) return;
    const pending = timers.current;
    const lockOn = () => {
      const f = face();
      focus(f.x, f.y);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const f = face();
      if (square.current) {
        square.current.style.left = `${f.x}%`;
        square.current.style.top = `${f.y}%`;
        square.current.dataset.state = "lock";
      }
      return;
    }
    let raf = 0;
    let seconds = 0;
    let last = 0;
    let hunted = false;
    const tick = (now: number) => {
      if (last) seconds += Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = Math.floor(seconds);
      tc.textContent = `00:${pad(Math.floor(s / 60))}:${pad(s % 60)}:${pad(Math.floor((seconds % 1) * FPS))}`;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        last = 0;
        if (!e.isIntersecting) return;
        raf = requestAnimationFrame(tick);
        if (hunted) return;
        // the first time it comes up: the square looks about, then finds Kay
        hunted = true;
        const looks = el.clientWidth < 768 ? [[24, 44], [76, 15]] : [[46, 24], [88, 66]];
        looks.forEach(([x, y], i) => pending.push(window.setTimeout(() => focus(x, y, false), 300 + i * HUNT_MS)));
        pending.push(window.setTimeout(lockOn, 300 + looks.length * HUNT_MS));
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    const onResize = () => {
      if (hunted) lockOn();
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const onTap = (e: PointerEvent<HTMLDivElement>) => {
    const el = frame.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    focus(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
    timers.current.push(
      window.setTimeout(() => {
        const f = face();
        focus(f.x, f.y);
      }, BACK_MS),
    );
  };

  const corner = "absolute size-8 border-kre-ink/80 md:size-12";

  return (
    <section aria-label="About Kay the kreative" className="px-3 py-16 md:px-8 md:py-24">
      <div
        ref={frame}
        onPointerDown={onTap}
        className="relative mx-auto h-[92svh] min-h-[640px] max-w-7xl cursor-crosshair touch-manipulation overflow-hidden rounded-md bg-[#0f0705] md:h-[min(84svh,780px)]"
      >
        {/* ---------- what the camera sees ---------- */}
        <div ref={picture} className="vf-picture absolute inset-0">
          {photo ? (
            <Image src={photo} alt="Kay" fill sizes="(min-width: 1280px) 1280px, 100vw" className="object-cover object-[50%_20%] md:object-[70%_30%]" />
          ) : (
            // PLACEHOLDER until Kay's photo is in: Kay backlit by a low sun
            <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_24%,#ffcf8f_0%,#f08a4a_18%,#8a3218_48%,#1c0c07_86%)] md:bg-[radial-gradient(46%_62%_at_70%_34%,#ffcf8f_0%,#f08a4a_18%,#8a3218_46%,#1c0c07_86%)]">
              <svg viewBox="0 0 300 320" aria-hidden className="absolute bottom-[34%] left-1/2 h-[46%] -translate-x-1/2 md:bottom-0 md:left-[70%] md:h-[84%]">
                <defs>
                  <linearGradient id="vf-rim" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffdca8" />
                    <stop offset="0.5" stopColor="#ffb070" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M150 28c30 0 47 22 47 52 0 20-6 38-17 50-5 5-6 12-5 20 1 9 7 14 18 18 38 13 76 22 86 152H21C31 190 69 181 107 168c11-4 17-9 18-18 1-8 0-15-5-20-11-12-17-30-17-50 0-30 17-52 47-52z"
                  fill="#1a0c07"
                  stroke="url(#vf-rim)"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
          )}
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(15_7_5/0.95)_8%,rgb(15_7_5/0.6)_38%,transparent_60%)] md:bg-[linear-gradient(90deg,rgb(15_7_5/0.88)_0%,rgb(15_7_5/0.55)_34%,transparent_58%)]" />
        </div>

        {/* ---------- the camera's own marks ---------- */}
        <div aria-hidden className="pointer-events-none absolute inset-0 font-mono text-[10px] uppercase tracking-[0.14em] text-kre-ink/85 md:text-[11px]">
          {/* thirds */}
          <div className="absolute inset-y-0 left-1/3 w-px bg-kre-ink/10" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-kre-ink/10" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-kre-ink/10" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-kre-ink/10" />
          <div className="absolute inset-5 md:inset-8">
            <span className={`${corner} left-0 top-0 border-l-2 border-t-2`} />
            <span className={`${corner} right-0 top-0 border-r-2 border-t-2`} />
            <span className={`${corner} bottom-0 left-0 border-b-2 border-l-2`} />
            <span className={`${corner} bottom-0 right-0 border-b-2 border-r-2`} />
          </div>

          <div className="absolute inset-x-10 top-9 flex items-center justify-between md:inset-x-16 md:top-12">
            <span className="flex items-center gap-2">
              <span className="vf-rec size-2.5 rounded-full bg-[#ff3b2e]" />
              Rec
              <span ref={code} className="ml-1 tabular-nums">00:00:12:08</span>
            </span>
            <span className="flex items-center gap-3">
              <span className="hidden sm:inline">4K 24p</span>
              <span className="relative flex h-3 w-6 items-center rounded-[2px] border border-kre-ink/80 p-[2px] after:absolute after:-right-[4px] after:h-1.5 after:w-[3px] after:bg-kre-ink/80">
                <span className="h-full w-3/4 bg-kre-ink/80" />
              </span>
            </span>
          </div>

          {/* the autofocus square */}
          <div ref={square} data-state="idle" className="vf-af absolute size-24 -translate-x-1/2 -translate-y-1/2 md:size-32" style={{ left: "50%", top: "50%" }}>
            <span className="absolute left-0 top-0 size-4 border-l-2 border-t-2 border-current" />
            <span className="absolute right-0 top-0 size-4 border-r-2 border-t-2 border-current" />
            <span className="absolute bottom-0 left-0 size-4 border-b-2 border-l-2 border-current" />
            <span className="absolute bottom-0 right-0 size-4 border-b-2 border-r-2 border-current" />
            <span className="absolute -bottom-6 left-0 text-[10px]">
              <span className="vf-lock">Kay</span>
            </span>
          </div>
        </div>

        {/* ---------- the words ---------- */}
        <div className="pointer-events-none absolute inset-x-9 bottom-[7.5rem] md:inset-x-auto md:bottom-[24%] md:left-[7%] md:max-w-[30rem]">
          <h2 className="font-serif text-[clamp(52px,7.4vw,112px)] italic leading-[0.86] tracking-[-0.02em] text-kre-ink [font-variation-settings:'SOFT'_100]">{title}</h2>
          <p className="mt-5 max-w-[34ch] text-base leading-relaxed text-kre-ink/85 md:text-lg">{body}</p>
        </div>

        {/* ---------- the readout along the bottom ---------- */}
        <div className="pointer-events-none absolute inset-x-10 bottom-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 font-mono text-[11px] text-kre-ink/90 md:inset-x-16 md:bottom-12">
          <span aria-hidden className="hidden text-kre-ink/70 lg:inline">{landingPeek.kreative.exif}</span>
          {/* the exposure meter, its needle never quite still */}
          <svg aria-hidden viewBox="0 0 120 18" className="hidden h-[18px] w-[120px] overflow-visible sm:block">
            {Array.from({ length: 13 }, (_, i) => (
              <rect key={i} x={i * 9.6 + 1.8} y={i % 3 === 0 ? 0 : 3} width="1.4" height={i % 3 === 0 ? 8 : 5} fill="#f5e8da" opacity={i === 6 ? 1 : 0.65} />
            ))}
            <path className="vf-needle" d="M60 11l3.6 6h-7.2z" fill="#f2b562" />
          </svg>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {readout.map((r) => (
              <li key={r} className="whitespace-nowrap">{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
