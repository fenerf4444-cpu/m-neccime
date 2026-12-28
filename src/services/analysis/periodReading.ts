import type { FortuneDossier } from '../../types';
import { getHouseForLongitude, getPlanetLongitude } from '../astronomyEngine';
import { HOUSE_AREA, SKY_NAMES, formatDayTr, getNatalPoints, windowWeight, type NatalPointId, type SkyPlanet } from '../personalSignalEngine';
import { rulerIdOf } from './lifeAreas';
import { getMonthCycle, type MonthMoon, type MonthRetrograde } from './monthCycles';
import { DAY_MOOD, PERIOD_VOICE, VISITOR, type PeriodAreaId } from './periodVoice';
import { DAY_MS, findContacts, jdOf, transitMovers, type DatedContact } from './skyContacts';
import { contactBasis } from './yearMap';

/**
 * One week or one month of one birth chart: how each day may feel, and six subjects, each
 * read from the contacts of that period only.
 */

export type { PeriodAreaId } from './periodVoice';
export type PeriodKind = 'week' | 'month';
export type PeriodTone = 'open' | 'mixed' | 'tense' | 'quiet';

export const PERIOD_AREAS: { id: PeriodAreaId; label: string; points: Partial<Record<NatalPointId, number>>; houses: number[]; question: string }[] = [
  { id: 'mood', label: 'Ruh halin', points: { moon: 1, sun: 0.5, asc: 0.3 }, houses: [12], question: 'ruh halim nasıl olabilir, bana ne iyi gelir?' },
  { id: 'circle', label: 'Çevren', points: { mercury: 0.8, asc: 0.3 }, houses: [3, 11], question: 'çevremde kime yakın, kime mesafeli durmalıyım?' },
  { id: 'love', label: 'Aşk ve ilişki', points: { venus: 1, moon: 0.4, mars: 0.3 }, houses: [5, 7], question: 'aşkta ve ilişkide neye dikkat etmeliyim?' },
  { id: 'money', label: 'Para', points: { venus: 0.5, jupiter: 0.6 }, houses: [2, 8], question: 'para konusunda ne yapmalı, neyi bekletmeliyim?' },
  { id: 'work', label: 'İş ve hedefler', points: { mc: 1, saturn: 0.8, sun: 0.4 }, houses: [10, 6], question: 'işte hangi gün adım atmalıyım?' },
  { id: 'body', label: 'Sağlık ve dinlenme', points: { mars: 0.8, asc: 0.5, sun: 0.4, moon: 0.3 }, houses: [6, 1], question: 'gücümü nasıl korumalı, ne zaman dinlenmeliyim?' },
];

export const HEALTH_NOTE = 'Bu bölüm dinlenme ve alışkanlık önerisidir, teşhis değildir. Bir belirtin varsa hekime git.';

export interface PeriodMoment {
  date: Date;
  what: string;
  act: string;
  helps: boolean;
  basis: string;
  /** False when the planet stays near without being exact in this period. */
  isExact: boolean;
}

export interface PeriodArea {
  id: PeriodAreaId;
  label: string;
  question: string;
  tone: PeriodTone;
  word: string;
  text: string;
  moments: PeriodMoment[];
  support: number;
  effort: number;
  basis: string[];
}

export interface MoodDay {
  date: Date;
  tone: PeriodTone;
  word: string;
  text: string;
  /** What the Moon turns the mind to that day. Unknown without a birth time. */
  topic?: string;
  support: number;
  effort: number;
  basis: string[];
}

export interface PeriodReading {
  kind: PeriodKind;
  offset: number;
  start: Date;
  /** First moment after the period. */
  end: Date;
  name: string;
  range: string;
  headline: string;
  plain: string;
  advice: string;
  days: MoodDay[];
  best?: MoodDay;
  hardest?: MoodDay;
  areas: PeriodArea[];
  moons: MonthMoon[];
  retrogrades: MonthRetrograde[];
  timeUnknown: boolean;
}

const FAST: SkyPlanet[] = ['sun', 'mercury', 'venus', 'mars'];
const SLOW: SkyPlanet[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const HEAVY: string[] = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];
const helps = (c: DatedContact) => c.kind === 'soft' || (c.kind === 'conj' && !HEAVY.includes(c.transitId));

export const AREA_WORD: Record<PeriodTone, string> = { open: 'destekli', mixed: 'inişli çıkışlı', tense: 'dikkat ister', quiet: 'sakin' };
const DAY_WORD: Record<PeriodTone, string> = { open: 'Rahat', mixed: 'Değişken', tense: 'Hassas', quiet: 'Sakin' };

