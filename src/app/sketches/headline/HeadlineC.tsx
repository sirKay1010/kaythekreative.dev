"use client";

import { useEffect, useState } from "react";
import ScrambleText from "@/components/ScrambleText";

// Sketch C: KREATIVE stays; the word under it decodes as the mark turns, as KAY THE does today
const ORDER = ["engineer", "k", "kreative", "k"] as const;

export default function HeadlineC() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setAt((n) => (n + 1) % ORDER.length), 1800);
    return () => window.clearInterval(id);
  }, []);
  const word = ORDER[at];
  const serif = word === "kreative";
  return (
    <h2 className="text-center text-cream">
      <span className="block font-mono text-[clamp(15px,1.55vw,22px)] font-medium uppercase leading-none tracking-[0.32em]">Kreative</span>
      <span
        className={
          !serif
            ? "mt-3 block font-mono text-[clamp(26px,6vw,92px)] font-medium uppercase leading-none tracking-[-0.06em]"
            : "mt-2 block font-serif text-[clamp(32px,7vw,108px)] italic leading-[0.9] tracking-[-0.02em]"
        }
      >
        <ScrambleText text={word === "engineer" ? "Engineer" : word === "kreative" ? "with a K" : "..."} charset={serif ? "letters" : "code"} duration={620} />
      </span>
    </h2>
  );
}
