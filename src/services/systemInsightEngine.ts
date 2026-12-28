import type { FortuneDossier, PlanetId } from '../types';
import {
  DAY_RULERS, HD_CHANNEL_GUIDE, HD_TYPE_REASON, type SystemId, TRIGRAMS,
} from '../data/systemGuides';
import { calculateJulianDay, getPlanetLongitude, normalizeDegrees } from './astronomyEngine';
import { strongestElement } from './chartElement';
import type { DailyPulse } from './dailyPulseEngine';
import type { EbcedResult } from './ebcedEngine';
import { HD_CENTER_NAMES_TR, HD_CHANNELS, longitudeToGateLine } from './humanDesignEngine';
import { formatDayTr } from './personalSignalEngine';
import type { SchoolId } from './schools/schoolReadings';

/**
 * What each system says about today, and where they agree about the person.
 * Everything is worked out from the chart, the name, the test answers and the sky of the moment.
 */

export interface SystemToday {
  text: string;
  /** Calculated data the sentence rests on. */
  basis: string;
}

/* ---------- Human Design: channels the sky completes ---------- */

type Mover = Extract<
  PlanetId,
  'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto'
> | 'earth';

/** Quick bodies first: what they switch on is news, slow ones stay for months. */
const MOVERS: [Mover, string][] = [
  ['sun', 'Güneş'], ['earth', 'Dünya'], ['moon', 'Ay'], ['mercury', 'Merkür'], ['venus', 'Venüs'],
  ['mars', 'Mars'], ['jupiter', 'Jüpiter'], ['saturn', 'Satürn'], ['uranus', 'Uranüs'],
  ['neptune', 'Neptün'], ['pluto', 'Plüton'],
];

const HOUR_MS = 3600000;

function gateAt(mover: Mover, ms: number): number {
  const d = new Date(ms);
  const jd = calculateJulianDay(
    d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours() + d.getUTCMinutes() / 60
  );
  const longitude = mover === 'earth' ? getPlanetLongitude('sun', jd) + 180 : getPlanetLongitude(mover, jd);
  return longitudeToGateLine(normalizeDegrees(longitude)).gate;
}

/** The moment a body leaves the gate it is in, to the hour for the Moon; null when that is over two months away. */
function leavesGateAt(mover: Mover, gate: number, now: number): Date | null {
  const step = mover === 'moon' ? HOUR_MS : 6 * HOUR_MS;
  for (let t = now + step; t < now + 60 * 24 * HOUR_MS; t += step) {
    if (gateAt(mover, t) !== gate) return new Date(t);
  }
  return null;
}

export interface SkyChannel {
  planetTr: string;
  skyGate: number;
  ownGate: number;
  nameTr: string;
  effect: string;
  until: Date | null;
  /** Centers that are open in the birth chart and steady while this lasts. */
  newCenters: string[];
}

/** Channels of which the person carries one gate and today's sky the other. */
export function findSkyChannel(dossier: FortuneDossier, now = new Date()): SkyChannel | null {
  const hd = dossier.humanDesign;
  const own = new Set([...hd.personalityGates, ...hd.designGates].map((g) => g.gate));
  for (const [mover, planetTr] of MOVERS) {
    const skyGate = gateAt(mover, now.getTime());
    if (own.has(skyGate)) continue;
    const channel = HD_CHANNELS.find(
      ({ gates: [a, b] }) => (a === skyGate && own.has(b)) || (b === skyGate && own.has(a))
    );
    if (!channel) continue;
    return {
      planetTr,
      skyGate,
      ownGate: channel.gates[0] === skyGate ? channel.gates[1] : channel.gates[0],
      nameTr: channel.nameTr,
      effect: HD_CHANNEL_GUIDE[channel.gates.join('-')],
      until: leavesGateAt(mover, skyGate, now.getTime()),
      newCenters: channel.centers.filter((c) => !hd.definedCenters.includes(c)).map((c) => HD_CENTER_NAMES_TR[c]),
    };
  }
  return null;
}

