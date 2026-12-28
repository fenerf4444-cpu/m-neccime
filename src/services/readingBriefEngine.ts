import { areaOfHouse } from './analysis/lifeAreas';
import { buildLifeCycles, describeCyclesForAi } from './analysis/lifeCycles';
import { describePeriodForAi, getPeriodReading, type PeriodAreaId } from './analysis/periodReading';
import { describeYearForAi, getYearMap } from './analysis/yearMap';
import { DECISION_TOPICS, buildDayCalendar, describeCalendarForAi, type DecisionTopic } from './decisionEngine';
import type { BirthInput, DrawnCardState, FortuneDossier, PlanetId, PlanetPosition } from '../types';
import { analyzeTarotResonance } from './deepSynthesisEngine';
import { readQuestion, signalsAbout, spanForecast, type Topic } from './localQuestionEngine';
import { findEclipseContacts } from './eclipseEngine';
import { describeSystemsForAi } from './systemFacts';
import { formatDayTr, getNatalPoints, HOUSE_AREA, type PersonalSignal } from './personalSignalEngine';

/**
 * What the AI reads. It holds calculated facts only, never ready-made interpretations: with
 * those in the prompt the model repeated them, and different people got the same sentences.
 */

const CLASSICAL: PlanetId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

const degree = (n: number) => n.toFixed(1).replace('.', ',');

function dignityNote(p: PlanetPosition): string {
  // Dignities of the outer planets and nodes are disputed, so only the classical ones are used.
  if (!CLASSICAL.includes(p.id) || p.dignity === 'Dost' || p.dignity === 'Nötr') return '';
  return `, ${p.dignity.toLocaleLowerCase('tr-TR')} konumda`;
}

function planetLine(p: PlanetPosition, timeUnknown: boolean): string {
  const house = timeUnknown ? '' : `, ${p.house}. ev (${HOUSE_AREA[p.house]})`;
  const node = p.id === 'rahu' || p.id === 'ketu';
  const retro = p.isRetrograde && !node ? ', geri harekette' : '';
  return `- ${p.nameTr}: ${p.tropicalSign.nameTr} ${p.tropicalDegreeInSign}°${house}${dignityNote(p)}${retro}`;
}

/** Subjects a planet stands for, as loose words so that the model writes its own sentence. */
const TRANSIT_THEME: Record<string, string> = {
  jupiter: 'büyüme, fırsat, abartı',
  saturn: 'sorumluluk, sınav, gecikme, kalıcılık',
  uranus: 'ani değişiklik, özgürleşme, huzursuzluk',
  neptune: 'belirsizlik, ilham, yanılma',
  pluto: 'köklü değişim, güç ve kontrol',
};
const NATAL_THEME: Record<string, string> = {
  sun: 'kimlik, amaç, özgüven',
  moon: 'duygular, ev, yakınlar, güvende hissetme',
  mercury: 'konuşma, karar, yazışma, anlaşma',
  venus: 'sevgi, yakınlık, para, zevk',
  mars: 'öfke, cesaret, rekabet, cinsellik',
  jupiter: 'inanç, büyüme isteği',
  saturn: 'sorumluluk, sınır, korku',
  asc: 'dışarıdan görünüş, tavır, beden',
  mc: 'meslek, itibar, üstlerle ilişki',
};
/** A meeting of planets has no direction of its own; left open, the model warned people of good days. */
const isHelping = ({ kind, transitId }: NonNullable<PersonalSignal['window']>) =>
  kind === 'soft' || (kind === 'conj' && transitId === 'jupiter');

function signalLine(s: PersonalSignal): string {
  const w = s.window;
  if (!w) return `- [${s.id}] ${s.basis}`;
  const parts = [
    `${s.basis}, ${isHelping(w) ? 'destekleyici; yön: lehine' : 'zorlayıcı; yön: dikkat ister'}`,
    `etkin olduğu dönem ${formatDayTr(w.start, true)} – ${formatDayTr(w.end, true)}`,
    s.earlierPeak ? `önceki geçişi ${formatDayTr(s.earlierPeak, true)}` : '',
    w.natalHouse ? `yaşam alanı: ${HOUSE_AREA[w.natalHouse]}` : '',
    `konular: ${TRANSIT_THEME[w.transitId]} × ${NATAL_THEME[w.natalId]}`,
  ];
  return `- [${s.id}] ${parts.filter(Boolean).join('; ')}`;
}

