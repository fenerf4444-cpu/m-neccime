import {
  AspectData,
  BirthInput,
  HouseCusp,
  PlanetPosition,
  WesternChartResult,
  ZodiacSignInfo,
} from '../types';
import { ZODIAC_SIGNS, normalizeDegrees } from './astronomyEngine';

export interface AspectPatternSummary {
  type: 'Stellium' | 'T-Kare' | 'Büyük Üçgen' | 'Büyük Kare' | 'Yod' | 'Uçurtma' | 'Mistik Dikdörtgen';
  label: string;
  planetsTr: string[];
  planetIds: string[];
  meaning: string;
}

export interface FixedStarContact {
  starName: string;
  starMeaning: string;
  planetTr: string;
  planetId: string;
  orb: number;
  nature: 'Kraliyet Yıldızı' | 'Sert / Sınavcı' | 'Talihli Sabit Yıldız';
}

export interface ProfectionInsight {
  age: number;
  profectedHouse: number;
  profectedHouseTitle: string;
  profectedSignTr: string;
  lordOfYearTr: string;
  lordOfYearId: string;
  lordNatalHouseTitle: string;
  summary: string;
}

export interface LiveMysticSky {
  moonPhaseRatio: number; // 0..1 (0=New, 0.5=Full)
  moonPhaseName: string;
  moonIllumination: number; // 0..100
  planetaryHourLordTr: string;
  planetaryHourTheme: string;
}

export interface HellenisticProfile {
  sect: 'Gündüz Haritası' | 'Gece Haritası';
  chartRulerTr: string;
  chartRulerId: string;
  chartRulerSignTr: string;
  chartRulerHouse: number;
  chartRulerSummary: string;
  partOfFortuneSignTr: string;
  partOfFortuneHouse: number;
  partOfSpiritSignTr: string;
  partOfSpiritHouse: number;
  profection: ProfectionInsight;
  patterns: AspectPatternSummary[];
  fixedStarContacts: FixedStarContact[];
  promptSummary: string;
}

const HOUSE_TITLES: Record<number, string> = {
  1: 'Kimlik ve Dış Duruş Alanı',
  2: 'Para, Değer ve Kazanç Kapısı',
  3: 'İletişim, Zihin ve Yakın Çevre',
  4: 'Yuva, Kökler ve Aile Alanı',
  5: 'Aşk, Yaratıcılık ve Tutku Evin',
  6: 'Günlük Düzen, Emek ve Sağlık',
  7: 'Evlilik, Ortaklık ve Açık Düşmanlar',
  8: 'Krizler, Gizli Para ve Dönüşüm',
  9: 'Uzak Ufuklar, İnanç ve Hukuk',
  10: 'Kariyer, Zirve ve İtibar Evin',
  11: 'Sosyal Çevre, Umutlar ve Kazanç',
  12: 'Bilinçaltı, Gizli Düşmanlar ve İzolasyon',
};

const TRADITIONAL_SIGN_RULER: Record<string, { id: string; nameTr: string }> = {
  aries: { id: 'mars', nameTr: 'Mars' },
  taurus: { id: 'venus', nameTr: 'Venüs' },
  gemini: { id: 'mercury', nameTr: 'Merkür' },
  cancer: { id: 'moon', nameTr: 'Ay' },
  leo: { id: 'sun', nameTr: 'Güneş' },
  virgo: { id: 'mercury', nameTr: 'Merkür' },
  libra: { id: 'venus', nameTr: 'Venüs' },
  scorpio: { id: 'mars', nameTr: 'Mars' },
  sagittarius: { id: 'jupiter', nameTr: 'Jüpiter' },
  capricorn: { id: 'saturn', nameTr: 'Satürn' },
  aquarius: { id: 'saturn', nameTr: 'Satürn' },
  pisces: { id: 'jupiter', nameTr: 'Jüpiter' },
};

