"use client";

import { ViewTransition, type ReactNode } from "react";

/*
 * Between the two work pages (Stills and Stills in motion), the camera pans and pulls focus: the page
 * going drifts the other way and goes soft, the one coming in drifts in from the side of its tab and
 * comes sharp. Only between the two: arriving from the story, or anywhere else, it just shows.
 * The way it pans is put on <html> by the tab pressed (WorkBar, data-pan); the styles are .work-pan
 * in wip.css.
 */
export default function WorkPan({ children }: { children: ReactNode }) {
  return (
    <ViewTransition name="work-page" share="work-pan" enter="none" exit="none" default="none">
      {children}
    </ViewTransition>
  );
}
