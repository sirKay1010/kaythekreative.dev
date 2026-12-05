import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";
import GtqrMock from "@/components/engineer/GtqrMock";
import SheetTransition from "@/components/engineer/SheetTransition";
import CursorTrail from "@/components/engineer/CursorTrail";
import { education, engineerOffers, engineerStats, experience, person, projects, stack, taglines } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kay the Engineer",
  description:
    "Contract software engineer for fintech platforms, websites with a point of view and AI assistants with guardrails. Currently leading GTQR at GTBank Gambia.",
};

/*
 * The engineer side is a set of drawing sheets on a drafting table. The blueprint grid is the
 * table: it stays put behind everything. The cover (sheet 01) sits on the open grid; every
 * section after it is a solid sheet laid on top, so long text reads on a plain dark ground
 * and the grid only shows in the margins. Moving between sheets is a sheet change
 * (SheetTransition), and the cursor leaves a faint pixel trail (CursorTrail).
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

function Sheet({ id, n, label, className = "", children }: { id: string; n: string; label: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} data-sheet={n} data-label={label} tabIndex={-1} className="mx-auto max-w-7xl scroll-mt-20 px-2 py-5 outline-none md:px-6 md:py-8">
      <div className="sheet-frame relative border border-eng-line bg-eng-bg px-5 pb-16 pt-12 md:px-10 md:pb-20 md:pt-14 lg:px-14">
        {/* registration corners, like the edge of a printed sheet */}
        <span aria-hidden className="brackets pointer-events-none absolute -inset-px text-eng-accent/45 [--b:14px]" />
        <p className="mb-10 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.25em] text-eng-accent">
          <span>Sheet {n}</span>
          <span className="h-px w-10 bg-eng-accent/50" />
          <span className="text-eng-dim">{label}</span>
        </p>
        <div className={className}>{children}</div>
        <p aria-hidden className="absolute bottom-4 right-5 font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim/70">
          {n} / {SHEETS}
        </p>
      </div>
    </section>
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
        className="relative mx-auto grid min-h-[94svh] max-w-7xl content-center gap-14 px-5 pb-16 pt-28 md:px-8 lg:grid-cols-[1.4fr_1fr]"
      >
        <div className="relative isolate">
          <Clearing />
          <p className="mb-8 font-mono text-[11px] uppercase tracking-[0.25em] text-eng-dim">
            KAY/ENG · Software engineer · {person.location} · Remote OK
          </p>
          <h1 className="font-mono text-[clamp(40px,7vw,104px)] font-medium uppercase leading-[0.95] tracking-[-0.06em]">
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

        {/* dimension-line stats: general numbers, never one product's */}
        <div className="relative isolate self-end">
          <Clearing />
          <dl>
            {engineerStats.map((s) => (
              <div key={s.label} className="relative border-l border-eng-line py-4 pl-6">
                <span className="absolute -left-[3px] top-1/2 size-[5px] -translate-y-1/2 bg-eng-accent" />
                <dt className="font-mono text-4xl font-medium tracking-[-0.04em] md:text-5xl">{s.value}</dt>
                <dd className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-eng-ink/70">{s.label}</dd>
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
        <h2 className="mb-14 max-w-3xl text-4xl leading-tight tracking-tight md:text-5xl">
          Payments, products and websites. Shipped, and still standing.
        </h2>
        <ol className="border-t border-eng-line">
          {projects.map((p, i) => (
            <li key={p.slug} className="group grid gap-6 border-b border-eng-line py-10 md:grid-cols-12 md:gap-8">
              <p className="font-mono text-xs text-eng-dim md:col-span-1">{String(i + 1).padStart(2, "0")}</p>
              <div className="md:col-span-4">
                <h3 className="text-3xl tracking-tight md:text-4xl">
                  {p.href ? (
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="transition group-hover:text-eng-accent">
                      {p.title} <span className="inline-block text-xl transition-transform group-hover:-translate-y-1 group-hover:translate-x-1">↗</span>
                    </a>
                  ) : (
                    p.title
                  )}
                </h3>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-eng-dim">
                  {p.kind} · {p.year}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-eng-dim">{p.role}</p>
                {p.stat && (
                  <p className="mt-6">
                    <span className="font-mono text-3xl text-eng-accent">{p.stat.value}</span>
                    <span className="ml-2 text-sm text-eng-ink/70">{p.stat.label}</span>
                  </p>
                )}
              </div>
              <div className="md:col-span-3">
                <p className="leading-relaxed text-eng-ink/90">{p.summary}</p>
                <ul className="mt-5 flex flex-wrap gap-1.5">
                  {p.stack.map((t) => (
                    <li key={t} className="border border-eng-line px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-eng-ink/70">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="md:col-span-4">
                {p.confidential ? (
                  <GtqrMock />
                ) : p.image ? (
                  <div className="relative aspect-[16/10] overflow-hidden border border-eng-line">
                    <Image
                      src={p.image}
                      alt={`${p.title} website`}
                      fill
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover object-top grayscale transition duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
                    />
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </Sheet>

      {/* ---------- 03 HIRE ---------- */}
      <Sheet id="hire" n="03" label="Contract work">
        <h2 className="mb-14 max-w-3xl text-4xl leading-tight tracking-tight md:text-5xl">
          Hire me for the build, or for the bits nobody else wants to own.
        </h2>
        <div className="grid border-l border-t border-eng-line md:grid-cols-2">
          {engineerOffers.map((o) => (
            <article key={o.code} className="relative border-b border-r border-eng-line p-8 transition hover:bg-eng-raise">
              <p className="font-mono text-5xl font-medium tracking-[-0.06em] text-eng-line [-webkit-text-stroke:1px_rgb(111_211_255/0.6)]">
                {o.code}
              </p>
              <h3 className="mt-6 text-2xl tracking-tight">{o.title}</h3>
              <p className="mt-3 leading-relaxed text-eng-ink/90">{o.body}</p>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-eng-accent">↳ {o.proof}</p>
            </article>
          ))}
        </div>
      </Sheet>

      {/* ---------- 04 EXPERIENCE AND TOOLS ---------- */}
      <Sheet id="experience" n="04" label="Experience and tools" className="grid gap-16 lg:grid-cols-[1.5fr_1fr]">
        <ol className="border-t border-eng-line">
          {experience.map((r) => (
            <li key={r.org} className="grid gap-2 border-b border-eng-line py-6 md:grid-cols-[170px_1fr] md:gap-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-eng-dim">{r.when}</p>
              <div>
                <h3 className="text-xl tracking-tight">
                  {r.title} <span className="text-eng-dim">at</span> {r.org}
                </h3>
                <p className="mt-1.5 leading-relaxed text-eng-ink/85">{r.note}</p>
              </div>
            </li>
          ))}
        </ol>
        <dl className="grid content-start gap-6">
          {Object.entries(stack).map(([k, v]) => (
            <div key={k}>
              <dt className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-eng-dim">{k}</dt>
              <dd className="flex flex-wrap gap-1.5">
                {v.map((t) => (
                  <span key={t} className="border border-eng-line px-2 py-1 font-mono text-[11px] text-eng-ink/90">
                    {t}
                  </span>
                ))}
              </dd>
            </div>
          ))}
          <div>
            <dt className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-eng-dim">Education</dt>
            {education.map((e) => (
              <dd key={e} className="text-sm leading-7 text-eng-ink/90">
                {e}
              </dd>
            ))}
          </div>
        </dl>
      </Sheet>

      {/* ---------- 05 CONTACT ---------- */}
      <Sheet id="contact" n="05" label="Contact" className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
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
        <ContactForm side="engineer" />
      </Sheet>

      <SiteFooter side="engineer" />
    </div>
  );
}
