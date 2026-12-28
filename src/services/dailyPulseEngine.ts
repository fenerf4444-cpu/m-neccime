import type { BirthInput, DrawnCardState, FortuneDossier, PlanetId } from '../types';
import { personalLine, type LifeProfile } from './lifeProfileService';
import { analyzeTarotResonance } from './deepSynthesisEngine';
import type { DailyCard } from './dailyCardService';
import {
  HOUSE_AREA,
  describeWindowAdvice,
  describeWindowBasis,
  describeWindowClause,
  describeWindowHeadline,
  describeWindowPrediction,
  findTransitWindows,
  formatDayTr,
  getNatalPoints,
  windowWeight,
  type TransitWindow,
} from './personalSignalEngine';

/**
 * What the sky does to one chart today and on each of the next seven days. The Moon gives the
 * hours, the quick planets give the day; slow ones belong to the yearly reading.
 */

export type DayTone = 'open' | 'mixed' | 'tense' | 'quiet';

export interface PulseLine {
  text: string;
  /** "14:10–18:20" for the Moon, a day otherwise. */
  when: string;
  basis: string;
}

export interface DayPulse {
  date: Date;
  tone: DayTone;
  /** Support minus strain; above zero the day helps. */
  balance: number;
  headline: string;
  open?: PulseLine;
  careful?: PulseLine;
  basis: string[];
}

/** One thing to expect, with the hours or the day it was calculated for. */
export interface Expectation {
  id: string;
  /** Part of life, in a word or two. */
  area: string;
  when: string;
  /** Milliseconds, so it survives being stored. */
  start: number;
  end: number;
  helps: boolean;
  text: string;
  basis: string;
}

export interface DailyPulse {
  /** What to expect in the rest of today, in the order it comes. */
  todayEvents: Expectation[];
  /** What to expect on the six days after it. */
  weekEvents: Expectation[];
  today: DayPulse;
  /** Today and the six days after it. */
  week: DayPulse[];
  best?: DayPulse;
  hardest?: DayPulse;
  numbers: string;
}

const DAY_MS = 86400000;
const HEAVY = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];

