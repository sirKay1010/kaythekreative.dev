"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { callSheetKinds, callSheetSun, mail, mailTo, privacyLinks, type Offer } from "@/lib/content";
import { clock, goldenHour } from "@/lib/goldenHour";
import { useFormspree } from "@/components/site/useFormspree";
import Logo from "@/components/site/Logo";
import DayPicker from "@/components/site/DayPicker";
import { booking } from "./booking";
import Lens, { SHUTTER } from "./Lens";

/*
 * Booking Kay: a call sheet, the page a crew gets the night before a shoot, filled in by whoever is
 * booking, and signed by Kay at the foot. The golden hour on it is real, worked out for Banjul: today's,
 * until a shoot day is picked (DayPicker), then that day's, with the evening drawn to scale under it. A card in
 * "What I'm booked for" writes itself in as the shoot, and the full Kay brings in the engineer's
 * blueprint and asks about the website too.
 *
 * The button is a lens (Lens.tsx): its aperture stops down on hover and shuts while the sheet is sending.
 * Once it has gone, the sheet is stamped.
 */

const { place, lat, lon } = callSheetSun;
const noop = () => () => {};
const today = () => new Date().toISOString().slice(0, 10); // The Gambia keeps GMT
const inWords = (day: string) => new Date(`${day}T12:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// the stretch of evening drawn, in minutes after midnight. Banjul's sunset moves between 18:15 and 19:45 over the year
const FROM = 17.5 * 60;
const TO = 20 * 60;
const along = (m: number) => `${((m - FROM) / (TO - FROM)) * 100}%`;

const KINDS = callSheetKinds.options;

export default function CallSheet({ offers }: { offers: Offer[] }) {
  const { code, writes } = useSyncExternalStore(booking.subscribe, booking.get, booking.none);
  const full = code === "K"; // both sides: the shoot and the website
  const { state, onSubmit } = useFormspree("kreative", (d) => `${full ? `${mail.engineer.subject} ` : ""}${d.get("name") ?? ""}`, 900);
  // what day it is, is only known in the browser (the page itself is built ahead of time)
  const now = useSyncExternalStore(noop, today, () => "");
  const [day, setDay] = useState("");
  const sun = now && goldenHour(new Date(`${day || now}T12:00Z`), lat, lon);
  const light = sun ? `${clock(sun.start)} to ${clock(sun.sunset)}` : "";

  const label = "text-[13px] font-semibold text-[#5b3a28]";
  const line = "mt-1 block w-full rounded-none border-0 border-b border-[#1d110b]/35 bg-transparent px-0 py-2 text-[17px] text-[#1d110b] placeholder:text-[#1d110b]/40 focus:border-[#bd361a] focus:outline-none";
  // signed on the line: the letters stand on it and the y's tail goes through, as it does by hand. The artwork
  // keeps 0.39 of its height under the letters for that tail, so the line is drawn up by as much
  const signed = (
    <div className="grid w-fit [--sign:26px] md:[--sign:29px]">
      <Logo variant="name-kreative-ink" ground="fixed" alt="kay.the.kreative" className="z-10 h-[var(--sign)] px-1.5" />
      <p className="-mt-[calc(var(--sign)*0.39)] border-t border-[#1d110b]/35 pt-[calc(var(--sign)*0.39)] text-[10.5px] text-[#5b3a28]">Photographer and filmmaker</p>
    </div>
  );

  return (
    <section id="contact" className="mx-auto grid max-w-7xl scroll-mt-14 gap-12 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="font-serif text-[clamp(56px,8vw,124px)] italic leading-[0.84] tracking-[-0.02em]">
          Let&apos;s make <span className="text-rec-ink">something.</span>
        </h2>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-kre-ink/75">
          Shoots, short films and creative direction. Fill in the call sheet, or write to{" "}
          <a href={mailTo("kreative")} className="text-kre-gold underline underline-offset-4">
            {mail.kreative.address}
          </a>
          .
        </p>
      </div>

      <div id="call-sheet" data-both={full || undefined} className="callsheet relative scroll-mt-20 rotate-[0.6deg] bg-[#f1e6d6] text-[#1d110b] shadow-[0_30px_80px_rgb(0_0_0/0.5)]">
        <div className="relative flex items-end justify-between gap-6 border-b-2 border-[#1d110b] px-5 pb-4 pt-6 md:px-9 md:pt-8">
          <p className="font-serif text-[clamp(34px,4.4vw,60px)] italic leading-[0.85]">Call sheet</p>
          <p className="text-right text-[13px] leading-snug text-[#5b3a28]">
            Day 1 of 1<span className="block font-semibold text-[#1d110b]">{day ? inWords(day) : "Day to be set"}</span>
          </p>
        </div>

        {state === "sent" ? (
          <div role="status" className="grid min-h-[22rem] place-items-center px-6 py-14 text-center md:px-9">
            <div>
              <p className="stamp inline-block">Received</p>
              <p className="mx-auto mb-12 mt-8 max-w-sm font-serif text-2xl italic leading-snug">Got it. I&apos;ll be in touch about dates soon.</p>
              <div className="flex justify-end">{signed}</div>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="relative border-b border-[#1d110b]/25">
              <div className="grid grid-cols-2 divide-x divide-[#1d110b]/25">
                <div className="relative px-5 pb-2 pt-3 md:px-9">
                  <span id="shoot-day" className={`${label} block`}>
                    Shoot day<span className="max-sm:hidden">, if you know it</span>
                  </span>
                  <DayPicker name="when" labelledBy="shoot-day" today={now} value={day} onChange={setDay} className="mt-0.5 h-8 text-[16px] font-semibold" />
                </div>
                <div className="px-5 pb-2 pt-3 md:px-9" aria-live="polite">
                  <p className={label}>Golden hour {day ? "that day" : "today"}</p>
                  <p className="mt-0.5 flex h-8 items-center whitespace-nowrap text-[16px] font-semibold tabular-nums max-[359px]:text-[14px] max-[359px]:tracking-[-0.02em]">{light || "Just before sunset"}</p>
                  {day && <input type="hidden" name="golden_hour" value={`${light}, ${place}`} />}
                </div>
              </div>
              {/* the evening, to scale: day, the golden hour, night */}
              <div aria-hidden className={`px-5 pb-2.5 pt-1 transition-opacity duration-500 md:px-9 ${sun ? "" : "opacity-0"}`}>
                <div className="evening flex h-3.5 overflow-hidden rounded-full border border-[#1d110b]/25">
                  <span className="bg-[#fbf3e2]" style={{ width: sun ? along(sun.start) : "30%" }} />
                  <span className="bg-[linear-gradient(90deg,#ffdf9e,#f2b562_45%,#ff5e3e)]" style={{ width: sun ? `${((sun.sunset - sun.start) / (TO - FROM)) * 100}%` : "20%" }} />
                  <span className="flex-1 bg-[linear-gradient(90deg,#5c2010,#1d110b_35%)]" />
                </div>
                <div className="relative mt-1 h-4 text-[11px] tabular-nums text-[#5b3a28]">
                  {place}
                  {[18, 19].map((h) => (
                    <span key={h} className="absolute -translate-x-1/2" style={{ left: along(h * 60) }}>
                      {h}:00
                    </span>
                  ))}
                  <span className="absolute right-0">20:00</span>
                </div>
              </div>
            </div>

            <div className="relative grid gap-7 px-5 pb-8 pt-6 md:px-9 md:pb-10">
              <div>
                <label className="block">
                  <span className={label}>The shoot</span>
                  <span className="relative block">
                    <select
                      key={writes}
                      value={code}
                      onChange={(e) => booking.choose(e.target.value)}
                      className={`${line} cursor-pointer appearance-none truncate pr-8 ${code ? "font-serif !text-[clamp(21px,2.3vw,28px)] italic leading-tight" : "!text-[#1d110b]/55"} ${writes ? "write-in" : ""}`}
                    >
                      <option value="">Pick one, or tell me below</option>
                      {offers.map((o) => (
                        <option key={o.code} value={o.code}>
                          {o.title}
                        </option>
                      ))}
                    </select>
                    <svg viewBox="0 0 12 8" aria-hidden className="pointer-events-none absolute bottom-4 right-1 h-2 w-3 fill-none stroke-[#1d110b]" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
                    </svg>
                  </span>
                </label>
                <input type="hidden" name="shoot" value={offers.find((o) => o.code === code)?.title ?? "Not picked"} />
                {/* the full Kay: the engineer's sheet, clipped to this one */}
                <div className="other-side" data-open={full || undefined}>
                  <fieldset disabled={!full} className="min-w-0 overflow-hidden">
                    <legend className="sr-only">The website</legend>
                    <div className="other-side-sheet mt-6 border border-[#0071a3]/60 p-3 md:p-4">
                      <div className="grid gap-6 bg-[#f1e6d6] p-4 sm:grid-cols-2 md:p-5">
                        <p aria-hidden className="type-label text-[#0071a3] sm:col-span-2">
                          The website
                        </p>
                        <label>
                          <span className={label}>The one you have now</span>
                          <input name="website_now" maxLength={300} autoComplete="url" placeholder="Its address, or none yet" className={`${line} focus:!border-[#0071a3]`} />
                        </label>
                        <label>
                          <span className={label}>What the new one should do</span>
                          <input name="website_new" maxLength={300} placeholder="E.g. take orders, show the work" className={`${line} focus:!border-[#0071a3]`} />
                        </label>
                      </div>
                    </div>
                  </fieldset>
                </div>
              </div>
              <div className="grid gap-7 sm:grid-cols-2">
                <label>
                  <span className={label}>Your name or company</span>
                  <input required name="name" maxLength={100} autoComplete="name" className={line} />
                </label>
                <label>
                  <span className={label}>Email</span>
                  <input required type="email" name="email" maxLength={200} autoComplete="email" className={line} />
                </label>
                <label className="sm:col-span-2">
                  <span className={label}>Location</span>
                  <input name="where" maxLength={200} placeholder="E.g. Kololi, a studio, your city" className={line} />
                </label>
              </div>
              <fieldset>
                <legend className={label}>{callSheetKinds.asks}</legend>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  {KINDS.map((k, i) => (
                    <label
                      key={k}
                      className="cursor-pointer border border-[#1d110b]/40 px-4 py-2 text-[15px] font-medium transition has-[:checked]:border-[#1d110b] has-[:checked]:bg-[#1d110b] has-[:checked]:text-[#f1e6d6] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#bd361a]"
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
                  required={!code}
                  name="message"
                  rows={4}
                  maxLength={5000}
                  placeholder="Who or what it's for, and what you want to feel when you see it."
                  className="callsheet-lines mt-1 block w-full resize-y border-0 bg-transparent px-0 text-[17px] text-[#1d110b] placeholder:text-[#1d110b]/40 focus:outline-none"
                />
              </label>
              <input type="hidden" name="side" value="kreative" />
              {/* a trap for bots: people never see it, and Formspree drops any message that fills it in */}
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              <div className="flex flex-wrap items-end gap-x-5 gap-y-9 max-sm:gap-y-3">
                <button
                  type="submit"
                  disabled={state === "sending"}
                  data-shut={state === "sending" || undefined}
                  className={SHUTTER}
                >
                  <Lens />
                  {state === "sending" ? "Sending..." : full ? "Book both sides" : "Book the shoot"}
                </button>
                {state === "error" && (
                  <p role="alert" className="order-last w-full text-[15px] text-[#bd361a]">
                    That didn&apos;t send. Email me directly at {mail.kreative.address}.
                  </p>
                )}
                {/* on a phone it is signed first, at the right, with the button just under it (Kay, 29 December 2026) */}
                <div className="max-sm:order-first max-sm:flex max-sm:basis-full max-sm:justify-end sm:ml-auto">{signed}</div>
              </div>
              <Link href="/privacy" className="-mt-2 w-fit text-[13px] text-[#5b3a28] underline underline-offset-4 hover:text-[#1d110b]">
                {privacyLinks.form}
              </Link>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
