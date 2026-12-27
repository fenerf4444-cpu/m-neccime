import type { FortuneDossier } from '../types';
import {
  describeWindowAdvice,
  describeWindowBasis,
  findTransitWindows,
  getNatalPoints,
  windowWeight,
  type TransitWindow,
} from './personalSignalEngine';

/**
 * "Önce bana sor": the person asks before doing something, and the answer is worked out from the
 * contacts between today's sky and the points of their chart that the subject belongs to.
 */

export type DecisionTopic =
  | 'message' | 'money' | 'work' | 'sign' | 'talk' | 'meet' | 'travel' | 'general';
export type Verdict = 'go' | 'careful' | 'wait';

export const DECISION_TOPICS: { id: DecisionTopic; label: string; question: string }[] = [
  { id: 'message', label: 'Mesaj atmak', question: 'Ona şimdi mesaj atayım mı?' },
  { id: 'money', label: 'Para harcamak', question: 'Bugün bu parayı harcayayım mı?' },
  { id: 'work', label: 'İş için adım atmak', question: 'İşle ilgili bu adımı bugün atayım mı?' },
  { id: 'sign', label: 'İmza atmak', question: 'Bu imzayı bugün atayım mı?' },
  { id: 'talk', label: 'Zor bir konuşma', question: 'Bu zor konuşmayı bugün yapayım mı?' },
  { id: 'meet', label: 'Buluşmak', question: 'Bugün buluşmaya gideyim mi?' },
  { id: 'travel', label: 'Yola çıkmak', question: 'Bugün yola çıkayım mı?' },
];

const POINTS: Record<DecisionTopic, TransitWindow['natalId'][]> = {
  message: ['mercury', 'venus', 'moon'],
  money: ['venus', 'jupiter', 'saturn'],
  work: ['sun', 'mc', 'mars', 'saturn'],
  sign: ['mercury', 'saturn', 'jupiter'],
  talk: ['mercury', 'mars', 'moon'],
  meet: ['venus', 'asc', 'moon'],
  travel: ['mercury', 'jupiter', 'sun'],
  general: ['sun', 'moon', 'mercury'],
};

/** Subjects where a wrong or late detail costs most while Mercury moves backwards. */
const MERCURY_TOPICS: DecisionTopic[] = ['message', 'sign', 'travel', 'talk'];

const TOPIC_WORDS: [DecisionTopic, RegExp][] = [
  ['sign', /imza|sözleşme|kontrat|evrak|tapu|noter|kira/],
  ['message', /mesaj|yazayım|yazsam|arayayım|arasam|aramalı|cevap ver|engel/],
  ['travel', /yola|yolculuk|seyahat|tatil|uçak|bilet|taşın/],
  ['money', /para|harca|satın|alışveriş|alayım|alsam|borç|satayım|satsam|öde/],
  ['work', /(^|[^\p{L}])iş(e|i|im|ten|te|le|ler)?($|[^\p{L}])|başvur|mülakat|görüşme|patron|zam(?!an)|istifa|terfi|proje|sınav/u],
  ['meet', /buluş|randevu|görüş|davet|tanış|parti|dışarı/],
  ['talk', /konuş|söyle|itiraf|tartış|yüzleş|özür|barış/],
];

export function topicOf(question: string): DecisionTopic {
  const text = question.toLocaleLowerCase('tr-TR');
  return TOPIC_WORDS.find(([, words]) => words.test(text))?.[0] ?? 'general';
}

/** Questions a chart must not decide. The person is told who can. */
const NOT_FOR_A_CHART: [RegExp, string][] = [
  [
    /intihar|canıma kıy|kendimi öldür|kendime zarar|yaşamak istemi|ölmek isti|ölsem/,
    'Bunu haritana sormayalım, çünkü sen bundan çok daha önemlisin. Şu an tehlikedeysen ya da kendine zarar vermekten korkuyorsan 112\'yi ara ve güvendiğin birine hemen "yanımda kal" de. Yalnız taşımak zorunda değilsin.',
  ],
  [
    /şiddet|dövü|tehdit ed|korkuyorum ondan/,
    'Güvenliğin haritadan önce gelir. Tehlikedeysen 112\'yi ara. ALO 183 Sosyal Destek Hattı günün her saati açık.',
  ],
  [
    /ilaç|ilac|ameliyat|tedavi|doktor|hamile|kürtaj|hastal|kanser|tümör|tahlil|teşhis|aşı ol|diyet|bebek aldır|sa[ğg]l[ıi]([ğg]|k(?![lç]))/,
    'Sağlık kararını harita vermez. Bunu doktorunla konuş; istersen o konuşmaya hazırlanman için uygun bir zaman sorabilirsin.',
  ],
  [
    /kumar|bahis|iddaa|kripto|bitcoin|borsa|hisse (sened|al|sat)|kredi çek|bütün param|tüm param/,
    'Paranın kazanıp kaybedeceği haritadan okunmaz, bu yüzden evet ya da hayır demiyorum. Kaybetmeyi kaldıramayacağın parayla bu adımı atma.',
  ],
  [
    /boşan|dava|mahkeme|şikayet|avukat/,
    'Bu kadar büyük ve hukuki bir kararı tek bir güne bakarak veremeyiz. Önce bir avukata danış; bana o konuşma için uygun günü sorabilirsin.',
  ],
];

