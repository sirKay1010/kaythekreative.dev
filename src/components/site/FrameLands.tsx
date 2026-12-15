"use client";

import { useEffect, useRef, useState } from "react";
import type { Side } from "@/lib/content";
import { useLight } from "@/lib/theme";
import { beginBeat, elapsed, LOOP_MS, resetBeat } from "./footerBeat";

/*
 * The frame lands, in motion: the kit's own loop for this side, with that side's wordmark (the logo,
 * the first K, the K of kreative, the whole name, and back to the logo, 9.8 seconds).
 *
 * It sits in the page itself rather than as a picture, as the kit allows ("inline the SVG"), so it keeps
 * time with the rest of the footer (footerBeat.ts): the main line and the socials switch as the frame
 * moves. The kit's file is used as it is, only its animation names scoped (fl-a1 for a1...) so its
 * styles touch nothing else on the page. It is fetched and starts from the logo as the footer scrolls
 * into view. With reduced motion the file's own rule rests it on the logo.
 */

const cache = new Map<string, Promise<string>>();
const art = (file: string) => {
  if (!cache.has(file)) {
    cache.set(
      file,
      fetch(`/brand/motion/${file}`)
        .then((r) => r.text())
        .then((svg) =>
          svg
            .replace(/@keyframes a(\d+)\{/g, "@keyframes fl-a$1{")
            .replace(/\.a(\d+)\{animation:a(\d+) /g, ".fl-a$1{animation:fl-a$2 ")
            .replace("[class^=a]{animation:none!important}", ".fl-art [class^=fl-a]{animation:none!important}")
            .replace(/class="a(\d+)"/g, 'class="fl-a$1"')
            .replace("<svg ", '<svg class="fl-art" aria-hidden="true" focusable="false" '),
        ),
    );
  }
  return cache.get(file)!;
};

export default function FrameLands({ side, className = "" }: { side: Side; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [svg, setSvg] = useState("");
  const light = useLight();
  const file = `frame-lands-motion-${side === "engineer" ? "engineering" : "photo-and-film"}${light ? "-light" : ""}.svg`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        setOn(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      resetBeat(); // the next page's footer starts from the logo again
    };
  }, []);

  useEffect(() => {
    if (!on) return;
    let live = true;
    art(file).then((s) => live && setSvg(s));
    return () => {
      live = false;
    };
  }, [on, file]);

  // in the page: start the footer's clock from the logo (the first time), and set the loop to it
  useEffect(() => {
    if (!svg || !box.current) return;
    beginBeat();
    const t = elapsed() % LOOP_MS;
    box.current.getAnimations({ subtree: true }).forEach((a) => (a.currentTime = t));
  }, [svg]);

  return (
    <div
      ref={box}
      role="img"
      aria-label="kaythekreative"
      className={`flex justify-center [&_svg]:h-full [&_svg]:w-auto ${className}`}
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    />
  );
}