function describeUntil(until: Date | null, now: Date): string {
  if (!until) return 'önümüzdeki iki ay boyunca';
  if (until.toDateString() !== now.toDateString()) return `${formatDayTr(until)} gününe kadar`;
  return `bugün saat ${until.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} sularına kadar`;
}

function humanDesignToday(dossier: FortuneDossier, now: Date): SystemToday | null {
  // Gates move with the birth hour, so a noon guess would name the wrong ones.
  if (dossier.isTimeApproximate) return null;
  const hit = findSkyChannel(dossier, now);
  if (!hit) {
    return {
      text: `Gökyüzü bugün sende yeni bir kanal açmıyor. Kendi kuralın yeterli: ${dossier.humanDesign.authorityRuleTr}`,
      basis: 'Bugünkü gezegen kapıları, sendeki kapıların eksik eşleriyle karşılaştırıldı.',
    };
  }
  const center = hit.newCenters.length
    ? ` Sende normalde açık olan ${hit.newCenters.join(' ve ')} bu sürede daha sabit çalışır.`
    : '';
  const until = describeUntil(hit.until, now);
  return {
    text: `${until.charAt(0).toLocaleUpperCase('tr-TR')}${until.slice(1)} ${hit.effect}.${center}`,
    basis: `Gökyüzünde ${hit.planetTr} ${hit.skyGate}. kapıda, sende ${hit.ownGate}. kapı dolu. İkisi ${hit.nameTr} kanalını tamamlıyor.`,
  };
}

/* ---------- Ebced: the day of the name's planet ---------- */

/** "Merih (Mars)" → "Mars" */
const modernPlanet = (rulerTr: string) => rulerTr.match(/\((.+)\)/)?.[1] ?? rulerTr;

export function ebcedToday(ebced: EbcedResult, now = new Date()): SystemToday {
  const planet = modernPlanet(ebced.rulerTr);
  const today = DAY_RULERS[now.getDay()];
  const own = DAY_RULERS.find((d) => d.planet === planet)!;
  return {
    text:
      today === own
        ? `Bugün isminin günü. ${today.day}, ismin gibi ${planet} etkisinde sayılır; ${today.use} için bu haftanın en uygun günü.`
        : `Bugün ${today.planet} günü; ${today.use} için kullan. Senin isminin günü ise ${own.day}: ${own.use} için o günü bekle.`,
    basis: `Eski gelenekte haftanın her günü bir gezegene verilir. Toplam ${ebced.kebirTotal}, kalan ${ebced.sagirMod12}: ${ebced.signTr}, yöneticisi ${planet}.`,
  };
}

/* ---------- All of them for today ---------- */

/** The four traditions with their own calendar answer for today in schoolReadings. */
export function readSystemToday(
  id: Exclude<SystemId, SchoolId>,
  dossier: FortuneDossier,
  pulse: DailyPulse,
  now = new Date()
): SystemToday | null {
  switch (id) {
    case 'western': {
      const line = pulse.today.balance >= 0
        ? pulse.today.open ?? pulse.today.careful
        : pulse.today.careful ?? pulse.today.open;
      return line
        ? { text: line.text, basis: `${line.basis}. Süre: ${line.when}.` }
        : { text: 'Bugün haritana değen belirgin bir etki yok. Elindekini tamamla.', basis: 'Bugünkü gezegenler haritandaki noktalarla karşılaştırıldı.' };
    }
    case 'numerology': {
      const { numbers, personalDayStory } = dossier.numerology;
      return {
        text: personalDayStory,
        basis: `Kişisel gün ${numbers.personalDay}, kişisel ay ${numbers.personalMonth}, kişisel yıl ${numbers.personalYear}.`,
      };
    }
    case 'hd':
      return humanDesignToday(dossier, now);
    case 'enneagram': {
      const { info, type } = dossier.enneagram;
      const { tone } = pulse.today;
      return {
        text:
          tone === 'tense'
            ? `Bugün zorlu bir gün, eski alışkanlığın kolay devreye girer. ${info.stressBehavior} Bunu fark ettiğin an dur.`
            : tone === 'mixed'
              ? `Bugün hava karışık, küçük bir denemeyle başla. ${info.futureRule}`
              : `Bugün baskı düşük, iyi yanını denemek için uygun. ${info.futureRule}`,
        basis: `Tip ${type} ve haritanın bugünkü genel havası birlikte okundu.`,
      };
    }
    case 'ebced':
      return ebcedToday(dossier.ebced, now);
    case 'iching':
      return null;
  }
}

