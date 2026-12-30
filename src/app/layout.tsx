import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Welcome from "@/components/site/Welcome";
import { themeScript } from "@/components/site/ThemeSwitch";
import { person, site, socials } from "@/lib/content";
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

const description =
  "I'm Kay. I build things that work and frame things that matter. Software engineer for fintech, websites and AI assistants, and a photographer and filmmaker. Africa-based, currently in The Gambia and open to remote work.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  alternates: { canonical: "./" }, // each page is its own address, whatever link it was reached by
  title: {
    default: "kaythekreative · Kay, software engineer, photographer and filmmaker",
    template: "%s · kaythekreative",
  },
  description,
  // Preview deploys (like next.kaythekreative.dev) stay out of search.
  robots: process.env.VERCEL_ENV === "preview" ? { index: false, follow: false } : undefined,
  openGraph: {
    type: "website",
    title: "kaythekreative",
    description,
    siteName: "kaythekreative",
  },
  twitter: { card: "summary_large_image", title: "kaythekreative", description },
};

// Who the site is about, said so that search engines can tie the two names together
const about = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: person.name,
  alternateName: ["Kay", "kaythekreative"],
  url: site,
  jobTitle: ["Software engineer", "Photographer and filmmaker"],
  sameAs: [...socials.engineer, ...socials.kreative].filter((s) => s.href.startsWith("https://") && !s.placeholder).map((s) => s.href),
};

export const viewport: Viewport = {
  themeColor: "#0b0d0f",
  colorScheme: "dark",
};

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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
      </body>
    </html>
  );
}
