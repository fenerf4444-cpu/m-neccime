import type { BirthInput, FortuneDossier, PlanetId } from '../types';
import { accountKey } from './accountStorage';
import { describeMoon, getMonthCycle, type MonthMoon } from './analysis/monthCycles';
import { buildProfileKey } from './archiveMemoryService';
import type { DailyPulse, PulseLine } from './dailyPulseEngine';
import {
  HOUSE_AREA,
  describeWindowAdvice,
  describeWindowBasis,
  describeWindowClause,
  findTransitWindows,
  formatDayTr,
  getNatalPoints,
  windowWeight,
  type NatalPointId,
  type TransitWindow,
} from './personalSignalEngine';

/**
 * The sentence the app greets a person with. It changes every day and always rests on something
 * calculated for this chart: a contact that is exact today, a day of this week, the slow planet
 * of this month, a new or full moon, a birthday or the number of the day.
 */

export type OpeningScope = 'today' | 'week' | 'month';

export interface DailyOpening {
  scope: OpeningScope;
  headline: string;
  story: string;
  /** The calculated fact behind it. */
  basis: string;
  planetIds: PlanetId[];
}

export type ToldOpening = Pick<DailyOpening, 'headline' | 'basis'>;

interface Candidate extends DailyOpening {
  weight: number;
  /** Told on its day whatever was told before: it does not come back soon. */
  rare?: boolean;
}

export const OPENING_SCOPE: Record<OpeningScope, string> = {
  today: 'Bugün için',
  week: 'Bu hafta için',
  month: 'Bu ay için',
};

const DAY_MS = 86400000;
const HEAVY = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];

/** One short push for each part of a chart: first when the sky helps, then when it strains. */
const PUSH: Record<NatalPointId, [string[], string[]]> = {
  sun: [
    ['Işığını kısma, seni görsünler.', 'Kararını ver, arkası gelir.'],
    ['Herkesi ikna etmek zorunda değilsin.', 'Bir itiraz seni durdurmasın.'],
  ],
  moon: [
    ['Kalbini dinle, yolu biliyor.', 'Sevdiğin birine bir adım yaklaş.'],
    ['Kırılmak zayıflık değil, dur ve dinlen.', 'Her duyguyu hemen çözmek zorunda değilsin.'],
  ],
  mercury: [
    ['Aklındakini söyle, yerini bulur.', 'Beklettiğin o konuşmayı yap.'],
    ['Bir kez daha oku, sonra gönder.', 'Az söyle, net söyle.'],
  ],
  venus: [
    ['Sevgiyi bekleme, ilk adımı sen at.', 'Sana iyi gelene yer aç.'],
    ['Ne istediğini ima etme, söyle.', 'Kendi değerini pazarlık konusu yapma.'],
  ],
  mars: [
    ['Cesaretin yerinde, başla.', 'Ertelediğin iş seni bekliyor.'],
    ['Öfken geçer, sözün kalır.', 'Her savaşa girmek zorunda değilsin.'],
  ],
  jupiter: [
    ['Büyük düşün, kapıyı çal.', 'İstemekten çekinme, sor.'],
    ['Azı seç, tam yap.', 'Her fırsat senin için değil, seç.'],
  ],
  saturn: [
    ['Sabrın meyvesini vermeye başlıyor.', 'Küçük düzenin büyük işler kurar.'],
    ['Yükün ağır, hepsini sen taşıma.', 'Yavaş gitmek geride kalmak değildir.'],
  ],
  asc: [
    ['Kendin gibi görün, bu yeter.', 'Yeni bir yüze gülümse.'],
    ['Kendini anlat, yanlış tanınma.', 'Herkes gibi görünmek zorunda değilsin.'],
  ],
  mc: [
    ['Emeğini göster, sırası geldi.', 'Hedefini yüksek sesle söyle.'],
    ['Bir adım geri çekil, hedefi yeniden gör.', 'Baskı geçici, hedefin kalıcı.'],
  ],
};

const NUMBER_PUSH: Record<number, string> = {
  1: 'Başla, gerisi gelir.',
  2: 'Tek başına yapma, birine sor.',
  3: 'Konuş, yaz, göster.',
  4: 'Bir işi bitir, içini rahatlat.',
  5: 'Rutini boz, yeni bir yol dene.',
  6: 'Önce sevdiklerin.',
  7: 'Biraz sus, kendini duy.',
  8: 'Değerini bil, karşılığını iste.',
  9: 'Biteni bırak, yer açılsın.',
};

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const weekday = (d: Date) => d.toLocaleDateString('tr-TR', { weekday: 'long' });
const helps = (w: TransitWindow) => w.kind === 'soft' || (w.kind === 'conj' && !HEAVY.includes(w.transitId));
/** Whole calendar days from one local date to another. */
const daysBetween = (from: Date, to: Date) =>
  Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY_MS);
