import type { BirthInput, FortuneDossier } from '../types';
import { accountKey } from './accountStorage';
import { buildProfileKey, type ArchiveRecord } from './archiveMemoryService';
import { buildPersonAiMemory, listKnownFacts, loadLifeProfile } from './lifeProfileService';
import { describeRarity, type ChartSurprise } from './chartSurpriseEngine';
import type { DailyCard } from './dailyCardService';
import {
  describeCardLocally,
  describePulseForAi,
  type Expectation,
  linkCardToDay,
  type DailyPulse,
} from './dailyPulseEngine';
import { describeDecisionForAi, describeDecisionsForAi, type DecisionResult } from './decisionEngine';
import { describeLogForAi, type LoggedPrediction } from './predictionLogService';
import { postJson } from './streamingClient';

export interface DayReading {
  opening: string;
  /** What to expect today and on the days after, each with its calculated time and basis. */
  today: Expectation[];
  week: Expectation[];
  open: string;
  /** Empty when nothing in the chart speaks against anything today. */
  careful: string;
  nameLine: string;
  question: string;
  /** What was known about the person when it was written. */
  knownFacts?: string;
  /** Put together on the device because the AI could not answer. */
  isLocal?: boolean;
  notice?: string;
}

/** The AI writes one sentence for each calculated expectation, under its id. */
type DayAnswer = Record<'opening' | 'open' | 'careful' | 'nameLine' | 'question', string> &
  Partial<Record<string, string>>;

export interface CardReading {
  reading: string;
  doToday: string;
  avoid: string;
  sign: string;
  isLocal?: boolean;
  notice?: string;
}

const CACHE_KEY = 'muneccime_day_readings_v2';
type Cache = { day: string; entries: Record<string, DayReading | CardReading> };

const dayOf = (now: Date) => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

function readCache(now: Date): Cache {
  const empty = { day: dayOf(now), entries: {} };
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(CACHE_KEY)) || 'null') as Cache | null;
    return parsed?.day === empty.day && parsed.entries ? parsed : empty;
  } catch {
    return empty;
  }
}

/** Everything the chart is made from belongs in the key: a corrected chart needs its own reading. */
const entryKey = (kind: 'day' | 'card', input: BirthInput) => {
  const { latitude, longitude, timezone, timeZoneId } = input.location;
  return [
    kind, buildProfileKey(input), input.timeUnknown ? '-' : input.birthTime,
    latitude, longitude, timezone, timeZoneId, input.houseSystem, input.ayanamsa,
    input.surname, input.birthSurname,
  ].join('|');
};

export function getSavedReading<T extends DayReading | CardReading>(
  kind: 'day' | 'card',
  input: BirthInput,
  now = new Date()
): T | null {
  return (readCache(now).entries[entryKey(kind, input)] as T) ?? null;
}

function saveReading(kind: 'day' | 'card', input: BirthInput, reading: DayReading | CardReading) {
  const cache = readCache(new Date());
  cache.entries[entryKey(kind, input)] = reading;
  try {
    localStorage.setItem(accountKey(CACHE_KEY), JSON.stringify(cache));
  } catch {
    // Without storage the reading only lasts until the page closes.
  }
}

export interface ReadingContext {
  dossier: FortuneDossier;
  input: BirthInput;
  pulse: DailyPulse;
  records: ArchiveRecord[];
  accuracyCalibration: string;
  log: LoggedPrediction[];
}

/** The text of the day as one chat message. */
export const joinDayReading = (r: DayReading) =>
  [
    r.opening,
    `Bugün: ${r.today.map((e) => `${e.when}, ${e.text}`).join(' ')}`,
    `Bu hafta: ${r.week.map((e) => `${e.when}, ${e.text}`).join(' ')}`,
  ].join('\n\n');

/** The rarest trait opens the first visit; later days take turns, so the app never opens the same way twice in a row. */
export function pickSurpriseIndex(count: number, records: ArchiveRecord[], now = new Date()): number {
  const first = records.at(-1);
  if (!first || count === 0) return 0;
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(first.createdAt).setHours(0, 0, 0, 0)) / 86400000);
  return Math.max(0, days) % count;
}

export const sharedReadingBody = ({ dossier, input, pulse, records, accuracyCalibration, log }: ReadingContext) => ({
  dossierText: dossier.promptDossierText,
  pulseText: `${describePulseForAi(pulse)}\n${describeDecisionsForAi(dossier)}`,
  archiveMemory: buildPersonAiMemory(dossier, records, input),
  accuracyCalibration: [describeLogForAi(log), accuracyCalibration].filter(Boolean).join('\n\n'),
});

const messageOf = (err: unknown) =>
  err instanceof Error ? err.message : 'Yapay zekâ yorumu alınamadı.';

/** The day already stands beside the sentence on screen. */
const withoutDay = (text?: string) => {
  const rest = text?.replace(/^(Pazartesi|Salı|Çarşamba|Perşembe|Cuma|Cumartesi|Pazar)( günü)?,? /, '');
  return rest && rest.charAt(0).toLocaleUpperCase('tr-TR') + rest.slice(1);
};

