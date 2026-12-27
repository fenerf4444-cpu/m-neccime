import { NextMoonQuarter, SearchGlobalSolarEclipse, SearchLunarEclipse, SearchMoonQuarter } from 'astronomy-engine';
import type { FortuneDossier } from '../../types';
import { ZODIAC_SIGNS, getHouseForLongitude, getPlanetLongitude, normalizeDegrees } from '../astronomyEngine';
import { HOUSE_AREA, SKY_NAMES, formatDayTr, getNatalPoints, windowWeight, type AspectKind, type NatalPoint, type NatalPointId, type SkyPlanet } from '../personalSignalEngine';
import { punchOf, type Punch } from './punch';
import { DAY_MS, findContacts, findCrossing, jdOf, signedArc, transitMovers, type DatedContact } from './skyContacts';
import { contactBasis } from './yearMap';

/**
 * What one calendar month brings to one birth chart: the long planetary cycle that is running,
 * where in that cycle the month falls, the new and full moons, and the planets that turn back.
 */

const SLOW: SkyPlanet[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const FAST: SkyPlanet[] = ['sun', 'mercury', 'venus', 'mars'];
/** Far enough around today that every pass of a slow planet over one degree is seen whole. */
const REACH_DAYS = 1100;
/** Months that can be opened before and after the current one. */
export const MONTH_REACH = 12;

/** Rounded years a planet takes to come back to the same degree. */
const CYCLE_YEARS: Partial<Record<SkyPlanet, number>> = { jupiter: 12, saturn: 29, uranus: 84, neptune: 165, pluto: 248 };

/** The eight stations of a cycle, by how far the planet has moved on from the birth point. */
const CYCLE_STAGES: Record<number, string> = {
  0: 'Başlangıç', 60: 'İlk destek', 90: 'İlk sınav', 120: 'Açılma',
  180: 'Yüzleşme', 240: 'Meyve', 270: 'Son sınav', 300: 'Toparlanma',
};

const TURN_BACK: Partial<Record<SkyPlanet, string>> = {
  mercury: 'Yazdığını iki kez oku. Eski bir konu dönebilir.',
  venus: 'Eski bir sevgi konusu açılabilir. Acele söz verme.',
  mars: 'Hızın düşer. Zorlama, yeniden planla.',
};

export type CyclePhase = 'peak' | 'coming' | 'between' | 'fading';

export interface CycleSeries {
  contact: DatedContact;
  exact: Date[];
  start: Date;
  end: Date;
  /** False when the search range cuts the series, so its passes must not be counted. */
  whole: boolean;
}

export interface LeadCycle {
  contact: DatedContact;
  phase: CyclePhase;
  /** Where the cycle stands, in degrees from its start, and the name of that station. */
  offset: number;
  stage: string;
  years: number;
  exact: Date[];
  when: string;
}

export interface MonthMoon {
  kind: 'new' | 'full';
  date: Date;
  signTr: string;
  house?: number;
  eclipse: boolean;
  /** A birth point within three degrees of the axis of this moon. */
  touches?: string;
}

export interface MonthRetrograde {
  planet: SkyPlanet;
  nameTr: string;
  from: Date;
  to: Date;
  advice: string;
}

export interface MonthDay extends Punch {
  date: Date;
  helps: boolean;
  basis: string;
  transitId: SkyPlanet;
}

export interface MonthCycle {
  start: Date;
  end: Date;
  label: string;
  isPast: boolean;
  tone: 'open' | 'tense' | 'turning' | 'quiet';
  headline: string;
  text: string;
  advice: string;
  lead?: LeadCycle;
  moons: MonthMoon[];
  retrogrades: MonthRetrograde[];
  days: MonthDay[];
  /** House the Sun crosses, with the day it enters each. Empty without a birth time. */
  sunHouses: { house: number; from: Date }[];
  basis: string[];
}

export const monthStart = (now: Date, offset: number): Date => new Date(now.getFullYear(), now.getMonth() + offset, 1);

const skyAt = (id: SkyPlanet, ms: number) => getPlanetLongitude(id, jdOf(ms));
const HEAVY = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];
const helps = (c: DatedContact) => c.kind === 'soft' || (c.kind === 'conj' && !HEAVY.includes(c.transitId));

