import type { BirthInput } from '../../types';
import { DAY_MS } from '../analysis/skyContacts';
import { dayNumber, localClock, startOfLocalDay } from './moment';

/** Maya day counts by the GMT correlation: 13.0.0.0.0 4 Ajaw 8 Kumk'u is Julian Day 584283. */
export const GMT_CORRELATION = 584283;

const HAAB_MONTHS = [
  'Pop', 'Wo', 'Sip', 'Sotz’', 'Sek', 'Xul', 'Yaxk’in', 'Mol', 'Ch’en', 'Yax', 'Sak', 'Keh', 'Mak',
  'K’ank’in', 'Muwan', 'Pax', 'K’ayab', 'Kumk’u', 'Wayeb',
];

const mod = (n: number, by: number) => ((n % by) + by) % by;

export interface MayaDate {
  /** 1 to 13. */
  number: number;
  /** 0 for Imix to 19 for Ajaw. */
  sign: number;
  /** 1 to 260. */
  position: number;
  haab: string;
  longCount: string;
  /** Sign that opened the running count of thirteen days. */
  trecena: number;
}

export function mayaDateOf(jdn: number): MayaDate {
  const days = jdn - GMT_CORRELATION;
  const number = mod(days + 3, 13) + 1;
  const sign = mod(days + 19, 20);
  const haabDay = mod(days + 348, 365);
  const parts: number[] = [];
  let rest = days;
  for (const unit of [144000, 7200, 360, 20, 1]) {
    parts.push(Math.floor(rest / unit));
    rest = mod(rest, unit);
  }
  return {
    number,
    sign,
    position: mod(days + 159, 260) + 1,
    haab: `${haabDay % 20} ${HAAB_MONTHS[Math.floor(haabDay / 20)]}`,
    longCount: parts.join('.'),
    trecena: mod(sign - (number - 1), 20),
  };
}

export interface MayaReport {
  birth: MayaDate;
  today: MayaDate;
  /** Next day that carries the birth number and sign together. */
  nextReturn: Date;
  daysToReturn: number;
}

export function buildMaya(input: BirthInput, now = new Date()): MayaReport {
  const [y, m, d] = input.birthDate.split('-').map(Number);
  const clock = localClock(now, input.location);
  const birthDay = dayNumber(y, m, d);
  const todayDay = dayNumber(clock.y, clock.m, clock.d);
  const daysToReturn = mod(birthDay - todayDay, 260);
  return {
    birth: mayaDateOf(birthDay),
    today: mayaDateOf(todayDay),
    // Noon, so that a clock change cannot move the date.
    nextReturn: new Date(startOfLocalDay(clock, input.location) + (daysToReturn + 0.5) * DAY_MS),
    daysToReturn,
  };
}
