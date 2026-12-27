import { Body, Observer, SearchRiseSet } from 'astronomy-engine';
import type { BirthInput, LocationCoordinates, WesternChartResult } from '../../types';
import { getPlanetLongitude, normalizeDegrees } from '../astronomyEngine';
import { DAY_MS, YEAR_DAYS, jdOf, msOf, signedArc } from '../analysis/skyContacts';
import { birthMs, localClock, nextCrossing, startOfLocalDay } from './moment';
import { type LifePeriod, type LordId, periodAt } from './periodLords';

/** The craft of the Ottoman court astrologer: firdaria, the 28 stations of the Moon, and planetary hours. */

type Classical = Exclude<LordId, 'rahu' | 'ketu'>;

/** From the slowest planet to the quickest, the order of the hours and of the sub-periods. */
export const CHALDEAN: Classical[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
/** Lord of each weekday, Sunday first. */
export const DAY_LORDS: Classical[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

const FIRDARIA_YEARS: Record<LordId, number> = {
  sun: 10, venus: 8, mercury: 13, moon: 9, saturn: 11, jupiter: 12, mars: 7, rahu: 3, ketu: 2,
};
const DAY_ORDER: LordId[] = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars', 'rahu', 'ketu'];
// Abu Ma'shar and al-Biruni keep the nodes at the end for night births too; Bonatti's reading does not.
const NIGHT_ORDER: LordId[] = ['moon', 'saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'rahu', 'ketu'];

/** The Sun stands above the horizon in the half circle that has already risen. */
export function isDayBirth(chart: WesternChartResult): boolean {
  const sun = chart.planets.find((p) => p.id === 'sun')!.tropicalLongitude;
  return normalizeDegrees(sun - chart.ascendant.tropicalLongitude) >= 180;
}

export function firdaria(bornMs: number, isDay: boolean): LifePeriod[] {
  const periods: LifePeriod[] = [];
  let start = bornMs;
  // Two rounds of 75 years cover every life.
  for (const lord of [...(isDay ? DAY_ORDER : NIGHT_ORDER), ...(isDay ? DAY_ORDER : NIGHT_ORDER)]) {
    const end = start + FIRDARIA_YEARS[lord] * YEAR_DAYS * DAY_MS;
    periods.push({ lord, start: new Date(start), end: new Date(end) });
    start = end;
  }
  return periods;
}

/** Seven equal parts, the first for the ruler itself. The nodes are not divided. */
export function subPeriods({ lord, start, end }: LifePeriod): LifePeriod[] {
  const first = CHALDEAN.indexOf(lord as Classical);
  if (first < 0) return [];
  const part = (end.getTime() - start.getTime()) / 7;
  return CHALDEAN.map((_, i) => ({
    lord: CHALDEAN[(first + i) % 7],
    start: new Date(start.getTime() + i * part),
    end: new Date(start.getTime() + (i + 1) * part),
  }));
}

export const MANSION_ARC = 360 / 28;
export const mansionOf = (moonLongitude: number): number => Math.floor(normalizeDegrees(moonLongitude) / MANSION_ARC);

const moonAt = (ms: number) => getPlanetLongitude('moon', jdOf(ms));

/** Next moment the Moon crosses into the given station. */
const moonEnters = (mansion: number, from: number): Date =>
  nextCrossing((ms) => signedArc(moonAt(ms) - mansion * MANSION_ARC), from, 0.25, 30)!;

export interface PlanetaryHour {
  lord: Classical;
  start: Date;
  end: Date;
  isDay: boolean;
}

/** Twelve parts of daylight and twelve of the night, from the sunrise that opened the day. Null where the Sun does not rise or set. */
export function planetaryHours(now: Date, location: LocationCoordinates): PlanetaryHour[] | null {
  const observer = new Observer(location.latitude, location.longitude, 0);
  const search = (direction: 1 | -1, from: number) => SearchRiseSet(Body.Sun, observer, direction, new Date(from), 1.2)?.date;
  const midnight = startOfLocalDay(localClock(now, location), location);
  let sunrise = search(1, midnight);
  // Before sunrise the hours still belong to the day before.
  if (sunrise && now < sunrise) sunrise = search(1, midnight - DAY_MS);
  const sunset = sunrise && search(-1, sunrise.getTime());
  const nextSunrise = sunset && search(1, sunset.getTime());
  if (!sunrise || !sunset || !nextSunrise) return null;

  const { y, m, d } = localClock(sunrise, location);
  const first = CHALDEAN.indexOf(DAY_LORDS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]);
  return Array.from({ length: 24 }, (_, i) => {
    const isDay = i < 12;
    const [from, to] = isDay ? [sunrise, sunset] : [sunset, nextSunrise];
    const part = (to.getTime() - from.getTime()) / 12;
    const start = from.getTime() + (i % 12) * part;
    return { lord: CHALDEAN[(first + i) % 7], start: new Date(start), end: new Date(start + part), isDay };
  });
}

export interface NucumReport {
  /** Missing without a birth time: day and night births follow different orders. */
  firdaria: { isDay: boolean; periods: LifePeriod[]; current: LifePeriod; sub?: LifePeriod; next: LifePeriod; nearHorizon: boolean } | null;
  /** Two entries when the birth time is unknown and the Moon changed station that day. */
  birthMansions: number[];
  nextOwnMansion: { start: Date; end: Date } | null;
  todayMansion: { index: number; end: Date };
  hours: PlanetaryHour[] | null;
  /** The 24 that follow, for when daylight is over. */
  hoursAfter: PlanetaryHour[] | null;
  hourNow: PlanetaryHour | null;
}

export function buildNucum(input: BirthInput, chart: WesternChartResult, timeUnknown: boolean, now = new Date()): NucumReport {
  const at = now.getTime();
  const birthMansions = [...new Set(
    (timeUnknown ? ['00:00', '23:59'] : [input.birthTime]).map((t) => mansionOf(moonAt(birthMs(input, t))))
  )];
  const todayIndex = mansionOf(moonAt(at));
  const own = birthMansions.length === 1 ? moonEnters(birthMansions[0], at) : null;
  const hours = planetaryHours(now, input.location);

  let fir: NucumReport['firdaria'] = null;
  if (!timeUnknown) {
    const isDay = isDayBirth(chart);
    const periods = firdaria(msOf(chart.telemetry.julianDay), isDay);
    const current = periodAt(periods, now) ?? periods[0];
    const sun = chart.planets.find((p) => p.id === 'sun')!.tropicalLongitude;
    const toHorizon = Math.abs(signedArc(sun - chart.ascendant.tropicalLongitude));
    fir = {
      isDay,
      periods,
      current,
      sub: periodAt(subPeriods(current), now),
      next: periods[Math.min(periods.indexOf(current) + 1, periods.length - 1)],
      nearHorizon: Math.min(toHorizon, 180 - toHorizon) < 5,
    };
  }
  return {
    firdaria: fir,
    birthMansions,
    nextOwnMansion: own && { start: own, end: moonEnters((birthMansions[0] + 1) % 28, own.getTime()) },
    todayMansion: { index: todayIndex, end: moonEnters((todayIndex + 1) % 28, at) },
    hours,
    hoursAfter: hours && planetaryHours(new Date(hours[23].end.getTime() + 60000), input.location),
    hourNow: hours?.find((h) => h.start <= now && now < h.end) ?? null,
  };
}
