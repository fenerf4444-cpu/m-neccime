import type { BirthInput, FortuneDossier, WesternChartResult } from '../../types';
import { ZODIAC_SIGNS, buildChartAt, getHouseForLongitude } from '../astronomyEngine';
import { findEclipseContacts } from '../eclipseEngine';
import {
  formatDayTr,
  getNatalPoints,
  windowWeight,
  type SkyPlanet,
} from '../personalSignalEngine';
import { punchOf, type Punch } from './punch';
import { AreaId, AreaTone, LIFE_AREAS, areaOf, areaOfHouse, areasOfPoint, rulerIdOf } from './lifeAreas';
import {
  DAY_MS,
  DatedContact,
  findContacts,
  findSolarReturn,
  jdOf,
  longitudeOf,
  progressedMovers,
  separation,
  solarArcMovers,
  transitMovers,
} from './skyContacts';

/**
 * "12 aylık yol haritası": six timing techniques are worked out on their own, then grouped by
 * the part of life they speak about. A theme counts as strong only when techniques that do not
 * depend on each other agree, so one aspect never turns into a big claim.
 */

export type YearTechnique = DatedContact['technique'] | 'solarReturn' | 'profection' | 'eclipse';

export const TECHNIQUE_NAMES: Record<YearTechnique, { name: string; plain: string }> = {
  transit: { name: 'Transit', plain: 'Gökyüzündeki gezegenlerin şu an doğum haritana dokunması' },
  progression: { name: 'İkincil ilerletme', plain: 'Doğumdan sonraki her günün hayatının bir yılına sayılması' },
  solarArc: { name: 'Güneş yayı', plain: 'Bütün haritanın yaşınla birlikte yavaşça ilerletilmesi' },
  solarReturn: { name: 'Güneş dönüşü', plain: 'Güneş’in doğduğun dereceye döndüğü anın haritası' },
  profection: { name: 'Yaş evi', plain: 'Her doğum gününde haritanda sıradaki evin öne çıkması' },
  eclipse: { name: 'Tutulma', plain: 'Güneş ya da Ay tutulmasının haritandaki bir noktaya denk gelmesi' },
};

export interface YearEvidence {
  technique: YearTechnique;
  /** The calculated fact, with its date. */
  basis: string;
  areas: Partial<Record<AreaId, number>>;
  /** Positive when it helps, negative when it asks for effort. */
  tone: number;
  weight: number;
  contact?: DatedContact;
  dates: Date[];
}

export interface AreaTheme {
  id: AreaId;
  label: string;
  tone: AreaTone;
  headline: string;
  plain: string;
  /** The turning points, soonest first: what it is about, what happens, what to do. */
  moments: (Punch & { date: Date; helps: boolean })[];
  balance: string;
  advice: string;
  question: string;
  score: number;
  support: number;
  tension: number;
  techniques: YearTechnique[];
  strength: 'güçlü' | 'orta' | 'tek işaret';
  evidence: YearEvidence[];
  nextDate?: Date;
}

export interface YearMonth {
  start: Date;
  label: string;
  tone: AreaTone | 'quiet';
  area?: AreaId;
  text: string;
  /** Summed weight of the month's dates, for the bars. */
  support: number;
  effort: number;
  events: (Punch & { date: Date; basis: string; area: AreaId; tone: number; weight: number })[];
}

export interface SolarReturnReport {
  date: Date;
  chart: WesternChartResult;
  sunHouse: number;
  /** House of the birth chart in which the return's ascendant falls. */
  ascendantInNatalHouse: number;
  angular: { nameTr: string; angle: string }[];
  place: string;
}

export interface YearMap {
  from: Date;
  to: Date;
  timeUnknown: boolean;
  themes: AreaTheme[];
  months: YearMonth[];
  evidence: YearEvidence[];
  solarReturns: SolarReturnReport[];
  profections: { from: Date; age: number; house: number; signTr: string; lordTr: string }[];
}

