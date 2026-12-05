import type { Metadata } from "next";
import type { ReactNode } from "react";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";
import WorkGrid from "@/components/engineer/WorkGrid";
import SheetTransition from "@/components/engineer/SheetTransition";
import CursorTrail from "@/components/engineer/CursorTrail";
import ParticlePortrait from "@/components/engineer/ParticlePortrait";
import { education, engineerOffers, engineerStats, experience, person, projects, stack, taglines } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kay the Engineer",
  description:
    "Contract software engineer for fintech platforms, websites with a point of view and AI assistants with guardrails. Currently leading GTQR at GTBank Gambia.",
};

/*
 * The engineer side is a set of drawing sheets on a drafting table. The blueprint grid is the
 * table and stays put behind everything. Each sheet reads its own way, and wherever there is
 * text it sits on a solid plate sized to it, so the grid stays visible around the words:
 *   01 cover       the pitch, and Kay as a particle figure (Fig. 01) that looks toward the cursor
 *   02 work        project cards, each a small drawing with a detail view
 *   03 hire        a schedule table, like the revisions table on a drawing
 *   04 experience  callouts along a dimension line, then a parts list of tools
 *   05 contact     a request-for-build form
 * Moving between sheets is a sheet change (SheetTransition), and the cursor leaves a faint
 * pixel trail (CursorTrail).
 */

const SHEETS = "05";

/** A soft dark clearing behind text that sits straight on the grid. */
function Clearing() {
  return (
    <span
      aria-hidden
      className="absolute -inset-x-10 -inset-y-10 -z-10 bg-[radial-gradient(closest-side,rgb(11_13_15/0.94),rgb(11_13_15/0.7)_55%,transparent)]"
    />
  );
}

/** A sheet on the table: an id for the nav, and a name for the sheet change to show. */
function Sheet({ id, n, label, className = "", children }: { id: string; n: string; label: string; className?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      data-sheet={n}
      data-label={label}
      tabIndex={-1}
      className={`mx-auto max-w-7xl scroll-mt-20 px-5 py-20 outline-none md:px-8 md:py-28 ${className}`}
    >
      {/* the sheet's edge: its number, a trim line, and where it sits in the set */}
      <div className="mb-10 flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.25em]">
        <p className="sheet-tag bg-eng-bg px-2 py-1 text-eng-accent">
          Sheet {n} <span className="text-eng-dim">· {label}</span>
        </p>
        <span aria-hidden className="sheet-edge h-px flex-1 bg-eng-line" />
        <p aria-hidden className="bg-eng-bg px-2 py-1 text-eng-dim">
          {n} / {SHEETS}
        </p>
      </div>
      {children}
    </section>
  );
}

function Title({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={`relative isolate max-w-3xl text-4xl leading-tight tracking-tight md:text-5xl ${className}`}>
      <Clearing />
      {children}
    </h2>
  );
}

