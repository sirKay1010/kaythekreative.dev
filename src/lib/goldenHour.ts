/*
 * When the light is good: the evening's golden hour (the sun from 6 degrees up to the horizon)
 * for a place and a day, from NOAA's solar equations. Accurate to about a minute, which is
 * plenty for a call sheet. Times are minutes after midnight UTC; The Gambia keeps GMT all year.
 */
export function goldenHour(day: Date, lat: number, lon: number) {
  const rad = Math.PI / 180;
  const y = day.getUTCFullYear();
  const n = Math.round((Date.UTC(y, day.getUTCMonth(), day.getUTCDate()) - Date.UTC(y, 0, 1)) / 864e5);
  const g = ((2 * Math.PI) / 365) * (n + 0.25); // the year's angle, around midday
  const eqTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const noon = 720 - 4 * lon - eqTime;
  const evening = (elevation: number) => {
    const c = (Math.sin(elevation * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
    return noon + (4 * Math.acos(Math.min(1, Math.max(-1, c)))) / rad;
  };
  return { start: evening(6), sunset: evening(-0.833) };
}

export const clock = (minutes: number) => {
  const m = Math.round(minutes);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