/** Joins the passes that a retrograde loop makes over one degree into a single story. */
function buildSeries(points: NatalPoint[], now: Date): CycleSeries[] {
  const today = Math.floor(now.getTime() / DAY_MS) * DAY_MS;
  const from = today - REACH_DAYS * DAY_MS;
  const to = today + REACH_DAYS * DAY_MS;
  const joined = new Map<string, CycleSeries>();
  for (const c of findContacts('transit', transitMovers(SLOW), points, { from, to, stepDays: 5, orb: 1 })) {
    const offset = offsetOf(c, points);
    const key = `${c.transitId}|${c.natalId}|${offset}`;
    const known = joined.get(key);
    if (!known) {
      joined.set(key, { contact: c, exact: [...c.exact], start: c.start, end: c.end, whole: c.start.getTime() > from && c.end.getTime() < to });
    } else {
      known.exact.push(...c.exact);
      known.end = c.end;
      known.whole &&= c.end.getTime() < to;
      // The description follows the pass that really reaches the degree.
      if (known.contact.exact.length === 0 && c.exact.length > 0) known.contact = c;
    }
  }
  return [...joined.values()];
}

function offsetOf(c: DatedContact, points: NatalPoint[]): number {
  const natal = points.find((p) => p.id === c.natalId)!.longitude;
  const gap = normalizeDegrees(skyAt(c.transitId, c.peak.getTime()) - natal);
  return Number(Object.keys(CYCLE_STAGES).find((o) => Math.abs(signedArc(gap - Number(o))) < 5) ?? 0);
}

function readPhase(s: CycleSeries, start: Date, end: Date): { phase: CyclePhase; when: string } {
  const inMonth = s.exact.filter((d) => d >= start && d < end);
  if (inMonth.length > 0) {
    const nth = s.exact.indexOf(inMonth[0]) + 1;
    const days = inMonth.map((d) => formatDayTr(d)).join(' ve ');
    const count = s.whole && s.exact.length > 1 && inMonth.length === 1 ? ` Aynı etki ${s.exact.length} kez gelir, bu ${nth}. gelişi.` : '';
    return { phase: 'peak', when: `Zirve ${days}.${count}` };
  }
  const next = s.exact.find((d) => d >= end);
  const last = s.exact.filter((d) => d < start).at(-1);
  if (next && last) return { phase: 'between', when: `Şimdi ara veriyor. ${formatDayTr(next, true)} günü yeniden zirvede.` };
  if (next) return { phase: 'coming', when: `Etki yaklaşıyor. Zirve ${formatDayTr(next, true)}.` };
  if (last) return { phase: 'fading', when: `Etki çözülüyor. Son zirve ${formatDayTr(last, true)}.` };
  return { phase: s.contact.peak >= end ? 'coming' : s.contact.peak < start ? 'fading' : 'peak', when: `En yakın olduğu gün ${formatDayTr(s.contact.peak, true)}.` };
}

const TONE = { hard: 'tense', soft: 'open', conj: 'turning' } as const;

const PHASE_WEIGHT: Record<CyclePhase, number> = { peak: 1, coming: 0.5, fading: 0.4, between: 0.35 };

function findMoons(start: Date, end: Date, points: NatalPoint[], dossier: FortuneDossier): MonthMoon[] {
  const moons: MonthMoon[] = [];
  for (let q = SearchMoonQuarter(start); q.time.date < end; q = NextMoonQuarter(q)) {
    if (q.quarter % 2 !== 0) continue;
    const date = q.time.date;
    const kind = q.quarter === 0 ? 'new' : 'full';
    const lon = skyAt('moon', date.getTime());
    const before = new Date(date.getTime() - DAY_MS);
    const eclipse = kind === 'new' ? SearchGlobalSolarEclipse(before) : SearchLunarEclipse(before);
    const touched = points
      .map((p) => ({ p, orb: Math.min(Math.abs(signedArc(lon - p.longitude)), Math.abs(signedArc(lon - p.longitude + 180))) }))
      .filter((x) => x.orb <= 3)
      .sort((a, b) => a.orb - b.orb)[0];
    moons.push({
      kind,
      date,
      signTr: ZODIAC_SIGNS[Math.floor(lon / 30) % 12].nameTr,
      house: dossier.isTimeApproximate ? undefined : getHouseForLongitude(lon, dossier.westernChart.houses),
      // A penumbral eclipse is barely visible and is not read.
      eclipse: eclipse.kind !== 'penumbral' && Math.abs(eclipse.peak.date.getTime() - date.getTime()) < DAY_MS,
      touches: touched?.p.nameTr,
    });
  }
  return moons;
}

