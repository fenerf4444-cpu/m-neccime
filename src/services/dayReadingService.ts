import type { BirthInput, FortuneDossier } from '../types';
import { accountKey } from './accountStorage';
import { buildArchiveAiMemory, buildProfileKey, type ArchiveRecord } from './archiveMemoryService';
import { describeRarity, type ChartSurprise } from './chartSurpriseEngine';
import type { DailyCard } from './dailyCardService';
import {
  describeCardLocally,
  describePulseForAi,
  linkCardToDay,
  type DailyPulse,
} from './dailyPulseEngine';
import { postJson } from './streamingClient';

export interface DayReading {
  opening: string;
  today: string;
  open: string;
  careful: string;
  week: string;
  nameLine: string;
  question: string;
  /** Put together on the device because the AI could not answer. */
  isLocal?: boolean;
  notice?: string;
}

export interface CardReading {
  reading: string;
  doToday: string;
  avoid: string;
  sign: string;
  isLocal?: boolean;
  notice?: string;
}

const CACHE_KEY = 'muneccime_day_readings_v1';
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

/** The chart belongs in the key: correcting the birth time must not bring back the old reading. */
const entryKey = (kind: 'day' | 'card', input: BirthInput) =>
  [kind, buildProfileKey(input), input.timeUnknown ? '-' : input.birthTime, input.location.latitude].join('|');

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

interface ReadingContext {
  dossier: FortuneDossier;
  input: BirthInput;
  pulse: DailyPulse;
  records: ArchiveRecord[];
  accuracyCalibration: string;
}

/** The text of the day as one chat message. */
export const joinDayReading = (r: DayReading) => [r.opening, r.today, r.week].filter(Boolean).join('\n\n');

/** The rarest trait opens the first visit; later days take turns, so the app never opens the same way twice in a row. */
export function pickSurpriseIndex(count: number, records: ArchiveRecord[], now = new Date()): number {
  const first = records.at(-1);
  if (!first || count === 0) return 0;
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(first.createdAt).setHours(0, 0, 0, 0)) / 86400000);
  return Math.max(0, days) % count;
}

const sharedBody = ({ dossier, input, pulse, records, accuracyCalibration }: ReadingContext) => ({
  dossierText: dossier.promptDossierText,
  pulseText: describePulseForAi(pulse),
  archiveMemory: buildArchiveAiMemory(dossier, records, input),
  accuracyCalibration,
});

const messageOf = (err: unknown) =>
  err instanceof Error ? err.message : 'Yapay zekâ yorumu alınamadı.';

export function describeWeekLocally(pulse: DailyPulse): string {
  const dayName = (d: Date) => d.toLocaleDateString('tr-TR', { weekday: 'long' });
  return (
    [
      pulse.best && `En rahat günün ${dayName(pulse.best.date)}: ${pulse.best.open?.text}`,
      pulse.hardest && `En çok yoran gün ${dayName(pulse.hardest.date)}: ${pulse.hardest.careful?.text}`,
    ]
      .filter(Boolean)
      .join(' ') || 'Bu hafta haritanda günler birbirine yakın; tek bir gün öne çıkmıyor.'
  );
}

/** An hour the calculation did not give was made up; that line is replaced by the calculated one. */
export function withKnownHours(reading: DayReading, local: DayReading, facts: string): DayReading {
  const hours = (text: string): string[] => text.match(/\b\d{1,2}[:.]\d{2}\b/g) ?? [];
  const known = new Set(hours(facts).map((h) => h.replace('.', ':')));
  const checked = { ...reading };
  for (const field of ['opening', 'today', 'open', 'careful', 'week'] as const) {
    const text = checked[field];
    if (!text || hours(text).some((h) => !known.has(h.replace('.', ':').padStart(5, '0')))) {
      checked[field] = local[field];
    }
  }
  return checked;
}

export async function loadDayReading(
  context: ReadingContext,
  surprise: ChartSurprise
): Promise<DayReading> {
  const { dossier, input, pulse, records } = context;
  const local: DayReading = {
    opening: surprise.story,
    today: `${pulse.today.headline}.`,
    open: pulse.today.open?.text ?? 'Bugün haritana belirgin bir destek düşmüyor; elindekini tamamla.',
    careful: pulse.today.careful?.text ?? 'Bugün haritana belirgin bir zorlanma düşmüyor.',
    week: describeWeekLocally(pulse),
    nameLine: dossier.numerology.nameExpressionStory,
    question: 'Bu hafta neye dikkat etmeliyim?',
  };
  try {
    const reading = await postJson<DayReading>('/api/daily', {
      mode: 'day',
      isFirstVisit: records.length === 0,
      subject: `HARİTASINDAKİ NADİR DURUM:\n- Ekranda yazan cümle: "${surprise.headline}"\n- Veri: ${surprise.basis}${
        surprise.percent === undefined ? '' : `\n- Sıklığı: ${describeRarity(surprise.percent)}`
      }`,
      ...sharedBody(context),
    });
    const checked = withKnownHours(reading, local, describePulseForAi(pulse));
    saveReading('day', input, checked);
    return checked;
  } catch (err) {
    return {
      ...local,
      isLocal: true,
      notice: messageOf(err),
    };
  }
}

export async function loadCardReading(context: ReadingContext, drawn: DailyCard): Promise<CardReading> {
  const { dossier, input, pulse } = context;
  const { card, isReversed } = drawn;
  const link = linkCardToDay(drawn, dossier);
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
      ]
        .filter(Boolean)
        .join('\n'),
      ...sharedBody(context),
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
