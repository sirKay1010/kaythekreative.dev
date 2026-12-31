import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Welcome from "@/components/site/Welcome";
import { themeScript } from "@/components/site/ThemeSwitch";
import Visits from "@/components/site/Visits";
import { mail, person, site, socials } from "@/lib/content";
import { metaFor } from "@/lib/meta";
import { welcomeScript } from "@/lib/view";
import { getWelcome } from "@/lib/work";

const mono = localFont({
  src: "./fonts/martian-mono-latin-standard-normal.woff2",
  variable: "--font-martian",
  weight: "100 800",
  adjustFontFallback: false, // its stand-in is in globals.css
  display: "swap",
});

const sans = localFont({
  src: "./fonts/instrument-sans-latin-standard-normal.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
});

// Italic only: that is the kreative voice, and every font listed here is sent to every visitor.
// The upright is in ./fonts if a page ever needs it.
const serif = localFont({
  src: "./fonts/fraunces-latin-soft-italic.woff2",
  style: "italic",
  weight: "100 900",
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site),
  ...metaFor.home, // each page has its own (src/lib/meta.ts)
  alternates: undefined,
  title: { default: "kaythekreative", template: "%s · kaythekreative" },
  // Preview deploys (like next.kaythekreative.dev) stay out of search.
  robots: process.env.VERCEL_ENV === "preview" ? { index: false, follow: false } : undefined,
};

// Who the site is about, said so that search engines can tie the two names together
const about = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${site}/#website`, url: site, name: "kaythekreative", alternateName: "kay.the.kreative", inLanguage: "en-GB", publisher: { "@id": `${site}/#kay` } },
    {
      "@type": "Person",
      "@id": `${site}/#kay`,
      name: person.name,
      alternateName: ["Kay", "kaythekreative"],
      url: site,
      image: `${site}/kay/kay-sax.webp`,
      jobTitle: ["Software engineer", "Photographer and filmmaker"],
      contactPoint: [
        { "@type": "ContactPoint", contactType: "Software work", email: mail.engineer.address },
        { "@type": "ContactPoint", contactType: "Photo and film bookings", email: mail.kreative.address },
      ],
      sameAs: [...socials.engineer, ...socials.kreative].filter((s) => s.href.startsWith("https://") && !s.placeholder).map((s) => s.href),
    },
  ],
};

export const viewport: Viewport = {
  themeColor: "#0b0d0f",
  colorScheme: "dark",
};

// Cloudflare's counter, on the live site once its token is set there. The token isn't a secret: it is in every page.
// Cloudflare hands it over inside a line of code, and the whole line may be pasted: the token is found in it
const counter = process.env.VERCEL_ENV === "production" && process.env.CLOUDFLARE_ANALYTICS_TOKEN?.match(/[0-9a-f]{32}/i)?.[0];

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const words = await getWelcome();
  return (
    // the simple view glides to a part of a page; this keeps a change of page from gliding too
    <html lang="en" data-scroll-behavior="smooth" className={`${mono.variable} ${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <body>
        {/* light mode, if it was chosen, and the welcome, on a first visit, before the first paint. They
            are here and not in a <head> of our own, as with one, React now and then lost its place while
            waking the page up (it looked in the head for the page), and drew it all again */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: welcomeScript }} />
        {children}
        <Welcome words={words} />
        {counter && <Visits token={counter} />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
      </body>
    </html>
  );
}
