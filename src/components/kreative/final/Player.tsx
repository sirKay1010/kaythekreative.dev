"use client";

import { useEffect, useRef } from "react";

/*
 * A video, playing. One of Kay's own comes from Mux as a stream that changes size with the
 * connection, so a phone on mobile data gets a lighter one. Apple's browsers play such a stream
 * themselves; the rest are lent a small player, fetched only when a video is opened. (Chrome says
 * it can play one too, but gave up on ours: Chrome 159, December 2026.)
 */
export default function Player({ video, poster, label }: { video: string; poster?: string; label: string }) {
  const el = useRef<HTMLVideoElement>(null);
  const mux = video.startsWith("mux:") ? `https://stream.mux.com/${video.slice(4)}.m3u8` : null;

  useEffect(() => {
    const v = el.current;
    if (!v || !mux) return;
    if (navigator.vendor.startsWith("Apple") && v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = mux;
      return () => {
        v.removeAttribute("src");
        v.load();
      };
    }
    let gone = false;
    let stop = () => {};
    import("hls.js/light").then(({ default: Hls }) => {
      if (gone || !Hls.isSupported()) return;
      const hls = new Hls({ capLevelToPlayerSize: true });
      hls.loadSource(mux);
      hls.attachMedia(v);
      stop = () => hls.destroy();
    });
    return () => {
      gone = true;
      stop();
    };
  }, [mux]);

  return <video ref={el} src={mux ? undefined : video} poster={poster} aria-label={label} controls autoPlay playsInline className="size-full bg-black object-contain" />;
}