const retrogradeCache = new Map<string, MonthRetrograde[]>();

/** Every backward run of Mercury, Venus and Mars that touches the months on offer. */
function findRetrogrades(now: Date): MonthRetrograde[] {
  const from = monthStart(now, -MONTH_REACH - 4).getTime();
  const to = monthStart(now, MONTH_REACH + 5).getTime();
  const key = String(from);
  const known = retrogradeCache.get(key);
  if (known) return known;
  const runs = (['mercury', 'venus', 'mars'] as const).flatMap((planet) => {
    const speedAt = (ms: number) => signedArc(skyAt(planet, ms + DAY_MS / 8) - skyAt(planet, ms - DAY_MS / 8));
    const found: MonthRetrograde[] = [];
    let turned: number | null = null;
    let previous = speedAt(from);
    for (let at = from + 2 * DAY_MS; at <= to; at += 2 * DAY_MS) {
      const speed = speedAt(at);
      if (previous >= 0 && speed < 0) turned = findCrossing(speedAt, at - 2 * DAY_MS, at);
      if (previous < 0 && speed >= 0 && turned !== null) {
        const forward = findCrossing(speedAt, at - 2 * DAY_MS, at);
        found.push({ planet, nameTr: SKY_NAMES[planet], from: new Date(turned), to: new Date(forward), advice: TURN_BACK[planet]! });
        turned = null;
      }
      previous = speed;
    }
    return found;
  });
  retrogradeCache.clear();
  retrogradeCache.set(key, runs);
  return runs;
}