const SLOW: SkyPlanet[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const HEAVY = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];
const TECHNIQUE_WEIGHT = { transit: 1, progression: 1.2, solarArc: 1.2 };

const degrees = (n: number) => `${n.toFixed(1).replace('.', ',')}°`;

const toneOf = (c: DatedContact): number =>
  c.kind === 'hard' ? -1 : c.kind === 'soft' ? 1 : HEAVY.includes(c.transitId) ? -0.6 : 0.6;

export function contactBasis(c: DatedContact): string {
  const who = {
    transit: `Gökyüzündeki ${c.transitTr}`,
    progression: `İlerletilmiş ${c.transitTr}`,
    solarArc: `Güneş yayıyla ilerleyen ${c.transitTr}`,
  }[c.technique];
  const when =
    c.exact.length > 0
      ? `tam açı ${c.exact.map((d) => formatDayTr(d, true)).join(', ')}`
      : `en yakın ${formatDayTr(c.peak, true)}, ${degrees(c.orb)} uzakta`;
  return `${who}, doğumdaki ${c.natalTr} ile ${c.aspectTr}: ${when}`;
}

function contactEvidence(c: DatedContact, chart: WesternChartResult, timeUnknown: boolean, now: number): YearEvidence {
  const axis = c.natalId === 'asc' || c.natalId === 'mc' ? 1.3 : 1;
  // The scale of the sky planets does not fit symbolic motion, where the Sun and Moon lead.
  const base =
    c.technique === 'transit' ? windowWeight(c) / 10 : c.transitId === 'moon' ? 0.6 : c.transitId === 'sun' ? 1.3 : 0.9;
  const near = c.exact.length > 0 ? 1 : Math.max(0.2, 1 - c.orb);
  return {
    technique: c.technique,
    basis: contactBasis(c),
    areas: areasOfPoint(c.natalId, c.natalHouse, chart, timeUnknown),
    tone: toneOf(c),
    weight: base * TECHNIQUE_WEIGHT[c.technique] * axis * near,
    contact: c,
    dates: (c.exact.length > 0 ? c.exact : [c.peak]).filter((d) => d.getTime() >= now),
  };
}

export interface YearMapOptions {
  now?: Date;
  /** Where the person spends the birthday; the birthplace when left out. */
  returnPlace?: { latitude: number; longitude: number; label: string };
}

export function buildSolarReturn(
  input: BirthInput,
  natal: WesternChartResult,
  year: number,
  place?: YearMapOptions['returnPlace']
): SolarReturnReport {
  const at = findSolarReturn(longitudeOf(natal, 'sun'), natal.telemetry.julianDay, year);
  const chart = buildChartAt({
    jd: jdOf(at),
    latitude: place?.latitude ?? input.location.latitude,
    longitude: place?.longitude ?? input.location.longitude,
    houseSystem: input.houseSystem,
    ayanamsa: input.ayanamsa,
  });
  const asc = chart.ascendant.tropicalLongitude;
  const mc = chart.midheaven.tropicalLongitude;
  const angles: [string, number][] = [
    ['Yükselen', asc], ['Alçalan', asc + 180], ['Tepe Noktası', mc], ['Dip Noktası', mc + 180],
  ];
  return {
    date: new Date(at),
    chart,
    sunHouse: chart.planets.find((p) => p.id === 'sun')!.house,
    ascendantInNatalHouse: getHouseForLongitude(asc, natal.houses),
    angular: chart.planets
      .filter((p) => !['rahu', 'ketu', 'chiron'].includes(p.id))
      .flatMap((p) =>
        angles
          .filter(([, longitude]) => separation(p.tropicalLongitude, longitude) <= 6)
          .map(([angle]) => ({ nameTr: p.nameTr, angle }))
      ),
    place: place?.label ?? input.location.city,
  };
}

