import { AstroTime, Body, HourAngle, Observer } from 'astronomy-engine';
import type { BirthInput } from '../../types';
import { calculateSunLongitude, normalizeDegrees } from '../astronomyEngine';
import { DAY_MS, jdOf, signedArc } from '../analysis/skyContacts';
import { birthMs, dayNumber, localClock, nextCrossing } from './moment';

/**
 * Four Pillars (BaZi). Year and month turn at the Sun's exact longitude, the day comes from the
 * unbroken 60-day count, and the hour from the true solar time of the birthplace.
 */

export type Phase = 'Ağaç' | 'Ateş' | 'Toprak' | 'Metal' | 'Su';
export const PHASES: Phase[] = ['Ağaç', 'Ateş', 'Toprak', 'Metal', 'Su'];

export const STEMS: { hanzi: string; pinyin: string; phase: Phase; yang: boolean }[] = [
  ['甲', 'Jia'], ['乙', 'Yi'], ['丙', 'Bing'], ['丁', 'Ding'], ['戊', 'Wu'],
  ['己', 'Ji'], ['庚', 'Geng'], ['辛', 'Xin'], ['壬', 'Ren'], ['癸', 'Gui'],
].map(([hanzi, pinyin], i) => ({ hanzi, pinyin, phase: PHASES[i >> 1], yang: i % 2 === 0 }));

export const BRANCHES: { hanzi: string; animal: string; phase: Phase }[] = [
  { hanzi: '子', animal: 'Fare', phase: 'Su' }, { hanzi: '丑', animal: 'Öküz', phase: 'Toprak' },
  { hanzi: '寅', animal: 'Kaplan', phase: 'Ağaç' }, { hanzi: '卯', animal: 'Tavşan', phase: 'Ağaç' },
  { hanzi: '辰', animal: 'Ejderha', phase: 'Toprak' }, { hanzi: '巳', animal: 'Yılan', phase: 'Ateş' },
  { hanzi: '午', animal: 'At', phase: 'Ateş' }, { hanzi: '未', animal: 'Keçi', phase: 'Toprak' },
  { hanzi: '申', animal: 'Maymun', phase: 'Metal' }, { hanzi: '酉', animal: 'Horoz', phase: 'Metal' },
  { hanzi: '戌', animal: 'Köpek', phase: 'Toprak' }, { hanzi: '亥', animal: 'Domuz', phase: 'Su' },
];

export interface Pillar {
  stem: number;
  branch: number;
}

const mod = (n: number, by: number) => ((n % by) + by) % by;
const pillarOf = (index: number): Pillar => ({ stem: mod(index, 10), branch: mod(index, 12) });
export const hanzi = (p: Pillar) => STEMS[p.stem].hanzi + BRANCHES[p.branch].hanzi;
/** "Ateş At" */
export const pillarTr = (p: Pillar) => `${STEMS[p.stem].phase} ${BRANCHES[p.branch].animal}`;

export const dayPillar = (y: number, m: number, d: number): Pillar => pillarOf(dayNumber(y, m, d) + 49);

/** Year and month pillars of a moment. `civilYear` is the calendar year where it happened. */
export function seasonPillars(ms: number, civilYear: number, civilMonth: number): { year: Pillar; month: Pillar } {
  const sun = calculateSunLongitude(jdOf(ms));
  // Months are counted from Li Chun, the Sun at 315°. January and early February still belong to the old year.
  const monthsIn = Math.floor(normalizeDegrees(sun - 315) / 30);
  const solarYear = civilMonth <= 2 && monthsIn >= 10 ? civilYear - 1 : civilYear;
  const year = pillarOf(solarYear - 4);
  return { year, month: { stem: mod((year.stem % 5) * 2 + 2 + monthsIn, 10), branch: mod(monthsIn + 2, 12) } };
}

/** Local sundial time in minutes since the Unix epoch, kept as a wall clock in UTC fields. */
export function trueSolarMs(ms: number, latitude: number, longitude: number): number {
  const mean = ms + (longitude / 15) * 3600000;
  const sundialHour = mod(HourAngle(Body.Sun, new AstroTime(new Date(ms)), new Observer(latitude, longitude, 0)) + 12, 24);
  const meanHour = mod(mean, DAY_MS) / 3600000;
  return mean + (mod(sundialHour - meanHour + 12, 24) - 12) * 3600000;
}

/** Day and hour pillars of a wall clock. The day turns at midnight; 23:00-24:00 already takes the next day's first hour. */
export function dayAndHour(wallMs: number): { day: Pillar; hour: Pillar } {
  const wall = new Date(wallMs);
  const day = dayPillar(wall.getUTCFullYear(), wall.getUTCMonth() + 1, wall.getUTCDate());
  const slot = Math.floor((wall.getUTCHours() + 1) / 2);
  return { day, hour: { stem: mod((day.stem % 5) * 2 + slot, 10), branch: slot % 12 } };
}