/* ---------- Where the systems agree ---------- */

export type Pace = 'start' | 'weigh' | 'people';

const ELEMENT_PACE: Record<string, Pace> = { Ateş: 'start', Toprak: 'weigh', Hava: 'people', Su: 'people' };
const NUMBER_PACE: Record<number, Pace> = {
  1: 'start', 2: 'people', 3: 'people', 4: 'weigh', 5: 'start', 6: 'people',
  7: 'weigh', 8: 'start', 9: 'people', 11: 'people', 22: 'weigh', 33: 'people',
};
/** Karen Horney's three stances as used with the nine types: against, toward and away from people. */
const TYPE_PACE: Record<number, Pace> = {
  3: 'start', 7: 'start', 8: 'start', 1: 'people', 2: 'people', 6: 'people', 4: 'weigh', 5: 'weigh', 9: 'weigh',
};
const DESIGN_PACE: Record<FortuneDossier['humanDesign']['energyType'], Pace> = {
  Manifestör: 'start', 'Manifesting Jeneratör': 'start', Jeneratör: 'weigh', Projektör: 'weigh', Reflektör: 'weigh',
};

/** Why a result points to that answer, in the terms of its own system. */
const ELEMENT_WHY: Record<string, string> = {
  Ateş: 'Ateş hareketle canlanır, bekledikçe söner.',
  Toprak: 'Toprak acele etmez, önce zeminin sağlam olduğunu görmek ister.',
  Hava: 'Hava konuştukça netleşir. Fikrin birine anlatınca yerine oturur.',
  Su: 'Su duyguya göre yön bulur. Yanındaki insanın iyi gelmesi işin yarısıdır.',
};
const NUMBER_WHY: Record<Pace, string> = {
  start: 'Bu sayı öne geçmeyi ve değişimi anlatır. Yolunu yürürken bulur.',
  weigh: 'Bu sayı düzeni ve derin düşünmeyi anlatır. Hazırlık onu güçlendirir.',
  people: 'Bu sayı bağ kurmayı ve paylaşmayı anlatır. Başkalarıyla büyür.',
};
const DESIGN_WHY: Record<FortuneDossier['humanDesign']['energyType'], string> = {
  Manifestör: 'Bu tip kimseyi beklemeden başlatır. Yalnız etkileneceklere önceden haber vermesi istenir.',
  'Manifesting Jeneratör': 'Bu tip içinden evet gelince hızla girer, yolda düzeltir.',
  Jeneratör: 'Bu tip önce gelen teklife içinden evet gelip gelmediğine bakar, sonra başlar.',
  Projektör: 'Bu tip davet edildiğinde en iyi sonucu alır, bu yüzden önce doğru daveti bekler.',
  Reflektör: 'Bu tip büyük kararda bir Ay turu, yaklaşık 28 gün bekler.',
};
const TYPE_WHY: Record<Pace, string> = {
  start: 'Bu tip isteğine doğrudan yürür. Harekete geçince rahatlar.',
  weigh: 'Bu tip önce geri çekilip kendi içinde toplar, sonra adım atar.',
  people: 'Bu tip başkalarına verdiği sözle harekete geçer. Sorumluluk onu iter.',
};

export const PACE_LABEL: Record<Pace, string> = {
  start: 'Hemen başla',
  weigh: 'Önce tart',
  people: 'İnsanlarla ilerle',
};

