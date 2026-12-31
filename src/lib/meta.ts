import type { Metadata } from "next";
import { engineerHero, kreativeHome, privacyNote, site } from "./content";

/*
 * What search engines and link previews are told about each page: its own address, title, description and
 * picture. Both views of a page say the same, as they are one address.
 */

// the pictures, from src/app/share
export const SHARE = {
  both: "kaythekreative: The Kreative Engineer, and Kreative with a K",
  engineer: "kaythekreative, The Kreative Engineer",
  kreative: "kay.the.kreative, Kreative with a K",
};

type Page = { path: string; title?: string; description: string; share: keyof typeof SHARE };

const page = ({ path, title, description, share }: Page): Metadata => {
  const name = title ? `${title} · kaythekreative` : "kaythekreative · Kay, software engineer, photographer and filmmaker";
  const images = [{ url: `/share/${share}.png`, width: 1200, height: 630, alt: SHARE[share] }];
  return {
    title: { absolute: name },
    description,
    alternates: { canonical: `${site}${path}` },
    openGraph: { type: "website", siteName: "kaythekreative", url: `${site}${path}`, title: name, description, images },
    twitter: { card: "summary_large_image", title: name, description, images },
  };
};

export const metaFor = {
  home: page({
    path: "",
    description:
      "I'm Kay. I build things that work and frame things that matter. Software engineer for fintech, websites and AI assistants, and a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work.",
    share: "both",
  }),
  engineer: page({ path: "/engineer", title: "The Kreative Engineer", description: `${engineerHero.intro} Available for contract work.`, share: "engineer" }),
  kreative: page({
    path: kreativeHome,
    title: "Kreative with a K",
    description: "I'm Kay, a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work. Stills and stills in motion, and open for bookings.",
    share: "kreative",
  }),
  photography: page({
    path: `${kreativeHome}/photography`,
    title: "Photography, Kreative with a K",
    description: "Photography by Kay, shoot by shoot: the portraits, the golden hour shots, the candids and all things in between. Based in The Gambia and open for bookings.",
    share: "kreative",
  }),
  filmmaking: page({
    path: `${kreativeHome}/filmmaking`,
    title: "Filmmaking, Kreative with a K",
    description: "Stills in motion by Kay: the films, the reels, the brand ads and everything behind the scenes. Based in The Gambia and open for bookings.",
    share: "kreative",
  }),
};

// the privacy note under the title Kay gives it in the studio
export const metaForNote = (title: string) => page({ path: "/privacy", title, description: privacyNote.about, share: "both" });

export const metaForWork = (slug: string) => (slug === "filmmaking" ? metaFor.filmmaking : metaFor.photography);
