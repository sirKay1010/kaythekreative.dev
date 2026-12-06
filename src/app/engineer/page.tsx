import type { Metadata } from "next";
import type { ReactNode } from "react";
import SideNav from "@/components/site/SideNav";
import SiteFooter from "@/components/site/SiteFooter";
import ContactForm from "@/components/site/ContactForm";
import WorkGrid from "@/components/engineer/WorkGrid";
import SheetTransition from "@/components/engineer/SheetTransition";
import CursorTrail from "@/components/engineer/CursorTrail";
import AboutKay from "@/components/engineer/AboutKay";
import TypedLine from "@/components/engineer/TypedLine";
import VerbCycle from "@/components/engineer/VerbCycle";
import Mark from "@/components/engineer/Mark";
import { education, engineerHero, engineerOffers, engineerStats, experience, person, projects, stack, taglines } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kay the Engineer",
  description: `${engineerHero.name}: ${engineerHero.intro} Available for contract work.`,
};

/*
 * The engineer side is a set of drawing sheets on a drafting table. The blueprint grid is the
 * table and stays put behind everything. Each sheet reads its own way, and wherever there is
 * text it sits on a solid plate sized to it, so the grid stays visible around the words:
 *   01 cover       Kay's name typing out as Kay forms in particles, the pitch, and beside it Kay small
 *                  (Fig. 01, who looks toward the cursor and opens the about card, Detail A) with his
 *                  numbers dimensioned down a line next to him; then the title block
 *   02 work        project cards, each a small drawing with a detail view
 *   03 experience  callouts along a dimension line, then the tools and education,
 *                  folded shut until opened (Fold)
 *   04 hire        a schedule table, like the revisions table on a drawing
 *   05 contact     a request-for-build form
 * Cyan is the drawing; yellow is the checker's highlighter going over it (Mark): one phrase
 * per sheet, and the calls to act. Moving between sheets is a sheet change (SheetTransition),
 * and the cursor leaves a faint pixel trail (CursorTrail).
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
      {/* the sheet's edge: its number, a trim line, and where it sits in the set, in yellow */}
      <div className="mb-10 flex items-center gap-3 font-mono uppercase md:gap-4">
        <p className="sheet-tag bg-eng-bg px-2.5 py-1.5 text-[11px] tracking-[0.22em] text-eng-accent md:text-[13px]">
          Sheet {n} <span className="text-eng-ink/60">· {label}</span>
        </p>
        <span aria-hidden className="sheet-edge h-[2px] flex-1 bg-eng-accent/25" />
        <p aria-hidden className="flex items-baseline gap-2 border border-eng-mark/50 bg-eng-bg px-3 py-1 text-eng-mark">
          <span className="text-xl font-medium tracking-[-0.04em] md:text-2xl">{n}</span>
          <span className="text-[11px] tracking-[0.16em] text-eng-mark/60 md:text-[13px]">/ {SHEETS}</span>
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

/**
 * A plate folded shut, like a drawing folded down to its title strip: one click unfolds it.
 * A native <details>, so it opens without script and says whether it is open to screen readers.
 */