function findSunHouses(start: Date, end: Date, dossier: FortuneDossier): MonthCycle['sunHouses'] {
  if (dossier.isTimeApproximate) return [];
  const { houses } = dossier.westernChart;
  const houseAt = (ms: number) => getHouseForLongitude(skyAt('sun', ms), houses);
  const found = [{ house: houseAt(start.getTime()), from: start }];
  for (let at = start.getTime() + DAY_MS; at < end.getTime(); at += DAY_MS) {
    const house = houseAt(at);
    if (house !== found.at(-1)!.house) found.push({ house, from: new Date(at) });
  }
  return found;
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

function describeSun(houses: MonthCycle['sunHouses']): string {
  if (houses.length === 0) return '';
  const [first, second] = houses;
  const opening = `Ayın konusu ${HOUSE_AREA[first.house]}.`;
  return second ? `${opening} ${formatDayTr(second.from)} gününden sonra ${HOUSE_AREA[second.house]}.` : opening;
}

function buildMonth(dossier: FortuneDossier, series: CycleSeries[], points: NatalPoint[], offset: number, now: Date): MonthCycle {
  const start = monthStart(now, offset);
  const end = monthStart(now, offset + 1);
  const running = series
    .filter((s) => s.start < end && s.end >= start)
    .map((s) => ({ s, ...readPhase(s, start, end) }))
    .sort((a, b) => windowWeight(b.s.contact) * PHASE_WEIGHT[b.phase] - windowWeight(a.s.contact) * PHASE_WEIGHT[a.phase]);
  const top = running[0];

  const fast = findContacts('transit', transitMovers(FAST), points, {
    from: start.getTime(), to: end.getTime(), stepDays: 1, orb: 0.01,
  });
  const dated = [
    ...fast.flatMap((c) => c.exact.map((date) => ({ c, date }))),
    ...running.filter((r) => r !== top).flatMap(({ s }) => s.exact.map((date) => ({ c: s.contact, date }))),
  ].filter(({ date }) => date >= start && date < end);
  const chosen: typeof dated = [];
  for (const d of dated.sort((a, b) => windowWeight(b.c) - windowWeight(a.c))) {
    // One line for each subject and each piece of advice, so the list never repeats itself.
    const repeats = chosen.some((x) => x.c.natalId === d.c.natalId || (x.c.transitId === d.c.transitId && x.c.kind === d.c.kind));
    if (chosen.length < 4 && !repeats) chosen.push(d);
  }
  const days = chosen
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map<MonthDay>(({ c, date }) => ({
      date,
      ...punchOf(c),
      helps: helps(c),
      basis: contactBasis({ ...c, exact: [date] }),
      transitId: c.transitId,
    }));

  const sunHouses = findSunHouses(start, end, dossier);
  const lead = top && describeLead(top.s, top.phase, top.when, points);
  const punch = lead && punchOf(lead.contact);
  return {
    start,
    end,
    label: start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
    isPast: end <= now,
    tone: lead ? TONE[lead.contact.kind] : 'quiet',
    headline: punch ? `${punch.topic}: ${punch.what}` : 'Sakin bir ay.',
    text: [lead?.when ?? 'Büyük bir döngü haritana dokunmuyor.', describeSun(sunHouses)].filter(Boolean).join(' '),
    advice: punch?.act ?? 'Yarım kalanı bitir.',
    lead,
    moons: findMoons(start, end, points, dossier),
    retrogrades: findRetrogrades(now).filter((r) => r.from < end && r.to >= start),
    days,
    sunHouses,
    basis: [
      ...running.slice(0, 3).map(({ s }) => contactBasis({ ...s.contact, exact: s.exact })),
      ...days.filter((d) => !SLOW.includes(d.transitId)).map((d) => d.basis),
    ],
  };
}

function describeLead(s: CycleSeries, phase: CyclePhase, when: string, points: NatalPoint[]): LeadCycle {
  const offset = offsetOf(s.contact, points);
  return { contact: s.contact, phase, offset, stage: CYCLE_STAGES[offset], years: CYCLE_YEARS[s.contact.transitId]!, exact: s.exact, when };
}

/** How a moon of the month reads: what kind it is, where it falls and what it asks for. */
export function describeMoon(m: MonthMoon): { title: string; text: string } {
  const name = m.kind === 'new' ? 'Yeni ay' : 'Dolunay';
  const eclipse = m.kind === 'new' ? 'Güneş tutulması' : 'Ay tutulması';
  const place = m.house ? `${capitalize(HOUSE_AREA[m.house])}: ` : '';
  const act = m.eclipse
    ? 'bir konu hızlanır, acele karar verme.'
    : m.kind === 'new'
      ? 'yeni bir başlangıç yap.'
      : 'bir konu görünür olur, tamamla.';
  return {
    title: `${m.eclipse ? eclipse : name}, ${m.signTr}`,
    text: `${place ? place + act : capitalize(act)}${m.touches ? ` Doğum haritandaki ${m.touches} ile aynı hatta.` : ''}`,
  };
}

/** The question that carries the calculated month into the chat. */
export function monthQuestion(m: MonthCycle): string {
  const facts = m.basis.slice(0, 3).join('; ');
  return `${m.label} ayında haritamda hangi döngü var, ne yapmalıyım?${facts ? ` Hesaplanan etkiler: ${facts}.` : ''}`;
}

const seriesCache = new WeakMap<object, { day: string; points: NatalPoint[]; series: CycleSeries[]; months: Map<number, MonthCycle> }>();

/** The month `offset` months from now. Kept with the chart, so going back to a month is instant. */
export function getMonthCycle(dossier: FortuneDossier, offset: number, now = new Date()): MonthCycle {
  const day = now.toDateString();
  let known = seriesCache.get(dossier);
  if (known?.day !== day) {
    const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
    known = { day, points, series: buildSeries(points, now), months: new Map() };
    seriesCache.set(dossier, known);
  }
  let month = known!.months.get(offset);
  if (!month) {
    month = buildMonth(dossier, known!.series, known!.points, offset, now);
    known!.months.set(offset, month);
  }
  return month;
}

/** Aspects that the sky makes to the birth chart at one moment, tightest first. */
export function contactsAt(sky: { id: string; longitude: number }[], dossier: FortuneDossier): { skyId: SkyPlanet; natalId: NatalPointId; orb: number; kind: AspectKind }[] {
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  return sky
    .flatMap((s) =>
      points.flatMap((p) => {
        const gap = Math.abs(signedArc(s.longitude - p.longitude));
        const limit = s.id === 'moon' ? 3 : SLOW.includes(s.id as SkyPlanet) ? 1 : 1.5;
        return ([[0, 'conj'], [60, 'soft'], [90, 'hard'], [120, 'soft'], [180, 'hard']] as const)
          .filter(([angle]) => Math.abs(gap - angle) <= limit)
          .map(([angle, kind]) => ({ skyId: s.id as SkyPlanet, natalId: p.id, orb: Math.abs(gap - angle), kind }));
      })
    )
    .sort((a, b) => a.orb - b.orb);
}