// Authentic J2000.0 tropical ecliptic longitudes (from Stellium / Swiss Ephemeris registry)
const FIXED_STARS_J2000: {
  name: string;
  lonJ2000: number;
  nature: FixedStarContact['nature'];
  meaning: string;
}[] = [
  {
    name: 'Algol',
    lonJ2000: 56.17,
    nature: 'Sert / Sınavcı',
    meaning: 'keskin tutkular, baş eğmeyen öfke ve bedel ödeten kriz eşiği',
  },
  {
    name: 'Aldebaran',
    lonJ2000: 69.79,
    nature: 'Kraliyet Yıldızı',
    meaning: 'dürüstlükten sapmazsan büyük zafer, hileye kaçarsan sert düşüş getiren Kraliyet Yıldızı',
  },
  {
    name: 'Sirius',
    lonJ2000: 104.08,
    nature: 'Talihli Sabit Yıldız',
    meaning: 'küçük işleri büyüten koruyucu parıltı ve sıradışı yükselme kapasitesi',
  },
  {
    name: 'Regulus',
    lonJ2000: 149.83,
    nature: 'Kraliyet Yıldızı',
    meaning: 'zirve ve liderlik yıldızı; ancak intikam duygusuna kapılırsan tahtı deviren sınav',
  },
  {
    name: 'Spica',
    lonJ2000: 203.84,
    nature: 'Talihli Sabit Yıldız',
    meaning: 'yetenekle gelen görünmez korunma, zarafet ve bereket mührü',
  },
  {
    name: 'Antares',
    lonJ2000: 249.76,
    nature: 'Kraliyet Yıldızı',
    meaning: 'ya hep ya hiç saplantısı; aşırılığı dizginlersen dev güç, dizginlemezsen kendi ateşinde yanma riski',
  },
  {
    name: 'Fomalhaut',
    lonJ2000: 333.86,
    nature: 'Kraliyet Yıldızı',
    meaning: 'saf vizyonla ölümsüz iz bırakma ama gerçeklerden koparsan yanılgı yaşama potansiyeli',
  },
];

function getSignForLon(lon: number): ZodiacSignInfo {
  const norm = normalizeDegrees(lon);
  const idx = Math.floor(norm / 30) % 12;
  return ZODIAC_SIGNS[idx];
}

function findHouseForLongitude(lon: number, houses: HouseCusp[]): number {
  const target = normalizeDegrees(lon);
  for (let i = 0; i < 12; i++) {
    const start = houses[i].tropicalLongitude;
    const end = houses[(i + 1) % 12].tropicalLongitude;
    if (start < end) {
      if (target >= start && target < end) return houses[i].house;
    } else {
      if (target >= start || target < end) return houses[i].house;
    }
  }
  return 1;
}

function hasAspect(
  aspects: AspectData[],
  id1: string,
  id2: string,
  targetType: AspectData['type']
): boolean {
  return aspects.some(
    (a) =>
      a.type === targetType &&
      ((a.planet1.id === id1 && a.planet2.id === id2) ||
        (a.planet1.id === id2 && a.planet2.id === id1))
  );
}

function isQuincunx(p1: PlanetPosition, p2: PlanetPosition, orb = 3.2): boolean {
  let diff = Math.abs(p1.tropicalLongitude - p2.tropicalLongitude);
  if (diff > 180) diff = 360 - diff;
  return Math.abs(diff - 150) <= orb;
}

