"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Side } from "@/lib/content";

/*
 * The section links in the top bar. A marker slides under whichever section is on screen,
 * drawn as a dimension line on the engineer side and a soft gold line on the kreative side.
 * It is all done on the DOM from a scroll listener, so scrolling never re-renders React.
 *
 * `quiet` is a section the menu steps aside for: My kreative place, where it did nothing (Kay, 27 December
 * 2026). On the pages further in it stays, as the way back to the rest.
 */

type NavLink = { href: string; label: string };

export default function SectionNav({ side, links, home, quiet }: { side: Side; links: NavLink[]; home?: string; quiet?: string }) {
  const eng = side === "engineer";
  const A = home ? Link : "a"; // it may be a change of page
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  const mark = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const ul = list.current;
    const m = mark.current;
    if (!ul || !m) return;
    let raf = 0;
    let current = "";

    const update = () => {
      raf = 0;
      // the section whose top has passed 40% of the screen, if any
      const line = window.innerHeight * 0.4;
      let active = "";
      for (const l of links) {
        const el = document.getElementById(l.href.slice(1));
        if (el && el.getBoundingClientRect().top <= line) active = l.href;
      }
      const q = quiet && document.getElementById(quiet)?.getBoundingClientRect();
      ul.toggleAttribute("data-away", !!q && q.top <= line && q.bottom >= line);
      const items = ul.querySelectorAll<HTMLAnchorElement>("a");
      const a = Array.from(items).find((x) => x.hash === active);
      if (active !== current) {
        current = active;
        items.forEach((x) => (x === a ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current")));
      }
      if (a) {
        m.style.opacity = "1";
        m.style.width = `${a.offsetWidth}px`;
        m.style.transform = `translateX(${a.offsetLeft}px)`;
      } else m.style.opacity = "0";
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [links, path, quiet]);

  return (
    <ul ref={list} className={`relative hidden gap-6 transition-[opacity,visibility] duration-300 data-away:invisible data-away:opacity-0 md:flex ${eng ? "type-label" : "text-sm"}`}>
      {links.map((l) => (
        <li key={l.href}>
          <A
            href={`${home ?? ""}${l.href}`}
            className={`transition-colors ${eng ? "hover:text-eng-accent aria-[current=true]:text-eng-accent" : "hover:text-kre-gold aria-[current=true]:text-kre-gold"}`}
          >
            {l.label}
          </A>
        </li>
      ))}
      <li
        ref={mark}
        aria-hidden
        className={`pointer-events-none absolute -bottom-2 left-0 h-px opacity-0 transition-[transform,width,opacity] duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
          eng ? "bg-eng-accent" : "bg-kre-gold"
        }`}
      >
        {eng && (
          <>
            <span className="absolute -top-[3px] left-0 h-[7px] w-px bg-eng-accent" />
            <span className="absolute -top-[3px] right-0 h-[7px] w-px bg-eng-accent" />
          </>
        )}
      </li>
    </ul>
  );
}
