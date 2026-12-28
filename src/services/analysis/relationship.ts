import type { BirthInput, PlanetId, WesternChartResult } from '../../types';
import { buildChartAt, generateWesternChart, getHouseForLongitude, normalizeDegrees, ZODIAC_SIGNS } from '../astronomyEngine';
import { HOUSE_AREA } from '../personalSignalEngine';
import { separation } from './skyContacts';
import { BOND_SENTENCES } from './bondSentences';

/**
 * Two charts side by side. The result is six separate subjects, each with what helps and what
 * asks for effort, and never one percentage: a single number would hide what the charts say.
 */

type PointId = PlanetId | 'asc' | 'mc';
export type BondId = 'emotion' | 'talk' | 'attraction' | 'trust' | 'friction' | 'growth';
export type BondTone = 'easy' | 'mixed' | 'effort' | 'faint';

interface Point {
  id: PointId;
  nameTr: string;
  longitude: number;
}

export interface BondEvidence {
  text: string;
  /** The same contact in everyday words. */
  plain: string;
  aspectTr: string;
  orb: number;
  tone: number;
  weight: number;
}

export interface BondTheme {
  id: BondId;
  label: string;
  tone: BondTone;
  /** 0..1, how much in the two charts points this way. For ordering and bars, not a probability. */
  support: number;
  effort: number;
  headline: string;
  plain: string;
  tip: string;
  evidence: BondEvidence[];
}

export interface HouseOverlay {
  planetTr: string;
  owner: string;
  host: string;
  house: number;
  text: string;
}

export interface BondChart {
  kind: 'composite' | 'davison';
  sunSignTr: string;
  moonSignTr?: string;
  venusSignTr: string;
  sunHouse?: number;
  text: string;
  basis: string;
}

export interface RelationshipReport {
  nameA: string;
  nameB: string;
  themes: BondTheme[];
  overlays: HouseOverlay[];
  composite: BondChart;
  davison: BondChart;
  notes: string[];
  headline: string;
}

const PLANETS: PlanetId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'rahu'];
const ASPECTS = [
  { angle: 0, nameTr: 'kavuşum', weight: 1.2, orb: 6 },
  { angle: 60, nameTr: 'sekstil', weight: 0.7, orb: 4 },
  { angle: 90, nameTr: 'kare', weight: 1, orb: 5 },
  { angle: 120, nameTr: 'üçgen', weight: 1, orb: 5.5 },
  { angle: 180, nameTr: 'karşıt', weight: 1, orb: 6 },
];

const pair = (a: string, b: string) => [a, b].sort().join('-');
const table = (rows: [string, string, number][]) => new Map(rows.map(([a, b, w]) => [pair(a, b), w]));