function signalLines({ signals, isTimeApproximate }: FortuneDossier, now: Date): string[] {
  const section = (title: string, list: PersonalSignal[]) =>
    list.length > 0 ? `${title}:\n${list.map(signalLine).join('\n')}` : '';
  return [
    `BUGÜNÜN TARİHİ: ${formatDayTr(now, true)}\nAÇILIŞ SİNYALİ: [${signals.lead.id}]`,
    isTimeApproximate
      ? 'DOĞUM SAATİ BİLİNMİYOR: ev, yükselen, tepe noktası ve Ay derecesi hesaplanamaz. Bunlardan söz etme.'
      : '',
    section('ŞU AN ETKİN GEÇİŞLER', signals.current),
    section('SON 12 AYDA BİTEN GEÇİŞLER', signals.past),
    section('ÖNÜMÜZDEKİ 12 AYIN GEÇİŞLERİ', signals.upcoming),
    section('DOĞUŞTAN GELEN BAĞLAR', signals.natal),
    section('SAYILAR VE YAŞ DÖNGÜSÜ', signals.numerology),
  ];
}

function yearsOld(birthDate: string, now: Date): number {
  const [y, m, d] = birthDate.split('-').map(Number);
  const hadBirthday = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= d);
  return now.getFullYear() - y - (hadBirthday ? 0 : 1);
}