function Fold({ title, count, children }: { title: string; count: string; children: ReactNode }) {
  return (
    <details className="fold group border border-eng-line bg-eng-bg">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-mono text-[11px] uppercase tracking-[0.22em] transition-colors hover:bg-eng-raise [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-1 sm:flex-row sm:gap-3">
          <span className="text-eng-accent">{title}</span>
          <span className="text-eng-dim">{count}</span>
        </span>
        <span aria-hidden className="ml-auto flex items-center gap-3 text-eng-mark">
          <span className="hidden sm:inline sm:group-open:hidden">Unfold</span>
          <span className="hidden sm:group-open:inline">Fold</span>
          <span className="grid size-7 place-items-center border border-eng-mark/60 text-base leading-none">
            <span className="transition-transform duration-300 group-open:rotate-45">+</span>
          </span>
        </span>
      </summary>
      <div className="border-t border-eng-line">{children}</div>
    </details>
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
          {/* who this is, typed out while the figure forms */}
          <TypedLine
            className="mb-8 font-mono uppercase"
            label={`${engineerHero.name}, ${engineerHero.line.replaceAll(" · ", ", ").replace("✅", "OK")}`}
            rows={[
              {
                className: "text-[13px] tracking-[0.2em] md:text-[15px]",
                parts: [
                  { text: engineerHero.name, className: "text-eng-ink" },
                  { text: engineerHero.tag, className: "text-eng-accent" },
                ],
              },
              { className: "mt-2 text-[11px] tracking-[0.22em] text-eng-dim", parts: [{ text: engineerHero.line }] },
            ]}
          />
          {/* always three lines, whichever verb is showing */}
          <h1 className="font-mono text-[clamp(40px,6vw,84px)] font-medium uppercase leading-[0.95] tracking-[-0.06em]">
            I <VerbCycle words={engineerHero.verbs} className="text-eng-accent" />
            <br />
            things
            <br />
            that{" "}
            <Mark caps after="kay:typed" delay={250}>
              work.
            </Mark>
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-eng-ink/90">{engineerHero.intro}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a href="#contact" className="bg-eng-mark px-6 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-eng-bg transition hover:bg-eng-ink">
              Start a build →
            </a>
            <a
              href={person.cv}
              target="_blank"
              rel="noopener"
              className="border border-eng-mark bg-eng-bg px-6 py-3.5 font-mono text-xs uppercase tracking-[0.2em] transition hover:bg-eng-mark/10"
            >
              Download CV
            </a>
          </div>
        </div>

        {/* Kay, small (click him for the about card), with his numbers dimensioned down a line
            beside him: general numbers, never one product's. On wide screens the line runs the
            full height of the words beside it, from the name line down to the foot of the buttons */}
        <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] items-center gap-5 sm:gap-10">
          <AboutKay />
          <dl className="relative grid gap-7 self-stretch border-l border-eng-accent/45 py-2 sm:gap-9 lg:mt-[5px] lg:flex lg:flex-col lg:justify-between lg:py-0">
            {/* end ticks across the line */}
            <span aria-hidden className="absolute -left-[5px] top-0 h-px w-[9px] bg-eng-accent" />
            <span aria-hidden className="absolute -left-[5px] bottom-0 h-px w-[9px] bg-eng-accent" />
            {engineerStats.map((s) => (
              <div key={s.label} className="relative ml-4 w-fit bg-eng-bg py-1 pr-2 sm:ml-5 sm:pr-3">
                <span aria-hidden className="absolute -left-[19px] top-[14px] size-[5px] bg-eng-mark sm:-left-[23px]" />
                <dt className="font-mono text-[28px] font-medium tracking-[-0.04em] md:text-4xl">{s.value}</dt>
                <dd className="mt-1 max-w-[24ch] font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-eng-ink/70 sm:text-[10px] sm:tracking-[0.16em]">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* drawing title block */}
        <div className="grid grid-cols-2 border border-eng-line bg-eng-bg font-mono text-[10px] uppercase tracking-[0.18em] text-eng-dim md:grid-cols-4 lg:col-span-2">
          {[
            ["Designed by", "K. Kolawole"],
            ["Based", person.location],
            ["Status", "Available"],
            ["Scale", "1:1"],
          ].map(([k, v]) => (
            <div key={k} className="border-eng-line p-3 [&:not(:last-child)]:border-r">
              <p>{k}</p>
              <p className="mt-1 flex items-center gap-2 text-eng-ink">
                {k === "Status" && <span aria-hidden className="beep size-[6px] bg-eng-mark" />}
                {v}
              </p>
            </div>
          ))}
        </div>

      </section>

      {/* ---------- 02 WORK ---------- */}
      <Sheet id="work" n="02" label="Selected work">
        <Title className="mb-12">
          Payments, products and websites. Shipped, and <Mark>still standing.</Mark>
        </Title>
        <WorkGrid projects={projects} />
      </Sheet>

      {/* ---------- 03 EXPERIENCE: callouts on a dimension line, then tools and education ---------- */}
      <Sheet id="experience" n="03" label="Experience and tools">
        <Title className="mb-14">
          Where I&apos;ve built, and what I&apos;ve <Mark>built with.</Mark>
        </Title>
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
                {/* the node on the line, and the leader out to the callout, both in the checker's yellow */}
                <span aria-hidden className="absolute left-[3px] top-[34px] size-[9px] bg-eng-mark shadow-[0_0_8px_rgb(255_228_92/0.45)] lg:left-1/2 lg:-translate-x-1/2" />
                <span
                  aria-hidden
                  className={`absolute top-[38px] h-px bg-eng-mark/55 ${right ? "left-[12px] w-7 lg:left-[calc(50%+5px)] lg:w-[51px]" : "left-[12px] w-7 lg:left-auto lg:right-[calc(50%+5px)] lg:w-[51px]"}`}
                />
                <div className={right ? "lg:col-start-2 lg:pl-14" : "lg:pr-14"}>
                  <div className="border border-eng-mark/40 bg-eng-bg transition-colors hover:border-eng-mark">
                    {/* the dates in the middle, the role's number at the end away from the line */}
                    <p className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-eng-mark/20 px-5 py-3 font-mono uppercase">
                      <span
                        className={`col-start-3 row-start-1 justify-self-end text-[10px] tracking-[0.18em] text-eng-dim ${right ? "" : "lg:col-start-1 lg:justify-self-start"}`}
                      >
                        {String(experience.length - i).padStart(2, "0")}
                      </span>
                      <span className="col-start-2 row-start-1 text-center text-[12px] tracking-[0.16em] text-eng-accent">{r.when}</span>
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

        {/* the tools and education, folded away until asked for */}
        <div className="mt-20 grid gap-4 lg:grid-cols-[2fr_1fr] lg:items-start">
          <Fold title="Tools" count={String(Object.values(stack).flat().length)}>
            {/* each group of tools called out along a dashed leader */}
            <dl className="grid gap-5 p-5 md:p-6">
              {Object.entries(stack).map(([k, v], i) => (
                <div key={k} className="grid gap-3 md:grid-cols-[200px_1fr] md:items-start">
                  <dt className="flex items-center gap-2 pt-1 font-mono text-[11px] uppercase tracking-[0.2em]">
                    <span className="text-eng-accent">{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-eng-ink/80">{k}</span>
                    <span aria-hidden className="hidden h-px flex-1 border-t border-dashed border-eng-accent/35 md:block" />
                  </dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {v.map((t) => (
                      <span key={t} className="border border-eng-line px-2.5 py-1.5 font-mono text-[11px] text-eng-ink/90 transition hover:border-eng-accent/50 hover:text-eng-accent">
                        {t}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </Fold>
          <Fold title="Education" count={String(education.length)}>
            {education.map((e) => (
              <p key={e} className="border-b border-eng-line px-5 py-3 text-sm leading-snug text-eng-ink/90 last:border-b-0">
                {e}
              </p>
            ))}
          </Fold>
        </div>
      </Sheet>

      {/* ---------- 04 HIRE: a schedule table ---------- */}
      <Sheet id="hire" n="04" label="Contract work">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Title>
              <Mark>Hire me</Mark> for the build, or for the bits nobody else wants to own.
            </Title>
            <p className="relative isolate mt-6 max-w-sm leading-relaxed text-eng-ink/90">
              <Clearing />
              {person.availability}.
            </p>
          </div>
          <div className="border border-eng-line bg-eng-bg">
            <div className="hidden grid-cols-[84px_1fr_190px] border-b border-eng-line font-mono text-[10px] uppercase tracking-[0.2em] text-eng-dim md:grid">
              <p className="border-r border-eng-line px-5 py-3">No.</p>
              <p className="border-r border-eng-line px-5 py-3">Service and scope</p>
              <p className="px-5 py-3">Track record</p>
            </div>
            {engineerOffers.map((o) => (
              <article key={o.code} className="group grid border-b border-eng-line transition last:border-b-0 hover:bg-eng-raise md:grid-cols-[84px_1fr_190px]">
                <p className="px-5 pt-6 font-mono text-4xl font-medium tracking-[-0.06em] text-transparent transition-colors [-webkit-text-stroke:1px_rgb(111_211_255/0.7)] group-hover:text-eng-mark group-hover:[-webkit-text-stroke:1px_var(--color-eng-mark)] md:border-r md:border-eng-line md:py-7">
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

      {/* ---------- 05 CONTACT: a request for build ---------- */}
      <Sheet id="contact" n="05" label="Contact">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div className="relative isolate">
            <Clearing />
            <h2 className="font-mono text-[clamp(36px,5vw,72px)] font-medium uppercase leading-[0.95] tracking-[-0.06em]">
              Start a <Mark caps>build.</Mark>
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
                Designed by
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
