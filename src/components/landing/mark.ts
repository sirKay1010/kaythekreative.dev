/** Where the landing's mark floats, and its size, before it leans. On phones it is dead centre, level with the words down each side. The welcome's particles become the K here, so the two match. */
export const K_SCALE = 0.7; // the K (the logo, frame and all) is the hinge, not the hero
export const markAt = (W: number, H: number) => ({ cx: W / 2, cy: H * (W < 768 ? 0.5 : 0.4), R: W < 768 ? Math.min(W * 0.48, H * 0.27) : Math.min(W * 0.3, H * 0.28) });