/** Birthday in local calendar terms; 29 February falls on 1 March in ordinary years. */
const birthdayIn = (birthDate: string, year: number): Date => {
  const [, m, d] = birthDate.split('-').map(Number);
  return new Date(year, m - 1, d);
};

/** Joins the passes of one planet over the same degree, so a retrograde loop counts once. */
function joinPasses(contacts: DatedContact[]): DatedContact[] {
  const joined = new Map<string, DatedContact>();
  for (const c of contacts) {
    const key = [c.technique, c.transitId, c.natalId, c.aspectTr].join('|');
    const known = joined.get(key);
    if (!known) joined.set(key, c);
    else if (c.exact.length > 0) {
      joined.set(key, {
        ...known,
        end: c.end,
        exact: [...known.exact, ...c.exact],
        peak: known.exact.length > 0 ? known.peak : c.peak,
        orb: 0,
      });
    }
  }
  return [...joined.values()];
}

const rankAreas = (evidence: YearEvidence[]): AreaId[] => {
  const weight = (id: AreaId) => evidence.reduce((n, e) => n + e.weight * (e.areas[id] ?? 0), 0);
  return LIFE_AREAS.map((a) => a.id).sort((a, b) => weight(b) - weight(a));
};

/** `told` holds the contacts that already opened another theme, so no two themes read alike. */
function buildTheme(id: AreaId, evidence: YearEvidence[], now: Date, told: Set<YearEvidence>): AreaTheme | null {
  const area = areaOf(id);
  const about = evidence
    .filter((e) => (e.areas[id] ?? 0) >= 0.4)
    .map((e) => ({ e, share: e.weight * e.areas[id]! }))
    .sort((a, b) => b.share - a.share);
  if (about.length === 0) return null;
  const sum = (sign: number) =>
    about.reduce((n, { e, share }) => n + (Math.sign(e.tone) === sign ? share * Math.abs(e.tone) : 0), 0);
  const support = sum(1);
  const tension = sum(-1);
  const total = support + tension;
  const lean = total === 0 ? 0 : (support - tension) / total;
  const tone: AreaTone = lean > 0.2 ? 'open' : lean < -0.2 ? 'tense' : 'mixed';
  const techniques = [...new Set(about.map(({ e }) => e.technique))];
  const contacts = about.filter(({ e }) => e.contact && e.dates.length > 0).map(({ e }) => e);
  const untold = contacts.filter((e) => !told.has(e));
  // What speaks about this area by itself comes before what only touches it.
  const fresh = [...untold.filter((e) => mainArea(e) === id), ...untold.filter((e) => mainArea(e) !== id)];
  const lead = fresh[0];
  const other = lead && fresh.find((e) => Math.sign(e.tone) !== Math.sign(lead.tone));
  for (const e of [lead, other]) if (e) told.add(e);
  // The first line of every technique comes before the second line of any.
  const shown = [
    ...techniques.map((t) => about.find(({ e }) => e.technique === t)!.e),
    ...about.map(({ e }) => e),
  ];
  const agreeing = techniques.map((t) => TECHNIQUE_NAMES[t].name.toLocaleLowerCase('tr-TR'));

  return {
    id,
    label: area.label,
    tone,
    headline: area.headline[tone],
    plain: area.plain[tone],
    moments: [lead, other]
      .filter((e): e is YearEvidence => Boolean(e))
      .map((e) => ({ date: e.dates[0], ...punchOf(e.contact!), helps: e.tone > 0 }))
      .sort((x, y) => x.date.getTime() - y.date.getTime()),
    balance:
      techniques.length >= 2
        ? `${techniques.length} ayrı hesap aynı konuyu gösteriyor: ${agreeing.join(', ')}. Bu bir eğilim, kesin olay değil.`
        : 'Bunu tek bir hesap söylüyor. Küçük bir not olarak al.',
    advice: lead ? punchOf(lead.contact!).act : 'Acele etme. Kendi temponla git.',
    question: area.question,
    // Agreement between techniques counts for more than many aspects of the same kind.
    score: about.slice(0, 6).reduce((n, x) => n + x.share, 0) * (1 + 0.25 * (techniques.length - 1)),
    support,
    tension,
    techniques,
    strength: techniques.length >= 3 ? 'güçlü' : techniques.length === 2 ? 'orta' : 'tek işaret',
    evidence: [...new Set(shown)].slice(0, 7),
    // The date the story opens with, so the reminder and the picture say the same day.
    nextDate: lead?.dates[0],
  };
}

