import type { BirthInput, FortuneDossier } from '../types';
import { accountKey } from './accountStorage';
import {
  OWN_LABELS,
  buildArchiveAiMemory,
  buildProfileKey,
  listToldFacts,
  type ArchiveRecord,
  isDream,
} from './archiveMemoryService';
import { readQuestion } from './localQuestionEngine';

/**
 * What the person tells about their life when the app asks, and what their own questions show they
 * care about. Every reading gets it, so the same sky is told differently to a student and to a
 * parent. Kept on this device only.
 */

export type LifeTopic = 'love' | 'career' | 'family' | 'money' | 'self';

export interface LifeQuestion {
  /** A question of ours, or the text itself when the AI asked it. */
  id: string;
  text: string;
  options: string[];
  /** Why it is asked now, in the person's terms. */
  reason?: string;
  /** Only the person's own words make sense here. */
  isOpen?: boolean;
}

interface BankQuestion {
  id: string;
  topic: LifeTopic;
  text: string;
  /** What the person taps, and how it is remembered. */
  options: Record<string, string>;
  isOpen?: boolean;
  /** Stands before an answer in the person's own words. */
  factLabel?: string;
  minAge?: number;
  /** Asked only after these answers to an earlier question. */
  after?: [id: string, labels: string[]];
  /** Something the person already said in the chat that answers it. */
  knownBy?: RegExp;
  /** Answers that tend to change; they are asked about again after a month. */
  passing?: string[];
}

