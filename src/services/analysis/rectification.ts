import type { BirthInput, PlanetId } from '../../types';
import { ZODIAC_SIGNS, calculateAscendantAndMC, generateWesternChart, getLST, getPlanetLongitude } from '../astronomyEngine';
import { getBirthUtcOffset } from '../timezoneService';
import { DAY_MS, jdOf, longitudeOf, msOf, solarArcAt } from './skyContacts';

/**
 * Looks for birth times that fit dated events. Each minute range gets a score from how closely
 * slow transits and solar arc touched the ascendant and midheaven on those dates. The same
 * search is then run on made-up dates: a result is only called reliable when real events fit
 * clearly better than chance does. It can narrow a range; it cannot prove a time.
 */

export type EventKind = 'marriage' | 'separation' | 'work' | 'move' | 'child' | 'loss' | 'study' | 'other';
export type DatePrecision = 'day' | 'month' | 'year';

export const EVENT_KINDS: { id: EventKind; label: string }[] = [
  { id: 'marriage', label: 'Evlilik, nişan' },
  { id: 'separation', label: 'Ayrılık' },
  { id: 'work', label: 'İş değişikliği' },
  { id: 'move', label: 'Taşınma' },
  { id: 'child', label: 'Çocuğun doğumu' },
  { id: 'loss', label: 'Yakınını kaybetme' },
  { id: 'study', label: 'Okul, mezuniyet' },
  { id: 'other', label: 'Başka önemli bir olay' },
];

export interface LifeEvent {
  id: string;
  /** YYYY-MM-DD; for a month or a year the missing parts are ignored. */
  date: string;
  precision: DatePrecision;
  kind: EventKind;
  importance: 1 | 2 | 3;
}

export interface RectificationCandidate {
  time: string;
  minutes: number;
  /** Relative to the best one: 1 is the best, 0 the lowest of the range. */
  relative: number;
  ascendantTr: string;
  midheavenTr: string;
  matches: { eventId: string; text: string }[];
}

export interface RectificationResult {
  candidates: RectificationCandidate[];
  curve: { minutes: number; relative: number }[];
  reliability: 'düşük' | 'orta' | 'yüksek';
  /** Share of made-up date sets that did as well as the real one. */
  chance: number;
  message: string;
  ascendants: string[];
}