/** 1 helps, -1 strains, 0 only brings the subject up (the Sun, Moon or Mercury passing over a point). */
function directionOf(w: TransitWindow): 1 | 0 | -1 {
  if (w.kind === 'hard') return -1;
  if (w.kind === 'soft') return 1;
  if (HEAVY.includes(w.transitId) || w.natalId === 'saturn') return -1;
  return w.transitId === 'venus' || w.transitId === 'jupiter' ? 1 : 0;
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const hour = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

function startOfDay(d: Date): Date {
  const start = new Date(d);
  start.setHours(0, 0, 0, 0);
  return start;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

/** How strongly a window is felt on one day: full on its peak, fading over two days. */
function strengthOn(w: TransitWindow, dayStart: Date, dayEnd: Date): number {
  if (w.end < dayStart || w.start > dayEnd) return 0;
  const noon = (dayStart.getTime() + dayEnd.getTime()) / 2;
  // A Moon contact that is over before the person wakes up hardly shapes the day.
  const isAsleep = w.transitId === 'moon' && w.end.getTime() < dayStart.getTime() + 8 * 3600000;
  const away = Math.max(0, Math.abs(w.peak.getTime() - noon) / DAY_MS - 0.5);
  return ((isAsleep ? 0.2 : 1) * windowWeight(w)) / (1 + away);
}

function describeWhen(w: TransitWindow, dayStart: Date, dayEnd: Date): string {
  if (w.transitId !== 'moon') return w.end > dayEnd ? `${formatDayTr(w.end)} gününe kadar` : 'gün boyu';
  const from = w.start < dayStart ? '00:00' : hour(w.start);
  const to = w.end > dayEnd ? '24:00' : hour(w.end);
  return `${from}–${to}`;
}

function toLine(w: TransitWindow, dayStart: Date, dayEnd: Date): PulseLine {
  return {
    text: `${capitalize(describeWindowClause(w, 'now'))}. ${describeWindowAdvice(w)}`,
    when: describeWhen(w, dayStart, dayEnd),
    basis: describeWindowBasis(w),
  };
}

const AREA: Record<TransitWindow['natalId'], string> = {
  sun: 'Kararların',
  moon: 'Yakınların',
  mercury: 'Haberler',
  venus: 'Aşk ve para',
  mars: 'Tempon',
  jupiter: 'Fırsatlar',
  saturn: 'Sorumluluklar',
  asc: 'İnsanlar',
  mc: 'İş',
};

/** Same reading of a meeting of planets as describeWindowPrediction, so label and text agree. */
const helps = (w: TransitWindow) =>
  w.kind === 'soft' || (w.kind === 'conj' && !HEAVY.includes(w.transitId));

function toExpectation(
  id: string,
  w: TransitWindow,
  date: Date,
  life?: LifeProfile,
  label?: string
): Expectation {
  const personal = personalLine(life, w.natalId, helps(w) ? 'soft' : 'hard');
  const dayStart = startOfDay(date);
  const dayEnd = new Date(addDays(dayStart, 1).getTime() - 1);
  const isMoon = w.transitId === 'moon';
  const hours = isMoon ? describeWhen(w, dayStart, dayEnd) : '';
  return {
    id,
    area: personal?.area ?? AREA[w.natalId],
    when: label ? [label, hours].filter(Boolean).join(' ') : hours || 'Gün boyu',
    start: isMoon ? Math.max(w.start.getTime(), dayStart.getTime()) : dayStart.getTime(),
    end: isMoon ? Math.min(w.end.getTime(), dayEnd.getTime()) : dayEnd.getTime(),
    helps: helps(w),
    text: `${capitalize(personal?.text ?? describeWindowPrediction(w))}.`,
    basis: describeWindowBasis(w),
  };
}

/** The strongest contacts of one day, each about a different part of life. */
function rankDay(windows: TransitWindow[], date: Date): { w: TransitWindow; strength: number }[] {
  const dayStart = startOfDay(date);
  const dayEnd = new Date(addDays(dayStart, 1).getTime() - 1);
  const seen = new Set<string>();
  return windows
    .map((w) => ({ w, strength: strengthOn(w, dayStart, dayEnd) }))
    .filter((x) => x.strength > 0)
    .sort((a, b) => b.strength - a.strength)
    .filter((x) => !seen.has(x.w.natalId) && seen.add(x.w.natalId));
}

function pickTodayEvents(windows: TransitWindow[], now: Date, life?: LifeProfile): Expectation[] {
  const ranked = rankDay(windows, now).map((x) => x.w);
  const timed = ranked.filter((w) => w.transitId === 'moon' && w.end.getHours() !== 0);
  const allDay = ranked.filter((w) => w.transitId !== 'moon');
  // Two with an hour, so there is something to look out for at a set time.
  const chosen = [...timed.slice(0, 2), ...allDay].slice(0, 3);
  for (const w of ranked) if (chosen.length < 3 && !chosen.includes(w)) chosen.push(w);
  return chosen
    .map((w) => toExpectation('', w, now, life))
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((e, i) => ({ ...e, id: `b${i + 1}` }));
}

function pickWeekEvents(
  windows: TransitWindow[],
  now: Date,
  taken: string[],
  life?: LifeProfile
): Expectation[] {
  const days = Array.from({ length: 6 }, (_, i) => addDays(now, i + 1));
  const seenDays = new Set<string>();
  const seenAreas = new Set<string>();
  const seenWindows = new Set<string>(taken);
  const all = days
    .flatMap((date) => rankDay(windows, date).map((x) => ({ ...x, date })))
    .sort((a, b) => b.strength - a.strength);
  const chosen: typeof all = [];
  const take = (wanted: (x: (typeof all)[number]) => boolean) => {
    const hit = all.find(
      (x) =>
        wanted(x) &&
        !seenDays.has(x.date.toDateString()) &&
        !seenAreas.has(x.w.natalId) &&
        !seenWindows.has(describeWindowBasis(x.w))
    );
    if (!hit) return;
    seenDays.add(hit.date.toDateString());
    seenAreas.add(hit.w.natalId);
    seenWindows.add(describeWindowBasis(hit.w));
    chosen.push(hit);
  };
  // The week has to show both of its sides before the strongest of the rest.
  take((x) => directionOf(x.w) === 1);
  take((x) => directionOf(x.w) === -1);
  take(() => true);
  return chosen
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map((x, i) =>
      toExpectation(`h${i + 1}`, x.w, x.date, life, x.date.toLocaleDateString('tr-TR', { weekday: 'long' }))
    );
}

/** For a run of days: the strongest contacts of each one, the strongest first. Nothing the person told is used. */
export function rankDays(dossier: Pick<FortuneDossier, 'westernChart' | 'isTimeApproximate'>, from: Date, days: number): Expectation[][] {
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  const until = addDays(from, days);
  const windows = [
    ...findTransitWindows(points, ['sun', 'mercury', 'venus', 'mars'], addDays(from, -6), addDays(until, 6), 0.25, 1.5),
    ...findTransitWindows(points, ['moon'], addDays(from, -1), addDays(until, 1), 1 / 24, 2),
  ];
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(from, i);
    return rankDay(windows, date).map((x, n) => toExpectation(`g${n + 1}`, x.w, date));
  });
}