export default function EngineerPage() {
  return (
    <div className="min-h-svh text-eng-ink">
      {/* the drafting table: fixed, so the sheets slide over it */}
      <div aria-hidden className="blueprint fixed inset-0 -z-10" />
      <SideNav side="engineer" />
      <SheetTransition />
      <CursorTrail />

      {/* ---------- 01 COVER ---------- */}
      <section
        id="top"
        data-sheet="01"
        data-label="Kay the Engineer"
        className="relative mx-auto grid min-h-[94svh] max-w-7xl content-center gap-x-14 gap-y-12 px-5 pb-16 pt-28 md:px-8 lg:grid-cols-[1.35fr_1fr]"
      >
        <div className="relative isolate">
          <Clearing />
          <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.25em] text-eng-dim">
            KAY/ENG · Software engineer · {person.location} · Remote OK
          </p>
          <h1 className="font-mono text-[clamp(40px,6vw,84px)] font-medium uppercase leading-[0.95] tracking-[-0.06em]">
            I build things
            <br />
            that <span className="text-eng-accent">work.</span>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-eng-ink/90">
            Contract engineer for fintech platforms, websites with a point of view, and AI assistants that stay inside
            the lines. Right now I&apos;m leading GTQR, the merchant payments platform at GTBank Gambia.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#contact" className="bg-eng-accent px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-eng-bg transition hover:bg-eng-ink">
              Start a build →
            </a>
            <a
              href={person.cv}
              target="_blank"
              rel="noopener"
              className="border border-eng-line bg-eng-bg px-6 py-3.5 font-mono text-xs uppercase tracking-[0.2em] transition hover:border-eng-ink"
            >
              Download CV
            </a>
          </div>
        </div>

        {/* Fig. 01: Kay in particles. Beside the words on desktop, under them on phones. */}
        <div className="lg:row-span-2 lg:self-center">
          <ParticlePortrait />
        </div>

        {/* dimension-line stats: general numbers, never one product's */}
        <div className="relative isolate self-end">
          <Clearing />
          <dl className="grid grid-cols-2 gap-y-3 sm:grid-cols-4">
            {engineerStats.map((s) => (
              <div key={s.label} className="relative border-l border-eng-line py-2 pl-5 pr-3">
                <span className="absolute -left-[3px] top-1/2 size-[5px] -translate-y-1/2 bg-eng-accent" />
                <dt className="font-mono text-3xl font-medium tracking-[-0.04em] md:text-4xl">{s.value}</dt>
                <dd className="mt-1 font-mono text-[10px] uppercase leading-relaxed tracking-[0.16em] text-eng-ink/70">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* drawing title block */}
        <div className="grid grid-cols-2 border border-eng-line bg-eng-bg font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim md:grid-cols-4 lg:col-span-2">
          {[
            ["Drawn by", "K. Kolawole"],
            ["Based", person.location],
            ["Status", "Available"],
            ["Scale", "1:1"],
          ].map(([k, v]) => (
            <div key={k} className="border-eng-line p-3 [&:not(:last-child)]:border-r">
              <p>{k}</p>
              <p className="mt-1 text-eng-ink">{v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- 02 WORK ---------- */}
      <Sheet id="work" n="02" label="Selected work">
        <Title className="mb-12">Payments, products and websites. Shipped, and still standing.</Title>
        <WorkGrid projects={projects} />
      </Sheet>

      {/* ---------- 03 HIRE: a schedule table ---------- */}
      <Sheet id="hire" n="03" label="Contract work">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Title>Hire me for the build, or for the bits nobody else wants to own.</Title>
            <p className="relative isolate mt-6 max-w-sm leading-relaxed text-eng-ink/90">
              <Clearing />
              {person.availability}.
            </p>
          </div>
          <div className="border border-eng-line bg-eng-bg">
            <div className="hidden grid-cols-[84px_1fr_190px] border-b border-eng-line font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim md:grid">
              <p className="border-r border-eng-line px-5 py-3">No.</p>
              <p className="border-r border-eng-line px-5 py-3">Service and scope</p>
              <p className="px-5 py-3">Proof</p>
            </div>
            {engineerOffers.map((o) => (
              <article key={o.code} className="grid border-b border-eng-line transition last:border-b-0 hover:bg-eng-raise md:grid-cols-[84px_1fr_190px]">
                <p className="px-5 pt-6 font-mono text-4xl font-medium tracking-[-0.06em] text-transparent [-webkit-text-stroke:1px_rgb(111_211_255/0.7)] md:border-r md:border-eng-line md:py-7">
                  {o.code}
                </p>
                <div className="px-5 py-4 md:border-r md:border-eng-line md:py-7">
                  <h3 className="text-2xl tracking-tight">{o.title}</h3>
                  <p className="mt-2 leading-relaxed text-eng-ink/90">{o.body}</p>
                </div>
                <p className="px-5 pb-6 font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-eng-accent md:py-7">↳ {o.proof}</p>
              </article>
            ))}
          </div>
        </div>
      </Sheet>

      {/* ---------- 04 EXPERIENCE: callouts on a dimension line, then the parts list ---------- */}
      <Sheet id="experience" n="04" label="Experience and tools">
        <Title className="mb-14">Where I&apos;ve built, and what with.</Title>
        <ol className="relative">
          {/* the dimension line the roles hang off, with end ticks */}
          <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px bg-eng-accent/40 lg:left-1/2">
            <span className="absolute -left-[5px] top-0 h-px w-[11px] bg-eng-accent" />
            <span className="absolute -left-[5px] bottom-0 h-px w-[11px] bg-eng-accent" />
          </span>
          {experience.map((r, i) => {
            const right = i % 2 === 1;
            return (
              <li key={r.org} className="relative py-4 pl-10 lg:grid lg:grid-cols-2 lg:pl-0">
                {/* the node on the line, and the leader out to the callout */}
                <span aria-hidden className="absolute left-[3px] top-[30px] size-[9px] border border-eng-accent bg-eng-bg lg:left-1/2 lg:-translate-x-1/2" />
                <span
                  aria-hidden
                  className={`absolute top-[34px] h-px bg-eng-accent/40 ${right ? "left-[12px] w-7 lg:left-[calc(50%+5px)] lg:w-[51px]" : "left-[12px] w-7 lg:left-auto lg:right-[calc(50%+5px)] lg:w-[51px]"}`}
                />
                <div className={right ? "lg:col-start-2 lg:pl-14" : "lg:pr-14"}>
                  <div className="border border-eng-line bg-eng-bg transition hover:border-eng-accent/40">
                    <p className="flex items-center justify-between gap-3 border-b border-eng-line px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em]">
                      <span className="text-eng-accent">{r.when}</span>
                      <span className="text-eng-dim">{String(experience.length - i).padStart(2, "0")}</span>
                    </p>
                    <div className="px-5 py-4">
                      <h3 className="text-xl tracking-tight">{r.title}</h3>
                      <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-eng-dim">{r.org}</p>
                      <p className="mt-3 leading-relaxed text-eng-ink/90">{r.note}</p>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* the parts list: each group of tools called out along a dashed leader */}
        <div className="mt-24 grid gap-12 lg:grid-cols-[2fr_1fr]">
          <div>
            <p className="mb-6 inline-block bg-eng-bg px-2 py-1 font-mono text-[11px] uppercase tracking-[0.25em] text-eng-accent">Parts list · Tools</p>
            <dl className="grid gap-5">
              {Object.entries(stack).map(([k, v], i) => (
                <div key={k} className="grid gap-3 md:grid-cols-[200px_1fr] md:items-start">
                  <dt className="flex items-center gap-2 pt-1 font-mono text-[11px] uppercase tracking-[0.2em]">
                    <span className="bg-eng-bg px-1.5 py-0.5 text-eng-accent">{String(i + 1).padStart(2, "0")}</span>
                    <span className="bg-eng-bg px-1.5 py-0.5 text-eng-ink/80">{k}</span>
                    <span aria-hidden className="hidden h-px flex-1 border-t border-dashed border-eng-accent/35 md:block" />
                  </dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {v.map((t) => (
                      <span key={t} className="border border-eng-line bg-eng-bg px-2.5 py-1.5 font-mono text-[11px] text-eng-ink/90 transition hover:border-eng-accent/50 hover:text-eng-accent">
                        {t}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {/* education as a small title block */}
          <div className="self-end border border-eng-line bg-eng-bg font-mono text-[10px] uppercase tracking-[0.18em]">
            <p className="border-b border-eng-line px-4 py-2.5 text-eng-accent">Education</p>
            {education.map((e) => (
              <p key={e} className="border-b border-eng-line px-4 py-3 font-sans text-sm normal-case leading-snug tracking-normal text-eng-ink/90 last:border-b-0">
                {e}
              </p>
            ))}
          </div>
        </div>
      </Sheet>

      {/* ---------- 05 CONTACT: a request for build ---------- */}
      <Sheet id="contact" n="05" label="Contact">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div className="relative isolate">
            <Clearing />
            <h2 className="font-mono text-[clamp(36px,5vw,72px)] font-medium uppercase leading-[0.95] tracking-[-0.06em]">
              Start a <span className="text-eng-accent">build.</span>
            </h2>
            <p className="mt-6 max-w-md leading-relaxed text-eng-ink/90">
              Tell me what you need and when you need it. Contract, remote or on-site. {taglines.engineer}
            </p>
            <a href={`mailto:${person.email}?subject=%5BBuild%5D%20`} className="mt-6 inline-block font-mono text-sm text-eng-accent underline-offset-4 hover:underline">
              {person.email}
            </a>
          </div>
          <div className="border border-eng-line bg-eng-bg">
            <p className="flex justify-between border-b border-eng-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim">
              <span className="text-eng-accent">RFB-001</span>
              <span>Request for build</span>
            </p>
            <div className="p-5 md:p-8">
              <ContactForm side="engineer" />
            </div>
            <div className="grid grid-cols-2 border-t border-eng-line font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim">
              <p className="border-r border-eng-line px-5 py-3">
                Drawn by
                <span className="mt-1 block text-eng-ink">You</span>
              </p>
              <p className="px-5 py-3">
                Checked by
                <span className="mt-1 block text-eng-ink">K. Kolawole</span>
              </p>
            </div>
          </div>
        </div>
      </Sheet>

      <SiteFooter side="engineer" />
    </div>
  );
}