export type Relation = 'same' | 'feedsMe' | 'iFeed' | 'iRule' | 'rulesMe';

/** How a phase stands to the phase of the day master, by the feeding and the ruling circle. */
export function relationOf(other: Phase, self: Phase): Relation {
  const step = mod(PHASES.indexOf(other) - PHASES.indexOf(self), 5);
  return (['same', 'iFeed', 'iRule', 'rulesMe', 'feedsMe'] as const)[step];
}

export type AnimalBond = 'same' | 'clash' | 'pair' | 'trio' | 'none';

/** Six clashes, six harmonies and three harmonies of the twelve branches. */
export function animalBond(a: number, b: number): AnimalBond {
  if (a === b) return 'same';
  if (mod(a - b, 12) === 6) return 'clash';
  if (mod(a + b, 12) === 1) return 'pair';
  return mod(a - b, 4) === 0 ? 'trio' : 'none';
}

export interface BaziReport {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  /** Missing without a birth time. */
  hour: Pillar | null;
  dayMaster: { phase: Phase; yang: boolean; pinyin: string; hanzi: string };
  phaseCounts: Record<Phase, number>;
  missing: Phase[];
  /** Sundial time used for the hour. */
  solarClock: string | null;
  clockWouldDiffer: boolean;
  notes: string[];
  now: { year: Pillar; day: Pillar; nextYear: Pillar; nextYearStarts: Date };
}

export function buildBazi(input: BirthInput, timeUnknown: boolean, now = new Date()): BaziReport {
  const { location } = input;
  const [y, m, d] = input.birthDate.split('-').map(Number);
  const born = birthMs(input, timeUnknown ? '12:00' : input.birthTime);
  const { year, month } = seasonPillars(born, y, m);
  const notes: string[] = [];

  let day = dayPillar(y, m, d);
  let hour: Pillar | null = null;
  let solarClock: string | null = null;
  let clockWouldDiffer = false;
  if (timeUnknown) {
    const [first, last] = ['00:00', '23:59'].map((t) => seasonPillars(birthMs(input, t), y, m));
    if (hanzi(first.year) !== hanzi(last.year)) {
      notes.push(`Doğduğun gün Çin güneş yılı değişti. Doğum saatine göre yılın ${pillarTr(first.year)} ya da ${pillarTr(last.year)} olur.`);
    } else if (hanzi(first.month) !== hanzi(last.month)) {
      notes.push('Doğduğun gün Çin güneş ayı değişti. Ay sütunun doğum saatine göre bir önceki ya da sonraki ay olabilir.');
    }
  } else {
    const solar = trueSolarMs(born, location.latitude, location.longitude);
    ({ day, hour } = dayAndHour(solar));
    solarClock = new Date(solar).toISOString().slice(11, 16);
    const [hh, mm] = input.birthTime.split(':').map(Number);
    const byClock = dayAndHour(Date.UTC(y, m - 1, d, hh, mm));
    clockWouldDiffer = hanzi(byClock.day) !== hanzi(day) || hanzi(byClock.hour) !== hanzi(hour);
    if (new Date(solar).getUTCHours() === 23) {
      notes.push('Güneş saatine göre 23:00 ile 24:00 arasında doğdun. Bazı ustalar günü 23:00’te değiştirir; onlara göre gün sütunun bir sonraki gün olur.');
    }
  }
  // The folk animal follows the lunar new year, which moves between 21 January and 21 February.
  if ((m === 1 && d >= 21) || (m === 2 && d <= 21)) {
    notes.push('Ocak sonu ve şubat doğumlularda hayvan, kullanılan yılbaşına göre değişebilir. Burada güneş yılı, yani şubat başındaki Li Chun esas alındı; halk takvimi Ay yılbaşını kullanır.');
  }

  const pillars = [year, month, day, ...(hour ? [hour] : [])];
  const phaseCounts = Object.fromEntries(PHASES.map((p) => [p, 0])) as Record<Phase, number>;
  for (const p of pillars) {
    phaseCounts[STEMS[p.stem].phase]++;
    phaseCounts[BRANCHES[p.branch].phase]++;
  }

  const today = localClock(now, location);
  const nextYearStarts = nextCrossing((ms) => signedArc(calculateSunLongitude(jdOf(ms)) - 315), now.getTime(), 5, 370)!;
  const current = seasonPillars(now.getTime(), today.y, today.m).year;
  return {
    year, month, day, hour,
    dayMaster: STEMS[day.stem],
    phaseCounts,
    missing: PHASES.filter((p) => phaseCounts[p] === 0),
    solarClock,
    clockWouldDiffer,
    notes,
    now: {
      year: current,
      day: dayPillar(today.y, today.m, today.d),
      nextYear: { stem: (current.stem + 1) % 10, branch: (current.branch + 1) % 12 },
      nextYearStarts,
    },
  };
}