const planetOf = (id: NatalPointId): PlanetId[] => (id === 'asc' || id === 'mc' ? [] : [id]);

function fromContact(w: TransitWindow, scope: OpeningScope, now: Date): Candidate[] {
  const clause = describeWindowClause(w, scope === 'week' ? 'future' : 'now');
  const ahead = daysBetween(now, w.peak);
  const story = {
    today: `Bugün ${clause}.`,
    week: `${capitalize(weekday(w.peak))} günü ${clause}.`,
    month: `${capitalize(clause)}.${ahead > 0 ? ` En güçlü günü ${formatDayTr(w.peak)}.` : ''}`,
  }[scope];
  return PUSH[w.natalId][helps(w) ? 0 : 1].map((headline) => ({
    scope,
    headline,
    story: `${story} ${describeWindowAdvice(w)}`,
    basis: describeWindowBasis(w),
    planetIds: planetOf(w.natalId),
    weight: windowWeight(w),
  }));
}

function fromMoon(moon: MonthMoon, now: Date): Candidate | null {
  const ahead = daysBetween(now, moon.date);
  if (ahead < 0 || ahead > 6) return null;
  const name = moon.eclipse ? (moon.kind === 'new' ? 'Güneş tutulması' : 'Ay tutulması') : moon.kind === 'new' ? 'yeni ay' : 'dolunay';
  const { title, text } = describeMoon(moon);
  const today = moon.eclipse
    ? 'Bugün tutulma var, acele karar verme.'
    : moon.kind === 'new'
      ? 'Ay yenileniyor, sen de yeniden başla.'
      : 'Ay dolu, yarım kalanı tamamla.';
  return {
    scope: ahead === 0 ? 'today' : 'week',
    headline: ahead === 0 ? today : `${capitalize(weekday(moon.date))} ${name} var, hazırlan.`,
    story: `${capitalize(name)} ${moon.signTr} burcunda. ${text}`,
    basis: `${title} · ${formatDayTr(moon.date, true)}`,
    planetIds: ['moon'],
    weight: moon.eclipse ? 9 : 5,
    rare: ahead === 0,
  };
}

function fromCalendar(input: BirthInput, now: Date): Candidate[] {
  const [year, month, day] = input.birthDate.split('-').map(Number);
  if (!year || !month || !day) return [];
  const found: Candidate[] = [];
  const birth = new Date(year, month - 1, day);
  const born = `Doğum tarihin ${formatDayTr(birth, true)}`;
  const thisYear = new Date(now.getFullYear(), month - 1, day);
  const next = daysBetween(now, thisYear) < 0 ? new Date(now.getFullYear() + 1, month - 1, day) : thisYear;
  const ahead = daysBetween(now, next);
  const age = next.getFullYear() - year;
  if (ahead === 0 && age > 0) {
    found.push({
      scope: 'today', headline: 'Yeni yaşın kutlu olsun.', weight: 100, rare: true, planetIds: ['sun'], basis: born,
      story: `Bugün ${age} yaşına giriyorsun. Bu yıldan tek bir şey iste ve onu bir yere yaz.`,
    });
  } else if (ahead > 0 && ahead <= 6 && age > 0) {
    found.push({
      scope: 'week', headline: `Yeni yaşına ${ahead} gün kaldı.`, weight: 8, planetIds: ['sun'], basis: born,
      story: `${capitalize(weekday(next))} günü ${age} yaşına giriyorsun. Eski yaşında kalsın istediğin şeyi şimdi seç.`,
    });
  }
  const lived = daysBetween(birth, now) + 1;
  if (lived > 0 && lived % 1000 === 0) {
    found.push({
      scope: 'today', headline: `Bugün hayatının ${lived.toLocaleString('tr-TR')}. günü.`, weight: 50, rare: true, planetIds: ['sun'], basis: born,
      story: 'Böyle yuvarlak bir gün yaklaşık üç yılda bir gelir. Bugünü hatırlayacağın küçük bir şey yap.',
    });
  }
  return found;
}

const hours = (line: PulseLine, label: string) => (line.when.includes('–') ? ` ${label} ${line.when}.` : '');

function fromPulse(pulse: DailyPulse): Candidate[] {
  const { best, hardest } = pulse;
  const found: Candidate[] = [];
  if (best?.open) {
    found.push({ scope: 'week', headline: `${capitalize(weekday(best.date))} senin günün, hazırlan.`, story: `${best.open.text}${hours(best.open, 'En iyi saatler')}`, basis: best.open.basis, planetIds: [], weight: 4 });
  }
  if (hardest?.careful) {
    found.push({ scope: 'week', headline: `${capitalize(weekday(hardest.date))} günü kendine yumuşak davran.`, story: `${hardest.careful.text}${hours(hardest.careful, 'Zor saatler')}`, basis: hardest.careful.basis, planetIds: [], weight: 3 });
  }
  return found;
}

