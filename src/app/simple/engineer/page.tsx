import type { Metadata } from "next";
import Image from "next/image";
import Mark from "@/components/engineer/Mark";
import GtqrMock from "@/components/engineer/GtqrMock";
import { withTicks } from "@/components/engineer/Tick";
import ContactForm from "@/components/site/ContactForm";
import { Logos, Section, SimpleFooter, SimpleNav, wrap } from "@/components/simple/SimpleChrome";
import { education, engineerAbout as about, engineerBrands, engineerHero, engineerOffers, engineerStats, experience, person, projects, stack, taglines } from "@/lib/content";
import { getBrands } from "@/lib/work";

export const metadata: Metadata = {
  title: "The Kreative Engineer",
  description: `${engineerHero.intro} Available for contract work.`,
  alternates: { canonical: "/engineer" },
};

/*
 * The engineering side in the simple view: the same sheets in the same order, on a plain ground, with
 * everything that waits for a click on the full site (the about card, a project's details, the tools)
 * already open. The colours are the full site's: cyan for the drawing, and the checker's gold highlighter
 * (Mark) over the same phrase in each section.
 */
export default async function SimpleEngineer() {
  const brands = await getBrands("engineer");
  const button = "px-6 py-3.5 font-mono text-xs uppercase tracking-[0.2em] transition-colors";
  return (
    <div className="simple min-h-svh bg-eng-bg text-eng-ink">
      <SimpleNav side="engineer" />
      <main className="simple-fade">
        <section id="top" className={`simple-in ${wrap} py-16 md:py-24`}>
          <p className="font-mono text-[13px] uppercase tracking-[0.2em] md:text-[15px]">
            {engineerHero.name}
            <span className="text-eng-accent">{engineerHero.tag}</span>
          </p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-eng-dim">{withTicks(engineerHero.line)}</p>
          <h1 className="mt-8 max-w-4xl type-eng-display uppercase !leading-[1.14]">
            I <span className="text-eng-accent">{engineerHero.verbs[0]}</span> things that{" "}
            <Mark caps delay={450}>
              work.
            </Mark>
          </h1>
          <p className="mt-8 max-w-2xl type-body text-eng-ink/90">{engineerHero.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#contact" className={`${button} bg-eng-mark font-bold text-graphite hover:bg-eng-ink hover:text-eng-bg`}>
              Start a build <span className="simple-go">→</span>
            </a>
            <a href={person.cv} target="_blank" rel="noopener" className={`${button} border border-eng-mark-ink hover:bg-eng-mark/10`}>
              Download CV
            </a>
          </div>
          <dl className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {engineerStats.map((s) => (
              <div key={s.label} className="relative border-l border-eng-accent/45 pl-4">
                <span aria-hidden className="absolute -left-[3px] top-[14px] size-[5px] bg-eng-mark" />
                <dt className="font-mono text-3xl font-medium tracking-[-0.04em] md:text-4xl">{s.value}</dt>
                <dd className="mt-1 font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-eng-ink/70">{s.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Logos brands={brands} title={engineerBrands.title} side="engineer" />

        <Section id="about" side="engineer" title="About">
          <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
            <div className="grid content-start gap-4 type-body text-eng-ink/90">
              {about.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <dl className="h-fit border-t border-eng-line text-[15px]">
              {about.facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-4 border-b border-eng-line py-3">
                  <dt className="pt-0.5 type-label text-eng-dim">{k}</dt>
                  <dd>{withTicks(v)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Section>

        <Section id="work" side="engineer" title={<>Payments, products and websites. Shipped, and <Mark>still standing.</Mark></>}>
          <ol className="grid gap-14 md:gap-16">
            {projects.map((p) => (
              <li key={p.slug} className="rise simple-card grid gap-6 md:grid-cols-[1fr_1.35fr] md:gap-10">
                {p.confidential ? (
                  <GtqrMock className="h-fit border border-eng-line" />
                ) : (
                  p.image && (
                    <div className="relative aspect-[16/10] overflow-hidden border border-eng-line">
                      <Image src={p.image} alt={`${p.title} website`} fill sizes="(min-width: 768px) 420px, 100vw" className="object-cover object-top" />
                    </div>
                  )
                )}
                <div>
                  <h3 className="type-eng-h2">{p.title}</h3>
                  <p className="mt-1 text-sm text-eng-dim">
                    {p.kind}, {p.year}. {p.role}.
                  </p>
                  <p className="mt-4 type-body text-eng-ink/90">{p.summary}</p>
                  {p.details && (
                    <ul className="mt-4 grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-eng-ink/85 marker:text-eng-accent">
                      {p.details.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-4 text-sm text-eng-dim">
                    {p.stack.join(", ")}
                    {p.stat && `. ${p.stat.value} ${p.stat.label}`}
                  </p>
                  {p.href && (
                    <a href={p.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-eng-accent underline decoration-current/30 underline-offset-4 transition-colors hover:decoration-current">
                      Visit {p.title}
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="experience" side="engineer" title={<>Where I&apos;ve built, and what I&apos;ve <Mark>built with.</Mark></>}>
          <ol>
            {experience.map((r) => (
              <li key={r.org} className="rise grid gap-1 border-t border-eng-line py-5 first:border-t-0 first:pt-0 md:grid-cols-[210px_1fr] md:gap-8">
                <p className="font-mono text-[12px] uppercase tracking-[0.12em] text-eng-accent md:pt-1.5">{r.when}</p>
                <div>
                  <h3 className="type-eng-h2">{r.title}</h3>
                  <p className="mt-0.5 type-label text-eng-dim">{r.org}</p>
                  <p className="mt-2 type-body text-eng-ink/85">{r.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="rise mt-12 grid gap-10 border-t border-eng-line pt-10 lg:grid-cols-[1.6fr_1fr]">
            <div>
              <h3 className="type-label text-eng-accent">Tools</h3>
              <dl className="mt-4 grid gap-3 text-[15px]">
                {Object.entries(stack).map(([k, v]) => (
                  <div key={k} className="grid gap-x-6 sm:grid-cols-[110px_1fr]">
                    <dt className="text-eng-dim">{k}</dt>
                    <dd>{v.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h3 className="type-label text-eng-accent">Education</h3>
              <ul className="mt-4 grid gap-3 text-[15px]">
                {education.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        <Section id="hire" side="engineer" title={<><Mark>Hire me</Mark> for the build, or for the bits nobody else wants to own.</>}>
          <p className="-mt-4 mb-10 type-body text-eng-ink/90">{person.availability}.</p>
          <ul className="grid gap-10 md:grid-cols-3 md:gap-8">
            {engineerOffers.map((o) => (
              <li key={o.code} className="rise">
                <h3 className="type-eng-h2">{o.title}</h3>
                <p className="mt-2 type-body text-eng-ink/85">{o.body}</p>
                <p className="mt-3 font-mono text-[11px] uppercase leading-relaxed tracking-[0.14em] text-eng-accent">↳ {o.proof}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="contact" side="engineer" title={<>Start a <Mark>build.</Mark></>}>
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <p className="type-body text-eng-ink/90">Tell me what you need and when you need it. Contract, remote or on-site. {taglines.engineer}</p>
              <a href={`mailto:${person.email}?subject=%5BBuild%5D%20`} className="mt-5 inline-block font-mono text-sm text-eng-accent underline-offset-4 hover:underline">
                {person.email}
              </a>
            </div>
            <ContactForm side="engineer" />
          </div>
        </Section>
      </main>
      <SimpleFooter side="engineer" />
    </div>
  );
}
