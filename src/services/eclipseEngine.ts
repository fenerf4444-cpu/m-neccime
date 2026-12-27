import { NextGlobalSolarEclipse, NextLunarEclipse, SearchGlobalSolarEclipse, SearchLunarEclipse } from 'astronomy-engine';
import type { FortuneDossier } from '../types';
import { calculateJulianDay, getPlanetLongitude, normalizeDegrees } from './astronomyEngine';
import { getNatalPoints } from './personalSignalEngine';

const DAY_MS = 86400000;
const ECLIPSE_ORB = 3;

export interface EclipseContact {
  date: Date;
  kind: 'Güneş' | 'Ay';
  natalTr: string;
  natalHouse?: number;
  orb: number;
}

const toJulianDay = (d: Date) =>
  calculateJulianDay(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours() + d.getUTCMinutes() / 60
  );

/** Eclipses from half a year ago to a year ahead that fall on or opposite a natal point. */
export function findEclipseContacts(dossier: FortuneDossier, now = new Date()): EclipseContact[] {
  const from = new Date(now.getTime() - 183 * DAY_MS);
  const until = now.getTime() + 365 * DAY_MS;
  const eclipses: { date: Date; kind: EclipseContact['kind'] }[] = [];
  for (let e = SearchGlobalSolarEclipse(from); e.peak.date.getTime() <= until; e = NextGlobalSolarEclipse(e.peak)) {
    eclipses.push({ date: e.peak.date, kind: 'Güneş' });
  }
  for (let e = SearchLunarEclipse(from); e.peak.date.getTime() <= until; e = NextLunarEclipse(e.peak)) {
    // A penumbral eclipse is barely visible and is not read.
    if (e.kind !== 'penumbral') eclipses.push({ date: e.peak.date, kind: 'Ay' });
  }
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  return eclipses
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .flatMap(({ date, kind }) => {
      const lon = getPlanetLongitude(kind === 'Güneş' ? 'sun' : 'moon', toJulianDay(date));
      return points.flatMap((point) => {
        // The axis counts: an eclipse involves both the degree and the one opposite it.
        const gap = normalizeDegrees(lon - point.longitude) % 180;
        const orb = Math.min(gap, 180 - gap);
        return orb <= ECLIPSE_ORB
          ? [{ date, kind, natalTr: point.nameTr, natalHouse: point.house, orb }]
          : [];
      });
    });
}