function detectAspectPatterns(chart: WesternChartResult): AspectPatternSummary[] {
  const patterns: AspectPatternSummary[] = [];
  const corePlanets = chart.planets.filter(
    (p) => !['rahu', 'ketu', 'chiron'].includes(p.id)
  );

  // 1. Stellium Detection (3+ planets in same Sign OR same House, Stellium engine rule)
  const bySign = new Map<string, PlanetPosition[]>();
  const byHouse = new Map<number, PlanetPosition[]>();
  for (const p of corePlanets) {
    const signList = bySign.get(p.tropicalSign.nameTr) || [];
    signList.push(p);
    bySign.set(p.tropicalSign.nameTr, signList);

    const houseList = byHouse.get(p.house) || [];
    houseList.push(p);
    byHouse.set(p.house, houseList);
  }

  for (const [signName, list] of bySign.entries()) {
    if (list.length >= 3) {
      patterns.push({
        type: 'Stellium',
        label: `${signName} Burcu Stelyumu`,
        planetsTr: list.map((p) => p.nameTr),
        planetIds: list.map((p) => p.id),
        meaning: `${list.map((p) => p.nameTr).join(', ')} tek burçta yığılmış; enerjin tek bir noktada patlamaya hazır ama denge kurmakta zorlanıyorsun.`,
      });
    }
  }

  for (const [houseNum, list] of byHouse.entries()) {
    if (list.length >= 3) {
      const alreadySignCovered = patterns.some(
        (pat) => pat.type === 'Stellium' && list.every((p) => pat.planetIds.includes(p.id))
      );
      if (!alreadySignCovered) {
        patterns.push({
          type: 'Stellium',
          label: `${HOUSE_TITLES[houseNum]} Stelyumu`,
          planetsTr: list.map((p) => p.nameTr),
          planetIds: list.map((p) => p.id),
          meaning: `Hayat ağırlığın orantısız biçimde ${HOUSE_TITLES[houseNum]} içine toplanmış; kaderin ya buradan parlar ya da bütün krizin buradan kopar.`,
        });
      }
    }
  }

  // 2. Grand Cross Detection (2 Oppositions crossing with 4 Squares)
  const oppositions = chart.aspects.filter((a) => a.type === 'opposition');
  for (let i = 0; i < oppositions.length; i++) {
    for (let j = i + 1; j < oppositions.length; j++) {
      const o1 = oppositions[i];
      const o2 = oppositions[j];
      const ids = [o1.planet1.id, o1.planet2.id, o2.planet1.id, o2.planet2.id];
      if (new Set(ids).size !== 4) continue;
      if (ids.some((id) => ['rahu', 'ketu', 'chiron'].includes(id))) continue;
      const isCross =
        hasAspect(chart.aspects, o1.planet1.id, o2.planet1.id, 'square') &&
        hasAspect(chart.aspects, o1.planet1.id, o2.planet2.id, 'square') &&
        hasAspect(chart.aspects, o1.planet2.id, o2.planet1.id, 'square') &&
        hasAspect(chart.aspects, o1.planet2.id, o2.planet2.id, 'square');
      if (isCross) {
        patterns.push({
          type: 'Büyük Kare',
          label: `${o1.planet1.tropicalSign.modality} Nitelik Büyük Karesi`,
          planetsTr: [o1.planet1.nameTr, o1.planet2.nameTr, o2.planet1.nameTr, o2.planet2.nameTr],
          planetIds: ids,
          meaning: 'Dört köşeden kilitlenmiş ağır gerilim çemberi; büyük dayanıklılık verir ama aynı anda dört cephede kriz üretme riski taşır.',
        });
      }
    }
  }

  // 3. T-Square Detection (A opposes B, both square Apex C)
  for (const opp of oppositions) {
    const p1 = opp.planet1;
    const p2 = opp.planet2;
    if (['rahu', 'ketu', 'chiron'].includes(p1.id) || ['rahu', 'ketu', 'chiron'].includes(p2.id)) {
      continue;
    }
    for (const apex of corePlanets) {
      if (apex.id === p1.id || apex.id === p2.id) continue;
      if (
        hasAspect(chart.aspects, p1.id, apex.id, 'square') &&
        hasAspect(chart.aspects, p2.id, apex.id, 'square')
      ) {
        const exists = patterns.some(
          (pat) =>
            pat.type === 'T-Kare' &&
            pat.planetIds.includes(p1.id) &&
            pat.planetIds.includes(p2.id) &&
            pat.planetIds.includes(apex.id)
        );
        if (!exists) {
          patterns.push({
            type: 'T-Kare',
            label: `${apex.nameTr} Odaklı T-Kare`,
            planetsTr: [p1.nameTr, p2.nameTr, apex.nameTr],
            planetIds: [p1.id, p2.id, apex.id],
            meaning: `${p1.nameTr} ve ${p2.nameTr} arasındaki çekişme bütün basıncı ${HOUSE_TITLES[apex.house]} içindeki ${apex.nameTr} üzerine boşaltıyor; harekete geçmezsen sürekli içten gerilirsin.`,
          });
        }
      }
    }
  }

  // 4. Yod / Finger of God (2 Sextile planets both 150° Quincunx to an Apex planet)
  const sextiles = chart.aspects.filter((a) => a.type === 'sextile');
  for (const sxt of sextiles) {
    const p1 = sxt.planet1;
    const p2 = sxt.planet2;
    if (['rahu', 'ketu', 'chiron'].includes(p1.id) || ['rahu', 'ketu', 'chiron'].includes(p2.id)) {
      continue;
    }
    for (const apex of corePlanets) {
      if (apex.id === p1.id || apex.id === p2.id) continue;
      if (isQuincunx(p1, apex) && isQuincunx(p2, apex)) {
        patterns.push({
          type: 'Yod',
          label: `${apex.nameTr} Tepeli Yod (Kader Parmağı)`,
          planetsTr: [p1.nameTr, p2.nameTr, apex.nameTr],
          planetIds: [p1.id, p2.id, apex.id],
          meaning: `${p1.nameTr} ve ${p2.nameTr} enerjisi kaçınılmaz biçimde ${HOUSE_TITLES[apex.house]} içindeki ${apex.nameTr} noktasına kilitleniyor; bu alanda istediğin kadar diren, kader seni beklenmedik bir dönemeçle dönüştürür.`,
        });
      }
    }
  }

  // 5. Grand Trine & Kite Detection
  const trines = chart.aspects.filter((a) => a.type === 'trine');
  for (let i = 0; i < corePlanets.length; i++) {
    for (let j = i + 1; j < corePlanets.length; j++) {
      if (!hasAspect(trines, corePlanets[i].id, corePlanets[j].id, 'trine')) continue;
      for (let k = j + 1; k < corePlanets.length; k++) {
        if (
          hasAspect(trines, corePlanets[i].id, corePlanets[k].id, 'trine') &&
          hasAspect(trines, corePlanets[j].id, corePlanets[k].id, 'trine')
        ) {
          const tri = [corePlanets[i], corePlanets[j], corePlanets[k]];
          const kiteAnchor = corePlanets.find((fourth) => {
            if (tri.some((t) => t.id === fourth.id)) return false;
            const oppCount = tri.filter((t) => hasAspect(oppositions, t.id, fourth.id, 'opposition')).length;
            const sxtCount = tri.filter((t) => hasAspect(sextiles, t.id, fourth.id, 'sextile')).length;
            return oppCount === 1 && sxtCount === 2;
          });

          if (kiteAnchor) {
            patterns.push({
              type: 'Uçurtma',
              label: `${kiteAnchor.nameTr} Odaklı Uçurtma Kalıbı`,
              planetsTr: [...tri.map((t) => t.nameTr), kiteAnchor.nameTr],
              planetIds: [...tri.map((t) => t.id), kiteAnchor.id],
              meaning: `Büyük Üçgen yeteneğini ${kiteAnchor.nameTr} (${HOUSE_TITLES[kiteAnchor.house]}) üzerinden somut başarıya dönüştüren nadir odak mührü; tembelliği bırakırsan zirveye çıkarır.`,
            });
          } else {
            patterns.push({
              type: 'Büyük Üçgen',
              label: `${corePlanets[i].tropicalSign.element} Elementi Büyük Üçgeni`,
              planetsTr: tri.map((t) => t.nameTr),
              planetIds: tri.map((t) => t.id),
              meaning: `${tri.map((t) => t.nameTr).join(', ')} arasında zahmetsiz akış var; doğuştan yetenek verir ama fazla rehavete kapılırsan potansiyelini tembellikte harcatır.`,
            });
          }
        }
      }
    }
  }

  // 6. Mystic Rectangle (2 oppositions linked by 2 trines + 2 sextiles)
  for (let i = 0; i < oppositions.length; i++) {
    for (let j = i + 1; j < oppositions.length; j++) {
      const o1 = oppositions[i];
      const o2 = oppositions[j];
      const ids = [o1.planet1.id, o1.planet2.id, o2.planet1.id, o2.planet2.id];
      if (new Set(ids).size !== 4) continue;
      if (ids.some((id) => ['rahu', 'ketu', 'chiron'].includes(id))) continue;
      const diagA =
        (hasAspect(trines, o1.planet1.id, o2.planet1.id, 'trine') &&
          hasAspect(sextiles, o1.planet1.id, o2.planet2.id, 'sextile') &&
          hasAspect(trines, o1.planet2.id, o2.planet2.id, 'trine') &&
          hasAspect(sextiles, o1.planet2.id, o2.planet1.id, 'sextile')) ||
        (hasAspect(sextiles, o1.planet1.id, o2.planet1.id, 'sextile') &&
          hasAspect(trines, o1.planet1.id, o2.planet2.id, 'trine') &&
          hasAspect(sextiles, o1.planet2.id, o2.planet2.id, 'sextile') &&
          hasAspect(trines, o1.planet2.id, o2.planet1.id, 'trine'));
      if (diagA) {
        patterns.push({
          type: 'Mistik Dikdörtgen',
          label: 'Mistik Dikdörtgen Sentezi',
          planetsTr: [o1.planet1.nameTr, o1.planet2.nameTr, o2.planet1.nameTr, o2.planet2.nameTr],
          planetIds: ids,
          meaning: 'Zorlu karşıtlıkları pratik zekayla çözüme bağlayan koruyucu geometri; krizden yaratıcı çıkış yolu bulma yeteneği verir.',
        });
      }
    }
  }

  return patterns.slice(0, 5);
}

