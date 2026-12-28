import type { BirthInput, DrawnCardState, FortuneDossier } from '../types';
import { analyzeTarotResonance } from './deepSynthesisEngine';
import type { PersonalSignal } from './personalSignalEngine';
import { buildTimeframeForecasts, type TimeframeForecast } from './timeframeForecastEngine';

type TopicId = 'love' | 'money' | 'career' | 'family' | 'study' | 'health' | 'friends';

export interface Topic {
  id: TopicId;
  label: string;
  pattern: RegExp;
  points: string[];
  houses: number[];
}

/** Turkish letters are not word characters for \b, so the start of a word is spelled out. */
const words = (stems: string) => new RegExp(`(?:^|[^a-zçğıöşü])(?:${stems})`);

// The first match wins, so the narrower subjects come before the wide ones.
const TOPICS: Topic[] = [
  {
    id: 'love',
    label: 'Aşk ve ilişki',
    pattern: words('aşk|sevg|sevd|sevi[yl]|ilişki|evlen|evlilik|nişan|partner|flört|kalbim|gönül|eşim|boşan|ayrıl|barış|eski sevg|uyum'),
    points: ['venus', 'moon'],
    houses: [5, 7],
  },
  {
    id: 'health',
    label: 'Ruh hâli ve enerji',
    pattern: words('sağlı|hasta|yorgun|uyku|uyuya|stres|kaygı|bedenim|enerjim|mutsuz|üzgün|moral|ruh h[aâ]l|keyfim|bunal'),
    points: ['mars', 'moon'],
    houses: [6, 1],
  },
  {
    id: 'study',
    label: 'Eğitim ve yolculuk',
    pattern: words('sınav|okul|ders|üniversite|eğitim|yurt ?dış|seyahat|yolculuk|tatil|vize|mahkeme|dava'),
    points: ['mercury', 'jupiter'],
    houses: [9, 3],
  },
  {
    id: 'money',
    label: 'Para',
    pattern: words('para(?!lel)|maaş|borç|borc|kazan|yatırım|kredi|zengin|gelirim|maddi|miras|ev al|araba'),
    points: ['venus', 'jupiter'],
    houses: [2, 8],
  },
  {
    id: 'career',
    label: 'İş ve kariyer',
    pattern: words('iş(?!te(?![nk])|aret)|kariyer|terfi|patron|meslek|mesleğ|müdür|istifa|şirket|proje|başar'),
    points: ['mc', 'sun', 'saturn'],
    houses: [10, 6],
  },
  {
    id: 'family',
    label: 'Aile ve ev',
    pattern: words('aile|annem|anne|babam|baba|kardeş|çocu|bebek|hamile|taşın|evim|evde|yuva'),
    points: ['moon', 'saturn'],
    houses: [4],
  },
  {
    id: 'friends',
    label: 'Arkadaşlar ve çevre',
    pattern: words('arkadaş|dost|çevrem|komşu|düşman|kıskan|yalnız'),
    points: ['mercury', 'jupiter'],
    houses: [11, 3],
  },
];

type Span = 'past' | 'day' | 'week' | 'month' | 'year';

const SPANS: { id: Span; pattern: RegExp }[] = [
  { id: 'past', pattern: words('geçmiş|geçen|önceden|eskiden|yaşadı') },
  { id: 'day', pattern: words('bugün|bu gece|bu akşam|şu an') },
  { id: 'week', pattern: words('hafta|yarın|birkaç gün') },
  { id: 'month', pattern: words('bu ay(?!r)|önümüzdeki ay|gelecek ay(?!r)|aylık') },
  { id: 'year', pattern: words('yıl|sene|2\\d{3}|ne zaman|gelecek|ileride') },
];

/** How far ahead a period reaches, in days. */
const SPAN_DAYS: Partial<Record<Span, number>> = { day: 1, week: 7, month: 30, year: 365 };
const DAY_MS = 86400000;

const FORECAST_INDEX: Partial<Record<Span, number>> = { day: 0, week: 1, month: 2, year: 3 };

export function readQuestion(question: string): { topic?: Topic; span?: Span } {
  const text = question.toLocaleLowerCase('tr-TR');
  return {
    topic: TOPICS.find((t) => t.pattern.test(text)),
    span: SPANS.find((s) => s.pattern.test(text))?.id,
  };
}

/** How directly a signal speaks about the subject; 0 means it does not. */
function relevance(signal: PersonalSignal, topic: Topic): number {
  const points = signal.window ? [signal.window.natalId] : signal.planetIds;
  const byPoint = points.some((p) => topic.points.includes(p));
  const byHouse = signal.window && topic.houses.includes(signal.window.natalHouse ?? 0);
  return (byPoint ? 1 : 0) + (byHouse ? 2 : 0);
}