const BANK: BankQuestion[] = [
  {
    id: 'work',
    topic: 'career',
    text: 'Günlerin nasıl geçiyor?',
    options: {
      'Bir işte çalışıyorum': 'Bir işte çalışıyor',
      'Kendi işim var': 'Kendi işi var',
      Öğrenciyim: 'Öğrenci',
      'İş arıyorum': 'İş arıyor',
      'Ev ve aileyle ilgileniyorum': 'Ev ve aileyle ilgileniyor',
      Emekliyim: 'Emekli',
    },
    knownBy: /öğrenci|emekli|iş arıyor|çalışıyor|kendi işi/i,
    passing: ['İş arıyorum'],
  },
  {
    id: 'love',
    topic: 'love',
    text: 'Hayatında biri var mı?',
    options: {
      Evliyim: 'Evli',
      'Sevgilim var': 'Sevgilisi var',
      'Yeni biri var': 'Hayatına yeni biri girdi',
      'Kimse yok': 'Hayatında kimse yok',
      'Yeni ayrıldım': 'Yeni ayrıldı',
    },
    minAge: 18,
    knownBy: /evli|nişanlı|sevgilisi|bekar|bekâr|boşan|ayrıl/i,
    passing: ['Yeni biri var', 'Yeni ayrıldım'],
  },
  {
    id: 'home',
    topic: 'family',
    text: 'Evde kiminle yaşıyorsun?',
    options: {
      Ailemle: 'Ailesiyle yaşıyor',
      'Eşim ya da sevgilimle': 'Eşi ya da sevgilisiyle yaşıyor',
      Yalnız: 'Yalnız yaşıyor',
      'Ev arkadaşımla': 'Ev arkadaşıyla yaşıyor',
    },
    knownBy: /yaşıyor/i,
  },
  {
    id: 'job',
    topic: 'career',
    text: 'Mesleğin ne?',
    factLabel: 'Mesleği',
    options: {},
    isOpen: true,
    after: ['work', ['Bir işte çalışıyorum', 'Kendi işim var', 'Emekliyim', 'İş arıyorum']],
    knownBy: /mesle|öğretmen|mühendis|hemşire|doktor|esnaf|memur/i,
  },
  {
    id: 'study',
    topic: 'career',
    text: 'Ne okuyorsun ya da hangi sınava hazırlanıyorsun?',
    factLabel: 'Okuduğu',
    options: {},
    isOpen: true,
    after: ['work', ['Öğrenciyim']],
  },
  {
    id: 'kids',
    topic: 'family',
    text: 'Çocuğun var mı?',
    options: { 'Bir çocuğum var': 'Bir çocuğu var', 'Birden fazla var': 'Birden fazla çocuğu var', Yok: 'Çocuğu yok' },
    minAge: 22,
    knownBy: /çocuğu|çocuk|oğlu|kızı/i,
  },
  {
    id: 'workFeel',
    topic: 'career',
    text: 'İşin bu ara sana nasıl geliyor?',
    options: {
      Seviyorum: 'İşini seviyor',
      'Beni yoruyor': 'İşi onu yoruyor',
      'Ayrılmayı düşünüyorum': 'İşinden ayrılmayı düşünüyor',
    },
    after: ['work', ['Bir işte çalışıyorum', 'Kendi işim var']],
    passing: ['Beni yoruyor', 'Ayrılmayı düşünüyorum'],
  },
  {
    id: 'mind',
    topic: 'self',
    text: 'Bu ara aklını en çok ne meşgul ediyor?',
    options: {
      Para: 'Aklı en çok parada',
      'İş ya da okul': 'Aklı en çok işinde ya da okulunda',
      Aşk: 'Aklı en çok aşkta',
      Ailem: 'Aklı en çok ailesinde',
      'Kendi geleceğim': 'Aklı en çok kendi geleceğinde',
    },
    passing: ['Para', 'İş ya da okul', 'Aşk', 'Ailem', 'Kendi geleceğim'],
  },
  {
    id: 'upset',
    topic: 'self',
    text: 'Canın sıkılınca ilk ne yaparsın?',
    options: {
      'İçime atarım': 'Canı sıkılınca içine atıyor',
      'Birine anlatırım': 'Canı sıkılınca birine anlatıyor',
      Sinirlenirim: 'Canı sıkılınca sinirleniyor',
      'Kendimi işe veririm': 'Canı sıkılınca kendini işe veriyor',
    },
  },
  {
    id: 'choice',
    topic: 'self',
    text: 'Zor bir kararı nasıl verirsin?',
    options: {
      'Hemen veririm': 'Zor kararı hemen veriyor',
      'Günlerce düşünürüm': 'Zor kararı günlerce düşünüyor',
      'Birine danışırım': 'Zor kararda birine danışıyor',
      Ertelerim: 'Zor kararı erteliyor',
    },
  },
  {
    id: 'moneyWay',
    topic: 'money',
    text: 'Elin parayla nasıl?',
    options: {
      'Biriktiririm': 'Para biriktiriyor',
      'Harcamayı severim': 'Para harcamayı seviyor',
      'Ay sonunu zor getiriyorum': 'Ay sonunu zor getiriyor',
    },
    minAge: 18,
    passing: ['Ay sonunu zor getiriyorum'],
  },
  {
    id: 'wish',
    topic: 'self',
    text: 'Bu yıl olmasını en çok istediğin şey ne?',
    factLabel: 'Bu yıl en çok istediği',
    options: {},
    isOpen: true,
  },
];

const BY_ID = new Map(BANK.map((q) => [q.id, q]));

interface LifeAnswer {
  question: string;
  answer: string;
  at: number;
}

export interface LifeProfile {
  answers: Record<string, LifeAnswer>;
  /** When each question was passed over. */
  skips: Record<string, number>;
}

/** Stands before a question that is asked again after the person told something about themself. */
export const ASK_AGAIN = 'Buna göre yeniden bak:';

export const LIFE_KEY = 'muneccime_life_profile_v1';
const DAY_MS = 86400000;
const MAX_ANSWERS = 40;
const SKIP_DAYS = 30;
const PASSING_DAYS = 30;
/** After this many refusals in a day the app stops asking until tomorrow. */
const SKIPS_PER_DAY = 2;