/** How directly a pair of points speaks about each subject. */
const RELEVANCE: Record<Exclude<BondId, 'friction'>, Map<string, number>> = {
  emotion: table([
    ['moon', 'moon', 1], ['sun', 'moon', 1], ['moon', 'venus', 0.9], ['moon', 'saturn', 0.6], ['moon', 'asc', 0.6],
    ['moon', 'neptune', 0.5], ['sun', 'sun', 0.5], ['moon', 'jupiter', 0.5],
  ]),
  talk: table([
    ['mercury', 'mercury', 1], ['mercury', 'moon', 0.8], ['mercury', 'sun', 0.8], ['mercury', 'saturn', 0.8],
    ['mercury', 'mars', 0.7], ['mercury', 'jupiter', 0.6], ['mercury', 'venus', 0.6], ['mercury', 'asc', 0.6], ['mercury', 'uranus', 0.5],
  ]),
  attraction: table([
    ['venus', 'mars', 1], ['sun', 'venus', 0.8], ['venus', 'venus', 0.8], ['mars', 'mars', 0.6], ['venus', 'asc', 0.8],
    ['mars', 'asc', 0.7], ['sun', 'mars', 0.7], ['venus', 'pluto', 0.7], ['moon', 'mars', 0.6], ['venus', 'uranus', 0.5],
  ]),
  trust: table([
    ['saturn', 'sun', 1], ['saturn', 'moon', 0.9], ['saturn', 'venus', 1], ['saturn', 'asc', 0.8], ['saturn', 'mc', 0.6],
    ['saturn', 'saturn', 0.5], ['rahu', 'sun', 0.6], ['rahu', 'moon', 0.6], ['rahu', 'venus', 0.6], ['sun', 'sun', 0.5],
  ]),
  growth: table([
    ['jupiter', 'sun', 1], ['jupiter', 'moon', 0.9], ['jupiter', 'venus', 0.9], ['jupiter', 'mercury', 0.7], ['jupiter', 'jupiter', 0.5],
    ['jupiter', 'asc', 0.8], ['jupiter', 'mc', 0.7], ['sun', 'mc', 0.6], ['pluto', 'sun', 0.5], ['uranus', 'sun', 0.5], ['neptune', 'sun', 0.4],
  ]),
};
const PERSONAL: PointId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'asc'];
const PRESSING: PointId[] = ['mars', 'saturn', 'uranus', 'pluto'];

