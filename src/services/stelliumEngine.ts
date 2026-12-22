import { getBirthUtcOffset } from './timezoneService';
import {
  BirthInput,
  HouseCusp,
  PlanetId,
  PlanetPosition,
  WesternChartResult,
  ZodiacSignInfo,
} from '../types';
import {
  ZODIAC_SIGNS,
  calculateAyanamsa,
  calculateJulianDay,
  calculatePlanetaryPositions,
  getHouseForLongitude,
  normalizeDegrees,
} from './astronomyEngine';

export interface ArabicPartEntry {
  id: 'fortune' | 'spirit' | 'eros' | 'necessity' | 'victory';
  nameTr: string;
  formulaNote: string;
  longitude: number;
  signTr: string;
  house: number;
  houseTitle: string;
  interpretation: string;
}

export interface MidpointHit {
  midpointPairTr: string;
  midpointPairKey: string;
  midpointTheme: string;
  midpointLongitude: number;
  midpointSignTr: string;
  hitPlanetId: PlanetId;
  hitPlanetTr: string;
  hitAspectTr: 'Kavuşum' | 'Kare (90°)' | 'Karşıt (180°)';
  orb: number;
  bluntMeaning: string;
}

export interface ProgressedAspectHit {
  progressedPlanetId: PlanetId;
  progressedPlanetTr: string;
  natalPlanetId: PlanetId;
  natalPlanetTr: string;
  aspectNameTr: string;
  nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
  orb: number;
  meaning: string;
}

export interface SecondaryProgressionReport {
  ageYears: number;
  progressedDateLabel: string;
  progressedSunSignTr: string;
  progressedSunHouse: number;
  progressedMoonSignTr: string;
  progressedMoonHouse: number;
  progressedMoonPhase: string;
  progressedMoonPhaseMeaning: string;
  progressedVenusSignTr: string;
  progressedMarsSignTr: string;
  progressedAspects: ProgressedAspectHit[];
  summary: string;
}

export interface StelliumSynthesis {
  arabicParts: ArabicPartEntry[];
  midpointHits: MidpointHit[];
  progressions: SecondaryProgressionReport;
  promptSummary: string;
}

const HOUSE_DOMAIN_SHORT: Record<number, string> = {
  1: 'Kimlik ve Duruş Alanı',
  2: 'Para, Kazanç ve Özdeğer Alanı',
  3: 'Zihin, İletişim ve Yakın Çevre',
  4: 'Yuva, Kökler ve İç Huzur',
  5: 'Aşk, Tutku ve Yaratıcılık',
  6: 'Günlük Emek, Sağlık ve Rakipler',
  7: 'Evlilik, Ortaklık ve Açık Karşılaşma',
  8: 'Kriz, Ortak Para ve Gizli Sırlar',
  9: 'Uzaklar, Hukuk ve İnanç',
  10: 'Kariyer, Zirve ve İtibar',
  11: 'Sosyal Çevre ve Büyük Hedefler',
  12: 'Bilinçaltı, Kayıplar ve Arınma',
};

const PLANET_LABELS_TR: Partial<Record<PlanetId, string>> = {
  sun: 'Güneş',
  moon: 'Ay',
  mercury: 'Merkür',
  venus: 'Venüs',
  mars: 'Mars',
  jupiter: 'Jüpiter',
  saturn: 'Satürn',
  uranus: 'Uranüs',
  neptune: 'Neptün',
  pluto: 'Plüton',
  rahu: 'Kuzey Düğüm',
  ketu: 'Güney Düğüm',
};

function signFromLon(lon: number): ZodiacSignInfo {
  const norm = normalizeDegrees(lon);
  return ZODIAC_SIGNS[Math.floor(norm / 30) % 12];
}

function shortestArc(a: number, b: number): number {
  let diff = Math.abs(normalizeDegrees(a) - normalizeDegrees(b));
  if (diff > 180) diff = 360 - diff;
  return diff;
}

function calculateMidpointLon(lonA: number, lonB: number): number {
  const a = normalizeDegrees(lonA);
  const b = normalizeDegrees(lonB);
  let diff = b - a;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return normalizeDegrees(a + diff / 2);
}

