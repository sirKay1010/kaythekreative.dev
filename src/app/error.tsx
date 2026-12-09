"use client"; // error pages have to be client components

import { useEffect } from "react";
import Link from "next/link";
import Seam, { SeamPlate, Torn, seamAction, seamQuiet } from "@/components/site/Seam";
import { errorPage as copy, seamLinks } from "@/lib/content";

// When a page breaks: the K, the hinge between the two sides, torn and pulled apart at the seam.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Seam>
      <title>{`${copy.title} · Kayode Kolawole`}</title>
      <Torn text="K" apart />
      <SeamPlate line={copy.line} sub={copy.sub}>
        <button type="button" onClick={() => retry()} className={seamAction}>
          {copy.retry}
        </button>
        <Link href="/" className={seamQuiet}>
          {seamLinks.start}
        </Link>
      </SeamPlate>
    </Seam>
  );
}
