/*
 * Phone tilt for the landing: tilt left for the engineer side, right for the kreative side.
 *
 * Reads the device orientation sensor and reports tilt in screen terms, relative to however
 * the phone was being held when tilt started (nobody holds a phone perfectly level):
 *   x: degrees left (-) or right (+), the right edge going down is positive
 *   y: degrees the top edge tips toward (+) or away (-) from the viewer
 *
 * Browsers only allow this on HTTPS. iPhones also need a permission prompt, which must come
 * from a tap, so the landing shows a pill for it. Android sends readings straight away.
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

const BASE_SAMPLES = 6;
const MAX_BASE_ROLL = 15; // a phone held more crooked than this is treated as tilted, not level

export function listenTilt(onTilt: (x: number, y: number) => void): () => void {
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  let baseX = 0;
  let baseY = 0;

  const handler = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null) return; // no real sensor behind the event
    // map the device axes onto the screen, which may be rotated to landscape
    const angle = ((screen.orientation?.angle ?? 0) + 360) % 360;
    let x = e.gamma;
    let y = e.beta;
    if (angle === 90) [x, y] = [e.beta, -e.gamma];
    else if (angle === 270) [x, y] = [-e.beta, e.gamma];
    else if (angle === 180) [x, y] = [-e.gamma, -e.beta];

    // the first few readings define "level"
    if (n < BASE_SAMPLES) {
      sumX += x;
      sumY += y;
      n++;
      if (n < BASE_SAMPLES) return;
      baseX = Math.max(-MAX_BASE_ROLL, Math.min(MAX_BASE_ROLL, sumX / n));
      baseY = sumY / n;
    }
    onTilt(x - baseX, y - baseY);
  };

  window.addEventListener("deviceorientation", handler);
  return () => window.removeEventListener("deviceorientation", handler);
}