/**
 * Stellium components/arabic_parts.py equivalents:
 * Computes Fortune, Spirit, Eros, Necessity, and Victory using real Sect polarity.
 */
export function computeExpandedArabicParts(
  chart: WesternChartResult,
  isDayChart: boolean
): ArabicPartEntry[] {
  const asc = chart.ascendant.tropicalLongitude;
  const sun = chart.planets.find((p) => p.id === 'sun')!.tropicalLongitude;
  const moon = chart.planets.find((p) => p.id === 'moon')!.tropicalLongitude;
  const venus = chart.planets.find((p) => p.id === 'venus')!.tropicalLongitude;
  const mars = chart.planets.find((p) => p.id === 'mars')!.tropicalLongitude;
  const mercury = chart.planets.find((p) => p.id === 'mercury')!.tropicalLongitude;
  const jupiter = chart.planets.find((p) => p.id === 'jupiter')!.tropicalLongitude;
  const saturn = chart.planets.find((p) => p.id === 'saturn')!.tropicalLongitude;

  const fortuneLon = isDayChart
    ? normalizeDegrees(asc + moon - sun)
    : normalizeDegrees(asc + sun - moon);
  const spiritLon = isDayChart
    ? normalizeDegrees(asc + sun - moon)
    : normalizeDegrees(asc + moon - sun);
  const erosLon = isDayChart
    ? normalizeDegrees(asc + venus - spiritLon)
    : normalizeDegrees(asc + spiritLon - venus);
  const necessityLon = isDayChart
    ? normalizeDegrees(asc + fortuneLon - mercury)
    : normalizeDegrees(asc + mercury - fortuneLon);
  const victoryLon = isDayChart
    ? normalizeDegrees(asc + jupiter - spiritLon)
    : normalizeDegrees(asc + spiritLon - jupiter);

  // Also check hard Saturn/Mars proximity to Parts for blunt interpretation
  const specs: {
    id: ArabicPartEntry['id'];
    nameTr: string;
    formulaNote: string;
    lon: number;
    baseGood: string;
  }[] = [
    {
      id: 'fortune',
      nameTr: 'Şans Noktası (Pars Fortunae)',
      formulaNote: 'Beden, maddi akış ve somut kısmet kapısı',
      lon: fortuneLon,
      baseGood: 'dünyevi rahatlık ve maddi akışın anahtarı bu alanda çalışır',
    },
    {
      id: 'spirit',
      nameTr: 'Ruh Noktası (Pars Spiritus)',
      formulaNote: 'Özgür irade, amaç ve zihinsel karar merkezi',
      lon: spiritLon,
      baseGood: 'kendi seçiminle kaderini değiştireceğin irade kapısı buradadır',
    },
    {
      id: 'eros',
      nameTr: 'Tutku ve Aşk Noktası (Pars Amoris)',
      formulaNote: 'Çekim, arzu ve gönül bağlarının yakıtı',
      lon: erosLon,
      baseGood: 'kalbini ve arzularını harekete geçiren manyetik nokta buradadır',
    },
    {
      id: 'necessity',
      nameTr: 'Zorunluluk Noktası (Pars Necessitatis)',
      formulaNote: 'Kaçınılmaz sorumluluk, borç ve kadersel sıkışma eşiği',
      lon: necessityLon,
      baseGood: 'kaçtıkça önüne çıkan mecburi yaşam sınavı ve bedel noktası buradadır',
    },
    {
      id: 'victory',
      nameTr: 'Zafer ve İtibar Noktası (Pars Victoriae)',
      formulaNote: 'Mücadele sonrası gelen somut galibiyet',
      lon: victoryLon,
      baseGood: 'sabrettiğinde rakiplerin önünde elini güçlendiren zafer noktası burasıdır',
    },
  ];

  return specs.map((spec) => {
    const sign = signFromLon(spec.lon);
    const house = getHouseForLongitude(spec.lon, chart.houses);
    const houseTitle = HOUSE_DOMAIN_SHORT[house] || 'Yaşam Alanı';
    const satDist = shortestArc(spec.lon, saturn);
    const marsDist = shortestArc(spec.lon, mars);
    const caution =
      satDist <= 6
        ? ' Satürn buraya çok yakın durduğu için sonuçlar geç gelir, bedel ödetir.'
        : marsDist <= 6
        ? ' Mars yakınlığı burada aceleci hamle ve sert sürtüşme riski taşır.'
        : '';

    return {
      id: spec.id,
      nameTr: spec.nameTr,
      formulaNote: spec.formulaNote,
      longitude: spec.lon,
      signTr: sign.nameTr,
      house,
      houseTitle,
      interpretation: `${spec.nameTr}, ${sign.nameTr} burcunda ve ${houseTitle} içinde; ${spec.baseGood}.${caution}`,
    };
  });
}