/** The part every request shares: the chart itself and everything that has a date. */
export function buildReadingBrief(dossier: FortuneDossier, input: BirthInput, now = new Date()): string {
  const { westernChart: chart, isTimeApproximate: timeUnknown, stellium, hellenisticProfile } = dossier;
  const moonCertain = dossier.moonSignTr !== 'Belirsiz';
  const planets = chart.planets.filter((p) => p.id !== 'ketu' && (p.id !== 'moon' || moonCertain));
  const aspects = chart.aspects
    .filter((a) => ![a.planet1.id, a.planet2.id].includes('ketu'))
    .filter((a) => !timeUnknown || (a.planet1.id !== 'moon' && a.planet2.id !== 'moon'))
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 9);
  const eclipses = findEclipseContacts(dossier, now);
  const { progressions } = stellium;
  const n = dossier.numerology.numbers;

  const angles = timeUnknown
    ? []
    : [
        `- Yükselen: ${chart.ascendant.sign.nameTr} ${chart.ascendant.degreeInSign}°, Tepe Noktası: ${chart.midheaven.sign.nameTr} ${chart.midheaven.degreeInSign}°`,
        `- Harita yöneticisi: ${hellenisticProfile.chartRulerTr}, ${hellenisticProfile.chartRulerHouse}. evde (${HOUSE_AREA[hellenisticProfile.chartRulerHouse]})`,
      ];
  const patterns = timeUnknown
    ? []
    : hellenisticProfile.patterns.map((p) => `- Kalıp: ${p.type} (${p.planetsTr.join(', ')})`);

  return [
    `DANIŞAN: ${input.name.trim().split(/\s+/)[0] || 'Misafir'}, ${yearsOld(input.birthDate, now)} yaşında${
      timeUnknown ? ', doğum saati bilinmiyor' : ''
    }`,
    ...signalLines(dossier, now),
    timeUnknown
      ? ''
      : `UZUN İÇ DÖNGÜ (ikincil ilerletme):\n- İlerletilmiş Ay ${progressions.progressedMoonSignTr} burcunda, ${progressions.progressedMoonHouse}. evde (${HOUSE_AREA[progressions.progressedMoonHouse]}); evre: ${progressions.progressedMoonPhase}`,
    eclipses.length > 0
      ? `DOĞUM HARİTASINA DENK GELEN TUTULMALAR:\n${eclipses
          .map(
            (e) =>
              `- ${formatDayTr(e.date, true)} ${e.kind} tutulması, doğum ${e.natalTr} ekseninde (${degree(e.orb)}°)${
                e.natalHouse ? `; konu: ${HOUSE_AREA[e.natalHouse]}` : ''
              }`
          )
          .join('\n')}`
      : '',
    `DOĞUM HARİTASI:\n${[...angles, ...planets.map((p) => planetLine(p, timeUnknown)), ...patterns].join('\n')}`,
    `EN SIKI DOĞUM AÇILARI:\n${aspects
      .map((a) => `- ${a.planet1.nameTr} ${a.typeTr.split(' ')[0].toLocaleLowerCase('tr-TR')} ${a.planet2.nameTr} (${degree(a.orb)}°)`)
      .join('\n')}`,
    `NUMEROLOJİ SAYILARI: yaşam yolu ${n.lifePath}, ${
      n.expression === null ? 'isim yazılmadı' : `ifade ${n.expression}, ruh arzusu ${n.soulUrge ?? 'yok'}`
    }, kişisel yıl ${n.personalYear}, kişisel ay ${n.personalMonth}, kişisel gün ${n.personalDay}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

function houseRulerLine(dossier: FortuneDossier, house: number): string {
  const { houses, planets } = dossier.westernChart;
  const sign = houses.find((h) => h.house === house)!.sign;
  const ruler = planets.find((p) => p.id === sign.ruler.toLowerCase());
  const inside = planets.filter((p) => p.house === house && p.id !== 'ketu').map((p) => p.nameTr);
  return `- ${house}. ev (${HOUSE_AREA[house]}): ${sign.nameTr}${
    ruler
      ? `, yöneticisi ${ruler.nameTr} ${ruler.tropicalSign.nameTr} burcunda ${ruler.house}. evde (${HOUSE_AREA[ruler.house]})${dignityNote(ruler)}`
      : ''
  }${inside.length > 0 ? `; içinde ${inside.join(', ')}` : '; içinde gezegen yok'}`;
}

function topicFacts(dossier: FortuneDossier, topic: Topic): string[] {
  const timeUnknown = dossier.isTimeApproximate;
  const planets = dossier.westernChart.planets.filter(
    (p) => topic.points.includes(p.id) && !(timeUnknown && p.id === 'moon')
  );
  return [
    ...planets.map((p) => planetLine(p, timeUnknown)),
    ...(timeUnknown ? [] : topic.houses.map((h) => houseRulerLine(dossier, h))),
  ];
}

/** The same twelve-month map the person sees in the Analiz tab, for the area that was asked about. */
function yearFacts(dossier: FortuneDossier, input: BirthInput, question: string, topic: ReturnType<typeof readQuestion>['topic']): string {
  const aboutYear = /yıl|12 ay|on iki ay|analiz/.test(question.toLocaleLowerCase('tr-TR'));
  if (!topic && !aboutYear) return '';
  const areas = topic?.houses?.map((house) => areaOfHouse(house).id);
  return describeYearForAi(getYearMap(input, dossier), areas);
}

const PERIOD_AREAS_OF: Record<Topic['id'], PeriodAreaId[]> = {
  love: ['love'], money: ['money'], career: ['work'], friends: ['circle'], family: ['circle', 'mood'], health: ['mood', 'body'], study: ['work', 'circle'],
};

/** The week or month the person sees in the Analiz tab, when the question is about one. */
function periodFacts(dossier: FortuneDossier, question: string, { topic, span }: ReturnType<typeof readQuestion>): string {
  // A question about how someone feels is about now, even when it names no time.
  const kind = span === 'week' || span === 'month' ? span : topic?.id === 'health' && !span ? 'week' : null;
  if (!kind) return '';
  const next = /(gelecek|önümüzdeki|haftaya|öbür)/.test(question.toLocaleLowerCase('tr-TR')) ? 1 : 0;
  return describePeriodForAi(getPeriodReading(dossier, kind, next), topic && PERIOD_AREAS_OF[topic.id]);
}

function cycleFacts(dossier: FortuneDossier, input: BirthInput, question: string): string {
  const asks = /dönemimde|dönemim|dönemde(yim| mi)|yaşam döngü|mevsim|hayatımın|dönüşü|orta yaş|yaş kriz|dönüm nokta/.test(question.toLocaleLowerCase('tr-TR'));
  return asks ? describeCyclesForAi(buildLifeCycles(input, dossier.westernChart)) : '';
}

const DAY_WORDS: [DecisionTopic, RegExp][] = [
  ['sign', /imza|sözleşme|anlaşma/], ['move', /taşın|ev değiş/], ['travel', /yola|seyahat|tatil|uçuş/], ['message', /mesaj|yazsam|yazayım/],
  ['meet', /buluş|görüş|randevu/], ['talk', /konuş|söyle/], ['work', /iş |iş[ei]|başvur|görev|proje/], ['money', /para|alışveriş|satın|harca/],
];

/** "Hangi gün?" is answered from the calculated calendar, never from a guess. */
function dayFacts(dossier: FortuneDossier, question: string): string {
  const text = question.toLocaleLowerCase('tr-TR');
  if (!/hangi gün|uygun gün|en iyi gün|ne gün|hangi tarih/.test(text)) return '';
  const topic = DAY_WORDS.find(([, words]) => words.test(text))?.[0] ?? 'general';
  const label = DECISION_TOPICS.find((t) => t.id === topic)?.label ?? 'genel';
  return describeCalendarForAi(label.toLocaleLowerCase('tr-TR'), buildDayCalendar(dossier, topic));
}

/** The part that depends on the question: which facts of the chart answer it. */
export function buildReadingFocus(
  dossier: FortuneDossier,
  input: BirthInput,
  question: string,
  cards: DrawnCardState[] = []
): string {
  const asked = readQuestion(question);
  const { topic, span } = asked;
  const period = periodFacts(dossier, question, asked);
  const about = signalsAbout(dossier, topic, span);
  const dated = about.filter((s) => s.window);
  // One calculation for one period: two would let the answer differ from the screen.
  const forecast = period ? null : spanForecast(dossier, input, span);
  const links = cards.length > 0 ? analyzeTarotResonance(cards, dossier).cards : [];

  const parts = [
    topic
      ? `SORUNUN KONUSU: ${topic.label}\n${topicFacts(dossier, topic).join('\n')}`
      : 'SORUNUN KONUSU: genel',
    describeSystemsForAi(dossier, question, input),
    about.length > 0
      ? `BU SORU İÇİN ÖNCELİKLİ SİNYALLER: ${about.slice(0, 5).map((s) => `[${s.id}]${s.window ? (isHelping(s.window) ? ' (lehine, adım atmaya uygun)' : ' (dikkat ister)') : ''}`).join(', ')}`
      : '',
    topic && dated.length === 0 && !period
      ? 'Bu konuda sorulan dönem için tarihli güçlü bir etki hesaplanmadı. Bunu açıkça söyle, tarih verme.'
      : '',
    forecast
      ? `SORULAN DÖNEM (${forecast.label}, ${forecast.dateRangeLabel}):\n${forecast.basis.map((b) => `- ${b}`).join('\n')}`
      : '',
    period,
    dayFacts(dossier, question),
    cycleFacts(dossier, input, question),
    yearFacts(dossier, input, question, topic),
    links.length > 0
      ? `KARTLARIN HARİTADAKİ KARŞILIĞI:\n${cards
          .map(
            (c, i) =>
              `- ${c.position.titleTr}: ${c.card.nameTr} (${c.isReversed ? 'ters' : 'düz'}) ↔ ${links[i].matchedAstroTarget}`
          )
          .join('\n')}`
      : '',
  ];
  return parts.filter(Boolean).join('\n\n');
}