const TEXT: Record<BondId, { label: string } & Record<BondTone, { headline: string; plain: string; tip: string }>> = {
  emotion: {
    label: 'Duygusal yakınlık',
    easy: { headline: 'Birbirinizi sözsüz anlayabiliyorsunuz', plain: 'Zor bir günün sonunda birbirinizin yanında gevşeyebilirsiniz. Uzun uzun açıklamak gerekmeyebilir.', tip: 'Rahatlığa güvenip teşekkür etmeyi unutmayın.' },
    mixed: { headline: 'Yakınsınız ama ritminiz farklı', plain: 'Biriniz konuşmak isterken öbürünüz sessizlik isteyebilir. İkisi de sevgisizlik değildir.', tip: 'Üzgünken neye ihtiyacınız olduğunu sakin bir günde birbirinize anlatın.' },
    effort: { headline: 'Duyguyu farklı dilde söylüyorsunuz', plain: 'Birinin küçük bulduğu şey öbürünü kırabilir. Tahmin etmek yerine sormak işe yarar.', tip: '“Şu an beni dinlemeni mi istersin, çözüm mü?” diye sorun.' },
    faint: { headline: 'Duygu tarafında öne çıkan bir bağ yok', plain: 'Haritalar burada az şey söylüyor. Yakınlığı birlikte geçirdiğiniz zaman kurar.', tip: 'Küçük ve düzenli bir alışkanlık edinin.' },
  },
  talk: {
    label: 'İletişim',
    easy: { headline: 'Sohbetiniz kolay akıyor', plain: 'Sıradan bir konu bile saatlerce konuşulabilir. Derdini anlatmak için doğru kelimeyi aramak gerekmeyebilir.', tip: 'Zor konuları da bu rahatlığın olduğu bir anda açın.' },
    mixed: { headline: 'Çok konuşup az anlaşabilirsiniz', plain: 'Sohbet var, ama önemli konuda biriniz yanlış anlayabilir.', tip: 'Önemli bir kararı konuştuktan sonra birer cümleyle tekrar edin.' },
    effort: { headline: 'Söz kolay yanlış anlaşılıyor', plain: 'Ses tonu ya da kısa bir mesaj gereksiz tartışma başlatabilir.', tip: 'Kırıcı konuyu mesajla değil yüz yüze konuşun.' },
    faint: { headline: 'İletişimde belirgin bir işaret yok', plain: 'Nasıl konuşacağınızı haritadan çok alışkanlıklarınız belirler.', tip: 'Birbirinize günde bir gerçek soru sorun.' },
  },
  attraction: {
    label: 'Çekim ve romantizm',
    easy: { headline: 'Aranızda doğal bir çekim teması var', plain: 'Bakışmak, şakalaşmak ve ilgi göstermek kendiliğinden gelebilir.', tip: 'İlgiyi alışkanlığa bırakmayın, küçük sürprizleri sürdürün.' },
    mixed: { headline: 'Çekim var, temposu inişli çıkışlı', plain: 'Bir gün çok yakın, bir gün uzak hissedebilirsiniz.', tip: 'Uzak hissettiğinizde hemen anlam yüklemeyin, bir gün bekleyip konuşun.' },
    effort: { headline: 'Kıvılcım da var, inat da', plain: 'Çekim ve gurur aynı yerden gelebilir. Yarış başlarsa ikiniz de yorulursunuz.', tip: 'Kimin haklı olduğunu değil, neye üzüldüğünüzü konuşun.' },
    faint: { headline: 'Çekim haritalarda öne çıkmıyor', plain: 'Bu, çekim olmadığı anlamına gelmez. Bağınız başka bir yerden kurulmuş olabilir.', tip: 'Sizi yakınlaştıran ortak ilgiyi büyütün.' },
  },
  trust: {
    label: 'Güven ve uzun yol',
    easy: { headline: 'Birbirinize dayanak olabilirsiniz', plain: 'Para, ev ya da zor bir dönem gibi konularda birbirinize güvenebilirsiniz.', tip: 'Ortak bir hedefi yazıya dökün.' },
    mixed: { headline: 'Bağlılık var, yükü eşit değil', plain: 'Biriniz daha çok sorumluluk alıyor gibi hissedebilir.', tip: 'Kimin neyi üstlendiğini açıkça paylaşın.' },
    effort: { headline: 'Güven zamanla ve emekle kuruluyor', plain: 'Eleştiri ya da mesafe kolay incitebilir. Sabır ve açık sınırlar gerekir.', tip: 'Eleştirmeden önce iyi giden bir şeyi söyleyin.' },
    faint: { headline: 'Uzun yol için belirgin bir işaret yok', plain: 'Kalıcılık haritadan değil, ikinizin seçiminden gelir.', tip: 'Beklentinizi acele etmeden konuşun.' },
  },
  friction: {
    label: 'Gerilim alanları',
    easy: { headline: 'Gerginlik kolay dağılıyor', plain: 'Haritalarda sizi zorlayan az gösterge var.', tip: 'Kolay geçen konuları da ara sıra konuşun.' },
    mixed: { headline: 'Bilinen birkaç konu var', plain: 'Tartışma çıkarsa büyük olasılıkla aynı birkaç yerden çıkar.', tip: 'O konuları yorgunken açmayın.' },
    effort: { headline: 'Öfke ve inat dikkat istiyor', plain: 'Haritalarda sert dokunuş çok. Bu ayrılık demek değildir, mola vermeyi bilmek gerekir.', tip: 'Ses yükselince yarım saat ara verip sonra devam edin.' },
    faint: { headline: 'Belirgin bir gerilim işareti yok', plain: 'Haritalar burada sakin.', tip: 'Sessiz kalan konuları da merak edin.' },
  },
  growth: {
    label: 'Birlikte gelişim',
    easy: { headline: 'Birbirinizin ufkunu açıyorsunuz', plain: 'Biriniz bir hayal anlattığında öbürünüz “hadi deneyelim” diyebilir.', tip: 'Birlikte öğreneceğiniz bir şey seçin.' },
    mixed: { headline: 'Birlikte büyürken değişiyorsunuz', plain: 'Biriniz hızlı değişirken öbürünüz alıştığı düzeni arayabilir.', tip: 'Yeni kararları birbirinize erkenden haber verin.' },
    effort: { headline: 'Hedefleriniz farklı yöne çekiyor', plain: 'Aynı şeyi istemek zorunda değilsiniz, ama ortak bir nokta seçmek gerekir.', tip: 'Birer hedef yazın, kesişeni bulun.' },
    faint: { headline: 'Ortak hedef haritada öne çıkmıyor', plain: 'Birlikte nereye gideceğinizi siz belirlersiniz.', tip: 'Üç ay sonrası için küçük bir plan yapın.' },
  },
};