function buildDay(windows: TransitWindow[], date: Date): DayPulse {
  const dayStart = startOfDay(date);
  const dayEnd = new Date(addDays(dayStart, 1).getTime() - 1);
  const ranked = windows
    .map((w) => ({ w, strength: strengthOn(w, dayStart, dayEnd) }))
    .filter((x) => x.strength > 0)
    .sort((a, b) => b.strength - a.strength);
  const open = ranked.find((x) => directionOf(x.w) === 1);
  const tense = ranked.find((x) => directionOf(x.w) === -1);
  const sum = (direction: 1 | -1) =>
    ranked.filter((x) => directionOf(x.w) === direction).reduce((n, x) => n + x.strength, 0);
  const [good, bad] = [sum(1), sum(-1)];
  const tone: DayTone =
    good + bad < 1 ? 'quiet' : good > bad * 1.3 ? 'open' : bad > good * 1.3 ? 'tense' : 'mixed';
  return {
    date: dayStart,
    tone,
    balance: good - bad,
    headline: ranked[0]
      ? describeWindowHeadline(ranked[0].w, 'now')
      : 'Haritana değen belirgin bir etki yok',
    open: open && toLine(open.w, dayStart, dayEnd),
    careful: tense && toLine(tense.w, dayStart, dayEnd),
    basis: ranked.slice(0, 4).map((x) => describeWindowBasis(x.w)),
  };
}

function windowsAround(dossier: FortuneDossier, from: Date): TransitWindow[] {
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  return [
    ...findTransitWindows(points, ['sun', 'mercury', 'venus', 'mars'], addDays(from, -6), addDays(from, 14), 0.25, 1.5),
    ...findTransitWindows(points, ['moon'], addDays(from, -1), addDays(from, 8), 1 / 24, 2),
  ];
}

export function buildDailyPulse(dossier: FortuneDossier, now = new Date(), life?: LifeProfile): DailyPulse {
  // Hours that are already over are no use to someone reading in the evening.
  const windows = windowsAround(dossier, startOfDay(now)).filter((w) => w.end > now);
  const week = Array.from({ length: 7 }, (_, i) => buildDay(windows, addDays(now, i)));
  // Today is told on its own, so the best and the hardest day are looked for after it.
  const strongest = (sign: 1 | -1) =>
    week
      .slice(1)
      .filter((d) => d.balance * sign > 0 && (sign === 1 ? d.open : d.careful))
      .sort((a, b) => (b.balance - a.balance) * sign)[0];
  const n = dossier.numerology.numbers;
  const matches = [
    n.expression === n.personalDay && 'isim sayınla',
    n.soulUrge === n.personalDay && 'isminin ünlülerinden çıkan sayıyla',
    n.lifePath === n.personalDay && 'yaşam yolunla',
  ].filter(Boolean);
  const todayEvents = pickTodayEvents(windows, now, life);
  return {
    todayEvents,
    weekEvents: pickWeekEvents(windows, now, todayEvents.map((e) => e.basis), life),
    today: week[0],
    week,
    best: strongest(1),
    hardest: strongest(-1),
    numbers: `Bugünkü kişisel sayın ${n.personalDay}, ${n.expression === null ? '' : `isim sayın ${n.expression}, `}yaşam yolun ${n.lifePath}.${
      matches.length > 0 ? ` Bugünün sayısı ${matches.join(' ve ')} aynı.` : ''
    }`,
  };
}

const TONE_NAME: Record<DayTone, string> = {
  open: 'destekleyici',
  mixed: 'karışık',
  tense: 'zorlayıcı',
  quiet: 'sakin',
};

/** The same facts for the AI: no ready-made sentences, only what, when and which part of life. */
export function describePulseForAi(pulse: DailyPulse): string {
  const day = (d: DayPulse) =>
    `- ${d.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}: ${TONE_NAME[d.tone]}${
      d.open ? `\n  DESTEK (${d.open.when}): ${d.open.text} [${d.open.basis}]` : ''
    }${d.careful ? `\n  ZORLANMA (${d.careful.when}): ${d.careful.text} [${d.careful.basis}]` : ''}`;
  const event = (e: Expectation) =>
    `- ${e.id} | ${e.when} | konu: ${e.area} | ${e.helps ? 'lehine' : 'aleyhine'} | ${e.text} [${e.basis}]`;
  const pick = (label: string, d?: DayPulse) =>
    `${label}: ${d ? d.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'belirgin değil, gün adı verme'}`;
  return [
    `BUGÜN:\n${day(pulse.today)}\n- ${pulse.numbers}`,
    `ÖNÜMÜZDEKİ GÜNLER:\n${pulse.week.slice(1).map(day).join('\n')}\n${pick('EN İYİ GÜN', pulse.best)}\n${pick('EN ZOR GÜN', pulse.hardest)}`,
    `BUGÜNÜN TAHMİNLERİ:\n${pulse.todayEvents.map(event).join('\n')}`,
    `HAFTANIN TAHMİNLERİ:\n${pulse.weekEvents.map(event).join('\n')}`,
  ].join('\n\n');
}

