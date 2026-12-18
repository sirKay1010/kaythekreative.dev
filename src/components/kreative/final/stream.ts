import type HlsPlayer from "hls.js";

/*
 * A video of Kay's, from Mux as a stream that changes size with the connection, so a phone on mobile
 * data gets a lighter one. Apple's browsers play such a stream themselves; the rest are lent a
 * player, fetched only when one is needed. (Chrome says it can play one too, but gave up on ours:
 * Chrome 159, December 2026.) It has to be the full player: Mux sends the sound apart from the
 * picture, and the small one (hls.js/light) plays such a video silently.
 */
export const isStream = (video: string) => video.startsWith("mux:");

// from: the second it starts at. light: only the smallest size, and only the first few seconds until more() is called
type How = { from?: number; light?: boolean };
export type Stream = { stop: () => void; more: () => void };

export function stream(v: HTMLVideoElement, video: string, { from = 0, light = false }: How = {}): Stream {
  const src = `https://stream.mux.com/${video.slice(4)}.m3u8`;
  if (navigator.vendor.startsWith("Apple") && v.canPlayType("application/vnd.apple.mpegurl")) {
    v.src = from ? `${src}#t=${from}` : src;
    return {
      stop: () => {
        v.removeAttribute("src");
        v.load();
      },
      more: () => {},
    };
  }
  let gone = false;
  let on = false; // the rest of it is wanted
  let hls: HlsPlayer | undefined;
  import("hls.js").then(({ default: Hls }) => {
    if (gone || !Hls.isSupported()) return;
    const player = new Hls({ capLevelToPlayerSize: true, startPosition: from || -1, ...(light && { startLevel: 0, maxBufferLength: 1, maxMaxBufferLength: 10 }) });
    hls = player;
    if (on) player.config.maxBufferLength = 20; // wanted with its sound before the player had come
    if (light) {
      player.on(Hls.Events.MANIFEST_PARSED, () => (player.autoLevelCapping = 0));
      // one piece of picture and one of sound (five seconds each) make the loop
      const got = new Set<string>();
      player.on(Hls.Events.FRAG_BUFFERED, (_, { frag }) => {
        if (frag.sn !== "initSegment") got.add(frag.type);
        if (!on && got.has("main") && (got.has("audio") || !player.audioTracks.length)) player.stopLoad();
      });
    }
    player.loadSource(src);
    player.attachMedia(v);
  });
  return {
    stop: () => {
      gone = true;
      hls?.destroy();
    },
    more: () => {
      on = true;
      if (!hls) return;
      hls.config.maxBufferLength = 20;
      hls.startLoad(v.currentTime || -1); // not going yet: from where it was to start
    },
  };
}
