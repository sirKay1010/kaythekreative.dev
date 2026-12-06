import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AnimatedFavicon from "@/components/site/AnimatedFavicon";
import TurnOver from "@/components/site/TurnOver";

const mono = localFont({
  src: "./fonts/martian-mono-latin-standard-normal.woff2",
  variable: "--font-martian",
  weight: "100 800",
  display: "swap",
});

const sans = localFont({
  src: "./fonts/instrument-sans-latin-standard-normal.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
});

const serif = localFont({
  src: [
    { path: "./fonts/fraunces-latin-soft-normal.woff2", style: "normal", weight: "100 900" },
    { path: "./fonts/fraunces-latin-soft-italic.woff2", style: "italic", weight: "100 900" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

const description =
  "Kayode Kolawole builds things that work and kreates things that move. Software engineer for fintech, websites and AI assistants. Photographer and filmmaker as kaythekreative.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kay the Engineer, Kay the kreative · Kayode Kolawole",
    template: "%s · Kayode Kolawole",
  },
  description,
  // Preview deploys (like next.kaythekreative.dev on the redesign branch) stay out of search.
  robots: process.env.VERCEL_ENV === "preview" ? { index: false, follow: false } : undefined,
  openGraph: {
    type: "website",
    title: "Kay the Engineer, Kay the kreative",
    description,
    siteName: "Kayode Kolawole",
  },
  twitter: { card: "summary_large_image", title: "Kay the Engineer, Kay the kreative", description },
};

export const viewport: Viewport = {
  themeColor: "#0b0d0f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${mono.variable} ${sans.variable} ${serif.variable}`}>
      <body>
        {children}
        <TurnOver />
        <AnimatedFavicon />
      </body>
    </html>
  );
}