/**
 * Stellium components/midpoints.py equivalent:
 * Detects tight planetary & angle contacts (0°, 90°, 180°, orb <= 1.75°) to critical Midpoints.
 */
export function computeMidpointContacts(chart: WesternChartResult): MidpointHit[] {
  const getLon = (id: PlanetId | 'asc' | 'mc'): number | undefined => {
    if (id === 'asc') return chart.ascendant.tropicalLongitude;
    if (id === 'mc') return chart.midheaven.tropicalLongitude;
    return chart.planets.find((p) => p.id === id)?.tropicalLongitude;
  };

  const pairs: {
    a: PlanetId | 'asc';
    b: PlanetId | 'mc';
    key: string;
    labelTr: string;
    theme: string;
    meaning: string;
  }[] = [
    {
      a: 'sun',
      b: 'moon',
      key: 'sun_moon',
      labelTr: 'Güneş / Ay Orta Noktası',
      theme: 'Evlilik, ruh eşliği ve içsel bütünlük merkezi',
      meaning: 'ilişki ve kimlik dengeni doğrudan tetikler; buraya düşen sert gezegen bağlarda kırılma yaratır.',
    },
    {
      a: 'venus',
      b: 'mars',
      key: 'venus_mars',
      labelTr: 'Venüs / Mars Orta Noktası',
      theme: 'Tutku, arzu ve tensel çekim ekseni',
      meaning: 'aşkta tutkuyu büyütür ama yanlış açıda kıskançlık ve ani kopuş ateşler.',
    },
    {
      a: 'moon',
      b: 'saturn',
      key: 'moon_saturn',
      labelTr: 'Ay / Satürn Orta Noktası',
      theme: 'Duygusal duvarlar, yalnızlık ve ağır sorumluluk eşiği',
      meaning: 'kalbi kolay açamama, terk edilme korkusu veya duygusal soğuma riskini gösterir.',
    },
    {
      a: 'mercury',
      b: 'uranus',
      key: 'mercury_uranus',
      labelTr: 'Merkür / Uranüs Orta Noktası',
      theme: 'Keskin zeka, ani karar ve patavatsız dürüstlük',
      meaning: 'parlak fikir verir ama düşünmeden söylenen sözle köprü yakma tehlikesi taşır.',
    },
    {
      a: 'mars',
      b: 'saturn',
      key: 'mars_saturn',
      labelTr: 'Mars / Satürn Orta Noktası',
      theme: 'Frenlenmiş öfke, kriz dayanıklılığı ve sert engel',
      meaning: 'sabırsız atılımlarda duvara çarpma ya da birikmiş öfkenin patlama riskidir.',
    },
    {
      a: 'jupiter',
      b: 'pluto',
      key: 'jupiter_pluto',
      labelTr: 'Jüpiter / Plüton Orta Noktası',
      theme: 'Büyük güç, servet ve kontrol hırsı',
      meaning: 'büyük yükseliş ihtimali verir ama kibre veya güç savaşına kapılırsan sert bedel ödetir.',
    },
    {
      a: 'asc',
      b: 'mc',
      key: 'asc_mc',
      labelTr: 'Yükselen / Tepe Orta Noktası',
      theme: 'Kişisel kader, dış imaj ve hayat yönü',
      meaning: 'toplum önündeki duruşun ve hayat çizgini kalıcı biçimde mühürler.',
    },
  ];

  const hits: MidpointHit[] = [];
  const checkPlanets = chart.planets.filter((p) => p.id !== 'chiron');

  for (const pair of pairs) {
    const lonA = getLon(pair.a);
    const lonB = getLon(pair.b);
    if (lonA === undefined || lonB === undefined) continue;

    const midLon = calculateMidpointLon(lonA, lonB);
    const midSign = signFromLon(midLon);

    for (const p of checkPlanets) {
      if (p.id === pair.a || p.id === pair.b) continue;
      const dist = shortestArc(midLon, p.tropicalLongitude);

      let hitAspectTr: MidpointHit['hitAspectTr'] | null = null;
      let orb = 99;
      if (dist <= 1.75) {
        hitAspectTr = 'Kavuşum';
        orb = dist;
      } else if (Math.abs(dist - 90) <= 1.65) {
        hitAspectTr = 'Kare (90°)';
        orb = Math.abs(dist - 90);
      } else if (Math.abs(dist - 180) <= 1.65) {
        hitAspectTr = 'Karşıt (180°)';
        orb = Math.abs(dist - 180);
      }

      if (hitAspectTr) {
        const isHardPlanet = ['saturn', 'mars', 'pluto', 'uranus', 'ketu'].includes(p.id);
        const nuance = isHardPlanet
          ? `${p.nameTr} burada sert sınav ve gerilim üretiyor.`
          : `${p.nameTr} burada güçlü destek ve farkındalık veriyor.`;

        hits.push({
          midpointPairTr: pair.labelTr,
          midpointPairKey: pair.key,
          midpointTheme: pair.theme,
          midpointLongitude: midLon,
          midpointSignTr: midSign.nameTr,
          hitPlanetId: p.id,
          hitPlanetTr: p.nameTr,
          hitAspectTr,
          orb: Number(orb.toFixed(2)),
          bluntMeaning: `${pair.labelTr} (${midSign.nameTr}), doğumdaki ${p.nameTr} ile ${hitAspectTr} temasında: ${pair.meaning} ${nuance}`,
        });
      }
    }
  }

  return hits.sort((a, b) => a.orb - b.orb).slice(0, 6);
}