const mainArea = (e: YearEvidence): AreaId =>
  (Object.entries(e.areas) as [AreaId, number][]).sort((a, b) => b[1] - a[1])[0][0];

/** A month that is nearly over is left out, so the map always shows twelve useful months. */
const firstMonth = (now: Date): number => now.getMonth() + (now.getDate() > 20 ? 1 : 0);

const NAMED = {
  profection: { topic: 'Yeni yaşın', what: 'Yeni bir konu öne çıkıyor.', act: 'Bu yaş için tek dilek yaz.' },
  solarReturn: { topic: 'Doğum günün', what: 'Yılın yenileniyor.', act: 'Nerede ve kiminle olacağını seç.' },
  eclipse: { topic: 'Tutulma', what: 'Bir konu hızlanıyor.', act: 'O gün acele karar verme.' },
};

function buildMonths(evidence: YearEvidence[], from: Date): YearMonth[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = firstMonth(from) + i;
    const start = new Date(Math.max(new Date(from.getFullYear(), month, 1).getTime(), from.getTime()));
    const end = new Date(from.getFullYear(), month + 1, 1);
    const events = evidence
      .flatMap((e) =>
        e.dates
          .filter((d) => d >= start && d < end && (!e.contact || e.contact.exact.length > 0))
          .map((date) => ({
            date,
            ...(e.contact ? punchOf(e.contact) : NAMED[e.technique as keyof typeof NAMED]),
            basis: e.basis,
            area: mainArea(e),
            tone: e.tone,
            weight: e.weight,
          }))
      )
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    const label = start.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    if (events.length === 0) {
      return { start, label, tone: 'quiet' as const, events, support: 0, effort: 0, text: 'Sakin bir ay. Yarım kalanı bitir.' };
    }
    const lead = [...events].sort((a, b) => b.weight - a.weight)[0];
    const sum = events.reduce((n, e) => n + e.tone * e.weight, 0);
    const size = events.reduce((n, e) => n + Math.abs(e.tone) * e.weight, 0);
    const tone: AreaTone = sum / size > 0.2 ? 'open' : sum / size < -0.2 ? 'tense' : 'mixed';
    const share = (sign: number) => events.reduce((n, e) => n + (Math.sign(e.tone) === sign ? Math.abs(e.tone) * e.weight : 0), 0);
    return { start, label, tone, area: lead.area, events, support: share(1), effort: share(-1), text: areaOf(lead.area).plain[tone] };
  });
}

