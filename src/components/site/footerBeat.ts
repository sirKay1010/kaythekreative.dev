/*
 * The footer's one clock, so everything there that moves by itself switches together: the frame-lands
 * loop, the main line's pair of words and the socials' turntable.
 *
 * The kit's loop is 9.8 seconds and moves four times: to the first K, to the K of kreative, to the
 * whole name, and back to the logo. Those four moments are the beats. The main line has four pairs, so
 * each stop has its pair; the socials turn one place on every beat.
 */

export const LOOP_MS = 9800;
// when the frame starts each move: 20.408%, 44.898%, 68.367% and 91.837% of the kit's keyframes
const MOVES = [2000, 4400, 6700, 9000];

/** The stop the loop is at, or heading to: 0 the logo, 1 the first K, 2 the K of kreative, 3 the whole name. */
export const stopAt = (ms: number) => {
  const t = ((ms % LOOP_MS) + LOOP_MS) % LOOP_MS;
  let stop = 0;
  MOVES.forEach((m, i) => {
    if (t >= m) stop = (i + 1) % MOVES.length;
  });
  return stop;
};

/** move: the loop has just started moving to this stop. Not a move: the clock was set back to the logo. */
type Listener = (stop: number, move: boolean) => void;

let t0 = 0;
let timer = 0;
let begun = false;
const listeners = new Set<Listener>();

export const elapsed = () => (t0 ? performance.now() - t0 : 0);

function schedule() {
  window.clearTimeout(timer);
  const t = elapsed() % LOOP_MS;
  const next = MOVES.find((m) => m > t) ?? LOOP_MS + MOVES[0];
  timer = window.setTimeout(() => {
    const stop = stopAt(elapsed() + 1);
    listeners.forEach((cb) => cb(stop, true));
    schedule();
  }, next - t);
}

/** Listen for the beats. The clock runs while anyone listens. */
export function onBeat(cb: Listener) {
  if (!t0) t0 = performance.now();
  listeners.add(cb);
  if (listeners.size === 1) schedule();
  return () => {
    listeners.delete(cb);
    if (!listeners.size) {
      window.clearTimeout(timer);
      timer = 0;
    }
  };
}

/** The footer has come into view for the first time on this page: start everything from the logo together. */
export function beginBeat() {
  if (begun) return;
  begun = true;
  t0 = performance.now();
  listeners.forEach((cb) => cb(0, false));
  if (listeners.size) schedule();
}

/** A new page: the next footer starts from the logo again. */
export function resetBeat() {
  begun = false;
}