/**
 * Stellium examples/progressions_cookbook.py equivalent:
 * True Secondary Progressions (1 ephemeris day after birth = 1 solar year of life).
 */
export function computeSecondaryProgressions(
  input: BirthInput,
  natalChart: WesternChartResult
): SecondaryProgressionReport {
  const [yRaw, mRaw, dRaw] = (input.birthDate || '1995-05-15').split('-').map(Number);
  const [hRaw, minRaw] = (input.birthTime || '12:00').split(':').map(Number);
  const year = Number.isFinite(yRaw) && yRaw > 1800 ? yRaw : 1995;
  const month = Number.isFinite(mRaw) && mRaw >= 1 && mRaw <= 12 ? mRaw : 5;
  const day = Number.isFinite(dRaw) && dRaw >= 1 && dRaw <= 31 ? dRaw : 15;
  const hour = Number.isFinite(hRaw) ? hRaw : 12;
  const minute = Number.isFinite(minRaw) ? minRaw : 0;

  const birthUtcMs = Date.UTC(year, month - 1, day, hour, minute) - getBirthUtcOffset(input) * 3600000;
  const nowMs = Date.now();
  const ageYears = Math.max(0, (nowMs - birthUtcMs) / (365.2422 * 86400000));

  // Progressed JD = Birth JD + exact age in solar years (1 day = 1 year rule)
  const progJd = natalChart.telemetry.julianDay + ageYears;
  const ayanamsa = calculateAyanamsa(progJd, input.ayanamsa);
  const progPositions = calculatePlanetaryPositions(progJd, ayanamsa.value);

  const progSun = progPositions.get('sun')!;
  const progMoon = progPositions.get('moon')!;
  const progVenus = progPositions.get('venus')!;
  const progMars = progPositions.get('mars')!;

  const progSunSign = signFromLon(progSun.tropical);
  const progMoonSign = signFromLon(progMoon.tropical);
  const progVenusSign = signFromLon(progVenus.tropical);
  const progMarsSign = signFromLon(progMars.tropical);

  const progSunHouse = getHouseForLongitude(progSun.tropical, natalChart.houses);
  const progMoonHouse = getHouseForLongitude(progMoon.tropical, natalChart.houses);

  const elongation = normalizeDegrees(progMoon.tropical - progSun.tropical);
  let progressedMoonPhase = 'İlk Dördün Progresyonu';
  let progressedMoonPhaseMeaning =
    'Hayatında kararsızlığı kesip somut yön seçme eşiğindesin; eski konfor artık yetmiyor.';

  if (elongation < 45) {
    progressedMoonPhase = 'Progresif Yeni Ay Evresi';
    progressedMoonPhaseMeaning =
      'Önümüzdeki birkaç yılı belirleyecek yepyeni bir döngünün tohumu atılıyor; eski sayfa kapanıyor.';
  } else if (elongation < 90) {
    progressedMoonPhase = 'Progresif Hilal Evresi';
    progressedMoonPhaseMeaning =
      'Eski alışkanlıklarla yeni hedefler sürtüşüyor; cesaret etmezsen yerinde sayma riski var.';
  } else if (elongation < 135) {
    progressedMoonPhase = 'Progresif İlk Dördün Evresi';
    progressedMoonPhaseMeaning =
      'Kriz veya tıkanma üzerinden seni harekete zorlayan keskin bir karar yılı içindesin.';
  } else if (elongation < 180) {
    progressedMoonPhase = 'Progresif Şişkin Ay Evresi';
    progressedMoonPhaseMeaning =
      'Attığın adımları sorgulama ve hataları ayıklama dönemindesin; acele eden hata yapar.';
  } else if (elongation < 225) {
    progressedMoonPhase = 'Progresif Dolunay Evresi';
    progressedMoonPhaseMeaning =
      'Yıllardır biriken konular açık yüzleşmeye ve net sonuca ulaşıyor; iyi de olsa kötü de olsa artık gizli kalmaz.';
  } else if (elongation < 270) {
    progressedMoonPhase = 'Progresif Küçülen Ay Evresi';
    progressedMoonPhaseMeaning =
      'Meyveleri toplarken sırtındaki yükleri ve yanlış insanları eleme zamanındasın.';
  } else if (elongation < 315) {
    progressedMoonPhase = 'Progresif Son Dördün Evresi';
    progressedMoonPhaseMeaning =
      'Bilinçte büyük kırılma evresi; miadını doldurmuş iş veya bağları koparmadan yeni kapı açılmaz.';
  } else {
    progressedMoonPhase = 'Progresif Balzamik Evre';
    progressedMoonPhaseMeaning =
      'Büyük bir yaşam devri kapanıyor; zorla tutmaya çalıştığın şeyler elinden kayabilir, yeni sayfaya arınarak geçmelisin.';
  }

  // Progressed-to-Natal tight aspects (<= 1.6° orb)
  const progTargets: PlanetId[] = ['sun', 'moon', 'mercury', 'venus', 'mars'];
  const aspectAngles: {
    angle: number;
    nameTr: string;
    nature: ProgressedAspectHit['nature'];
    orbMax: number;
  }[] = [
    { angle: 0, nameTr: 'Kavuşum', nature: 'Nötr', orbMax: 1.5 },
    { angle: 60, nameTr: 'Sekstil (60°)', nature: 'Uyumlu', orbMax: 1.2 },
    { angle: 90, nameTr: 'Kare (90°)', nature: 'Zorlayıcı', orbMax: 1.5 },
    { angle: 120, nameTr: 'Üçgen (120°)', nature: 'Uyumlu', orbMax: 1.35 },
    { angle: 180, nameTr: 'Karşıt (180°)', nature: 'Zorlayıcı', orbMax: 1.5 },
  ];

  const progressedAspects: ProgressedAspectHit[] = [];
  const natalCore = natalChart.planets.filter((p) => p.id !== 'chiron');

  for (const pId of progTargets) {
    const pPos = progPositions.get(pId);
    if (!pPos) continue;
    const pTr = PLANET_LABELS_TR[pId] || pId;

    for (const nat of natalCore) {
      const diff = shortestArc(pPos.tropical, nat.tropicalLongitude);
      for (const asp of aspectAngles) {
        const orb = Math.abs(diff - asp.angle);
        if (orb <= asp.orbMax) {
          const isWarning =
            asp.nature === 'Zorlayıcı' ||
            (asp.angle === 0 && ['saturn', 'pluto', 'mars', 'ketu'].includes(nat.id));
          progressedAspects.push({
            progressedPlanetId: pId,
            progressedPlanetTr: `İlerletilmiş ${pTr}`,
            natalPlanetId: nat.id,
            natalPlanetTr: `Doğumdaki ${nat.nameTr}`,
            aspectNameTr: asp.nameTr,
            nature: asp.nature,
            orb: Number(orb.toFixed(2)),
            meaning: isWarning
              ? `İlerletilmiş ${pTr}, doğumdaki ${nat.nameTr} (${HOUSE_DOMAIN_SHORT[nat.house]}) noktasına sert ${asp.nameTr} kuruyor; bu alanda sabır taşması, yüzleşme veya mecburi değişim tetikleniyor.`
              : `İlerletilmiş ${pTr}, doğumdaki ${nat.nameTr} (${HOUSE_DOMAIN_SHORT[nat.house]}) ile uyumlu ${asp.nameTr} kuruyor; içsel olgunluk ve doğal akış desteği veriyor.`,
          });
          break;
        }
      }
    }
  }

  progressedAspects.sort((a, b) => a.orb - b.orb);
  const topAspects = progressedAspects.slice(0, 4);

  const progDayDate = new Date(birthUtcMs + ageYears * 86400000);
  const progressedDateLabel = progDayDate.toISOString().split('T')[0];

  const summary = `İkincil Progresyon saatin şu an ${progressedMoonPhase} içinde: İlerletilmiş Ay ${progMoonSign.nameTr} burcunda ve ${HOUSE_DOMAIN_SHORT[progMoonHouse]} alanında ilerliyor; İlerletilmiş Güneş ${progSunSign.nameTr} (${HOUSE_DOMAIN_SHORT[progSunHouse]}), İlerletilmiş Venüs ${progVenusSign.nameTr}, İlerletilmiş Mars ${progMarsSign.nameTr}. ${progressedMoonPhaseMeaning}`;

  return {
    ageYears: Number(ageYears.toFixed(2)),
    progressedDateLabel,
    progressedSunSignTr: progSunSign.nameTr,
    progressedSunHouse: progSunHouse,
    progressedMoonSignTr: progMoonSign.nameTr,
    progressedMoonHouse: progMoonHouse,
    progressedMoonPhase,
    progressedMoonPhaseMeaning,
    progressedVenusSignTr: progVenusSign.nameTr,
    progressedMarsSignTr: progMarsSign.nameTr,
    progressedAspects: topAspects,
    summary,
  };
}

