"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/*
 * The checker's highlighter (engineer side). When a drawing is checked, what has been gone
 * over and found right is marked in yellow. One phrase on each sheet gets a stroke, drawn left
 * to right once it is in view, or, given `after`, once that event has fired (the hero's waits for
 * "kay:typed", the name line finishing; it goes anyway after a few seconds). The words
 * stay readable throughout: the stroke is a copy of them in dark ink on yellow, uncovered as
 * it is drawn over the light words underneath. Styles: .mark in globals.css.
 * `caps` fits the stroke to uppercase mono headings; the default fits mixed-case text.
 */

type Props = { children: string; delay?: number; caps?: boolean; after?: string };

const AFTER_FALLBACK = 5000; // ms: draw the stroke even if `after` never comes

export default function Mark({ children, delay = 0, caps = false, after }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.on = "";
      return;
    }
    const on = () => {
      el.dataset.on = "";
    };
    if (after) {
      window.addEventListener(after, on, { once: true });
      const t = window.setTimeout(on, AFTER_FALLBACK);
      return () => {
        window.removeEventListener(after, on);
        window.clearTimeout(t);
      };
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        on();
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [after]);

  return (
    <span ref={ref} className={`mark ${caps ? "mark-caps" : ""}`} style={delay ? ({ "--mark-delay": `${delay}ms` } as CSSProperties) : undefined}>
      {children}
      <span aria-hidden className="mark-stroke">
        {children}
      </span>
    </span>
  );
}
