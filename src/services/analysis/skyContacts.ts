import type { PlanetId, WesternChartResult } from '../../types';
import { getPlanetLongitude, normalizeDegrees } from '../astronomyEngine';
import {
  ASPECT_POINTS,
  SKY_NAMES,
  type NatalPoint,
  type SkyPlanet,
  type TransitWindow,
} from '../personalSignalEngine';

/**
 * Finds when moving points make exact contacts with a birth chart. The same search serves
 * transits, secondary progressions and solar arc; only the way the point moves differs.
 */

export const DAY_MS = 86400000;
/** One tropical year, the unit that a day stands for in progressions. */
export const YEAR_DAYS = 365.2422;

export const jdOf = (ms: number): number => ms / DAY_MS + 2440587.5;
export const msOf = (jd: number): number => (jd - 2440587.5) * DAY_MS;
export const signedArc = (deg: number): number => normalizeDegrees(deg + 180) - 180;
export const separation = (a: number, b: number): number => Math.abs(signedArc(a - b));

export type Technique = 'transit' | 'progression' | 'solarArc';

export interface Mover {
  id: SkyPlanet;
  longitudeAt: (ms: number) => number;
}

export interface DatedContact extends TransitWindow {
  technique: Technique;
  /** Every moment the aspect is exact. A planet that turns back can pass the degree three times. */
  exact: Date[];
}

/** Halves the interval until the crossing is known to about a minute. */
export function findCrossing(offsetAt: (ms: number) => number, fromMs: number, toMs: number): number {
  let low = fromMs;
  let high = toMs;
  const startsBelow = offsetAt(low) < 0;
  while (high - low > 60000) {
    const middle = (low + high) / 2;
    if (offsetAt(middle) < 0 === startsBelow) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

export interface SearchSpan {
  from: number;
  to: number;
  stepDays: number;
  orb: number;
}

export function findContacts(
  technique: Technique,
  movers: Mover[],
  points: NatalPoint[],
  { from, to, stepDays, orb }: SearchSpan
): DatedContact[] {
  const step = stepDays * DAY_MS;
  const count = Math.ceil((to - from) / step) + 1;
  const found: DatedContact[] = [];

  for (const mover of movers) {
    const series = Array.from({ length: count }, (_, i) => mover.longitudeAt(from + i * step));
    for (const point of points) {
      for (const aspect of ASPECT_POINTS) {
        const target = point.longitude + aspect.offset;
        const offsetAt = (ms: number) => signedArc(mover.longitudeAt(ms) - target);
        let open: { start: number; end: number; peak: number; orb: number; exact: number[] } | null = null;

        const close = () => {
          if (!open) return;
          found.push({
            technique,
            transitId: mover.id,
            transitTr: SKY_NAMES[mover.id],
            natalId: point.id,
            natalTr: point.nameTr,
            natalHouse: point.house,
            aspectTr: aspect.nameTr,
            kind: aspect.kind,
            start: new Date(open.start),
            peak: new Date(open.exact[0] ?? open.peak),
            end: new Date(open.end),
            orb: open.exact.length > 0 ? 0 : open.orb,
            exact: open.exact.map((ms) => new Date(ms)),
          });
          open = null;
        };

        let previous = signedArc(series[0] - target);
        for (let i = 0; i < count; i++) {
          const at = from + i * step;
          const offset = signedArc(series[i] - target);
          const crossed = i > 0 && previous < 0 !== offset < 0 && Math.abs(previous - offset) < 30;
          const inside = Math.abs(offset) <= orb;
          if (inside || crossed) {
            open ??= { start: at, end: at, peak: at, orb: Math.abs(offset), exact: [] };
            if (crossed) open.exact.push(findCrossing(offsetAt, at - step, at));
            if (Math.abs(offset) < open.orb) {
              open.orb = Math.abs(offset);
              open.peak = at;
            }
            open.end = at;
          }
          if (!inside) close();
          previous = offset;
        }
        close();
      }
    }
  }
  return found;
}

/** Positions of the slow planets are the same for everyone, so they are kept between charts. */
const skyCache = new Map<string, number>();

function skyLongitude(id: SkyPlanet, ms: number): number {
  const key = `${id}|${ms}`;
  let longitude = skyCache.get(key);
  if (longitude === undefined) {
    longitude = getPlanetLongitude(id, jdOf(ms));
    if (skyCache.size > 6000) skyCache.clear();
    skyCache.set(key, longitude);
  }
  return longitude;
}

export const transitMovers = (ids: SkyPlanet[]): Mover[] =>
  ids.map((id) => ({ id, longitudeAt: (ms) => skyLongitude(id, ms) }));

/** The day after birth that stands for the given moment: one day for each year lived. */
export const progressedJd = (birthJd: number, ms: number): number =>
  birthJd + (jdOf(ms) - birthJd) / YEAR_DAYS;

export const progressedMovers = (birthJd: number, ids: SkyPlanet[]): Mover[] =>
  ids.map((id) => ({ id, longitudeAt: (ms) => getPlanetLongitude(id, progressedJd(birthJd, ms)) }));

/** How far the progressed Sun has moved since birth; solar arc moves every point by this much. */
export const solarArcAt = (birthJd: number, natalSun: number, ms: number): number =>
  normalizeDegrees(getPlanetLongitude('sun', progressedJd(birthJd, ms)) - natalSun);

export function solarArcMovers(chart: WesternChartResult, ids: PlanetId[]): Mover[] {
  const birthJd = chart.telemetry.julianDay;
  const natalSun = longitudeOf(chart, 'sun');
  return ids.map((id) => {
    const natal = longitudeOf(chart, id);
    return {
      id: id as SkyPlanet,
      longitudeAt: (ms) => normalizeDegrees(natal + solarArcAt(birthJd, natalSun, ms)),
    };
  });
}

export const longitudeOf = (chart: WesternChartResult, id: PlanetId): number =>
  chart.planets.find((p) => p.id === id)!.tropicalLongitude;

/** The moment the Sun comes back to its birth degree in the given calendar year. */
export function findSolarReturn(natalSun: number, birthJd: number, year: number): number {
  const born = new Date(msOf(birthJd));
  const guess = Date.UTC(year, born.getUTCMonth(), born.getUTCDate(), born.getUTCHours());
  const offsetAt = (ms: number) => signedArc(getPlanetLongitude('sun', jdOf(ms)) - natalSun);
  return findCrossing(offsetAt, guess - 3 * DAY_MS, guess + 3 * DAY_MS);
}