export function buildHellenisticProfile(
  input: BirthInput,
  chart: WesternChartResult
): HellenisticProfile {
  const sun = chart.planets.find((p) => p.id === 'sun')!;
  const moon = chart.planets.find((p) => p.id === 'moon')!;
  const ascLon = chart.ascendant.tropicalLongitude;

  // Sect: Day chart if natal Sun is above the horizon (houses 7..12)
  const isDayChart = sun.house >= 7 && sun.house <= 12;
  const sect: HellenisticProfile['sect'] = isDayChart ? 'Gündüz Haritası' : 'Gece Haritası';

  // Chart Ruler (Stellium utils/chart_ruler.py)
  const rulerSpec = TRADITIONAL_SIGN_RULER[chart.ascendant.sign.id] || {
    id: 'sun',
    nameTr: 'Güneş',
  };
  const chartRulerPlanet = chart.planets.find((p) => p.id === rulerSpec.id) || sun;
  const chartRulerHouseTitle = HOUSE_TITLES[chartRulerPlanet.house] || 'Kimlik Alanı';
  const isTroubledRuler =
    chartRulerPlanet.dignity === 'Düşüş' || chartRulerPlanet.dignity === 'Zararlı';
  const chartRulerSummary = `Yükselenin ${chart.ascendant.sign.nameTr} olduğu için harita yöneticin ${chartRulerPlanet.nameTr}; ${chartRulerPlanet.tropicalSign.nameTr} burcunda ve ${chartRulerHouseTitle} içinde duruyor (${chartRulerPlanet.dignity}${chartRulerPlanet.isRetrograde ? ', geri harekette' : ''}). Hayat direksiyonun ${
    isTroubledRuler
      ? 'kolay akmıyor, kendi sabırsızlığın veya güvensizliğinle çelme yiyorsun.'
      : 'doğrudan bu yaşam alanındaki kararlarından güç alıyor.'
  }`;

  // Arabic Parts: Part of Fortune & Part of Spirit (Stellium components/arabic_parts.py)
  const fortuneLon = isDayChart
    ? normalizeDegrees(ascLon + moon.tropicalLongitude - sun.tropicalLongitude)
    : normalizeDegrees(ascLon + sun.tropicalLongitude - moon.tropicalLongitude);
  const spiritLon = isDayChart
    ? normalizeDegrees(ascLon + sun.tropicalLongitude - moon.tropicalLongitude)
    : normalizeDegrees(ascLon + moon.tropicalLongitude - sun.tropicalLongitude);

  const fortuneSign = getSignForLon(fortuneLon);
  const spiritSign = getSignForLon(spiritLon);
  const fortuneHouse = findHouseForLongitude(fortuneLon, chart.houses);
  const spiritHouse = findHouseForLongitude(spiritLon, chart.houses);

  // Annual Profections (Stellium engines/profections.py)
  const now = new Date();
  const [by, bm, bd] = input.birthDate.split('-').map(Number);
  let age = now.getFullYear() - (by || 1995);
  if (
    now.getMonth() + 1 < (bm || 1) ||
    (now.getMonth() + 1 === (bm || 1) && now.getDate() < (bd || 1))
  ) {
    age = Math.max(0, age - 1);
  }
  const profectedHouse = (age % 12) + 1;
  const profectedSign = ZODIAC_SIGNS[(chart.ascendant.sign.index + age) % 12];
  const profectionRulerSpec = TRADITIONAL_SIGN_RULER[profectedSign.id] || rulerSpec;
  const lordOfYearPlanet = chart.planets.find((p) => p.id === profectionRulerSpec.id) || sun;
  const profectedHouseTitle = HOUSE_TITLES[profectedHouse] || 'Kimlik Alanı';
  const lordNatalHouseTitle = HOUSE_TITLES[lordOfYearPlanet.house] || 'Kimlik Alanı';

  const profection: ProfectionInsight = {
    age,
    profectedHouse,
    profectedHouseTitle,
    profectedSignTr: profectedSign.nameTr,
    lordOfYearTr: lordOfYearPlanet.nameTr,
    lordOfYearId: lordOfYearPlanet.id,
    lordNatalHouseTitle,
    summary: `Şu anki yıllık profeksiyon evin ${profectedHouseTitle} (${profectedSign.nameTr} teması); Yılın Efendisi ise ${lordOfYearPlanet.nameTr} (${lordNatalHouseTitle} içinde, durumu ${lordOfYearPlanet.dignity}). Bu yıl kader kapın buradan açılıyor veya zorlanıyor.`,
  };

  // Aspect Patterns (Stellium, T-Square, Grand Trine)
  const patterns = detectAspectPatterns(chart);

  // Fixed Star Contacts with real J2000 precession
  const diffYears = (chart.telemetry.julianDay - 2451545.0) / 365.25;
  const precessionDeg = (50.290966 * diffYears) / 3600;
  const fixedStarContacts: FixedStarContact[] = [];

  for (const star of FIXED_STARS_J2000) {
    const currentStarLon = normalizeDegrees(star.lonJ2000 + precessionDeg);
    for (const p of chart.planets) {
      if (!['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(p.id)) {
        continue;
      }
      let diff = Math.abs(currentStarLon - p.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;
      if (diff <= 1.65) {
        fixedStarContacts.push({
          starName: star.name,
          starMeaning: star.meaning,
          planetTr: p.nameTr,
          planetId: p.id,
          orb: Number(diff.toFixed(2)),
          nature: star.nature,
        });
      }
    }
  }

  const patternText =
    patterns.length > 0
      ? patterns.map((pat) => `- ${pat.label}: ${pat.meaning}`).join('\n')
      : '- Belirgin Stelyum veya T-Kare kalıbı yok; enerji haritaya dağılmış.';

  const starText =
    fixedStarContacts.length > 0
      ? fixedStarContacts
          .map((s) => `- ${s.starName} (${s.nature}) × ${s.planetTr}: ${s.starMeaning}`)
          .join('\n')
      : '- Kraliyet veya sert sabit yıldızlarla birebir sıkı kavuşum yok.';

  const promptSummary = `HELLENİSTİK HARİTA YAPISI, PROFEKSİYON VE KALIPLAR (STELLİUM MOTORU):
- Harita Mezhebi (Sect): ${sect}
- Harita Yöneticisi: ${chartRulerSummary}
- Yıllık Profeksiyon ve Yılın Efendisi: ${profection.summary}
- Şans Noktası (Pars Fortunae): ${fortuneSign.nameTr} (${HOUSE_TITLES[fortuneHouse]}) | Ruh Noktası (Pars Spiritus): ${spiritSign.nameTr} (${HOUSE_TITLES[spiritHouse]})
- Harita Kalıpları:
${patternText}
- Sabit Yıldız Temasları:
${starText}`;

  return {
    sect,
    chartRulerTr: chartRulerPlanet.nameTr,
    chartRulerId: chartRulerPlanet.id,
    chartRulerSignTr: chartRulerPlanet.tropicalSign.nameTr,
    chartRulerHouse: chartRulerPlanet.house,
    chartRulerSummary,
    partOfFortuneSignTr: fortuneSign.nameTr,
    partOfFortuneHouse: fortuneHouse,
    partOfSpiritSignTr: spiritSign.nameTr,
    partOfSpiritHouse: spiritHouse,
    profection,
    patterns,
    fixedStarContacts,
    promptSummary,
  };
}

export function computeLiveMysticSky(todayTransits: PlanetPosition[]): LiveMysticSky {
  const sun = todayTransits.find((p) => p.id === 'sun');
  const moon = todayTransits.find((p) => p.id === 'moon');

  let ratio = 0.25;
  let phaseName = 'İlk Dördün';
  if (sun && moon) {
    const elongation = normalizeDegrees(moon.tropicalLongitude - sun.tropicalLongitude);
    ratio = elongation / 360;
    if (elongation < 22.5 || elongation >= 337.5) phaseName = 'Yeni Ay · Tohum Eşiği';
    else if (elongation < 67.5) phaseName = 'Hilal Büyümesi';
    else if (elongation < 112.5) phaseName = 'İlk Dördün · Karar';
    else if (elongation < 157.5) phaseName = 'Şişkin Ay · Gerilim';
    else if (elongation < 202.5) phaseName = 'Dolunay · Yüzleşme';
    else if (elongation < 247.5) phaseName = 'Küçülen Ay · Arınma';
    else if (elongation < 292.5) phaseName = 'Son Dördün · Kapanış';
    else phaseName = 'Balzamik Ay · Sır';
  }
  const illumination = Math.round(((1 - Math.cos(ratio * Math.PI * 2)) / 2) * 100);

  // Chaldean Planetary Hour Order starting from Day Ruler at sunrise (~06:00)
  const CHALDEAN_ORDER = [
    { lord: 'Satürn', theme: 'Sınır koyma, ayıklama ve ağır karar' },
    { lord: 'Jüpiter', theme: 'Genişleme, fırsat ve itibar adımı' },
    { lord: 'Mars', theme: 'Cesaret, rekabet ve keskin çıkış' },
    { lord: 'Güneş', theme: 'Görünürlük, otorite ve net duruş' },
    { lord: 'Venüs', theme: 'Çekim, barışma ve zevk kapısı' },
    { lord: 'Merkür', theme: 'Sözleşme, haber ve zeka hamlesi' },
    { lord: 'Ay', theme: 'Sezgi, rüya ve kalp okuması' },
  ];
  const DAY_START_IDX = [3, 6, 2, 5, 1, 4, 0]; // Sun=3, Mon=6, Tue=2, Wed=5, Thu=1, Fri=4, Sat=0
  const now = new Date();
  const dayRulerOffset = DAY_START_IDX[now.getDay()] ?? 3;
  const hoursSinceSunrise = (now.getHours() - 6 + 24) % 24;
  const hourLord = CHALDEAN_ORDER[(dayRulerOffset + hoursSinceSunrise) % 7];

  return {
    moonPhaseRatio: ratio,
    moonPhaseName: phaseName,
    moonIllumination: illumination,
    planetaryHourLordTr: hourLord.lord,
    planetaryHourTheme: hourLord.theme,
  };
}