/** "Ayşe’nin", "Can’ın": the ending follows the last vowel, and a final vowel takes an n. */
export function possessive(name: string): string {
  if (name === 'O') return 'Onun';
  const lower = name.toLocaleLowerCase('tr-TR');
  const vowel = lower.match(/[aıoueiöü](?=[^aıoueiöü]*$)/)?.[0] ?? 'e';
  const ending = 'aı'.includes(vowel) ? 'ın' : 'ei'.includes(vowel) ? 'in' : 'ou'.includes(vowel) ? 'un' : 'ün';
  return `${name}’${/[aıoueiöü]$/.test(lower) ? 'n' : ''}${ending}`;
}

/** The sentence for one contact, told with both names. `first` owns the point `p`, `second` owns `q`. */
export function bondSentence(p: string, q: string, first: string, second: string, isGood: boolean): string {
  const straight = BOND_SENTENCES[`${p} ${q}`];
  const found = straight ?? BOND_SENTENCES[`${q} ${p}`];
  const [a, b] = straight ? [first, second] : [second, first];
  if (!found) return isGood ? `${a} ve ${b} burada birbirine iyi gelebilir.` : `${a} ve ${b} burada zaman zaman çekişebilir.`;
  return found[isGood ? 0 : 1].replace(/\{([abAB])\}/g, (_, k: string) =>
    k === 'a' ? a : k === 'b' ? b : possessive(k === 'A' ? a : b)
  );
}

const firstName = (name: string, fallback: string) => name.trim().split(/\s+/)[0] || fallback;

function pointsOf(chart: WesternChartResult, timeUnknown: boolean): Point[] {
  const planets = chart.planets
    // Without a birth time the Moon can be seven degrees off, more than any orb used here.
    .filter((p) => PLANETS.includes(p.id) && !(timeUnknown && p.id === 'moon'))
    .map((p) => ({ id: p.id as PointId, nameTr: p.nameTr, longitude: p.tropicalLongitude }));
  if (timeUnknown) return planets;
  return [
    ...planets,
    { id: 'asc', nameTr: 'Yükselen', longitude: chart.ascendant.tropicalLongitude },
    { id: 'mc', nameTr: 'Tepe Noktası', longitude: chart.midheaven.tropicalLongitude },
  ];
}

function aspectTone(angle: number, a: PointId, b: PointId): number {
  if (angle === 60 || angle === 120) return 1;
  if (angle === 90 || angle === 180) return -1;
  // Two points in one place strengthen each other; with a heavy planet that also means pressure.
  return PRESSING.includes(a) || PRESSING.includes(b) ? -0.3 : 1;
}

/** Many small signs must not add up to more than "very clear". */
const saturate = (sum: number) => 1 - Math.exp(-sum / 1.4);

export const circularMidpoint = (a: number, b: number): number =>
  normalizeDegrees(a + (normalizeDegrees(b - a + 180) - 180) / 2);

const signName = (longitude: number) => ZODIAC_SIGNS[Math.floor(longitude / 30) % 12].nameTr;

const HOUSE_EFFECT: Partial<Record<PlanetId, string>> = {
  sun: 'öne çıkarabilir',
  moon: 'duygusal hale getirebilir',
  venus: 'güzelleştirebilir',
  mars: 'hareketlendirebilir',
  jupiter: 'büyütebilir',
  saturn: 'ciddiye aldırabilir',
};

