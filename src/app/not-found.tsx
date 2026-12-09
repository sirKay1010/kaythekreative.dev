import type { Metadata } from "next";
import Link from "next/link";
import Seam, { SeamPlate, Torn, seamAction } from "@/components/site/Seam";
import { notFoundPage as copy, seamLinks } from "@/lib/content";

export const metadata: Metadata = { title: copy.title };

// Any address that isn't on the site: the 404 torn down the seam, and a way to each side.
export default function NotFound() {
  return (
    <Seam>
      <Torn text="404" />
      <SeamPlate
        line={
          <>
            <span className="sr-only">{copy.title}. </span>
            {copy.line}
          </>
        }
        sub={copy.sub}
      >
        <Link href="/" className={seamAction}>
          {seamLinks.start}
        </Link>
      </SeamPlate>
    </Seam>
  );
}
