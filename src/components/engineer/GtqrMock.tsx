// A deliberately blurred, invented stand-in for GTQR. No real data or screens, and no figures at all, made up
// ones included (Kay, 30 December 2026): where a number would be there is a bar.
const BARS = [38, 52, 44, 61, 58, 72, 66, 81, 77, 90, 86, 97];

export default function GtqrMock({ className = "border border-eng-line" }: { className?: string }) {
  return (
    <div className={`relative aspect-[16/10] overflow-hidden bg-[#0f1317] ${className}`}>
      <div className="absolute inset-0 flex blur-[2.5px] transition duration-700 ease-out group-hover:scale-[1.05]" aria-hidden>
        <div className="w-[18%] border-r border-eng-line bg-[#0c0f12] p-3">
          <div className="mb-4 h-3 w-3/4 rounded-sm bg-[#e8742a]" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`mb-2.5 h-2 rounded-sm ${i === 1 ? "w-4/5 bg-eng-ink/60" : "w-3/5 bg-eng-ink/20"}`} />
          ))}
        </div>
        <div className="flex-1 p-4">
          <div className="mb-4 flex gap-3">
            {["w-3/5", "w-1/2", "w-2/5"].map((w) => (
              <div key={w} className="flex-1 border border-eng-line bg-eng-ink/[0.03] p-2.5">
                <div className="mb-1.5 h-1.5 w-1/2 rounded-sm bg-eng-ink/25" />
                <div className={`my-1.5 h-4 rounded-sm bg-eng-ink/60 ${w}`} />
              </div>
            ))}
          </div>
          <div className="mb-4 flex h-[34%] items-end gap-1.5 border-b border-eng-line pb-1">
            {BARS.map((h, i) => (
              <div key={i} className="flex-1 bg-[#e8742a]/70" style={{ height: `${h}%` }} />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="mb-2 flex gap-3">
              <div className="h-2 w-1/4 rounded-sm bg-eng-ink/25" />
              <div className="h-2 w-1/5 rounded-sm bg-eng-ink/15" />
              <div className="ml-auto h-2 w-12 rounded-sm bg-[#4ade80]/50" />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <p className="-rotate-6 border border-eng-accent/70 bg-eng-bg/70 px-3 py-1.5 type-label text-eng-accent">
          Confidential · visuals mocked
        </p>
      </div>
    </div>
  );
}