const ELEMENT_BOND: Record<string, string> = {
  Ateş: 'Birlikte harekete geçtiğinizde canlanan bir ilişki. Durağanlık sizi sıkar.',
  Toprak: 'Birlikte bir şey kurduğunuzda güçlenen bir ilişki. Söz ve düzen önemlidir.',
  Hava: 'Konuştukça yaşayan bir ilişki. Merakı ve sohbeti canlı tutun.',
  Su: 'Duyguyla beslenen bir ilişki. Güvende hissetmek her şeyden önce gelir.',
};

export function buildRelationship(a: BirthInput, b: BirthInput): RelationshipReport {
  const chartA = generateWesternChart(a);
  const chartB = generateWesternChart(b);
  const unknownA = Boolean(a.timeUnknown);
  const unknownB = Boolean(b.timeUnknown);
  const nameA = firstName(a.name, 'Sen');
  const nameB = firstName(b.name, 'O');

  const evidence: Record<BondId, BondEvidence[]> = { emotion: [], talk: [], attraction: [], trust: [], friction: [], growth: [] };
  for (const pa of pointsOf(chartA, unknownA)) {
    for (const pb of pointsOf(chartB, unknownB)) {
      const gap = separation(pa.longitude, pb.longitude);
      const aspect = ASPECTS.find((x) => Math.abs(gap - x.angle) <= x.orb);
      if (!aspect) continue;
      const orb = Math.abs(gap - aspect.angle);
      const tone = aspectTone(aspect.angle, pa.id, pb.id);
      const axis = [pa.id, pb.id].some((id) => id === 'asc' || id === 'mc') ? 1.15 : 1;
      const weight = aspect.weight * (1 - orb / aspect.orb) * axis;
      const entry = (relevance: number, itsTone = tone): BondEvidence => ({
        text: `${nameA} ${pa.nameTr} ile ${nameB} ${pb.nameTr}`,
        plain: bondSentence(pa.id, pb.id, nameA, nameB, itsTone > 0),
        aspectTr: aspect.nameTr,
        orb,
        tone: itsTone,
        weight: weight * relevance,
      });
      for (const id of Object.keys(RELEVANCE) as (keyof typeof RELEVANCE)[]) {
        const relevance = RELEVANCE[id].get(pair(pa.id, pb.id));
        if (relevance) evidence[id].push(entry(relevance));
      }
      const presses =
        (PRESSING.includes(pa.id) && [...PERSONAL, ...PRESSING].includes(pb.id)) ||
        (PRESSING.includes(pb.id) && PERSONAL.includes(pa.id));
      const slowPair = !PERSONAL.includes(pa.id) && !PERSONAL.includes(pb.id);
      if (presses && !slowPair && tone < 0) evidence.friction.push(entry(0.8));
    }
  }

  const themes = (Object.keys(evidence) as BondId[]).map<BondTheme>((id) => {
    const list = evidence[id].sort((x, y) => y.weight - x.weight);
    const sum = (sign: number) =>
      list.reduce((n, e) => n + (Math.sign(e.tone) === sign ? e.weight * Math.abs(e.tone) : 0), 0);
    const support = saturate(sum(1));
    const effort = saturate(sum(-1));
    let tone: BondTone;
    if (id === 'friction') tone = effort < 0.25 ? 'easy' : effort < 0.72 ? 'mixed' : 'effort';
    else if (support + effort < 0.2) tone = 'faint';
    else tone = support > effort * 1.5 ? 'easy' : effort > support * 1.5 ? 'effort' : 'mixed';
    return { id, label: TEXT[id].label, tone, support, effort, ...TEXT[id][tone], evidence: list.slice(0, 5) };
  });

  const overlay = (owner: string, guest: WesternChartResult, guestUnknown: boolean, host: string, home: WesternChartResult) =>
    guest.planets
      .filter((p) => ['sun', 'moon', 'venus', 'mars', 'jupiter', 'saturn'].includes(p.id) && !(guestUnknown && p.id === 'moon'))
      .map<HouseOverlay>((p) => {
        const house = getHouseForLongitude(p.tropicalLongitude, home.houses);
        const text = `${owner}, ${possessive(host)} “${HOUSE_AREA[house]}” tarafını ${HOUSE_EFFECT[p.id]} (${p.nameTr}, ${house}. ev).`;
        return { planetTr: p.nameTr, owner, host, house, text };
      });

  const notes: string[] = [];
  for (const [name, unknown] of [[nameA, unknownA], [nameB, unknownB]] as const) {
    if (unknown) notes.push(`${name} için doğum saati bilinmiyor. Ay, yükselen ve ${name} haritasının evleri hesaba katılmadı.`);
  }

  const anyUnknown = unknownA || unknownB;
  const mid = (id: PlanetId) =>
    circularMidpoint(
      chartA.planets.find((p) => p.id === id)!.tropicalLongitude,
      chartB.planets.find((p) => p.id === id)!.tropicalLongitude
    );
  const compositeSun = mid('sun');
  const davisonChart = buildChartAt({
    jd: (chartA.telemetry.julianDay + chartB.telemetry.julianDay) / 2,
    latitude: (a.location.latitude + b.location.latitude) / 2,
    longitude: normalizeDegrees(circularMidpoint(a.location.longitude, b.location.longitude) + 180) - 180,
    houseSystem: 'placidus',
    ayanamsa: a.ayanamsa,
  });
  const fromDavison = (id: PlanetId) => davisonChart.planets.find((p) => p.id === id)!;
  const elementText = (longitude: number) => ELEMENT_BOND[ZODIAC_SIGNS[Math.floor(longitude / 30) % 12].element];

  const named = themes.filter((t) => t.id !== 'friction');
  const best = [...named].sort((x, y) => y.support - y.effort - (x.support - x.effort))[0];

  return {
    nameA,
    nameB,
    themes,
    overlays: [
      ...(unknownB ? [] : overlay(nameA, chartA, unknownA, nameB, chartB)),
      ...(unknownA ? [] : overlay(nameB, chartB, unknownB, nameA, chartA)),
    ],
    composite: {
      kind: 'composite',
      sunSignTr: signName(compositeSun),
      moonSignTr: anyUnknown ? undefined : signName(mid('moon')),
      venusSignTr: signName(mid('venus')),
      text: elementText(compositeSun),
      basis: 'İki haritadaki aynı gezegenlerin tam ortası alındı. Bu gökyüzünde görülmüş bir an değil, sembolik bir haritadır.',
    },
    davison: {
      kind: 'davison',
      sunSignTr: fromDavison('sun').tropicalSign.nameTr,
      moonSignTr: anyUnknown ? undefined : fromDavison('moon').tropicalSign.nameTr,
      venusSignTr: fromDavison('venus').tropicalSign.nameTr,
      sunHouse: anyUnknown ? undefined : fromDavison('sun').house,
      text: elementText(fromDavison('sun').tropicalLongitude),
      basis: 'İki doğum anının ve iki doğum yerinin tam ortası için gerçek gökyüzü hesaplandı.',
    },
    notes,
    headline: best.headline,
  };
}

export function describeRelationshipForAi(r: RelationshipReport): string {
  const word: Record<BondTone, string> = { easy: 'destekleyici', mixed: 'karışık', effort: 'emek isteyen', faint: 'belirsiz' };
  return [
    `${r.nameA} VE ${r.nameB} İLİŞKİ ANALİZİ (hesaplanmış):`,
    ...r.themes.map(
      (t) => `- ${t.label}: ${word[t.tone]}. ${t.evidence.slice(0, 3).map((e) => `${e.text} ${e.aspectTr} (${e.orb.toFixed(1)}°)`).join('; ') || 'dayanak yok'}`
    ),
    ...r.notes.map((n) => `- ${n}`),
    'Uyum yüzdesi, kesin evlilik ya da kesin ayrılık söyleme. Destekleyen ve emek isteyen yanı birlikte anlat.',
  ].join('\n');
}
