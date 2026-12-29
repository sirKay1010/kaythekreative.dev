"use client";

import { useSyncExternalStore } from "react";

/*
 * Light or dark. Dark is the default for everyone; this switch sets data-theme="light" on <html> and
 * remembers it (localStorage "theme"), and a line in the layout's <head> puts it back before the
 * first paint, so a light page never flashes dark. Its mark is a circle half filled: two sides.
 */
const subscribe = (done: () => void) => {
  const mo = new MutationObserver(done);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};
const isLight = () => document.documentElement.dataset.theme === "light";

export const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export function useTheme() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const flip = () => {
    const html = document.documentElement;
    if (light) delete html.dataset.theme;
    else html.dataset.theme = "light";
    try {
      localStorage.setItem("theme", light ? "dark" : "light");
    } catch {}
  };
  return { light, flip };
}

export const ThemeIcon = ({ light, className }: { light: boolean; className: string }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden>
    <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d={light ? "M8 1.75a6.25 6.25 0 0 1 0 12.5z" : "M8 1.75a6.25 6.25 0 0 0 0 12.5z"} fill="currentColor" />
  </svg>
);

export default function ThemeSwitch({ className = "" }: { className?: string }) {
  const { light, flip } = useTheme();
  return (
    <button type="button" onClick={flip} aria-pressed={light} aria-label="Light mode" title={light ? "Dark mode" : "Light mode"} className={`grid size-8 place-items-center rounded-full transition-opacity hover:opacity-100 ${className}`}>
      <ThemeIcon light={light} className="size-4" />
    </button>
  );
}
