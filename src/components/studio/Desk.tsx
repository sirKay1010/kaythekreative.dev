"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { leftToMark, type Done } from "@/app/studio/actions";
import type { Box } from "@/lib/studio/types";
import { makeAgain, sendPhoto, sendVideo } from "./upload";

/*
 * What every studio page stands on: one place that runs a change and says so if it failed, and
 * the uploads, which live here so they carry on while Kay moves from shoot to shoot.
 */

type Job = { id: number; name: string; part: number; sending: boolean; note?: string; error?: string };
type Tell = (part: number, note?: string) => void;
type Desk = {
  run: (change: () => Promise<Done<unknown>>, then?: () => void) => void;
  busy: boolean;
  say: (message: ReactNode, good?: boolean) => void; // good: something went right
  add: (shoot: string, files: File[], set: string) => void;
  cover: (shoot: string, video: string, file: File) => void;
  blur: (shoot: string, photo: string, blurs: Box[]) => void;
  mark: () => void; // puts the watermark, as it is now, on everything that hasn't got it
  marking: boolean;
};

const Context = createContext<Desk | null>(null);
export const useDesk = () => use(Context)!;

const AT_ONCE = 3;

export default function Desk({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [busy, startChange] = useTransition();
  const [message, setMessage] = useState<{ words: ReactNode; good: boolean } | null>(null);
  const say = useCallback<Desk["say"]>((words, good = false) => setMessage({ words, good }), []);
  const [jobs, setJobs] = useState<Job[]>([]);
  const line = useRef({ next: 1, going: 0, waiting: [] as (() => Promise<void>)[] });

  const run = useCallback<Desk["run"]>((change, then) => {
    startChange(async () => {
      try {
        const done = await change();
        if (!done.ok) return say(done.error);
        setMessage(null);
        then?.();
      } catch (e) {
        unstable_rethrow(e); // a change that ends by going to another page
        say("That didn't save. Check the connection and try again.");
      }
    });
  }, [say]);

  const pump = useCallback(() => {
    const l = line.current;
    const next = async (): Promise<void> => {
      const job = l.waiting.shift();
      if (!job) return void l.going--;
      await job();
      router.refresh();
      return next();
    };
    while (l.going < AT_ONCE && l.waiting.length) {
      l.going++;
      void next();
    }
  }, [router]);

  const queue = useCallback(
    (name: string, go: (tell: Tell) => Promise<void>, sending = true) => {
      const id = line.current.next++;
      const set = (patch: Partial<Job>) => setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...patch } : j)));
      setJobs((js) => [...js, { id, name, part: 0, sending }]);
      line.current.waiting.push(() =>
        go((part, note) => set({ part, note })).then(
          () => setJobs((js) => js.filter((j) => j.id !== id)),
          (e) => set({ error: e instanceof Error ? e.message : "It didn't go through." }),
        ),
      );
      pump();
    },
    [pump],
  );

  const add = useCallback<Desk["add"]>(
    (shoot, files, set) => {
      // in the order of their names, and they keep it whichever arrives first
      const turn = Date.now() * 1000;
      const inOrder = [...files].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
      inOrder.forEach((f, i) => {
        if (f.type.startsWith("video/")) queue(f.name, (tell) => sendVideo(shoot, f, set, tell));
        else queue(f.name, (tell) => sendPhoto(shoot, f, tell, { turn: turn + i }));
      });
    },
    [queue],
  );
  const cover = useCallback<Desk["cover"]>((shoot, video, f) => queue(f.name, (tell) => sendPhoto(shoot, f, tell, { video })), [queue]);

  const blur = useCallback<Desk["blur"]>((shoot, id, blurs) => queue("The blur", () => makeAgain({ shoot, id, blurs }), false), [queue]);

  const [marking, setMarking] = useState(false);
  const busyMarking = useRef(false);
  const mark = useCallback(() => {
    if (busyMarking.current) return;
    busyMarking.current = true;
    setMarking(true);
    queue(
      "The watermark",
      async (tell) => {
        try {
          const left = await leftToMark();
          if (!left.ok) throw new Error(left.error);
          const all = left.data;
          const line = [...all];
          let done = 0;
          let missed = 0;
          const next = async () => {
            for (let x = line.shift(); x; x = line.shift()) {
              tell(done / all.length, `${done} of ${all.length}`);
              await makeAgain(x).catch(() => missed++);
              done++;
            }
          };
          await Promise.all(Array.from({ length: AT_ONCE }, next));
          if (missed) throw new Error(`${missed} of ${all.length} didn't take it. Press Carry on to try those again.`);
        } finally {
          busyMarking.current = false;
          setMarking(false);
        }
      },
      false,
    );
  }, [queue]);

  // housekeeping, when the studio opens. Not an action, as those wait for one another and would hold Kay's up
  useEffect(() => {
    let stay = true;
    const tidy = async () => {
      for (let more = true; more && stay; ) {
        const r = await fetch("/studio/tidy", { method: "POST" });
        more = r.ok && ((await r.json()) as { more: boolean }).more;
      }
    };
    tidy().catch(() => {});
    return () => void (stay = false);
  }, []);

  // closing the page would stop what is still going
  const going = jobs.some((j) => !j.error);
  useEffect(() => {
    if (!going) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [going]);

  const value = useMemo(() => ({ run, busy, say, add, cover, blur, mark, marking }), [run, busy, say, add, cover, blur, mark, marking]);
  const left = jobs.filter((j) => !j.error);
  return (
    <Context value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4" aria-live="polite">
        {message && (
          <p role={message.good ? "status" : "alert"} className={`pointer-events-auto flex max-w-lg items-center gap-4 rounded-xl border ${message.good ? "border-kre-gold/50" : "border-rec-ink/50"} bg-kre-raise py-2.5 pl-4 pr-2 text-sm text-kre-ink shadow-lg`}>
            <span>{message.words}</span>
            <button type="button" onClick={() => setMessage(null)} className="px-2 py-1 text-kre-dim hover:text-kre-ink">
              Close
            </button>
          </p>
        )}
        {jobs.length > 0 && (
          <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-kre-ink/15 bg-kre-raise p-4 text-sm text-kre-ink shadow-lg">
            {left.length > 0 && (
              <p className="mb-2 font-semibold">
                {left.some((j) => j.sending) ? `Sending ${left.length} ${left.length === 1 ? "file" : "files"}.` : "Working on it."} Keep this page open.
              </p>
            )}
            <ul className="grid max-h-40 gap-2 overflow-y-auto">
              {jobs.map((j) => (
                <li key={j.id}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate">{j.name}</span>
                    {j.error ? (
                      <button type="button" onClick={() => setJobs((js) => js.filter((x) => x.id !== j.id))} className="shrink-0 text-kre-dim hover:text-kre-ink">
                        Clear
                      </button>
                    ) : (
                      <span className="shrink-0 font-mono text-xs text-kre-dim">{j.note ?? (!j.sending || j.part >= 0.9 ? "Finishing" : j.part ? `${Math.round(j.part * 100)}%` : "Waiting")}</span>
                    )}
                  </span>
                  {j.error ? (
                    <span className="text-rec-ink">{j.error}</span>
                  ) : (
                    <span className="mt-1 block h-[3px] overflow-hidden rounded-full bg-kre-ink/15">
                      <span className="block h-full origin-left rounded-full bg-kre-gold transition-transform" style={{ transform: `scaleX(${j.part})` }} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Context>
  );
}