/**
 * Fluent Stellium-style synthesis builder producing clean LLM prompt text (`toPromptText` equivalent).
 */
export function buildStelliumSynthesis(
  input: BirthInput,
  chart: WesternChartResult,
  isDayChart: boolean
): StelliumSynthesis {
  const arabicParts = computeExpandedArabicParts(chart, isDayChart);
  const midpointHits = computeMidpointContacts(chart);
  const progressions = computeSecondaryProgressions(input, chart);

  const partsLines = arabicParts.map((ap) => `- ${ap.interpretation}`).join('\n');
  const midpointLines =
    midpointHits.length > 0
      ? midpointHits.map((m) => `- ${m.bluntMeaning}`).join('\n')
      : '- Doğum haritasında ana gezegen orta noktalarına doğrudan sıkı dokunan çarpışma yok.';
  const progAspectLines =
    progressions.progressedAspects.length > 0
      ? progressions.progressedAspects.map((pa) => `- ${pa.meaning}`).join('\n')
      : '- İlerletilmiş gezegenlerden doğuma milimetrik sert darbe yok; ana yönü Progresif Ay fazı belirliyor.';

  const promptSummary = `STELLİUM İLERİ ANALİZ KATMANLARI (ARAP NOKTALARI, ORTA NOKTALAR VE İKİNCİL PROGRESYONLAR):
1. GENİŞLETİLMİŞ ARAP NOKTALARI:
${partsLines}

2. KRİTİK GEZEGEN ORTA NOKTALARI (MİDPOİNTS):
${midpointLines}

3. İKİNCİL PROGRESYONLAR (GÜNCEL İÇSEL SAAT VE GELİŞİM DÖNGÜSÜ):
- ${progressions.summary}
${progAspectLines}`;

  return {
    arabicParts,
    midpointHits,
    progressions,
    promptSummary,
  };
}