function listCandidates(input: BirthInput, dossier: FortuneDossier, pulse: DailyPulse, now: Date): Candidate[] {
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  const around = (days: number) => new Date(now.getTime() + days * DAY_MS);
  const exact = (w: TransitWindow) => w.orb < 0.05;
  const quick = findTransitWindows(points, ['sun', 'mercury', 'venus', 'mars'], around(-3), around(9), 0.25, 1).filter(exact);
  const slow = findTransitWindows(points, ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'], around(-45), around(45), 1, 1)
    .filter((w) => w.start <= now && w.end >= now);
  const month = getMonthCycle(dossier, 0, now);
  const moons = [...month.moons, ...getMonthCycle(dossier, 1, now).moons].flatMap((m) => fromMoon(m, now) ?? []);
  const sun = month.sunHouses.filter((s) => s.from <= now).at(-1);
  const { personalDay } = dossier.numerology.numbers;
  return [
    ...fromCalendar(input, now),
    ...moons,
    ...quick.flatMap((w) => {
      const ahead = daysBetween(now, w.peak);
      return ahead === 0 ? fromContact(w, 'today', now) : ahead > 0 && ahead <= 6 ? fromContact(w, 'week', now) : [];
    }),
    ...fromPulse(pulse),
    ...slow.flatMap((w) => fromContact(w, 'month', now)),
    ...(sun
      ? [{
          scope: 'month' as const,
          headline: `Sahnen belli: ${HOUSE_AREA[sun.house]}.`,
          story: `Güneş şu an haritanda ${HOUSE_AREA[sun.house]} bölümünden geçiyor. Bu ay en çok emeği buraya ver.`,
          basis: `Güneş haritanın ${sun.house}. evinde`,
          planetIds: ['sun' as const],
          weight: 2,
        }]
      : []),
    ...(NUMBER_PUSH[personalDay]
      ? [{
          scope: 'today' as const,
          headline: NUMBER_PUSH[personalDay],
          story: dossier.numerology.personalDayStory,
          basis: `Bugünkü kişisel sayın ${personalDay}`,
          planetIds: [],
          weight: 1,
        }]
      : []),
  ];
}

/** Today comes up most often, the week and the month take turns between. */
const TURNS: OpeningScope[] = ['today', 'week', 'today', 'month'];

/**
 * Picks the greeting of one day. `recent` holds what the days before said, newest first; neither
 * a sentence nor the fact behind it is used again while anything else is true of today.
 */
export function buildDailyOpening(
  input: BirthInput,
  dossier: FortuneDossier,
  pulse: DailyPulse,
  now = new Date(),
  recent: ToldOpening[] = []
): DailyOpening | null {
  const noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const turn = TURNS[Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS) % TURNS.length];
  const rank = (c: Candidate) => {
    const told = recent.findIndex((r) => r.headline === c.headline || r.basis === c.basis);
    return (c.rare ? 10000 : 0) + (told < 0 ? 1000 : told) + (c.scope === turn ? 200 : 0) + c.weight;
  };
  const best = listCandidates(input, dossier, pulse, noon).sort((a, b) => rank(b) - rank(a))[0];
  if (!best) return null;
  const { scope, headline, story, basis, planetIds } = best;
  return { scope, headline, story, basis, planetIds };
}

const OPENING_KEY = 'muneccime_openings_v1';
const REMEMBERED_DAYS = 14;
type Told = (ToldOpening & { day: string })[];

function readAll(): Record<string, Told> {
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(OPENING_KEY)) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** What the days before `now` said, newest first. */
export function recentOpenings(input: BirthInput, now = new Date()): ToldOpening[] {
  const told = readAll()[buildProfileKey(input)];
  return Array.isArray(told) ? told.filter((t) => t.day !== now.toDateString()) : [];
}

export function rememberOpening(input: BirthInput, { headline, basis }: ToldOpening, now = new Date()): void {
  const all = readAll();
  const key = buildProfileKey(input);
  const day = now.toDateString();
  const before = Array.isArray(all[key]) ? all[key].filter((t) => t.day !== day) : [];
  try {
    localStorage.setItem(accountKey(OPENING_KEY), JSON.stringify({ ...all, [key]: [{ day, headline, basis }, ...before].slice(0, REMEMBERED_DAYS) }));
  } catch {
    // Without storage the turn of the days still changes the sentence.
  }
}
