"use client";

import { useSyncExternalStore } from "react";
import { callSheetSun, person } from "@/lib/content";
import { clock, goldenHour } from "@/lib/goldenHour";
import { useFormspree } from "@/components/site/useFormspree";
import Logo from "@/components/site/Logo";

/*
 * Booking Kay: a call sheet, the page a crew gets the night before a shoot, filled in by whoever
 * is booking. The golden hour on it is real, worked out for Banjul today. The button is a lens:
 * its aperture stops down on hover and shuts while the sheet is sending. Once it has gone, the
 * sheet is stamped.
 */

const { place, lat, lon } = callSheetSun;
const noop = () => () => {};
const today = () => {
  const { start, sunset } = goldenHour(new Date(), lat, lon);
  return `${clock(start)} to ${clock(sunset)}`;
};

const KINDS = ["Photo", "Film", "Both"];

// the aperture: a six-sided opening, and each side's edge running on out to the rim
const R = 6.4;
const at = (k: number) => [R * Math.cos((k * Math.PI) / 3), R * Math.sin((k * Math.PI) / 3)];
const HEX = Array.from({ length: 6 }, (_, k) => at(k).map((v) => v.toFixed(2)).join(",")).join(" ");
const EDGES = Array.from({ length: 6 }, (_, k) => {
  const [x0, y0] = at(k);
  const [x1, y1] = at(k + 1);
  const l = Math.hypot(x1 - x0, y1 - y0);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}l${(((x1 - x0) / l) * 400).toFixed(1)} ${(((y1 - y0) / l) * 400).toFixed(1)}`;
}).join("");

export default function CallSheet() {
  const { state, onSubmit } = useFormspree((d) => `[Kreate] ${d.get("name") ?? ""}`, 900);
  // today's light is only known in the browser (the page itself is built ahead of time)
  const light = useSyncExternalStore(noop, today, () => "");

  const label = "text-[13px] font-semibold text-[#5b3a28]";
  const line =
    "mt-1 block w-full border-0 border-b border-[#1d110b]/35 bg-transparent px-0 py-2 text-[17px] text-[#1d110b] placeholder:text-[#1d110b]/40 focus:border-[#c23a1e] focus:outline-none";

  return (
    <section id="contact" className="mx-auto grid max-w-7xl scroll-mt-14 gap-12 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="font-serif text-[clamp(56px,8vw,124px)] italic leading-[0.84] tracking-[-0.02em]">
          Let&apos;s make <span className="text-rec-ink">something.</span>
        </h2>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-kre-ink/75">
          Shoots, short films and creative direction. Fill in the call sheet, or write to{" "}
          <a href={`mailto:${person.email}?subject=%5BKreate%5D%20`} className="text-kre-gold underline-offset-4 hover:underline">
            {person.email}
          </a>
          .
        </p>
      </div>

      <div className="callsheet relative rotate-[0.6deg] bg-[#f1e6d6] text-[#1d110b] shadow-[0_30px_80px_rgb(0_0_0/0.5)]">
        <div className="flex items-end justify-between gap-6 border-b-2 border-[#1d110b] px-5 pb-4 pt-6 md:px-9 md:pt-8">
          <p className="font-serif text-[clamp(34px,4.4vw,60px)] italic leading-[0.85]">Call sheet</p>
          <div className="text-right text-[13px] leading-snug text-[#5b3a28]">
            <Logo variant="name-kreative-ink" ground="fixed" alt="kay.the.kreative" className="ml-auto h-[34px]" />
            <p className="mt-1">Day 1 of 1</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-[#1d110b]/25 border-b border-[#1d110b]/25 text-[15px]">
          <div className="px-5 py-3 md:px-9">
            <dt className="text-[13px] text-[#5b3a28]">Golden hour today, {place}</dt>
            <dd className="mt-0.5 font-semibold tabular-nums">{light || "Just before sunset"}</dd>
          </div>
          <div className="px-5 py-3 md:px-9">
            <dt className="text-[13px] text-[#5b3a28]">Crew</dt>
            <dd className="mt-0.5 font-semibold">Kay, photo and film</dd>
          </div>
        </dl>

        {state === "sent" ? (
          <div role="status" className="grid min-h-[22rem] place-items-center px-6 py-14 text-center md:px-9">
            <div>
              <p className="stamp inline-block">Received</p>
              <p className="mx-auto mt-8 max-w-sm font-serif text-2xl italic leading-snug">Got it. I&apos;ll be in touch about dates soon.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-7 px-5 pb-8 pt-6 md:px-9 md:pb-10">
            <div className="grid gap-7 sm:grid-cols-2">
              <label>
                <span className={label}>Your name or company</span>
                <input required name="name" autoComplete="name" className={line} />
              </label>
              <label>
                <span className={label}>Email</span>
                <input required type="email" name="email" autoComplete="email" className={line} />
              </label>
              <label>
                <span className={label}>Shoot day, if you know it</span>
                <input name="when" placeholder="E.g. a Saturday in February" className={line} />
              </label>
              <label>
                <span className={label}>Location</span>
                <input name="where" placeholder="E.g. Kololi, a studio, your city" className={line} />
              </label>
            </div>
            <fieldset>
              <legend className={label}>What to bring</legend>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {KINDS.map((k, i) => (
                  <label
                    key={k}
                    className="cursor-pointer border border-[#1d110b]/40 px-4 py-2 text-[15px] font-medium transition has-[:checked]:border-[#1d110b] has-[:checked]:bg-[#1d110b] has-[:checked]:text-[#f1e6d6] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#c23a1e]"
                  >
                    <input type="radio" name="kind" value={k} defaultChecked={i === 2} className="sr-only" />
                    {k}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              <span className={label}>What are we making?</span>
              <textarea
                required
                name="message"
                rows={4}
                placeholder="E.g. portraits, a product launch, an event, a short film... What you want to feel when you see it."
                className="callsheet-lines mt-1 block w-full resize-y border-0 bg-transparent px-0 text-[17px] text-[#1d110b] placeholder:text-[#1d110b]/40 focus:outline-none"
              />
            </label>
            <input type="hidden" name="side" value="kreative" />
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="submit"
                disabled={state === "sending"}
                data-shut={state === "sending" || undefined}
                className="shutter group flex items-center gap-3.5 rounded-full bg-[#1d110b] py-2.5 pl-2.5 pr-7 text-base font-semibold text-[#f1e6d6] transition-colors hover:bg-[#2c1a11]"
              >
                <svg viewBox="-12 -12 24 24" aria-hidden className="size-12">
                  <clipPath id="barrel">
                    <circle r="10" />
                  </clipPath>
                  <g clipPath="url(#barrel)">
                    <circle r="10" fill="#4a2c1c" />
                    <g className="iris">
                      <polygon points={HEX} fill="#ffcf8f" />
                      <path d={EDGES} stroke="#140a06" strokeWidth="0.7" />
                    </g>
                  </g>
                  <circle r="10.6" fill="none" stroke="#f2b562" strokeWidth="1.2" />
                </svg>
                {state === "sending" ? "Sending..." : "Book the shoot"}
              </button>
              {state === "error" && (
                <p role="alert" className="text-[15px] text-[#a32a12]">
                  That didn&apos;t send. Email me directly at {person.email}.
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
