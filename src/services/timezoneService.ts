import type { BirthInput, LocationCoordinates } from '../types';

/**
 * Birth charts need the UTC offset that was legally in force at the birthplace on the birth date.
 * Türkiye for example is UTC+3 all year today, but was UTC+2 in winter until 2016. Using today's
 * offset shifts the Ascendant and every house by roughly half a sign.
 */

const COUNTRY_TIME_ZONES: Record<string, string> = {
  türkiye: 'Europe/Istanbul',
  turkey: 'Europe/Istanbul',
  'birleşik krallık': 'Europe/London',
  almanya: 'Europe/Berlin',
  fransa: 'Europe/Paris',
  hollanda: 'Europe/Amsterdam',
  japonya: 'Asia/Tokyo',
};

/** IANA zone of a place. Profiles saved before `timeZoneId` existed fall back to their country. */
export function resolveTimeZoneId(location: LocationCoordinates): string | undefined {
  if (location.timeZoneId) return location.timeZoneId;
  return COUNTRY_TIME_ZONES[(location.country || '').trim().toLocaleLowerCase('tr-TR')];
}

function offsetHoursAtInstant(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    era: 'short',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const wallMs = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second')
  );
  return (wallMs - utcMs) / 3600000;
}

/** UTC offset (hours) in force when the local clock showed the given date and time. */
export function getOffsetForLocalTime(
  birthDate: string,
  birthTime: string,
  timeZone: string
): number | null {
  const [y, m, d] = birthDate.split('-').map(Number);
  const [hh, mm] = birthTime.split(':').map(Number);
  if (![y, m, d].every(Number.isFinite) || y < 1000) return null;
  const wallMs = Date.UTC(
    y,
    m - 1,
    d,
    Number.isFinite(hh) ? hh : 12,
    Number.isFinite(mm) ? mm : 0
  );
  try {
    const guess = offsetHoursAtInstant(wallMs, timeZone);
    // Second pass settles births close to a daylight-saving switch.
    return offsetHoursAtInstant(wallMs - guess * 3600000, timeZone);
  } catch {
    return null;
  }
}

/** Offset to use for every natal calculation. */
export function getBirthUtcOffset(
  input: Pick<BirthInput, 'birthDate' | 'birthTime' | 'location'>
): number {
  const zone = resolveTimeZoneId(input.location);
  if (!zone) return input.location.timezone;
  return (
    getOffsetForLocalTime(input.birthDate || '', input.birthTime || '12:00', zone) ??
    input.location.timezone
  );
}

/** Date and time as a clock at the place showed it, whatever zone this device is in. */
export function formatMomentAt(moment: Date, location: LocationCoordinates): string {
  const format = { dateStyle: 'long', timeStyle: 'short' } as const;
  const timeZone = resolveTimeZoneId(location);
  if (timeZone) return moment.toLocaleString('tr-TR', { ...format, timeZone });
  const shifted = new Date(moment.getTime() + location.timezone * 3600000);
  return shifted.toLocaleString('tr-TR', { ...format, timeZone: 'UTC' });
}

export function formatUtcOffset(offsetHours: number): string {
  const totalMinutes = Math.round(Math.abs(offsetHours) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `UTC${offsetHours < 0 ? '-' : '+'}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}
