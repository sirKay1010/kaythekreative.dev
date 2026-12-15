"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import type { Side } from "@/lib/content";

/*
 * The frame lands, in motion: the kit's own loop for this side (the logo, the first K, the K of
 * kreative, the whole name, and back to the logo, 9.8 seconds). It is put in the page as it scrolls
 * into view, so it always starts from the logo. With reduced motion the file rests on the logo.
 * The frame stays at least 48px tall: the file is drawn about twice the frame's height.
 */
export default function FrameLands({ side, className = "" }: { side: Side; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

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
    return () => io.disconnect();
  }, []);

  const variant = side === "engineer" ? "motion-engineering" : "motion-photo-and-film";
  return (
    <div ref={box} className={`flex justify-center ${className}`}>
      {on ? <Logo variant={variant} alt="kaythekreative" className="h-full" /> : null}
    </div>
  );
}
