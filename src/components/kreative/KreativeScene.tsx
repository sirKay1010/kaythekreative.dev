import { sceneChips } from "@/lib/content";

// PLACEHOLDER: set to a short, slow camera-move clip (e.g. "/kreative/scene.mp4") when Kay sends footage.
const SCENE_VIDEO: string | null = null;
const SCENE_POSTER: string | null = null;

const CHIP_TONES = ["#c46a3c", "#8a2c4e", "#d9a05b"];

// [left %, top %, size px, colour, opacity, blur px]
const BOKEH: [number, number, number, string, number, number][] = [
  [8, 34, 70, "#ffb070", 0.5, 6],
  [17, 58, 120, "#ff7a4d", 0.25, 14],
  [27, 30, 44, "#ffd29a", 0.6, 3],
  [36, 66, 90, "#f2b562", 0.3, 10],
  [44, 40, 28, "#fff1d6", 0.7, 2],
  [52, 24, 140, "#c0566e", 0.18, 18],
  [58, 62, 54, "#ffb070", 0.45, 5],
  [66, 36, 36, "#ffd29a", 0.55, 3],
  [73, 54, 110, "#ff9a5a", 0.28, 12],
  [81, 28, 60, "#f2b562", 0.4, 6],
  [88, 60, 40, "#fff1d6", 0.5, 4],
  [93, 40, 96, "#ff7a4d", 0.22, 14],
];

export default function KreativeScene() {
  return (
    <section className="grain relative h-svh min-h-[640px] overflow-hidden bg-kre-bg text-kre-ink">
      {/* ---------- footage layer, slowly panning like a handheld camera ---------- */}
      <div aria-hidden className="absolute inset-0 [animation:pan_22s_ease-in-out_infinite_alternate]">
        {SCENE_VIDEO ? (
          <video
            className="size-full object-cover"
            src={SCENE_VIDEO}
            poster={SCENE_POSTER ?? undefined}
            autoPlay
            muted
            loop
            playsInline
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_60%,#3a160c_0%,#170c08_70%)]">
            {/* out-of-focus street and window lights */}
            {BOKEH.map(([x, y, r, c, o, bl], i) => (
              <span
                key={i}
                className="absolute rounded-full"
                style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, background: c, opacity: o, filter: `blur(${bl}px)` }}
              />
            ))}
            <span className="leak" style={{ left: "26%", top: "18%", width: "44vw", height: "44vw", background: "#7a2a1a", opacity: 0.5 }} />
            <span className="leak" style={{ left: "60%", top: "50%", width: "34vw", height: "34vw", background: "#9a5a22", opacity: 0.35, ["--dur" as string]: "26s" }} />
          </div>
        )}
      </div>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgb(23_12_8/0.9)_0%,transparent_28%,transparent_62%,rgb(23_12_8/0.95)_100%)]" />

      {/* ---------- chips pinned in the scene ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {sceneChips.map((c, i) => (
          <div
            key={c.title}
            className="absolute left-1/2 -translate-x-1/2"
            style={{
              top: `${c.y * 100}%`,
              ["--s" as string]: String(0.7 + c.depth * 0.45),
              animation: `float-across ${26 - c.depth * 10}s linear ${-i * 7}s infinite`,
              filter: c.depth < 0.6 ? "blur(1px)" : undefined,
            }}
          >
            <div className="chip-rim flex items-center gap-3 py-2.5 pl-2.5 pr-6">
              <span className="size-11 rounded-md" style={{ background: `linear-gradient(135deg, ${CHIP_TONES[i % 3]}, #2a1610)` }} />
              <span>
                <span className="block text-sm font-semibold text-[#ffb59a]">{c.title}</span>
                <span className="block text-xs text-kre-ink/60">{c.sub}</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ---------- story text ---------- */}
      <div className="relative z-10 flex h-full flex-col items-center justify-between px-6 pb-10 pt-24 text-center md:pt-28">
        <div>
          <p className="text-sm text-[#ff9b7a]">Your kreative place</p>
          <h1 className="mx-auto mt-2 max-w-[14ch] font-serif text-[clamp(36px,6vw,84px)] italic leading-[0.95] text-[#ffb59a] [font-variation-settings:'SOFT'_100]">
            Golden hour, somewhere in Banjul
          </h1>
        </div>

        <div className="w-full max-w-xl">
          <p className="text-[15px] leading-relaxed text-kre-ink/70">
            Because you came for <b className="font-semibold text-[#ffb59a]">portraits</b>,{" "}
            <b className="font-semibold text-[#ffb59a]">street light</b> and{" "}
            <b className="font-semibold text-[#ffb59a]">slow motion</b>. Cinematic.
          </p>
          <div className="relative mt-6 flex items-center justify-center">
            <a href="#work" className="absolute left-0 flex flex-col items-center gap-1 text-xs text-kre-ink/70 hover:text-kre-ink">
              Next
              <span className="text-base">↓</span>
            </a>
            <a href="#contact" className="rounded-full bg-kre-ink px-6 py-3 text-sm font-semibold text-kre-bg transition hover:bg-kre-gold">
              Book a shoot
            </a>
          </div>
        </div>
      </div>

      {!SCENE_VIDEO && (
        <p className="absolute bottom-3 right-4 z-10 font-mono text-[9px] uppercase tracking-[0.2em] text-kre-ink/35">
          Placeholder footage
        </p>
      )}
    </section>
  );
}
