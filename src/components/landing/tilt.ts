/*
 * Phone tilt for the landing: tilt left for the engineer side, right for the kreative side.
 *
 * Tilt is measured against gravity, so "straight" is always the centre: a phone whose sides
 * are level with the ground reads 0, however upright or flat it is held. No calibration, so
 * no chance of a crooked starting point making "straight" read as one side.
 *   x: degrees the screen leans left (-) or right (+), the right edge going down is positive
 *   y: degrees the top edge tips toward (+) or away (-) from the viewer, measured from a
 *      slowly moving average, so it responds to movement and then settles back to 0
 *
 * Browsers only allow the sensor on HTTPS. iPhones (every browser there runs on Safari's
 * engine) also need a permission prompt, which must come from a tap, so the landing shows a
 * pill for it. Android sends readings straight away.
 */

export type TiltMode = "off" | "ask" | "auto";

type PermissionFn = () => Promise<"granted" | "denied">;

function permissionFn(): PermissionFn | undefined {
  if (typeof DeviceOrientationEvent === "undefined") return undefined;
  const fn = (DeviceOrientationEvent as unknown as { requestPermission?: PermissionFn }).requestPermission;
  return typeof fn === "function" ? fn.bind(DeviceOrientationEvent) : undefined;
}

/** Touch devices with a sensor get tilt, unless the visitor asked for reduced motion. */
export function getTiltMode(): TiltMode {
  if (typeof window === "undefined" || typeof DeviceOrientationEvent === "undefined") return "off";
  if (!window.matchMedia("(pointer: coarse)").matches) return "off";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  return permissionFn() ? "ask" : "auto";
}

/** Must be called from a tap. Resolves true if the visitor allowed motion access. */
export async function requestTiltPermission(): Promise<boolean> {
  const fn = permissionFn();
  if (!fn) return true;
  try {
    return (await fn()) === "granted";
  } catch {
    return false;
  }
}

const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;
const PITCH_SETTLE = 0.02; // how fast the forward and back reading drifts back to 0

const asinDeg = (v: number) => Math.asin(Math.max(-1, Math.min(1, v))) * DEG;

export function listenTilt(onTilt: (x: number, y: number) => void): () => void {
  let pitchBase: number | null = null;

  const handler = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return; // no real sensor behind the event
    const b = e.beta * RAD;
    const g = e.gamma * RAD;
    // gravity in the phone's own axes: x to the right edge, y to the top edge, z out of the screen
    const gx = Math.sin(g) * Math.cos(b);
    const gy = -Math.sin(b);

    // gravity along the screen's right and down directions, which turn with landscape
    const angle = ((screen.orientation?.angle ?? 0) + 360) % 360;
    let right = gx;
    let down = -gy;
    if (angle === 90) [right, down] = [-gy, -gx];
    else if (angle === 270) [right, down] = [gy, gx];
    else if (angle === 180) [right, down] = [-gx, gy];

    const x = asinDeg(right); // 0 when the screen's sides are level with the ground
    const pitch = asinDeg(down); // 90 upright, 0 flat on a table
    pitchBase = pitchBase == null ? pitch : pitchBase + (pitch - pitchBase) * PITCH_SETTLE;
    onTilt(x, pitch - pitchBase);
  };

  window.addEventListener("deviceorientation", handler);
  return () => window.removeEventListener("deviceorientation", handler);
}