/** One thing to try, so that the answer can be used today. */
export const PACE_STEP: Record<Pace, string> = {
  start: 'Ertelediğin bir iş için bugün on beş dakikalık ilk adımı at. Kusursuz olmasını bekleme.',
  weigh: 'Önündeki karar için bir gün süre iste. Lehine ve aleyhine üçer madde yaz, sonra cevap ver.',
  people: 'Takıldığın konuyu bugün güvendiğin bir kişiye anlat ve ona tek bir soru sor.',
};

const PACE_TEXT: Record<Pace, { headline: string; text: string }> = {
  start: {
    headline: 'Sen başlayınca açılıyorsun',
    text: 'Uzun uzun düşünmek seni ileri götürmüyor, soğutuyor. Küçük bir ilk adım at, yönünü yürürken düzelt. Dikkat etmen gereken yer, başlattığını bitirmeden yenisine geçmek.',
  },
  weigh: {
    headline: 'Senin gücün acele etmemekte',
    text: 'Sıkıştırıldığında verdiğin kararlar sana uymuyor. Cevap vermeden önce süre iste. Dikkat etmen gereken yer, hazır olduğun hâlde beklemeye devam etmek.',
  },
  people: {
    headline: 'Senin yolun insanlardan geçiyor',
    text: 'Tek başına çözmeye çalıştığın konu uzuyor, doğru kişiyle konuşunca açılıyor. Dikkat etmen gereken yer, onlar kırılmasın diye kendi isteğini susturmak.',
  },
};

export interface CrossReading {
  votes: { id: SystemId; pace: Pace; reason: string; why: string }[];
  /** The shared answer, or null when no answer has more votes than the others. */
  shared: Pace | null;
  agreeing: number;
  headline: string;
  text: string;
  /** Systems left out, with the reason. */
  left: string[];
}

export function readCross(dossier: FortuneDossier): CrossReading {
  const { numerology, humanDesign, enneagram, ebced } = dossier;
  const element = strongestElement(dossier);
  const votes: CrossReading['votes'] = [
    { id: 'western', pace: ELEMENT_PACE[element], reason: `Haritanda ${element} ağır basıyor`, why: ELEMENT_WHY[element] },
    {
      id: 'numerology',
      pace: NUMBER_PACE[numerology.numbers.lifePath],
      reason: `Yaşam yolu sayın ${numerology.numbers.lifePath}`,
      why: NUMBER_WHY[NUMBER_PACE[numerology.numbers.lifePath]],
    },
  ];
  const left = [
    'I Ching, kişiliğine değil o anki soruna cevap verir.',
    'Hint, Çin, Maya ve müneccim gelenekleri tempo değil dönem anlatır, bu yüzden oy vermez.',
  ];
  if (ebced.letters.length > 0) {
    votes.push({ id: 'ebced', pace: ELEMENT_PACE[ebced.dominantElement], reason: `Adında ${ebced.dominantElement} ağır basıyor`, why: ELEMENT_WHY[ebced.dominantElement] });
  } else left.push('Ebced, adın yazılmadığı için sayılmadı.');
  if (dossier.isTimeApproximate) left.push('Human Design, doğum saatin bilinmediği için sayılmadı.');
  else votes.splice(2, 0, { id: 'hd', pace: DESIGN_PACE[humanDesign.energyType], reason: `Tipin ${humanDesign.energyType}`, why: DESIGN_WHY[humanDesign.energyType] });
  // The estimate is made from the same chart, so counting it would let the chart vote twice.
  if (enneagram.source === 'test') votes.push({ id: 'enneagram', pace: TYPE_PACE[enneagram.type], reason: `Test sonucun Tip ${enneagram.type}`, why: TYPE_WHY[TYPE_PACE[enneagram.type]] });
  else left.push('Enneagram, testi çözene kadar sayılmaz.');

  const count = (pace: Pace) => votes.filter((v) => v.pace === pace).length;
  const ranked = (['start', 'weigh', 'people'] as Pace[]).sort((a, b) => count(b) - count(a));
  const agreeing = count(ranked[0]);
  if (agreeing === count(ranked[1]) || agreeing < 2) {
    return {
      votes,
      left,
      shared: null,
      agreeing,
      headline: 'Sistemler sende ayrı yönlere çekiyor',
      text: 'Bir yanın başka, öteki yanın başka bir tempo istiyor. Kararsızlık sandığın şey çoğu zaman bu. Önemli bir konuda önce hangi yanının konuştuğunu ayırt et.',
    };
  }
  return { votes, left, shared: ranked[0], agreeing, ...PACE_TEXT[ranked[0]] };
}