export function buildYearMap(input: BirthInput, dossier: FortuneDossier, options: YearMapOptions = {}): YearMap {
  const now = options.now ?? new Date();
  const natal = dossier.westernChart;
  const timeUnknown = dossier.isTimeApproximate;
  const points = getNatalPoints(natal, timeUnknown);
  const birthJd = natal.telemetry.julianDay;
  const from = now.getTime();
  const to = new Date(now.getFullYear(), firstMonth(now) + 12, 1).getTime() - 1;
  // Whole days keep the shared sky positions reusable between charts and visits.
  const dayStart = Math.floor(from / DAY_MS) * DAY_MS;

  const transits = findContacts('transit', transitMovers(SLOW), points, {
    from: dayStart - 90 * DAY_MS, to: to + 30 * DAY_MS, stepDays: 3, orb: 1,
  });
  // Without a birth time the progressed Moon can be up to half a sign away.
  const progressedIds: SkyPlanet[] = timeUnknown ? ['sun', 'mercury', 'venus', 'mars'] : ['sun', 'moon', 'mercury', 'venus', 'mars'];
  const symbolicSpan = { from: from - 200 * DAY_MS, to: to + 200 * DAY_MS, stepDays: 10, orb: 1 };
  const progressions = findContacts('progression', progressedMovers(birthJd, progressedIds), points, symbolicSpan);
  const arcIds: SkyPlanet[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  const arcs = findContacts(
    'solarArc',
    solarArcMovers(natal, timeUnknown ? arcIds.filter((id) => id !== 'moon') : arcIds),
    points,
    symbolicSpan
  );

  const inYear = (d: Date) => d.getTime() >= from && d.getTime() <= to;
  const evidence: YearEvidence[] = joinPasses([...transits, ...progressions, ...arcs])
    .filter((c) =>
      c.technique === 'transit'
        ? c.end.getTime() >= from && c.start.getTime() <= to && (c.exact.length === 0 || c.exact.some(inYear))
        : c.exact.some(inYear)
    )
    .map((c) => contactEvidence(c, natal, timeUnknown, from));
  for (const e of evidence) e.dates = e.dates.filter(inYear);

  const profections: YearMap['profections'] = [];
  const solarReturns: SolarReturnReport[] = [];
  if (!timeUnknown) {
    const birthYear = Number(input.birthDate.slice(0, 4));
    const passed = birthdayIn(input.birthDate, now.getFullYear()) <= now;
    const lastYear = now.getFullYear() - (passed ? 0 : 1);
    for (const year of [lastYear, lastYear + 1]) {
      if (year < birthYear) continue;
      const age = year - birthYear;
      const house = (age % 12) + 1;
      const birthday = birthdayIn(input.birthDate, year);
      // Counted sign by sign from the rising sign, as profections are.
      const sign = ZODIAC_SIGNS[(natal.ascendant.sign.index + age) % 12];
      profections.push({ from: birthday, age, house, signTr: sign.nameTr, lordTr: sign.rulerTr.split('/')[0] });
      const span = `${formatDayTr(birthday, true)} gününden başlayarak`;
      // How long each of the two years is in force within the next twelve months.
      const share = Math.max(0.15, year === lastYear
        ? (birthdayIn(input.birthDate, year + 1).getTime() - from) / (365 * DAY_MS)
        : (to - birthday.getTime()) / (365 * DAY_MS));
      evidence.push({
        technique: 'profection',
        basis: `${span} ${age} yaşındasın: ${house}. ev (${areaOfHouse(house).label.toLocaleLowerCase('tr-TR')}), yılın gezegeni ${sign.rulerTr.split('/')[0]}`,
        areas: { [areaOfHouse(house).id]: 1 },
        tone: 0,
        weight: 0.9 * share,
        dates: birthday.getTime() >= from ? [birthday] : [],
      });
      const lord = natal.planets.find((p) => p.id === rulerIdOf(sign.ruler))!;
      const report = buildSolarReturn(input, natal, year, options.returnPlace);
      solarReturns.push(report);
      const srLord = report.chart.planets.find((p) => p.id === lord.id)!;
      const returnAreas: Partial<Record<AreaId, number>> = {
        [areaOfHouse(report.ascendantInNatalHouse).id]: 0.7,
        [areaOfHouse(srLord.house).id]: 0.6,
        [areaOfHouse(report.sunHouse).id]: 1,
      };
      evidence.push({
        technique: 'solarReturn',
        basis: `${formatDayTr(report.date, true)} Güneş dönüşü (${report.place}): Güneş ${report.sunHouse}. evde, yükseleni doğum haritanın ${report.ascendantInNatalHouse}. evinde, yılın gezegeni ${srLord.nameTr} ${srLord.house}. evde`,
        areas: returnAreas,
        tone: 0,
        weight: 0.9 * share,
        dates: inYear(report.date) ? [report.date] : [],
      });
    }
  }

  for (const eclipse of findEclipseContacts(dossier, now)) {
    if (!inYear(eclipse.date)) continue;
    const point = points.find((p) => p.nameTr === eclipse.natalTr)!;
    evidence.push({
      technique: 'eclipse',
      basis: `${formatDayTr(eclipse.date, true)} ${eclipse.kind} tutulması, doğumdaki ${eclipse.natalTr} ekseninde (${degrees(eclipse.orb)})`,
      areas: areasOfPoint(point.id, point.house, natal, timeUnknown),
      tone: -0.3,
      weight: 1.1 * (1 - eclipse.orb / 4),
      dates: [eclipse.date],
    });
  }

  const told = new Set<YearEvidence>();
  return {
    from: now,
    to: new Date(to),
    timeUnknown,
    themes: rankAreas(evidence)
      .map((id) => buildTheme(id, evidence, now, told))
      .filter((t): t is AreaTheme => t !== null)
      .sort((a, b) => b.score - a.score),
    months: buildMonths(evidence, now),
    evidence,
    solarReturns,
    profections,
  };
}

export interface YearHighlights {
  easiest?: YearMonth;
  hardest?: YearMonth;
  /** The nearest date, and the strongest helping and demanding ones of the year. */
  next?: YearMonth['events'][number];
  chance?: YearMonth['events'][number];
  care?: YearMonth['events'][number];
}

/** What a person should take from the twelve-month chart at one glance. */
export function yearHighlights(map: YearMap): YearHighlights {
  const lean = (m: YearMonth) => m.support - m.effort;
  const sorted = [...map.months].sort((a, b) => lean(b) - lean(a));
  const events = map.months.flatMap((m) => m.events);
  const strongest = (sign: number) =>
    events.filter((e) => Math.sign(e.tone) === sign).sort((a, b) => b.weight * Math.abs(b.tone) - a.weight * Math.abs(a.tone))[0];
  return {
    easiest: lean(sorted[0]) > 0 ? sorted[0] : undefined,
    hardest: lean(sorted[11]) < 0 ? sorted[11] : undefined,
    next: events[0],
    chance: strongest(1),
    care: strongest(-1),
  };
}

const cache = new Map<string, YearMap>();

/** The map of this person for today. It is worked out once a day and shared by every tab. */
export function getYearMap(input: BirthInput, dossier: FortuneDossier, now = new Date()): YearMap {
  const { latitude, longitude } = input.location;
  const key = [input.birthDate, input.birthTime, latitude, longitude, input.houseSystem, dossier.isTimeApproximate, now.toDateString()].join('|');
  const known = cache.get(key);
  if (known) return known;
  const map = buildYearMap(input, dossier, { now });
  if (cache.size >= 4) cache.delete(cache.keys().next().value!);
  cache.set(key, map);
  return map;
}

/** Calculated facts only; the AI writes its own sentences from them. */
export function describeYearForAi(map: YearMap, areas?: AreaId[]): string {
  const themes = (areas?.length ? map.themes.filter((t) => areas.includes(t.id)) : map.themes).slice(0, 3);
  if (themes.length === 0) return '';
  return `12 AYLIK YOL HARİTASI (${formatDayTr(map.from, true)} – ${formatDayTr(map.to, true)}; kişi bunu Analiz sekmesinde görüyor, bununla çelişme):\n${themes
    .map(
      (t) =>
        `- ${t.label}: ${{ open: 'destekleyici', mixed: 'karışık', tense: 'zorlayıcı' }[t.tone]}, dayanak ${t.strength} (${t.techniques
          .map((x) => TECHNIQUE_NAMES[x].name)
          .join(', ')})\n${t.evidence.slice(0, 4).map((e) => `  · ${e.basis}`).join('\n')}`
    )
    .join('\n')}\nBunlar eğilimdir; tek göstergeden kesin olay çıkarma.`;
}
