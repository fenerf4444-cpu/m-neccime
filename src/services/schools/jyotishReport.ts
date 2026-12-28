import type { BirthInput, VedicChartResult } from '../../types';
import { calculateAyanamsa, getPlanetLongitude, normalizeDegrees } from '../astronomyEngine';
import { DAY_MS, findCrossing, jdOf } from '../analysis/skyContacts';
import { birthMs, nextCrossing } from './moment';
import { type LifePeriod, type LordId, periodAt } from './periodLords';

/** What the Vedic chart says about this person now: birth star, planetary period, Saturn's walk past the Moon. */

const NAKSHATRA_ARC = 360 / 27;
const LORD_IDS: Record<string, LordId> = {
  Sun: 'sun', Moon: 'moon', Mars: 'mars', Mercury: 'mercury', Jupiter: 'jupiter', Venus: 'venus', Saturn: 'saturn', Rahu: 'rahu', Ketu: 'ketu',
};

type Ayanamsa = BirthInput['ayanamsa'];
const siderealAt = (body: 'moon' | 'saturn', ms: number, model: Ayanamsa) =>
  normalizeDegrees(getPlanetLongitude(body, jdOf(ms)) - calculateAyanamsa(jdOf(ms), model).value);

export interface SaturnWalk {
  start: Date;
  end: Date;
  isNow: boolean;
}

const walkCache = new Map<string, { start: number; end: number }[]>();

/** Stretches in which sidereal Saturn stands in the sign before, on or after the Moon's; short steps back count as one stretch. */
function saturnWalks(moonSign: number, from: number, model: Ayanamsa): { start: number; end: number }[] {
  const step = 10 * DAY_MS;
  const origin = Math.floor(from / (365 * DAY_MS)) * 365 * DAY_MS - 9 * 365 * DAY_MS;
  const key = `${moonSign}|${origin}|${model}`;
  const cached = walkCache.get(key);
  if (cached) return cached;
  const first = (moonSign + 11) * 30;
  const inside = (ms: number) => normalizeDegrees(siderealAt('saturn', ms, model) - first) < 90;
  const edge = (a: number, b: number) => findCrossing((ms) => (inside(ms) ? 1 : -1), a, b);
  const walks: { start: number; end: number }[] = [];
  let before = inside(origin);
  let start = origin;
  for (let t = origin + step; t < origin + 42 * 365 * DAY_MS; t += step) {
    const is = inside(t);
    if (is && !before) start = edge(t - step, t);
    if (!is && before) {
      const end = edge(t - step, t);
      const last = walks.at(-1);
      if (last && start - last.end < 400 * DAY_MS) last.end = end;
      else walks.push({ start, end });
    }
    before = is;
  }
  if (walkCache.size > 30) walkCache.clear();
  walkCache.set(key, walks);
  return walks;
}

export interface JyotishReport {
  /** Two entries when the birth time is unknown and the Moon crossed a border that day. */
  stars: number[];
  moonSigns: number[];
  pada: number | null;
  lagnaSign: number | null;
  /** Missing without a birth time: a day of Moon travel can move the periods by years. */
  dasha: { periods: LifePeriod[]; current: LifePeriod; sub: LifePeriod; next: LifePeriod | null; nextSub: LifePeriod | null; house: number; subHouse: number } | null;
  saturn: SaturnWalk | null;
  /** Today's Moon star counted from the birth star, 1 to 9. */
  tara: { count: number; star: number; end: Date } | null;
}

export function buildJyotish(input: BirthInput, vedic: VedicChartResult, timeUnknown: boolean, now = new Date()): JyotishReport {
  const model = input.ayanamsa;
  const moons = (timeUnknown ? ['00:00', '23:59'] : [input.birthTime]).map((t) => siderealAt('moon', birthMs(input, t), model));
  const stars = [...new Set(moons.map((l) => Math.floor(l / NAKSHATRA_ARC)))];
  const moonSigns = [...new Set(moons.map((l) => Math.floor(l / 30)))];

  let dasha: JyotishReport['dasha'] = null;
  if (!timeUnknown) {
    const convert = (lord: string, start: string, end: string): LifePeriod => ({ lord: LORD_IDS[lord], start: new Date(start), end: new Date(end) });
    const periods = vedic.vimshottariDasa.map((p) => convert(p.lord, p.startDate, p.endDate));
    const current = periodAt(periods, now);
    if (current) {
      const index = periods.indexOf(current);
      const subs = vedic.vimshottariDasa[index].subPeriods.map((s) => convert(s.bhuktiLord, s.startDate, s.endDate));
      const sub = periodAt(subs, now) ?? subs[0];
      const houseOf = (lord: LordId) => vedic.d1Chart.find((p) => p.id === lord)!.house;
      dasha = { periods, current, sub, next: periods[index + 1] ?? null, nextSub: subs[subs.indexOf(sub) + 1] ?? null, house: houseOf(current.lord), subHouse: houseOf(sub.lord) };
    }
  }

  let saturn: SaturnWalk | null = null;
  if (moonSigns.length === 1) {
    const walk = saturnWalks(moonSigns[0], now.getTime(), model).find((w) => w.end > now.getTime());
    if (walk) saturn = { start: new Date(walk.start), end: new Date(walk.end), isNow: walk.start <= now.getTime() };
  }

  let tara: JyotishReport['tara'] = null;
  if (stars.length === 1) {
    const star = Math.floor(siderealAt('moon', now.getTime(), model) / NAKSHATRA_ARC);
    const border = (star + 1) * NAKSHATRA_ARC;
    const end = nextCrossing((ms) => normalizeDegrees(siderealAt('moon', ms, model) - border + 180) - 180, now.getTime(), 0.25, 3)!;
    tara = { count: ((star - stars[0] + 27) % 9) + 1, star, end };
  }

  return {
    stars,
    moonSigns,
    pada: timeUnknown ? null : Math.floor((moons[0] % NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1,
    lagnaSign: timeUnknown ? null : vedic.lagna.siderealSign.index,
    dasha,
    saturn,
    tara,
  };
}
