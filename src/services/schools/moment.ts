import type { BirthInput, LocationCoordinates } from '../../types';
import { calculateJulianDay } from '../astronomyEngine';
import { DAY_MS, findCrossing, msOf } from '../analysis/skyContacts';
import { getBirthUtcOffset, getOffsetForLocalTime, resolveTimeZoneId } from '../timezoneService';

/** Moments and local dates, shared by the calendars that count days and hours. */

export function birthMs(input: BirthInput, birthTime = input.birthTime): number {
  const [y, m, d] = input.birthDate.split('-').map(Number);
  const [hh, mm] = birthTime.split(':').map(Number);
  return msOf(calculateJulianDay(y, m, d, hh - getBirthUtcOffset({ ...input, birthTime }), mm));
}

/** Local calendar date and minute of the day at a place. */
export function localClock(at: Date, location: LocationCoordinates): { y: number; m: number; d: number; minute: number } {
  const timeZone = resolveTimeZoneId(location);
  const shifted = timeZone ? at : new Date(at.getTime() + location.timezone * 3600000);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone ?? 'UTC', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(shifted);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return { y: get('year'), m: get('month'), d: get('day'), minute: get('hour') * 60 + get('minute') };
}

/** The moment a local date begins at a place. */
export function startOfLocalDay({ y, m, d }: { y: number; m: number; d: number }, location: LocationCoordinates): number {
  const zone = resolveTimeZoneId(location);
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const offset = (zone && getOffsetForLocalTime(iso, '00:00', zone)) ?? location.timezone;
  return Date.UTC(y, m - 1, d) - Number(offset) * 3600000;
}

/** The moment the calendar turns next at a place. */
export function nextLocalMidnight(now: Date, location: LocationCoordinates): Date {
  const { y, m, d } = localClock(now, location);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return new Date(startOfLocalDay({ y: next.getUTCFullYear(), m: next.getUTCMonth() + 1, d: next.getUTCDate() }, location));
}

/** Julian Day Number of a calendar date, the running count that every day cycle rests on. */
export const dayNumber = (y: number, m: number, d: number): number => Math.round(calculateJulianDay(y, m, d, 12));

const inZone = (location: LocationCoordinates) => {
  const timeZone = resolveTimeZoneId(location);
  return { timeZone: timeZone ?? 'UTC', shift: timeZone ? 0 : location.timezone * 3600000 };
};

export function clockTr(at: Date, location: LocationCoordinates): string {
  const { timeZone, shift } = inZone(location);
  return new Date(at.getTime() + shift).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone });
}

export function dayTr(at: Date, location: LocationCoordinates, withYear = false): string {
  const { timeZone, shift } = inZone(location);
  return new Date(at.getTime() + shift).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', timeZone, ...(withYear ? { year: 'numeric' } : {}),
  });
}

/** "bugün 14:20" or "28 Aralık 03:10", for the end of something that is running. */
export function untilTr(at: Date, now: Date, location: LocationCoordinates): string {
  const day = dayTr(at, location);
  return `${day === dayTr(now, location) ? 'bugün' : day} ${clockTr(at, location)}`;
}

/** First moment after `from` at which a steadily growing angle passes `target`. */
export function nextCrossing(offsetAt: (ms: number) => number, from: number, stepDays: number, maxDays: number): Date | null {
  const step = stepDays * DAY_MS;
  let previous = offsetAt(from);
  for (let t = from + step; t <= from + maxDays * DAY_MS; t += step) {
    const offset = offsetAt(t);
    if (previous < 0 && offset >= 0 && offset - previous < 180) return new Date(findCrossing(offsetAt, t - step, t));
    previous = offset;
  }
  return null;
}