function readAll(): Record<string, LifeProfile> {
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(LIFE_KEY)) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadLifeProfile(input: BirthInput): LifeProfile {
  const saved = readAll()[buildProfileKey(input)];
  return { answers: saved?.answers ?? {}, skips: saved?.skips ?? {} };
}

function save(input: BirthInput, profile: LifeProfile): LifeProfile {
  try {
    const all = readAll();
    all[buildProfileKey(input)] = profile;
    localStorage.setItem(accountKey(LIFE_KEY), JSON.stringify(all));
  } catch {
    // Without storage the answers last as long as this visit.
  }
  return profile;
}

export function answerLifeQuestion(
  input: BirthInput,
  question: Pick<LifeQuestion, 'id' | 'text'>,
  answer: string,
  now = Date.now()
): LifeProfile {
  const { answers, skips } = loadLifeProfile(input);
  const next = { ...answers, [question.id]: { question: question.text, answer: answer.trim().slice(0, 120), at: now } };
  // A follow-up to an answer that no longer holds would contradict the new one.
  for (const q of BANK) {
    if (q.after?.[0] === question.id && !q.after[1].includes(answer)) delete next[q.id];
  }
  const newest = Object.entries(next)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_ANSWERS);
  return save(input, { answers: Object.fromEntries(newest), skips });
}

export function skipLifeQuestion(input: BirthInput, id: string, now = Date.now()): LifeProfile {
  const { answers, skips } = loadLifeProfile(input);
  return save(input, { answers, skips: { ...skips, [id]: now } });
}

export const clearLifeProfile = (input: BirthInput): LifeProfile =>
  save(input, { answers: {}, skips: {} });

const toFact = (id: string, a: LifeAnswer): string =>
  BY_ID.get(id)?.options[a.answer] ??
  (BY_ID.get(id)?.factLabel ? `${BY_ID.get(id)!.factLabel}: ${a.answer}` : `${a.question} ${a.answer}`);

/** Everything known from the person: the answers given here first, then what they said in the chat. */
export function listKnownFacts(profile: LifeProfile, records: ArchiveRecord[]): string[] {
  const asked = Object.entries(profile.answers)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id, a]) => toFact(id, a));
  return [...new Set([...asked, ...listToldFacts(records)])];
}

export function forgetLifeFact(input: BirthInput, fact: string): LifeProfile {
  const { answers, skips } = loadLifeProfile(input);
  return save(input, {
    answers: Object.fromEntries(Object.entries(answers).filter(([id, a]) => toFact(id, a) !== fact)),
    skips,
  });
}

function ageOf(input: BirthInput, now: number): number {
  return (now - new Date(input.birthDate).getTime()) / (365.25 * DAY_MS);
}

export interface Interest {
  topic: string;
  label: string;
  count: number;
  last: ArchiveRecord;
}

/** The subjects of the person's own questions, the most asked first. */
export function readInterests(records: ArchiveRecord[]): Interest[] {
  const found = new Map<string, Interest>();
  for (const r of records) {
    if (isDream(r) || OWN_LABELS.includes(r.question) || r.question.includes(ASK_AGAIN)) continue;
    const { topic } = readQuestion(r.question);
    if (!topic) continue;
    const known = found.get(topic.id);
    if (known) known.count++;
    else found.set(topic.id, { topic: topic.id, label: topic.label, count: 1, last: r });
  }
  return [...found.values()].sort((a, b) => b.count - a.count);
}

const TOPIC_OF: Record<string, LifeTopic> = {
  love: 'love', career: 'career', study: 'career', money: 'money', family: 'family', friends: 'self', health: 'self',
};
const AREA_TOPIC: Record<string, LifeTopic> = {
  'Aşk ve para': 'love', Yakınların: 'family', İş: 'career', Kararların: 'career', Sorumluluklar: 'career',
};
const TOPIC_NAME: Record<LifeTopic, string> = {
  love: 'aşkı', career: 'işini', family: 'aileni', money: 'parayı', self: 'kendini',
};