function toneOf(support: number, effort: number, floor: number): PeriodTone {
  const total = support + effort;
  if (total < floor) return 'quiet';
  const lean = (support - effort) / total;
  return lean > 0.25 ? 'open' : lean < -0.25 ? 'tense' : 'mixed';
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function periodSpan(kind: PeriodKind, offset: number, now: Date): { start: Date; end: Date } {
  if (kind === 'month') return { start: new Date(now.getFullYear(), now.getMonth() + offset, 1), end: new Date(now.getFullYear(), now.getMonth() + offset + 1, 1) };
  const monday = addDays(now, -((now.getDay() + 6) % 7) + offset * 7);
  return { start: monday, end: addDays(monday, 7) };
}

const PART = (h: number) => (h < 6 ? 'gece' : h < 11 ? 'sabah' : h < 17 ? 'gündüz' : h < 21 ? 'akşam' : 'gece');

function readDay(date: Date, moon: { c: DatedContact; date: Date }[], fast: { c: DatedContact; date: Date }[], dossier: FortuneDossier): MoodDay {
  const next = addDays(date, 1);
  const inside = (x: { date: Date }) => x.date >= date && x.date < next;
  // The Moon sets the mood of a day; a planet that is exact that day weighs more than any one of its contacts.
  const met = [...moon.filter(inside).map((x) => ({ ...x, weight: windowWeight(x.c) })), ...fast.filter(inside).map((x) => ({ ...x, weight: windowWeight(x.c) }))];
  const sum = (good: boolean) => met.filter(({ c }) => helps(c) === good).reduce((n, x) => n + x.weight, 0);
  const [support, effort] = [sum(true), sum(false)];
  const tone = toneOf(support, effort, 1.2);
  const lead = met
    .filter(({ c }) => tone === 'mixed' || tone === 'quiet' || helps(c) === (tone === 'open'))
    .sort((a, b) => b.weight - a.weight)[0];
  const house = dossier.isTimeApproximate
    ? undefined
    : getHouseForLongitude(getPlanetLongitude('moon', jdOf(date.getTime() + DAY_MS / 2)), dossier.westernChart.houses);
  const line = lead
    ? lead.c.transitId === 'moon'
      ? DAY_MOOD[lead.c.natalId][helps(lead.c) ? 0 : 1]
      : PERIOD_VOICE.mood[lead.c.transitId][helps(lead.c) ? 0 : 2]
    : 'Belirgin bir etki yok. Kendi düzenini koru.';
  return {
    date,
    tone,
    word: DAY_WORD[tone],
    text: [line, lead && `En çok ${PART(lead.date.getHours())} hissedilir.`].filter(Boolean).join(' '),
    topic: house && HOUSE_AREA[house],
    support,
    effort,
    basis: met.sort((a, b) => b.weight - a.weight).slice(0, 4).map(({ c, date: at }) => contactBasis({ ...c, exact: [at] })),
  };
}

type PeriodPoints = ReturnType<typeof getNatalPoints>;

/** How much a contact says about a subject: by the point, its house, and the houses it rules. */
function shareOf(area: (typeof PERIOD_AREAS)[number], c: DatedContact, points: PeriodPoints, dossier: FortuneDossier): number {
  const point = points.find((p) => p.id === c.natalId)!;
  const isAngle = point.id === 'asc' || point.id === 'mc';
  const rules = !dossier.isTimeApproximate && !isAngle &&
    dossier.westernChart.houses.some((h) => area.houses.includes(h.house) && rulerIdOf(h.sign.ruler) === point.id);
  return Math.max(area.points[point.id] ?? 0, !isAngle && point.house && area.houses.includes(point.house) ? 0.7 : 0, rules ? 0.45 : 0);
}

function readArea(
  area: (typeof PERIOD_AREAS)[number],
  contacts: { c: DatedContact; dates: Date[] }[],
  points: PeriodPoints,
  dossier: FortuneDossier,
  span: { start: Date; end: Date },
  now: Date
): PeriodArea {
  const today = addDays(now, 0);
  const about = contacts
    .map((x) => ({ ...x, weight: shareOf(area, x.c, points, dossier) * windowWeight(x.c) * (x.dates.length > 0 ? 1 : 0.15) }))
    .filter((x) => shareOf(area, x.c, points, dossier) >= 0.3)
    .sort((a, b) => b.weight - a.weight);
  const sum = (good: boolean) => about.filter(({ c }) => helps(c) === good).reduce((n, x) => n + x.weight, 0);
  const [support, effort] = [sum(true), sum(false)];
  const tone = toneOf(support, effort, 1);

  // What has passed still counts for the balance, but only what is ahead can be acted on.
  const ranked = about.filter((x) => x.dates.length === 0 || x.dates.at(-1)! >= today);
  const lead = ranked.find(({ c }) => tone === 'mixed' || tone === 'quiet' || helps(c) === (tone === 'open')) ?? ranked[0];
  const other = lead && ranked.find((x) => helps(x.c) !== helps(lead.c));
  const extra = lead && ranked.find((x) => x !== lead && x !== other && x.c.transitId !== lead.c.transitId && x.c.transitId !== other?.c.transitId);
  const moments = [lead, other, extra].filter((x): x is NonNullable<typeof x> => Boolean(x)).map<PeriodMoment>(({ c, dates }) => {
    const [easy, easyAct, hard, hardAct] = PERIOD_VOICE[area.id][c.transitId];
    const good = helps(c);
    return {
      date: dates.find((d) => d >= today) ?? dates[0] ?? c.peak,
      isExact: dates.length > 0,
      what: good ? easy : hard,
      act: good ? easyAct : hardAct,
      helps: good,
      basis: contactBasis(dates.length > 0 ? { ...c, exact: dates } : c),
    };
  });

  const middle = jdOf((Math.max(span.start.getTime(), Math.min(now.getTime(), span.end.getTime() - DAY_MS)) + span.end.getTime()) / 2);
  const visitors = dossier.isTimeApproximate
    ? []
    : FAST.map((id) => ({ id, house: getHouseForLongitude(getPlanetLongitude(id, middle), dossier.westernChart.houses) })).filter((v) => area.houses.includes(v.house));
  const visitor = visitors[0];
  const text = moments[0]
    ? `${moments[0].what} ${moments[0].act}`
    : visitor
      ? VISITOR[visitor.id]!
      : about.length > 0
        ? 'Bu dönemin önemli günleri geride kaldı. Düzenini koru.'
        : 'Bu konuda belirgin bir etki hesaplanmadı. Düzenini koru.';
  return {
    id: area.id,
    label: area.label,
    question: area.question,
    tone,
    word: AREA_WORD[tone],
    text,
    moments,
    support,
    effort,
    basis: [
      ...about.slice(0, 5).map(({ c, dates }) => contactBasis(dates.length > 0 ? { ...c, exact: dates } : c)),
      ...visitors.map((v) => `Gökyüzündeki ${SKY_NAMES[v.id]}, dönemin ortasında haritanın ${v.house}. evinde (${HOUSE_AREA[v.house]})`),
    ],
  };
}

const weekday = (d: Date) => d.toLocaleDateString('tr-TR', { weekday: 'long' });
export const dayName = (kind: PeriodKind, d: Date): string => (kind === 'week' ? weekday(d) : `${formatDayTr(d)} ${weekday(d)}`);

export function buildPeriodReading(dossier: FortuneDossier, kind: PeriodKind, offset = 0, now = new Date()): PeriodReading {
  const span = periodSpan(kind, offset, now);
  const { start, end } = span;
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  const within = (d: Date) => d >= start && d < end;
  const dated = (c: DatedContact) => c.exact.filter(within).map((date) => ({ c, date }));

  const moon = findContacts('transit', transitMovers(['moon']), points, { from: start.getTime(), to: end.getTime(), stepDays: 0.25, orb: 0.01 }).flatMap(dated);
  const quick = findContacts('transit', transitMovers(FAST), points, { from: start.getTime(), to: end.getTime(), stepDays: 1, orb: 0.01 });
  const slow = findContacts('transit', transitMovers(SLOW), points, { from: start.getTime() - 40 * DAY_MS, to: end.getTime() + 40 * DAY_MS, stepDays: 4, orb: 1 })
    .filter((c) => c.start < end && c.end >= start);
  const contacts = [...quick.filter((c) => c.exact.some(within)), ...slow].map((c) => ({ c, dates: c.exact.filter(within) }));

  const days: MoodDay[] = [];
  const exactPlanets = contacts.flatMap(({ c }) => dated(c));
  for (let d = start; d < end; d = addDays(d, 1)) days.push(readDay(d, moon, exactPlanets, dossier));
  const areas = PERIOD_AREAS.map((a) => readArea(a, contacts, points, dossier, span, now));

  const today = addDays(now, 0);
  const left = days.filter((d) => d.date >= today);
  const lean = (d: MoodDay) => d.support - d.effort;
  const ranked = [...(left.length >= 2 ? left : days)].sort((a, b) => lean(b) - lean(a));
  const best = lean(ranked[0]) > 0 ? ranked[0] : undefined;
  const hardest = lean(ranked.at(-1)!) < 0 ? ranked.at(-1) : undefined;

  // The mood has its own chart and health is never a headline; the strongest of the others leads.
  const top = areas.filter((a) => a.id !== 'mood' && a.id !== 'body' && a.moments.length > 0).sort((a, b) => b.support + b.effort - a.support - a.effort)[0];
  const first = getMonthCycle(dossier, monthsAhead(start, now), now);
  const last = getMonthCycle(dossier, monthsAhead(new Date(end.getTime() - 1), now), now);
  const months = first === last ? [first] : [first, last];
  const unit = kind === 'week' ? 'hafta' : 'ay';
  return {
    kind,
    offset,
    start,
    end,
    name: offset === 0 ? `Bu ${unit}` : offset === 1 ? `Gelecek ${unit}` : `${offset} ${unit} sonra`,
    range: kind === 'month' ? start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : `${formatDayTr(start)} – ${formatDayTr(addDays(end, -1), true)}`,
    headline: top ? `${top.label}: ${top.moments[0].what}` : `Sakin bir ${unit}`,
    plain: [
      best && `En rahat günün ${dayName(kind, best.date)}.`,
      hardest && `En hassas günün ${dayName(kind, hardest.date)}.`,
    ].filter(Boolean).join(' ') || 'Günler birbirine yakın geçebilir.',
    advice: top?.moments[0].act ?? 'Yarım kalanı bitir.',
    days,
    best,
    hardest,
    areas,
    moons: months.flatMap((m) => m.moons).filter((m) => within(m.date)),
    retrogrades: first.retrogrades.concat(first === last ? [] : last.retrogrades).filter((r, i, all) => r.from < end && r.to >= start && all.findIndex((x) => x.planet === r.planet && x.from.getTime() === r.from.getTime()) === i),
    timeUnknown: dossier.isTimeApproximate,
  };
}

const monthsAhead = (d: Date, now: Date) => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();

const cache = new WeakMap<FortuneDossier, Map<string, PeriodReading>>();

/** Worked out once a day for each chart and shared by the Analiz tab and the AI. */
export function getPeriodReading(dossier: FortuneDossier, kind: PeriodKind, offset = 0, now = new Date()): PeriodReading {
  const key = `${kind}|${offset}|${now.toDateString()}`;
  let known = cache.get(dossier);
  if (!known) cache.set(dossier, (known = new Map()));
  let reading = known.get(key);
  if (!reading) known.set(key, (reading = buildPeriodReading(dossier, kind, offset, now)));
  return reading;
}

/** Calculated facts only; the AI writes its own sentences from them. */
export function describePeriodForAi(r: PeriodReading, only?: PeriodAreaId[]): string {
  const lean = { open: 'lehine', mixed: 'karışık', tense: 'dikkat ister', quiet: 'belirgin etki yok' };
  const areas = r.areas.filter((a) => !only?.length || only.includes(a.id));
  const named = (d?: MoodDay) => (d ? `${formatDayTr(d.date, true)} ${weekday(d.date)} (${d.basis.slice(0, 2).join('; ')})` : 'yok');
  return [
    `${r.name.toLocaleUpperCase('tr-TR')} OKUMASI (${formatDayTr(r.start, true)} – ${formatDayTr(addDays(r.end, -1), true)}; kişi bunu Analiz sekmesinde görüyor, bununla çelişme):`,
    `- Duygusal olarak en rahat gün: ${named(r.best)}`,
    `- Duygusal olarak en hassas gün: ${named(r.hardest)}`,
    ...areas.map((a) => `- ${a.label}: ${lean[a.tone]}${a.basis.length > 0 ? `\n${a.basis.slice(0, 3).map((b) => `  · ${b}`).join('\n')}` : ''}`),
    ...r.moons.map((m) => `- ${formatDayTr(m.date, true)} ${m.kind === 'new' ? 'yeni ay' : 'dolunay'}, ${m.signTr}${m.house ? `, konu: ${HOUSE_AREA[m.house]}` : ''}${m.eclipse ? ', tutulma' : ''}`),
    ...r.retrogrades.map((x) => `- ${x.nameTr} geri harekette: ${formatDayTr(x.from, true)} – ${formatDayTr(x.to, true)}`),
    'Sağlıkta teşhis koyma; yalnız dinlenme ve alışkanlık öner.',
  ].join('\n');
}
