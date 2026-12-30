"use client";

import { useEffect, useRef } from "react";
import { isStream, stream } from "./stream";

/* A video, opened: playing, with its controls */
export default function Player({ video, poster, label }: { video: string; poster?: string; label: string }) {
  const el = useRef<HTMLVideoElement>(null);
  const mux = isStream(video);
  useEffect(() => {
    if (el.current && mux) return stream(el.current, video).stop;
  }, [mux, video]);
  return <video ref={el} src={mux ? undefined : video} poster={poster} aria-label={label} controls controlsList="nodownload" autoPlay playsInline className="size-full bg-black object-contain" />;
}
