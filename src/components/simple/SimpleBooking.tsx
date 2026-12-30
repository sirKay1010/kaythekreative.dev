"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { callSheetKinds, callSheetSun, mail, mailTo, privacyLinks, type Offer } from "@/lib/content";
import { clock, goldenHour } from "@/lib/goldenHour";
import DayPicker from "@/components/site/DayPicker";
import { useFormspree } from "@/components/site/useFormspree";
import { Section } from "./SimpleChrome";

/*
 * What Kay is booked for, and booking him, in the simple view: the call sheet's own questions, sent under
 * the same names and subject so they reach his inbox the same way, as a plain form. "Book this" fills in the shoot.
 */

const field = "mt-1.5 block w-full rounded-lg border border-kre-ink/25 bg-kre-raise/60 px-3.5 py-3 text-base text-kre-ink placeholder:text-kre-dim focus:border-kre-gold focus:outline-none";
const label = "text-sm font-semibold";

const noop = () => () => {};
const today = () => new Date().toISOString().slice(0, 10); // The Gambia keeps GMT

export default function SimpleBooking({ offers }: { offers: Offer[] }) {
  const [code, setCode] = useState("");
  const [day, setDay] = useState("");
  const now = useSyncExternalStore(noop, today, () => ""); // what day it is, is only known in the browser
  const full = code === "K";
  const { state, onSubmit } = useFormspree("kreative", (d) => `${full ? `${mail.engineer.subject} ` : ""}${d.get("name") ?? ""}`);
  const sun = day ? goldenHour(new Date(`${day}T12:00Z`), callSheetSun.lat, callSheetSun.lon) : null;
  const light = sun ? `${clock(sun.start)} to ${clock(sun.sunset)}` : "";
  return (
    <>
      <Section id="book" side="kreative" title="What I'm booked for">
        <ul className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {offers.map((o) => (
            <li key={o.code} className="rise">
              <p aria-hidden className="mb-2 font-serif text-5xl italic leading-none text-kre-gold/80">
                {o.code}
              </p>
              <h3 className="type-kre-h2">{o.title}</h3>
              <p className="mt-2 type-body text-kre-ink/80">{o.body}</p>
              {o.proof && <p className="mt-2 font-serif text-sm italic text-kre-dim">{o.proof}</p>}
              <a href="#contact" onClick={() => setCode(o.code)} aria-label={`Book this: ${o.title}`} className="mt-3 inline-block text-sm font-semibold text-kre-gold underline-offset-4 hover:underline">
                {o.code === "K" ? "Book both" : "Book this"} ↓
              </a>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="contact" side="kreative" title={<>Let&apos;s make <span className="text-rec-ink">something.</span></>}>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <p className="type-body text-kre-ink/80">
            Shoots, short films and creative direction. Fill this in, or write to{" "}
            <a href={mailTo("kreative")} className="text-kre-gold underline underline-offset-4">
              {mail.kreative.address}
            </a>
            .
          </p>
          {state === "sent" ? (
            <p role="status" className="type-kre-h2 text-kre-gold">
              Got it. I&apos;ll be in touch about dates soon.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
              <label>
                <span className={label}>Your name or company</span>
                <input required name="name" maxLength={100} autoComplete="name" className={field} />
              </label>
              <label>
                <span className={label}>Email</span>
                <input required type="email" name="email" maxLength={200} autoComplete="email" className={field} />
              </label>
              <label className="sm:col-span-2">
                <span className={label}>The shoot</span>
                <select value={code} onChange={(e) => setCode(e.target.value)} className={field}>
                  <option value="">Pick one, or tell me below</option>
                  {offers.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.title}
                    </option>
                  ))}
                </select>
              </label>
              <input type="hidden" name="shoot" value={offers.find((o) => o.code === code)?.title ?? "Not picked"} />
              {full && (
                <>
                  <label>
                    <span className={label}>The website you have now</span>
                    <input name="website_now" maxLength={300} autoComplete="url" placeholder="Its address, or none yet" className={field} />
                  </label>
                  <label>
                    <span className={label}>What the new one should do</span>
                    <input name="website_new" maxLength={300} placeholder="E.g. take orders, show the work" className={field} />
                  </label>
                </>
              )}
              <div>
                <span id="shoot-day" className={label}>
                  Shoot day, if you know it
                </span>
                <DayPicker name="when" labelledBy="shoot-day" today={now} value={day} onChange={setDay} className={`${field} min-h-[50px]`} />
                {light && (
                  <span className="mt-1.5 block text-sm text-kre-dim">
                    Golden hour that day: {light}, {callSheetSun.place}
                  </span>
                )}
              </div>
              {light && <input type="hidden" name="golden_hour" value={`${light}, ${callSheetSun.place}`} />}
              <label>
                <span className={label}>Location</span>
                <input name="where" maxLength={200} placeholder="E.g. Kololi, a studio, your city" className={field} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className={label}>{callSheetKinds.asks}</legend>
                <div className="mt-2 flex gap-6">
                  {callSheetKinds.options.map((k) => (
                    <label key={k} className="flex items-center gap-2 py-1">
                      <input type="radio" name="kind" value={k} defaultChecked={k === "Both"} className="size-4 accent-[#f2b562]" />
                      {k}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="sm:col-span-2">
                <span className={label}>What are we making?</span>
                <textarea required={!code} name="message" rows={5} maxLength={5000} placeholder="Who or what it's for, and what you want to feel when you see it." className={`${field} resize-y`} />
              </label>
              <input type="hidden" name="side" value="kreative" />
              {/* a trap for bots: people never see it, and Formspree drops any message that fills it in */}
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              <div className="sm:col-span-2">
                <button type="submit" disabled={state === "sending"} className="rounded-full bg-[#f2b562] px-7 py-3.5 text-sm font-semibold text-graphite transition-colors hover:bg-kre-ink hover:text-kre-bg disabled:opacity-60">
                  {state === "sending" ? "Sending..." : full ? "Book both sides" : "Book the shoot"}
                </button>
                {state === "error" && (
                  <p role="alert" className="mt-3 text-[15px] text-rec-ink">
                    That didn&apos;t send. Email me directly at {mail.kreative.address}.
                  </p>
                )}
                <Link href="/privacy" className="mt-5 block w-fit text-[13px] text-kre-dim underline underline-offset-4 hover:text-kre-gold">
                  {privacyLinks.form}
                </Link>
              </div>
            </form>
          )}
        </div>
      </Section>
    </>
  );
}
