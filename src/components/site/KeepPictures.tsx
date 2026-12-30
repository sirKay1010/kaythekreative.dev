"use client";

import { useEffect } from "react";

/*
 * Kay's photos and films aren't for taking: the browser's own "Save image" and "Save video" menu stays shut over
 * them, and they can't be dragged out onto a desktop. Everywhere else the menu opens as usual. The long press on
 * an iPhone is in globals.css, as Safari there doesn't ask.
 *
 * It stops the easy ways only. What a browser can show, someone who knows how can keep, and no site can prevent
 * that: his watermark goes with a picture wherever it ends up, and the untouched originals are never public.
 */
const HIS = 'img[src*="/p/"], img[src*="image.mux.com"], img[src^="/kay/"], video';

export default function KeepPictures() {
  useEffect(() => {
    const menu = (e: MouseEvent) => {
      // a menu opened from the keyboard is about what has the focus, and may open
      if (e.button !== 2 && (e as PointerEvent).pointerType !== "touch") return;
      // not only what was pressed: a picture often lies under a light or a link
      if (document.elementsFromPoint(e.clientX, e.clientY).some((el) => el.matches(HIS))) e.preventDefault();
    };
    const drag = (e: DragEvent) => {
      if (e.target instanceof Element && (e.target.matches(HIS) || e.target.querySelector(HIS))) e.preventDefault();
    };
    document.addEventListener("contextmenu", menu);
    document.addEventListener("dragstart", drag);
    return () => {
      document.removeEventListener("contextmenu", menu);
      document.removeEventListener("dragstart", drag);
    };
  }, []);
  return null;
}
