import { useSyncExternalStore } from "react";

// Light or dark, for the canvases, which can't read the CSS tokens. They ask each frame, so a
// switch of theme shows at once. Dark is the default (see globals.css, ThemeSwitch.tsx).
export const isLight = () => typeof document !== "undefined" && document.documentElement.dataset.theme === "light";

// The canvases' particle tones: lightest first on dark (they glow), darkest first on light (ink on paper)
export const tones = {
  eng: { dark: ["#eaf7ff", "#9fdcff", "#4b7a93"], light: ["#004a6b", "#0071a3", "#6a9fbd"] },
  // on paper, gold stays gold: warm ink for the shape, the real gold and a pale gold for the light
  kre: { dark: ["#fff1df", "#f2b562", "#c2603a"], light: ["#1f1a14", "#e9a646", "#efc98e"] },
};

// For components that pick a file by theme (FrameLands): follows the switch as it happens
const subscribeTheme = (done: () => void) => {
  const mo = new MutationObserver(done);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
};
export const useLight = () => useSyncExternalStore(subscribeTheme, isLight, () => false);