export function redirectFor(question: string): string | null {
  const text = question.toLocaleLowerCase('tr-TR');
  return NOT_FOR_A_CHART.find(([words]) => words.test(text))?.[1] ?? null;
}

/** Steps that are hard to undo never get a plain "do it" from one day's sky. */
export const isBigStep = (question: string): boolean =>
  /istifa|evlen|nişan|ayrıl|taşın|araba|(^|\s)ev(i|imi)?\s+(al|sat)|terk|birikim/.test(
    question.toLocaleLowerCase('tr-TR')
  );

export interface DecisionResult {
  topic: DecisionTopic;
  verdict: Verdict;
  headline: string;
  /** Plain reasons, strongest first. */
  reasons: string[];
  /** What to mind while doing it. */
  advice: string;
  /** A better time in the next two weeks, when there is one. */
  better?: string;
  basis: string[];
}

const REASON: Record<TransitWindow['natalId'], { good: string; bad: string }> = {
  sun: { good: 'Bugün ne istediğini biliyorsun ve bu belli oluyor.', bad: 'Bugün kararını savunmak zorunda kalabilirsin.' },
  moon: { good: 'Bugün için rahat; duygunla kavga etmiyorsun.', bad: 'Bugün kolay kırılıyorsun, küçük bir söz büyür.' },
  mercury: { good: 'Bugün söylediğin kolay anlaşılıyor.', bad: 'Söylediğin bugün yanlış yere çekilebilir.' },
  venus: { good: 'Karşındaki bugün sana daha yumuşak.', bad: 'Beklediğin karşılığı bugün alamayabilirsin.' },
  mars: { good: 'Başlayacak ve bitirecek gücün var.', bad: 'Bugün sabrın kısa, acele ettiğin yerde hata çıkar.' },
  jupiter: { good: 'Şartlar bugün senin lehine esniyor.', bad: 'Bugün işi olduğundan kolay görüyorsun.' },
  saturn: { good: 'Bugün verdiğin söz tutulur, attığın adım kalıcı olur.', bad: 'Bu adımın yükü bugün göründüğünden ağır.' },
  asc: { good: 'İlk izlenimin bugün işini kolaylaştırıyor.', bad: 'Tavrın bugün yanlış okunabilir.' },
  mc: { good: 'İş yerinde bugün gözler sende ve bu iyi.', bad: 'İşte bugün üzerindeki baskı artıyor.' },
};

const DAY_MS = 86400000;
const HEADLINE: Record<Verdict, string> = { go: 'Yap', careful: 'Yap ama acele etme', wait: 'Bugün yapma' };
const HEAVY = ['mars', 'saturn', 'uranus', 'neptune', 'pluto'];
const LOCALE = 'tr-TR';

const directionOf = (w: TransitWindow) =>
  w.kind === 'hard' ? -1 : w.kind === 'soft' ? 1 : HEAVY.includes(w.transitId) ? -1 : 0.5;

const hour = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });

export function decide(
  dossier: FortuneDossier,
  topic: DecisionTopic,
  now = new Date(),
  isBigStep = false
): DecisionResult {
  const wanted = POINTS[topic];
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate).filter((p) =>
    wanted.includes(p.id)
  );
  const from = new Date(now.getTime() - 3 * DAY_MS);
  const to = new Date(now.getTime() + 15 * DAY_MS);
  const windows = [
    ...findTransitWindows(points, ['sun', 'mercury', 'venus', 'mars'], from, to, 0.25, 1.5),
    ...findTransitWindows(points, ['jupiter', 'saturn', 'uranus'], from, to, 1, 1),
    ...findTransitWindows(points, ['moon'], now, to, 1 / 24, 2),
  ];

  const dayOf = (offset: number) => {
    const start = new Date(now);
    if (offset > 0) start.setHours(8, 0, 0, 0);
    start.setDate(start.getDate() + offset);
    const end = new Date(start);
    end.setHours(23, 0, 0, 0);
    return { start: start.getTime(), end: Math.max(end.getTime(), start.getTime() + 3600000) };
  };
  const during = (offset: number) => {
    const { start, end } = dayOf(offset);
    return windows
      .filter((w) => w.end.getTime() >= start && w.start.getTime() <= end)
      .map((w) => {
        const away = Math.abs(w.peak.getTime() - (start + end) / 2) / DAY_MS;
        // Slow planets colour the whole fortnight; they must not outweigh the day itself.
        const weight = Math.min(3, windowWeight(w)) / (1 + Math.max(0, away - 0.5));
        return { w, score: directionOf(w) * weight };
      })
      .sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  };
  const total = (offset: number) => during(offset).reduce((n, x) => n + x.score, 0);

  const isBackward =
    MERCURY_TOPICS.includes(topic) &&
    Boolean(dossier.todayTransits.find((p) => p.id === 'mercury')?.isRetrograde);
  const today = during(0);
  const score = total(0) - (isBackward ? 1.5 : 0);
  const verdict: Verdict = score >= 1 && !isBigStep ? 'go' : score <= -1 ? 'wait' : 'careful';

  const ranked = Array.from({ length: 13 }, (_, i) => ({ offset: i + 1, score: total(i + 1) })).sort(
    (a, b) => b.score - a.score || a.offset - b.offset
  );
  const best = ranked[0];
  let better: string | undefined;
  if (verdict !== 'go' && best.score >= 1 && best.score > score + 0.5) {
    const { start, end } = dayOf(best.offset);
    const moon = during(best.offset).find(
      ({ w }) =>
        w.transitId === 'moon' && w.kind === 'soft' &&
        Math.min(w.end.getTime(), end) - Math.max(w.start.getTime(), start) >= 3600000
    );
    const day = new Date(start).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
    better = moon
      ? `${day}, ${hour(Math.max(moon.w.start.getTime(), start))}–${hour(Math.min(moon.w.end.getTime(), end))} arası`
      : day;
  }

  // Reasons that point the same way as the answer come first, so the two never seem to clash.
  const lean = verdict === 'go' ? 1 : verdict === 'wait' ? -1 : 0;
  const ordered = [
    ...today.filter((x) => lean === 0 || Math.sign(x.score) === lean),
    ...today.filter((x) => lean !== 0 && Math.sign(x.score) !== lean),
  ];
  const seen = new Set<string>();
  const top = ordered.filter((x) => !seen.has(x.w.natalId) && seen.add(x.w.natalId)).slice(0, 2);
  return {
    topic,
    verdict,
    headline: HEADLINE[verdict],
    reasons: [
      ...(isBigStep ? ['Bu geri dönmesi zor bir adım; tek bir güne bakarak acele etme.'] : []),
      ...top.map((x) => REASON[x.w.natalId][x.score > 0 ? 'good' : 'bad']),
      ...(isBackward ? ['Merkür geri gidiyor; yazılan ve konuşulan şeyler bu günlerde daha kolay karışıyor.'] : []),
      ...(top.length === 0 && !isBackward ? ['Bugün bu konuya dokunan güçlü bir etki yok; karar tamamen sende.'] : []),
    ],
    advice: top[0] ? describeWindowAdvice(top[0].w) : 'Hazırsan yap, değilsen bekletmenin bir zararı yok.',
    better,
    basis: [
      ...top.map((x) => describeWindowBasis(x.w)),
      ...(isBackward ? ['Merkür bugün gökyüzünde geri hareket ediyor'] : []),
    ],
  };
}

/** The answers of the day for every subject, so the reading of the day never says the opposite. */
export function describeDecisionsForAi(dossier: FortuneDossier): string {
  return `BUGÜN HANGİ İŞ UYGUN:\n${DECISION_TOPICS.map((t) => `- ${t.label}: ${decide(dossier, t.id).headline}`).join('\n')}`;
}

export function describeDecisionForAi(question: string, result: DecisionResult): string {
  return [
    `SORU: ${question}`,
    `HESAPLANAN KARAR: ${result.headline}`,
    ...result.reasons.map((r) => `- Neden: ${r}`),
    ...result.basis.map((b) => `- Veri: ${b}`),
    `- Öneri: ${result.advice}`,
    result.better && `- Daha uygun zaman: ${result.better}`,
  ]
    .filter(Boolean)
    .join('\n');
}