interface NextQuestionOptions {
  /** What the person just asked about; a question on that subject comes first. */
  about?: string;
  /** The calculated subjects of today, the first being the strongest. */
  todayAreas?: string[];
  now?: number;
}

/**
 * The most useful thing to ask now: about the subject on the table, then about what today's sky
 * touches, then about what the person keeps asking. Null when nothing is worth asking.
 */
export function nextLifeQuestion(
  input: BirthInput,
  profile: LifeProfile,
  records: ArchiveRecord[],
  { about = '', todayAreas = [], now = Date.now() }: NextQuestionOptions = {}
): LifeQuestion | null {
  if (isTiredOfQuestions(profile, now)) return null;
  const told = listToldFacts(records);
  const age = ageOf(input, now);
  const aboutTopic = TOPIC_OF[readQuestion(about).topic?.id ?? ''];
  const interest = readInterests(records)[0];
  const interestTopic = interest && interest.count > 1 ? TOPIC_OF[interest.topic] : undefined;
  const todayTopic = todayAreas.map((a) => AREA_TOPIC[a]).find(Boolean);

  const open = BANK.flatMap((q, order) => {
    if (age < (q.minAge ?? 0)) return [];
    if (now - (profile.skips[q.id] ?? 0) < SKIP_DAYS * DAY_MS) return [];
    if (q.after && !q.after[1].includes(profile.answers[q.after[0]]?.answer)) return [];
    const given = profile.answers[q.id];
    const isOld = given && q.passing?.includes(given.answer) && now - given.at > PASSING_DAYS * DAY_MS;
    if (given && !isOld) return [];
    if (!given && q.knownBy && told.some((f) => q.knownBy!.test(f))) return [];
    const score =
      (q.topic === aboutTopic ? 20 : 0) +
      (isOld ? 8 : 0) +
      (q.topic === interestTopic ? 4 : 0) +
      (q.topic === todayTopic ? 3 : 0) -
      order;
    return [{ q, given: isOld ? given : undefined, score }];
  }).sort((a, b) => b.score - a.score);

  const best = open[0];
  if (!best) return null;
  const { q, given } = best;
  const reason = given
    ? `Geçen sefer “${given.answer}” demiştin. Hâlâ öyle mi?`
    : q.topic === aboutTopic
      ? 'Bunu bilirsem az önceki soruna daha doğru cevap veririm.'
      : q.topic === interestTopic
        ? `Bana en çok ${TOPIC_NAME[q.topic]} sordun.`
        : q.topic === todayTopic
          ? `Bugün gökyüzü en çok ${TOPIC_NAME[q.topic]} ilgilendiriyor.`
          : 'Seni tanıdıkça yorumlar sana benzer.';
  return { id: q.id, text: q.text, options: Object.keys(q.options), isOpen: q.isOpen, reason };
}

export const isTiredOfQuestions = (profile: LifeProfile, now = Date.now()): boolean =>
  Object.values(profile.skips).filter((at) => new Date(at).toDateString() === new Date(now).toDateString())
    .length >= SKIPS_PER_DAY;

export const countAnswersToday = (profile: LifeProfile, now = Date.now()): number =>
  Object.values(profile.answers).filter((a) => new Date(a.at).toDateString() === new Date(now).toDateString()).length;

/** Things an app like this has no business asking, whatever the AI comes up with. */
const PRIVATE_WORDS =
  /hastal|sağlık|ilaç|hamile|teşhis|dindar|dini|dinin|inanç|ibadet|oruç|mezhep|namaz|parti|oy ver|cinsel|kimlik|adresin|telefon|şifre|kart no|maaşın|ne kadar kazan|soyad|intihar/i;