type Slow = 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';
const TRANSITING: { id: Slow; nameTr: string; weight: number }[] = [
  { id: 'jupiter', nameTr: 'Jüpiter', weight: 0.7 },
  { id: 'saturn', nameTr: 'Satürn', weight: 1 },
  { id: 'uranus', nameTr: 'Uranüs', weight: 1.1 },
  { id: 'neptune', nameTr: 'Neptün', weight: 0.8 },
  { id: 'pluto', nameTr: 'Plüton', weight: 1 },
];
const ARC_PLANETS: PlanetId[] = ['sun', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

/** Which angle and planets the tradition links with each kind of event. */
const FITS: Record<EventKind, { angle?: 'asc' | 'mc'; planets: PlanetId[] }> = {
  marriage: { angle: 'asc', planets: ['venus', 'jupiter', 'saturn', 'sun'] },
  separation: { angle: 'asc', planets: ['saturn', 'uranus', 'pluto', 'mars'] },
  work: { angle: 'mc', planets: ['saturn', 'jupiter', 'uranus', 'sun'] },
  move: { angle: 'mc', planets: ['uranus', 'jupiter', 'saturn'] },
  child: { angle: 'asc', planets: ['jupiter', 'venus', 'sun'] },
  loss: { angle: 'mc', planets: ['saturn', 'pluto', 'neptune'] },
  study: { angle: 'mc', planets: ['jupiter', 'saturn', 'sun'] },
  other: { planets: [] },
};

interface Angles { minutes: number; asc: number; mc: number }
interface PreparedEvent {
  event: LifeEvent;
  transits: { id: PlanetId; nameTr: string; weight: number; longitude: number }[];
  arc: number;
  arcOrb: number;
}

export const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes % 60)).padStart(2, '0')}`;

function eventMs(e: LifeEvent): number {
  const [y, m, d] = e.date.split('-').map(Number);
  if (e.precision === 'year') return Date.UTC(y, 6, 1, 12);
  if (e.precision === 'month') return Date.UTC(y, m - 1, 15, 12);
  return Date.UTC(y, m - 1, d, 12);
}

function prepare(event: LifeEvent, ms: number, birthJd: number, natalSun: number): PreparedEvent {
  // In a month even Saturn moves two degrees, and in a year only solar arc still says something.
  const usable = event.precision === 'day' ? TRANSITING : event.precision === 'month' ? TRANSITING.filter((p) => p.id !== 'jupiter') : [];
  return {
    event,
    transits: usable.map((p) => ({ ...p, longitude: getPlanetLongitude(p.id, jdOf(ms)) })),
    arc: solarArcAt(birthJd, natalSun, ms),
    arcOrb: event.precision === 'year' ? 0.9 : 0.6,
  };
}

/** Distance to the closest conjunction, square or opposition, which all lie 90 degrees apart. */
const nearest = (a: number, b: number) => {
  const rest = (((a - b) % 90) + 90) % 90;
  return Math.min(rest, 90 - rest);
};
const closeness = (gap: number, orb: number) => (gap >= orb * 2 ? 0 : Math.exp(-((gap / orb) ** 2)));

function scoreEvent(p: PreparedEvent, at: Angles, natal: { id: PlanetId; nameTr: string; longitude: number }[], explain?: (weight: number, text: string) => void): number {
  const fit = FITS[p.event.kind];
  let sum = 0;
  for (const angle of ['asc', 'mc'] as const) {
    const angleTr = angle === 'asc' ? 'Yükselen' : 'Tepe Noktası';
    const axis = fit.angle === angle ? 1.3 : 1;
    const add = (planet: PlanetId, base: number, gap: number, orb: number, text: () => string) => {
      const value = closeness(gap, orb) * base * axis * (fit.planets.includes(planet) ? 1.4 : 1);
      sum += value;
      if (explain && value > 0.25) explain(value, `${text()}, ${gap.toFixed(1).replace('.', ',')}° fark`);
    };
    for (const t of p.transits) {
      add(t.id, t.weight, nearest(t.longitude, at[angle]), p.event.precision === 'day' ? 1 : 1.6, () => `Gökyüzündeki ${t.nameTr} ile ${angleTr}`);
    }
    for (const n of natal) {
      add(n.id, 1.1, nearest(at[angle] + p.arc, n.longitude), p.arcOrb, () => `İlerletilmiş ${angleTr} ile doğumdaki ${n.nameTr}`);
      add(n.id, 1.1, nearest(n.longitude + p.arc, at[angle]), p.arcOrb, () => `İlerletilmiş ${n.nameTr} ile ${angleTr}`);
    }
  }
  // One very busy date must not decide the result on its own.
  return Math.min(sum, 3) * [0.6, 1, 1.5][p.event.importance - 1];
}

/** Small repeatable generator: the same question must always give the same answer. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MIN_EVENTS = 3;

export function rectify(input: BirthInput, range: { from: string; to: string }, events: LifeEvent[]): RectificationResult {
  const start = toMinutes(range.from);
  const endRaw = toMinutes(range.to);
  // "00:00 to 00:00" and a range over midnight both stay inside the given calendar day.
  const end = endRaw <= start ? 24 * 60 - 1 : endRaw;
  const span = Math.max(4, end - start);
  const step = span > 240 ? 4 : 2;

  const utcOffset = getBirthUtcOffset({ ...input, birthTime: toTime(start + span / 2) });
  const [y, m, d] = input.birthDate.split('-').map(Number);
  const jdAt = (minutes: number) => jdOf(Date.UTC(y, m - 1, d) + (minutes - utcOffset * 60) * 60000);
  const middle = generateWesternChart({ ...input, birthTime: toTime(start + span / 2) });
  const birthJd = middle.telemetry.julianDay;
  const natalSun = longitudeOf(middle, 'sun');
  const natal = middle.planets
    .filter((p) => ARC_PLANETS.includes(p.id))
    .map((p) => ({ id: p.id, nameTr: p.nameTr, longitude: p.tropicalLongitude }));

  const grid: Angles[] = [];
  for (let minutes = start; minutes <= end; minutes += step) {
    grid.push({ minutes, ...calculateAscendantAndMC(getLST(jdAt(minutes), input.location.longitude), input.location.latitude, middle.telemetry.obliquityDeg) });
  }

  const curveFor = (prepared: PreparedEvent[]) => {
    const raw = grid.map((at) => prepared.reduce((n, p) => n + scoreEvent(p, at, natal), 0));
    // Neighbouring minutes share their fate, which removes one-step spikes.
    return raw.map((v, i) => (v * 2 + (raw[i - 1] ?? v) + (raw[i + 1] ?? v)) / 4);
  };

  const prepared = events.map((e) => prepare(e, eventMs(e), birthJd, natalSun));
  const curve = curveFor(prepared);
  const best = Math.max(...curve);
  const low = Math.min(...curve);
  const relative = (v: number) => (best === low ? 0 : (v - low) / (best - low));

  // How well do invented dates do? They keep the real precision, kind and importance.
  const birthMs = msOf(birthJd);
  const lastMs = Math.max(...events.map(eventMs), birthMs + 20 * 365 * DAY_MS);
  const random = seeded(Math.round(birthJd * 10) + events.length);
  const trials = 60;
  let asGood = 0;
  for (let i = 0; i < trials; i++) {
    const fake = events.map((e) => prepare(e, birthMs + (0.15 + 0.85 * random()) * (lastMs - birthMs), birthJd, natalSun));
    if (Math.max(...curveFor(fake)) >= best) asGood++;
  }
  const chance = asGood / trials;

  const gap = Math.max(12, Math.min(30, span / 8));
  const picked: number[] = [];
  for (const i of curve.map((_, index) => index).sort((a, b) => curve[b] - curve[a])) {
    if (picked.length >= 5) break;
    if (picked.length >= 3 && relative(curve[i]) < 0.6) break;
    if (picked.every((j) => Math.abs(grid[i].minutes - grid[j].minutes) >= gap)) picked.push(i);
  }

  const signAt = (longitude: number) => ZODIAC_SIGNS[Math.floor(longitude / 30) % 12].nameTr;
  const candidates = picked.map<RectificationCandidate>((i) => {
    const at = grid[i];
    return {
      time: toTime(at.minutes),
      minutes: at.minutes,
      relative: relative(curve[i]),
      ascendantTr: signAt(at.asc),
      midheavenTr: signAt(at.mc),
      matches: prepared.map((p) => {
        const reasons: { weight: number; text: string }[] = [];
        scoreEvent(p, at, natal, (weight, text) => reasons.push({ weight, text }));
        reasons.sort((a, b) => b.weight - a.weight);
        return { eventId: p.event.id, text: reasons.slice(0, 2).map((r) => r.text).join('; ') || 'Belirgin bir eşleşme yok' };
      }),
    };
  });

  const runnerUp = candidates[1]?.relative ?? 0;
  const enough = events.length >= 5 && events.filter((e) => e.precision === 'day').length >= 3;
  const reliability = chance <= 0.05 && enough && runnerUp < 0.85 ? 'yüksek' : chance <= 0.2 && events.length >= 4 ? 'orta' : 'düşük';
  const message = {
    düşük: 'Bu olaylar saatleri birbirinden ayırmaya yetmiyor. Günü bilinen birkaç olay daha ekle.',
    orta: 'Bazı saatler öne çıkıyor, ama rastlantı payı var. Resmî kayıtla ya da ailenle karşılaştır.',
    yüksek: 'Olaylar bu saat aralığını rastgele tarihlerden belirgin biçimde daha iyi destekliyor. Yine de kanıt değildir.',
  }[reliability];

  return {
    candidates,
    curve: grid.map((at, i) => ({ minutes: at.minutes, relative: relative(curve[i]) })),
    reliability,
    chance,
    message,
    ascendants: [...new Set(grid.map((at) => signAt(at.asc)))],
  };
}
