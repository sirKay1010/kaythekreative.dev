"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptimistic, useState } from "react";
import { publish } from "@/app/studio/actions";
import Logo from "@/components/site/Logo";
import ThemeSwitch from "@/components/site/ThemeSwitch";
import { kreativeHome, site } from "@/lib/content";
import { useDesk } from "./Desk";

/*
 * The top of every studio page. Its REC light is on while there are changes the live site hasn't
 * got, and Publish sends them.
 */
export default function TopBar({ changes, binned }: { changes: number; binned: number }) {
  const { run, busy, say } = useDesk();
  const path = usePathname();
  const [sent, setSent] = useState(false);
  const [going, setGoing] = useOptimistic(false);
  const send = () =>
    run(
      () => {
        setGoing(true);
        return publish();
      },
      () => {
        setSent(true);
        say(
          <>
            Published. The live site shows it within five minutes.{" "}
            <a href={`${site}${kreativeHome}#work`} target="_blank" className="whitespace-nowrap text-kre-gold underline underline-offset-4">
              See it ↗
            </a>
          </>,
          true,
        );
      },
    );
  const links = [
    { href: "/studio", label: "Shoots", on: path === "/studio" || !["/studio/film", "/studio/hero-photo", "/studio/welcome", "/studio/booking", "/studio/privacy", "/studio/brands", "/studio/watermark", "/studio/bin"].includes(path) },
    { href: "/studio/film", label: "Film", on: path === "/studio/film" },
    { href: "/studio/hero-photo", label: "Hero", on: path === "/studio/hero-photo" },
    { href: "/studio/welcome", label: "Welcome", on: path === "/studio/welcome" },
    { href: "/studio/booking", label: "Booking", on: path === "/studio/booking" },
    { href: "/studio/brands", label: "Brands", on: path === "/studio/brands" },
    { href: "/studio/privacy", label: "Privacy", on: path === "/studio/privacy" },
    { href: "/studio/watermark", label: "Watermark", short: "Mark", on: path === "/studio/watermark" },
    ...(binned ? [{ href: "/studio/bin", label: `Bin (${binned})`, on: path === "/studio/bin" }] : []),
  ];
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-kre-ink/10 bg-kre-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[96rem] items-center gap-4 px-4 md:gap-8 md:px-8">
        <Link href="/studio" className="flex items-center gap-2.5 max-sm:hidden" aria-label="The studio">
          <Logo variant="logo" size={32} />
          <span className="font-serif text-xl italic leading-none">Studio</span>
        </Link>
        <nav className="flex min-w-0 gap-3.5 overflow-x-auto py-2 text-sm [scrollbar-width:none] sm:gap-4 md:gap-6">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.on ? "page" : undefined} className={`whitespace-nowrap ${l.on ? "font-semibold text-kre-gold" : "text-kre-ink/75 hover:text-kre-ink"}`}>
              {"short" in l ? (
                <>
                  <span className="sm:hidden">{l.short}</span>
                  <span className="max-sm:hidden">{l.label}</span>
                </>
              ) : (
                l.label
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:gap-4">
          <a href={`${kreativeHome}#work`} target="_blank" className="text-sm text-kre-ink/75 hover:text-kre-ink max-md:hidden">
            See the site ↗
          </a>
          <ThemeSwitch className="opacity-70" />
          <button
            type="button"
            disabled={!changes || busy}
            onClick={send}
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-kre-ink/20 px-4 py-2 text-sm font-semibold transition enabled:hover:border-rec-ink disabled:text-kre-dim"
          >
            <span aria-hidden className={`size-2 rounded-full ${changes ? "wip-rec bg-rec" : "border border-kre-dim"}`} />
            {going ? (
              "Publishing"
            ) : changes ? (
              <span>
                Publish<span className="max-sm:hidden"> {changes} {changes === 1 ? "change" : "changes"}</span>
              </span>
            ) : sent ? (
              "Published"
            ) : (
              "Up to date"
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