/** A question the AI wants to ask the person, checked before it is shown. */
export function readAiQuestion(raw: unknown, profile: LifeProfile, now = Date.now()): LifeQuestion | null {
  const { question, options } = (raw ?? {}) as { question?: unknown; options?: unknown };
  if (typeof question !== 'string' || !Array.isArray(options)) return null;
  const text = question.trim();
  const choices = [
    ...new Set(options.filter((o): o is string => typeof o === 'string').map((o) => o.trim())),
  ].filter((o) => o && o.length <= 40);
  if (text.length < 8 || text.length > 110 || !text.endsWith('?') || choices.length < 2) return null;
  if (PRIVATE_WORDS.test(`${text} ${choices.join(' ')}`)) return null;
  const isKnown = Object.values(profile.answers).some((a) => a.question === text);
  if (isKnown || profile.skips[text] || isTiredOfQuestions(profile, now)) return null;
  return { id: text, text, options: choices.slice(0, 4) };
}

/** What the readings are told about the person: their life, and what their questions show. */
export function describePersonForAi(
  input: BirthInput,
  profile: LifeProfile,
  records: ArchiveRecord[],
  now = Date.now()
): string {
  const facts = listKnownFacts(profile, records).slice(0, 18);
  const interests = readInterests(records);
  const week = records.filter(
    (r) => !isDream(r) && !OWN_LABELS.includes(r.question) && now - new Date(r.createdAt).getTime() < 7 * DAY_MS
  );
  const passed = Object.keys(profile.skips).map((id) => BY_ID.get(id)?.text ?? id).slice(-6);
  const age = Math.floor(ageOf(input, now));
  const lines = [
    `KİŞİNİN KENDİ ANLATTIKLARI (yalnız bunlar biliniyor, gerisini varsayma):`,
    age > 0 && age < 120 ? `- ${age} yaşında` : '',
    ...facts.map((f) => `- ${f}`),
  ];
  if (interests.length > 0) {
    lines.push(
      'SORULARINDAN ANLAŞILAN:',
      ...interests
        .slice(0, 3)
        .map((i) => `- ${i.label}: ${i.count} kez sordu, son sorusu "${i.last.question.slice(0, 90)}" (${i.last.dateLabelTr})`)
    );
    if (interests[0].count >= 3) {
      lines.push(`- ${interests[0].label} konusuna tekrar tekrar dönüyor; içi bu konuda rahat değil.`);
    }
    if (week.length >= 5) lines.push(`- Son yedi günde ${week.length} soru sordu; şu sıralar cevap arıyor.`);
  }
  if (passed.length > 0) lines.push(`CEVAPLAMAK İSTEMEDİĞİ SORULAR (bir daha sorma): ${passed.join(' ')}`);
  return lines.filter(Boolean).join('\n');
}

/** The person first and the earlier talks after them, so a shortened text still knows who it is about. */
export const buildPersonAiMemory = (
  dossier: FortuneDossier,
  records: ArchiveRecord[],
  input: BirthInput
): string =>
  [describePersonForAi(input, loadLifeProfile(input), records), buildArchiveAiMemory(dossier, records, input)]
    .filter(Boolean)
    .join('\n\n');

type Point = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'asc' | 'mc';
type Lines = Partial<Record<Point, { area?: string; soft: string; hard: string }>>;

const LOVE_LINES: Record<string, Lines> = {
  Evliyim: {
    venus: {
      soft: 'eşinden seni yumuşatan bir söz ya da küçük bir jest gelebilir',
      hard: 'eşinle ilgi ya da para yüzünden bir kırgınlık çıkabilir',
    },
  },
  'Sevgilim var': {
    venus: {
      soft: 'sevgilin seni şaşırtan bir yakınlık gösterebilir',
      hard: 'sevgilinden beklediğin ilgi gelmeyebilir ve bunu konuşman gerekebilir',
    },
  },
  'Yeni biri var': {
    venus: {
      soft: 'hayatına yeni giren kişi ilgisini açıkça belli edebilir',
      hard: 'yeni tanıdığın kişi beklediğinden yavaş davranabilir',
    },
  },
  'Kimse yok': {
    venus: {
      soft: 'biri sana fark edeceğin kadar açık ilgi gösterebilir ya da bir davet gelebilir',
      hard: 'ilgini çeken biri beklediğin karşılığı vermeyebilir',
    },
  },
  'Yeni ayrıldım': {
    venus: {
      soft: 'ayrılığı bir süre unutturan bir davet ya da sohbet olabilir',
      hard: 'eski ilişkini hatırlatan bir şey canını sıkabilir',
    },
  },
};

