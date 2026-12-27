import { calculateJulianDay, getPlanetLongitude, normalizeDegrees } from './astronomyEngine';

/** Where the Moon is in its month: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
export function moonPhaseAt(date: Date): number {
  const jd = calculateJulianDay(
    date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(),
    date.getUTCHours(), date.getUTCMinutes()
  );
  return normalizeDegrees(getPlanetLongitude('moon', jd) - getPlanetLongitude('sun', jd)) / 360;
}

/** Lit share of the disc, 0 to 1. */
export const moonLight = (phase: number) => (1 - Math.cos(phase * Math.PI * 2)) / 2;

/** The lit part of a disc as an SVG path. North up, so a growing moon is lit on the right. */
export function litPath(phase: number, c: number, r: number): string {
  const waxing = phase <= 0.5;
  const cos = Math.cos(phase * Math.PI * 2);
  const bulge = Math.abs(cos) * r;
  // A crescent's inner edge bends the same way as its limb, a gibbous one's the other way.
  const crescent = cos > 0;
  const outer = waxing ? 1 : 0;
  const inner = crescent === waxing ? 0 : 1;
  return `M${c} ${c - r}A${r} ${r} 0 0 ${outer} ${c} ${c + r}A${bulge.toFixed(2)} ${r} 0 0 ${inner} ${c} ${c - r}Z`;
}