/**
 * Fits the AI's sentences onto the calculated expectations. An hour that was not calculated was
 * made up, and a missing line leaves a hole, so both are replaced by the calculated text.
 */
export function fitAnswer(answer: DayAnswer, local: DayReading, facts: string): DayReading {
  const hours = (text: string): string[] => text.match(/\b\d{1,2}[:.]\d{2}\b/g) ?? [];
  const known = new Set(hours(facts).map((h) => h.replace('.', ':')));
  const checked = (text: string | undefined, fallback: string) =>
    text && !hours(text).some((h) => !known.has(h.replace('.', ':').padStart(5, '0'))) ? text : fallback;
  const fill = (events: Expectation[]) => events.map((e) => ({ ...e, text: checked(withoutDay(answer[e.id]), e.text) }));
  return {
    opening: checked(answer.opening, local.opening),
    today: fill(local.today),
    week: fill(local.week),
    open: checked(answer.open, local.open),
    careful: checked(answer.careful, local.careful),
    nameLine: answer.nameLine || local.nameLine,
    question: answer.question || local.question,
  };
}

export async function loadDayReading(
  context: ReadingContext,
  surprise: ChartSurprise
): Promise<DayReading> {
  const { dossier, input, pulse, records } = context;
  const local: DayReading = {
    opening: surprise.story,
    today: pulse.todayEvents,
    week: pulse.weekEvents,
    open: pulse.today.open?.text ?? 'Bugün haritana belirgin bir destek düşmüyor; elindekini tamamla.',
    careful: pulse.today.careful?.text ?? '',
    nameLine: dossier.numerology.nameExpressionStory,
    question: 'Bu hafta neye dikkat etmeliyim?',
  };
  try {
    const answer = await postJson<DayAnswer>('/api/daily', {
      mode: 'day',
      isFirstVisit: records.length === 0,
      subject: `HARİTASINDAKİ NADİR DURUM:\n- Ekranda yazan cümle: "${surprise.headline}"\n- Veri: ${surprise.basis}${
        surprise.percent === undefined ? '' : `\n- Sıklığı: ${describeRarity(surprise.percent)}`
      }`,
      ...sharedReadingBody(context),
    });
    const reading = {
      ...fitAnswer(answer, local, describePulseForAi(pulse)),
      knownFacts: listKnownFacts(loadLifeProfile(input), records).join('|'),
    };
    saveReading('day', input, reading);
    return reading;
  } catch (err) {
    return { ...local, isLocal: true, notice: messageOf(err) };
  }
}

export interface DecisionAnswer {
  answer: string;
  how: string;
}

/** Puts the calculated answer into words. Null when the AI cannot; the calculation stands alone then. */
export async function explainDecision(
  context: ReadingContext,
  question: string,
  result: DecisionResult
): Promise<DecisionAnswer | null> {
  try {
    return await postJson<DecisionAnswer>('/api/daily', {
      mode: 'decide',
      subject: describeDecisionForAi(question, result),
      ...sharedReadingBody(context),
    });
  } catch {
    return null;
  }
}

export async function loadCardReading(context: ReadingContext, drawn: DailyCard): Promise<CardReading> {
  const { dossier, input, pulse } = context;
  const { card, isReversed } = drawn;
  const link = linkCardToDay(drawn, dossier);
  const today = getSavedReading<DayReading>('day', input);
  try {
    const reading = await postJson<CardReading>('/api/daily', {
      mode: 'card',
      subject: [
        `ÇEKİLEN KART: ${card.nameTr} (${isReversed ? 'Ters' : 'Düz'})`,
        `- Resimdeki semboller: ${card.symbolism}`,
        `- Anahtar kelimeler: ${(isReversed ? card.reversedKeywords : card.uprightKeywords).join(', ')}`,
        `- Haritadaki karşılığı: ${link.natal}`,
        link.today && `- Bugün aynı noktaya gelen etki: ${link.today}`,
        link.number && `- ${link.number}`,
        today && `- Ekranda yazan bugünkü öneriler (bunlara ters düşme, tekrar da etme): Yap: ${today.open} Yapma: ${today.careful}`,
        `- Bugünün şans sayısı ${link.luck.number}, rengi ${link.luck.color}${link.luck.hours ? `, en rahat saatleri ${link.luck.hours}` : ''} (ekranda ayrıca yazıyor)`,
      ]
        .filter(Boolean)
        .join('\n'),
      ...sharedReadingBody(context),
    });
    saveReading('card', input, reading);
    return reading;
  } catch (err) {
    const local = describeCardLocally(drawn, dossier, pulse);
    return {
      reading: local.text,
      doToday: local.doToday,
      avoid: local.avoid,
      sign: '',
      isLocal: true,
      notice: messageOf(err),
    };
  }
}