const WORK_LINES: Record<string, Lines> = {
  'Kendi işim var': {
    mc: {
      soft: 'işine yeni bir müşteri, sipariş ya da tavsiye gelebilir',
      hard: 'bir müşteri ya da ödeme seni sıkıştırabilir',
    },
  },
  Öğrenciyim: {
    mc: {
      area: 'Okul',
      soft: 'okulda ya da derste emeğinin karşılığını görebilirsin',
      hard: 'bir ders, sınav ya da hoca yüzünden üzerindeki baskı artabilir',
    },
    saturn: {
      soft: 'zorlandığın bir ders ya da ödev sonunda yerine oturabilir',
      hard: 'biriken bir ders ya da ödev gözünü korkutabilir',
    },
  },
  'İş arıyorum': {
    mc: {
      area: 'İş arayışın',
      soft: 'iş arayışında yeni bir ilan, görüşme ya da cevap çıkabilir',
      hard: 'bir başvurundan beklediğin cevap gecikebilir',
    },
  },
  'Ev ve aileyle ilgileniyorum': {
    mc: {
      area: 'Emeğin',
      soft: 'evde yaptığın bir iş için içten bir teşekkür duyabilirsin',
      hard: 'evdeki yükün fark edilmemesi canını sıkabilir',
    },
  },
  Emekliyim: {
    mc: {
      area: 'Emeğin',
      soft: 'biri tecrübene güvenip sana danışabilir',
      hard: 'yapmak istediğin bir iş beklediğinden uzun sürebilir',
    },
  },
};

const HOME_LINES: Record<string, Lines> = {
  Ailemle: {
    moon: {
      soft: 'evde ailenden biriyle uzun zamandır olmayan rahat bir an yaşanabilir',
      hard: 'evde ailenden biriyle küçük bir konu büyüyebilir',
    },
  },
  'Eşim ya da sevgilimle': {
    moon: {
      soft: 'evde sevdiğin kişiyle aranız belirgin biçimde yumuşayabilir',
      hard: 'evde sevdiğin kişiyle küçük bir konu büyüyebilir',
    },
  },
  Yalnız: {
    moon: {
      soft: 'özlediğin biri arayabilir ya da kapını çalabilir',
      hard: 'evin sessizliği akşam sana ağır gelebilir',
    },
  },
  'Ev arkadaşımla': {
    moon: {
      soft: 'ev arkadaşınla güzel bir sohbet günü toparlayabilir',
      hard: 'ev arkadaşınla ortak bir iş yüzünden aranız gerilebilir',
    },
  },
};

const KIDS_LINES: Lines = {
  moon: {
    soft: 'çocuğunla gününü güzelleştiren bir an yaşayabilirsin',
    hard: 'çocuğunla ilgili küçük bir telaş düzenini bozabilir',
  },
};

/** The calculated prediction told in terms of this person's life; undefined when nothing is known. */
export function personalLine(
  profile: LifeProfile | undefined,
  point: Point,
  tone: 'soft' | 'hard'
): { area?: string; text: string } | undefined {
  if (!profile) return undefined;
  const given = (id: string) => profile.answers[id]?.answer ?? '';
  const hasKids = ['Bir çocuğum var', 'Birden fazla var'].includes(given('kids'));
  const line =
    (hasKids ? KIDS_LINES[point] : undefined) ??
    LOVE_LINES[given('love')]?.[point] ??
    WORK_LINES[given('work')]?.[point] ??
    HOME_LINES[given('home')]?.[point];
  return line && { area: line.area, text: line[tone] };
}
