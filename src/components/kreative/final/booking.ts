/*
 * What is being booked, shared by the cards in "What I'm booked for" and the call sheet: an offer's
 * code, or "" for none yet. `writes` goes up each time a card fills it in, so the sheet can write it out.
 */
type Booking = { code: string; writes: number };

const none: Booking = { code: "", writes: 0 };
let now = none;
const heard = new Set<() => void>();

const set = (next: Booking) => {
  now = next;
  heard.forEach((f) => f());
};
export const booking = {
  get: () => now,
  none: () => none,
  fromCard: (code: string) => set({ code, writes: now.writes + 1 }),
  choose: (code: string) => set({ ...now, code }),
  subscribe: (f: () => void) => {
    heard.add(f);
    return () => void heard.delete(f);
  },
};