/* ---------- How each result was worked out ---------- */

export function explainHumanDesign(dossier: FortuneDossier): string[] {
  const hd = dossier.humanDesign;
  const [birth, design] = [hd.personalityGates[0], hd.designGates[0]];
  const designDay = new Date(`${hd.designDateIso}T12:00:00`);
  return [
    `Doğduğun an Güneş ${birth.gate}. kapının ${birth.line}. çizgisindeydi.`,
    `Güneş 88 derece gerideyken, ${formatDayTr(designDay, true)} günü, ${design.gate}. kapının ${design.line}. çizgisindeydi. İki çizgi profilini verir: ${hd.profile}.`,
    hd.activeChannels.length > 0
      ? `Tamamlanan kanalların: ${hd.activeChannels.map((c) => `${c.gates.join('-')} ${c.nameTr}`).join(', ')}.`
      : 'Hiçbir kanalın iki kapısı birden dolu değil.',
    HD_TYPE_REASON[hd.energyType],
  ];
}

export function explainEbced(e: EbcedResult): string[] {
  return [
    `${e.letters.map((l) => l.value).join(' + ')} = ${e.kebirTotal}`,
    `${e.kebirTotal} sayısının 12’ye bölümünden kalan ${e.kebirTotal % 12}${e.kebirTotal % 12 === 0 ? ', yani 12' : ''}: ${e.signTr}.`,
    `9’a bölümünden kalan ${e.kebirTotal % 9}${e.kebirTotal % 9 === 0 ? ', yani 9' : ''}: kök sayın ${e.rootMod9}.`,
    `Harflerin unsurları: ${Object.entries(e.elementCounts).map(([k, n]) => `${k} ${n}`).join(', ')}. Eşitlikte harflerinin değeri büyük olan öne geçer.`,
  ];
}

export function explainEnneagram(dossier: FortuneDossier): string[] {
  const { enneagram: en, westernChart: chart } = dossier;
  if (en.source === 'test') {
    if (!en.scores) return [`Önceki testte cevapların en çok Tip ${en.type} ile örtüştü. Test yenilendi; tekrar çözersen dokuz tipin puanını da görürsün.`];
    const points = en.scores.map((score, i) => ({ type: i + 1, score })).sort((a, b) => b.score - a.score);
    return [
      'On iki soruda dokuz tip üçer üçer karşılaştırıldı. Her tip dört kez çıktı, her ikili bir kez yan yana geldi.',
      `En yakın seçtiğin bir puan aldı, en uzak seçtiğin bir puan kaybetti: ${points.map((p) => `Tip ${p.type} ${p.score > 0 ? '+' : ''}${p.score}`).join(', ')}.`,
      `En yüksek üç tipten Tip ${en.type} seni en iyi anlatan olarak senin seçtiğin.`,
      `Yandaki iki tipten Tip ${en.wing} daha yakın çıktı, kanadın o.`,
    ];
  }
  const sign = (id: PlanetId) => chart.planets.find((p) => p.id === id)!.tropicalSign.nameTr;
  return [
    `Testi çözmediğin için burçlarından tahmin edildi: Güneş ${sign('sun')}, Ay ${sign('moon')}, Yükselen ${chart.ascendant.sign.nameTr}.`,
    'Burçla Enneagram tipi arasında kesin bir bağ yoktur. Test sonucu tahminin yerine geçer.',
  ];
}

/** The two halves of a hexagram, from the six tosses, bottom to top. */
export function readTrigrams(tosses: number[]) {
  const bits = tosses.map((t) => (t % 2 === 1 ? '1' : '0')).join('');
  return { lower: TRIGRAMS[bits.slice(0, 3)], upper: TRIGRAMS[bits.slice(3)] };
}