export function signalsAbout(dossier: FortuneDossier, topic?: Topic, span?: Span): PersonalSignal[] {
  const { past, current, upcoming, natal } = dossier.signals;
  const days = span && SPAN_DAYS[span];
  const dated = days
    ? [...current, ...upcoming].filter((s) => s.window!.start.getTime() <= Date.now() + days * DAY_MS)
    : span === 'past'
    ? past
    : [...current, ...upcoming, ...past];
  const pool = [...dated, ...natal];
  if (!topic) return pool.sort((a, b) => b.weight - a.weight);
  return pool
    .map((signal) => ({ signal, score: relevance(signal, topic) }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        Number(Boolean(b.signal.window)) - Number(Boolean(a.signal.window)) ||
        b.score - a.score ||
        b.signal.weight - a.signal.weight
    )
    .map((x) => x.signal);
}

/** Signals nobody has heard yet come first; after that the one told longest ago. */
function leastTold(signals: PersonalSignal[], told: string[]): PersonalSignal[] {
  return signals
    .map((signal, order) => ({ signal, order, last: told.lastIndexOf(signal.title) }))
    .sort((a, b) => a.last - b.last || a.order - b.order)
    .map((x) => x.signal);
}

/** The forecast of the period a question names, if it names one. */
export function spanForecast(
  dossier: FortuneDossier,
  birthInput: BirthInput,
  span?: Span
): TimeframeForecast | null {
  const index = span && FORECAST_INDEX[span];
  return index === undefined ? null : buildTimeframeForecasts(birthInput, dossier)[index];
}

export interface LocalAnswer {
  text: string;
  basis: string;
  title: string;
  planetIds: string[];
  houseNumbers: number[];
}

/**
 * Answers a typed question from the chart alone. Returns null when neither a subject nor a
 * time is recognised and there is nothing new to say about the chart.
 */
export function answerQuestion(
  dossier: FortuneDossier,
  question: string,
  told: string[],
  birthInput?: BirthInput
): LocalAnswer | null {
  const { topic, span } = readQuestion(question);
  const about = signalsAbout(dossier, topic, span);
  const fresh = leastTold(about, told);
  const first = fresh[0];
  // Another pass of the same transit would only say the same thing twice.
  const second = fresh.find(
    (s) => s !== first && (!s.window || s.window.natalId !== first.window?.natalId)
  );
  const forecast = birthInput ? spanForecast(dossier, birthInput, span) : null;
  if (!first && !forecast) return null;

  const parts: (string | undefined)[] = [];
  const basis: string[] = [];
  if (topic && first) {
    parts.push(
      about.some((s) => s.window)
        ? `${topic.label} konusunda haritanda öne çıkanlar:`
        : `${topic.label} konusunda ${
            span ? 'sorduğun dönemde' : 'bu dönemde'
          } haritana tarihli güçlü bir etki düşmüyor; aşağıdaki doğum haritandan geliyor.`
    );
  }
  // A question about a period is answered by that period, a question about a subject by the subject.
  if (forecast && (!topic || !first)) {
    parts.push(forecast.everydayMeaning, forecast.watchOut, forecast.trackablePrediction);
    basis.push(...forecast.basis);
  } else {
    parts.push(first?.story, second?.story, first?.advice);
    basis.push(...[first, second].flatMap((s) => (s ? [s.basis] : [])));
  }
  return {
    text: [...new Set(parts)].filter(Boolean).join('\n\n'),
    basis: [...new Set(basis)].join(' | '),
    title: forecast && (!topic || !first) ? forecast.headline : first.title,
    planetIds: first?.planetIds ?? [],
    houseNumbers: first?.houseNumbers ?? [],
  };
}

const isHard = (s: PersonalSignal) => s.window?.kind === 'hard' || s.basis.includes(' kare ');

/** The mirror page without the AI: the same fields, filled from the chart. */
export function buildLocalMirror(dossier: FortuneDossier, question: string) {
  const { topic } = readQuestion(question);
  const { lead, upcoming, natal, numerology } = dossier.signals;
  const about = signalsAbout(dossier, topic);
  const hard = about.find(isHard) ?? natal.find(isHard) ?? lead;
  const character = natal.find((s) => s !== hard) ?? lead;
  const ahead = about.filter((s) => upcoming.includes(s));
  const moves = (ahead.length > 0 ? ahead : upcoming).slice(0, 3);
  return {
    mirrorStance: character.story,
    bluntTruth: hard.story,
    futureMoves: moves.map((s) => s.story),
    beneficialAdvice: [...new Set(moves.map((s) => s.advice))].filter((a) => a && a !== hard.advice),
    redLine: hard.advice,
    closingLine: numerology[0]?.story ?? '',
  };
}

/** The tarot page without the AI: card meanings tied to the houses and numbers of this chart. */
export function buildLocalTarotReading(
  dossier: FortuneDossier,
  cards: DrawnCardState[],
  spreadName: string,
  question: string
) {
  const links = analyzeTarotResonance(cards, dossier).cards;
  const { topic } = readQuestion(question);
  const about = signalsAbout(dossier, topic);
  const lead = about[0] ?? dossier.signals.lead;
  const next = about.find((s) => dossier.signals.upcoming.includes(s) && s !== lead);
  const reversed = cards.filter((c) => c.isReversed);
  return {
    headline: `${spreadName} Okuması`,
    overallVerdict: lead.story,
    cardReadings: cards.map((c, i) => ({
      positionTitle: c.position.titleTr,
      cardNameTr: c.card.nameTr,
      meaningForUser: c.isReversed ? c.card.reversedMeaning : c.card.uprightMeaning,
      actionCue: `Haritanda ${links[i].matchedAstroTarget} ile eşleşiyor.`,
    })),
    natalBridge: lead.basis,
    futureTrajectory: next?.story ?? '',
    concreteActions: [...new Set([lead.advice, next?.advice])].filter((a): a is string => Boolean(a)),
    warning:
      reversed.length > 0
        ? `Ters gelen kart: ${reversed.map((c) => c.card.nameTr).join(', ')}. O konuda acele karar verme.`
        : '',
  };
}
