type V = { x: number; y: number };

// Intersection of lines p + s*a and q + u*b
function meet(p: V, a: V, q: V, b: V): V {
  const det = a.x * b.y - a.y * b.x || 1e-6;
  const s = ((q.x - p.x) * b.y - (q.y - p.y) * b.x) / det;
  return { x: p.x + a.x * s, y: p.y + a.y * s };
}

const atY = (p: V, a: V, y: number): V => ({ x: p.x + (a.x * (y - p.y)) / (a.y || 1e-6), y });
const atX = (p: V, a: V, x: number): V => ({ x, y: p.y + (a.y * (x - p.x)) / (a.x || 1e-6) });
const poly = (pts: V[]) => `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z`;

/**
 * Path for a geometric K whose stem is centred on `cx`.
 * theta: arm angle above horizontal. phi: leg angle below horizontal.
 * Terminals are cut flat at the cap height and baseline, like a real typeface.
 */
export function kPath(cx: number, top: number, h: number, t: number, theta: number, phi: number) {
  const y0 = top;
  const y1 = top + h;
  const th = (Math.max(theta, 2) * Math.PI) / 180;
  const ph = (Math.max(phi, 2) * Math.PI) / 180;

  const stem = poly([
    { x: cx - t / 2, y: y0 },
    { x: cx + t / 2, y: y0 },
    { x: cx + t / 2, y: y1 },
    { x: cx - t / 2, y: y1 },
  ]);

  // Arm: leaves the stem a little below the middle and runs up to the cap height
  const c: V = { x: cx + t / 2, y: y0 + h * 0.62 };
  const a: V = { x: Math.cos(th), y: -Math.sin(th) };
  const n: V = { x: Math.sin(th) * (t / 2), y: Math.cos(th) * (t / 2) };
  const eA: V = { x: c.x - n.x, y: c.y - n.y };
  const eB: V = { x: c.x + n.x, y: c.y + n.y };
  const arm = poly([atX(eA, a, cx), atY(eA, a, y0), atY(eB, a, y0), atX(eB, a, cx)]);

  // Leg: grows out of the arm and runs down to the baseline
  const l0: V = { x: c.x + a.x * h * 0.24, y: c.y + a.y * h * 0.24 };
  const b: V = { x: Math.cos(ph), y: Math.sin(ph) };
  const m: V = { x: -Math.sin(ph) * (t / 2), y: Math.cos(ph) * (t / 2) };
  const fA: V = { x: l0.x - m.x, y: l0.y - m.y };
  const fB: V = { x: l0.x + m.x, y: l0.y + m.y };
  const leg = poly([meet(fA, b, c, a), atY(fA, b, y1), atY(fB, b, y1), meet(fB, b, c, a)]);

  return `${stem}${arm}${leg}`;
}