const PLANET_BY_NAME: Record<string, PlanetId> = {
  Güneş: 'sun', Ay: 'moon', Merkür: 'mercury', Venüs: 'venus', Mars: 'mars', Jüpiter: 'jupiter',
  Satürn: 'saturn', Uranüs: 'uranus', Neptün: 'neptune', Plüton: 'pluto',
};

/** Colours tradition gives to the planets. */
const PLANET_COLOR: Partial<Record<PlanetId, string>> = {
  sun: 'Altın sarısı',
  moon: 'Gümüş beyazı',
  mercury: 'Turuncu',
  venus: 'Yeşil',
  mars: 'Kırmızı',
  jupiter: 'Lacivert',
  saturn: 'Siyah',
  uranus: 'Elektrik mavisi',
  neptune: 'Deniz mavisi',
  pluto: 'Bordo',
};

export interface CardLink {
  /** Where the card lands in the birth chart. */
  natal: string;
  /** What the sky does today to that same spot, when it does something. */
  today?: string;
  number?: string;
  /** The card's number and its planet's traditional colour, plus the kindest hours left today. */
  luck: { number: number; color: string; hours?: string };
  planetIds: PlanetId[];
}

/** Ties the card to this chart and this day through the planet the card traditionally stands for. */
export function linkCardToDay(
  { card, isReversed }: DailyCard,
  dossier: FortuneDossier,
  now = new Date()
): CardLink {
  const name = Object.keys(PLANET_BY_NAME).find((n) => card.astrology.split(/[\s/]+/).includes(n));
  const drawn: DrawnCardState = {
    card,
    isReversed,
    isFlipped: true,
    position: { index: 0, titleTr: 'Günün Kartı', descriptionTr: '' },
  };
  const link = analyzeTarotResonance([drawn], dossier).cards[0];
  const planet = name ? dossier.westernChart.planets.find((p) => p.id === PLANET_BY_NAME[name]) : undefined;
  const hidden = dossier.isTimeApproximate;
  const natal =
    hidden && planet?.id === 'moon'
      ? 'Ay\'a bağlı; doğum saati bilinmediği için Ay burcu kesin değil'
      : planet
      ? `${planet.nameTr} ${planet.tropicalSign.nameTr} burcunda${hidden ? '' : `, yaşam alanı: ${HOUSE_AREA[planet.house]}`}`
      : link.matchedAstroTarget;

  const dayStart = startOfDay(now);
  const dayEnd = new Date(addDays(dayStart, 1).getTime() - 1);
  const hits = windowsAround(dossier, dayStart)
    .filter((w) => w.end > now)
    .map((w) => ({ w, strength: strengthOn(w, dayStart, dayEnd) }))
    .filter((x) => x.strength > 0)
    .sort((a, b) => b.strength - a.strength);
  const hit = hits.find((x) => x.w.natalId === planet?.id || x.w.transitId === planet?.id) ?? hits[0];
  const kindHours = hits.find((x) => x.w.transitId === 'moon' && x.w.kind === 'soft');
  const n = dossier.numerology.numbers;
  const digit = card.number > 9 ? String(card.number).split('').reduce((a, c) => a + Number(c), 0) : card.number;
  const same = [
    digit === n.personalDay && 'bugünkü kişisel sayın',
    digit === n.expression && 'isim sayın',
    digit === n.lifePath && 'yaşam yolun',
  ].filter(Boolean);
  return {
    natal,
    today: hit && `${describeWindowBasis(hit.w)} [${describeWhen(hit.w, dayStart, dayEnd)}]`,
    number: same.length > 0 ? `Kartın sayısı ${digit}, ${same.join(' ve ')} ile aynı` : undefined,
    luck: {
      number: digit === 0 ? n.personalDay : digit,
      color: PLANET_COLOR[planet?.id ?? 'sun'] ?? 'Altın sarısı',
      hours: kindHours && describeWhen(kindHours.w, dayStart, dayEnd),
    },
    planetIds: planet ? [planet.id] : [],
  };
}

/** Card reading made on the device, for when the AI cannot answer. */
export function describeCardLocally(
  { card, isReversed }: DailyCard,
  dossier: FortuneDossier,
  pulse: DailyPulse
): { text: string; doToday: string; avoid: string } {
  const { today } = pulse;
  return {
    text: `${isReversed ? card.reversedMeaning : card.uprightMeaning} Bugün haritanda öne çıkan konu da şu: ${today.headline.charAt(0).toLocaleLowerCase('tr-TR')}${today.headline.slice(1)}.`,
    doToday: today.open?.text ?? card.advice,
    avoid: today.careful?.text ?? dossier.numerology.numerologyShadowWarning,
  };
}
