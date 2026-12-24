import { NextGlobalSolarEclipse, NextLunarEclipse, SearchGlobalSolarEclipse, SearchLunarEclipse } from 'astronomy-engine';
import type { BirthInput, DrawnCardState, FortuneDossier, PlanetId, PlanetPosition } from '../types';
import { calculateJulianDay, getPlanetLongitude, normalizeDegrees } from './astronomyEngine';
import { analyzeTarotResonance } from './deepSynthesisEngine';
import { readQuestion, signalsAbout, spanForecast, type Topic } from './localQuestionEngine';
import { describeSystemsForAi } from './systemFacts';
import { formatDayTr, getNatalPoints, HOUSE_AREA, type PersonalSignal } from './personalSignalEngine';

/**
 * What the AI reads. It holds calculated facts only, never ready-made interpretations: with
 * those in the prompt the model repeated them, and different people got the same sentences.
 */

const DAY_MS = 86400000;
const ECLIPSE_ORB = 3;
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

export interface EclipseContact {
  date: Date;
  kind: 'Güneş' | 'Ay';
  natalTr: string;
  natalHouse?: number;
  orb: number;
}

const toJulianDay = (d: Date) =>
  calculateJulianDay(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours() + d.getUTCMinutes() / 60
  );

/** Eclipses from half a year ago to a year ahead that fall on or opposite a natal point. */
export function findEclipseContacts(dossier: FortuneDossier, now = new Date()): EclipseContact[] {
  const from = new Date(now.getTime() - 183 * DAY_MS);
  const until = now.getTime() + 365 * DAY_MS;
  const eclipses: { date: Date; kind: EclipseContact['kind'] }[] = [];
  for (let e = SearchGlobalSolarEclipse(from); e.peak.date.getTime() <= until; e = NextGlobalSolarEclipse(e.peak)) {
    eclipses.push({ date: e.peak.date, kind: 'Güneş' });
  }
  for (let e = SearchLunarEclipse(from); e.peak.date.getTime() <= until; e = NextLunarEclipse(e.peak)) {
    // A penumbral eclipse is barely visible and is not read.
    if (e.kind !== 'penumbral') eclipses.push({ date: e.peak.date, kind: 'Ay' });
  }
  const points = getNatalPoints(dossier.westernChart, dossier.isTimeApproximate);
  return eclipses
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .flatMap(({ date, kind }) => {
      const lon = getPlanetLongitude(kind === 'Güneş' ? 'sun' : 'moon', toJulianDay(date));
      return points.flatMap((point) => {
        // The axis counts: an eclipse involves both the degree and the one opposite it.
        const gap = normalizeDegrees(lon - point.longitude) % 180;
        const orb = Math.min(gap, 180 - gap);
        return orb <= ECLIPSE_ORB
          ? [{ date, kind, natalTr: point.nameTr, natalHouse: point.house, orb }]
          : [];
      });
    });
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
const KIND_NOTE = { hard: 'zorlayıcı', soft: 'destekleyici', conj: 'yoğunlaştırıcı' };

function signalLine(s: PersonalSignal): string {
  const w = s.window;
  if (!w) return `- [${s.id}] ${s.basis}`;
  const parts = [
    `${s.basis}, ${KIND_NOTE[w.kind]}`,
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
    `NUMEROLOJİ SAYILARI: yaşam yolu ${n.lifePath}, ifade ${n.expression}, ruh arzusu ${n.soulUrge}, kişisel yıl ${n.personalYear}, kişisel ay ${n.personalMonth}, kişisel gün ${n.personalDay}`,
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

/** The part that depends on the question: which facts of the chart answer it. */
export function buildReadingFocus(
  dossier: FortuneDossier,
  input: BirthInput,
  question: string,
  cards: DrawnCardState[] = []
): string {
  const { topic, span } = readQuestion(question);
  const about = signalsAbout(dossier, topic, span);
  const dated = about.filter((s) => s.window);
  const forecast = spanForecast(dossier, input, span);
  const links = cards.length > 0 ? analyzeTarotResonance(cards, dossier).cards : [];

  const parts = [
    topic
      ? `SORUNUN KONUSU: ${topic.label}\n${topicFacts(dossier, topic).join('\n')}`
      : 'SORUNUN KONUSU: genel',
    describeSystemsForAi(dossier, question),
    about.length > 0
      ? `BU SORU İÇİN ÖNCELİKLİ SİNYALLER: ${about.slice(0, 5).map((s) => `[${s.id}]`).join(' ')}`
      : '',
    topic && dated.length === 0
      ? 'Bu konuda sorulan dönem için tarihli güçlü bir etki hesaplanmadı. Bunu açıkça söyle, tarih verme.'
      : '',
    forecast
      ? `SORULAN DÖNEM (${forecast.label}, ${forecast.dateRangeLabel}):\n${forecast.basis.map((b) => `- ${b}`).join('\n')}`
      : '',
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
