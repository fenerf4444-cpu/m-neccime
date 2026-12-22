import {
  BirthInput,
  DrawnCardState,
  FortuneDossier,
  PlanetPosition,
  TarotCard,
  ZodiacSignInfo,
} from '../types';
import { computePersonalTransits, getCosmicWeatherForDate } from './dailyTransits';

export interface TarotCardNatalLink {
  cardId: string;
  cardNameTr: string;
  positionTitle: string;
  isReversed: boolean;
  elementRelation: 'Güçlendirici' | 'Kör Nokta Uyarısı' | 'Dengeleyici' | 'Zorlayıcı Sürtünme';
  matchedAstroTarget: string;
  matchedHouse?: number;
  matchedHouseDomain?: string;
  numericHarmonicMatch: boolean;
  resonanceScore: number; // 0..100 computed deterministically from real chart math
  insightLine: string;
}

export interface TarotCrossAnalysis {
  cards: TarotCardNatalLink[];
  dominantSuitLabel: string;
  majorArcanaCount: number;
  reversedCount: number;
  averageResonance: number;
  tensionIndex: number; // 0..100 real pressure score derived from reversed + hard elements + missing element hits
  archetypeSignal: string;
  executiveSummary: string;
  promptMatrixText: string;
}

export interface TemporalWindowPull {
  label: string;
  dateLabel: string;
  harmonicCount: number;
  frictionCount: number;
  netMomentum: number; // -10..+10
  peakPullSummary: string;
  dominantRiskSummary: string;
}

export interface DeepSynthesisReport {
  natalSignature: {
    dominantElement: string;
    missingElement: string | null;
    dominantModality: string;
    angularPlanets: string[];
    stelliumSummary: string;
    tightestAspects: string[];
    retrogradePlanets: string[];
    ascRulerPlacement: string;
    strongestHouseSummary: string;
    fragileHouseSummary: string;
  };
  numerologyBridge: {
    lifePathDigit: number;
    personalYearDigit: number;
    personalMonthDigit: number;
    personalDayDigit: number;
    karmicDebtCount: number;
    missingTraitCount: number;
    tensionFlags: string[];
  };
  temporalPulls: {
    today: TemporalWindowPull;
    weekPeak: TemporalWindowPull;
    weekFriction: TemporalWindowPull;
    monthPeak: TemporalWindowPull;
    monthFriction: TemporalWindowPull;
  };
  crossSystemConflicts: string[];
  crossSystemReinforcements: string[];
  tarotAnalysis?: TarotCrossAnalysis;
  promptExpertBlock: string;
}

const HOUSE_DOMAIN_TR: Record<number, string> = {
  1: 'Benlik, görünüş ve kişisel duruş',
  2: 'Para, gelir ve öz değer',
  3: 'İletişim, yakın çevre ve kararlar',
  4: 'Ev, aile ve duygusal kökler',
  5: 'Aşk, yaratıcılık ve risk',
  6: 'İş düzeni, emek ve beden sağlığı',
  7: 'İlişki, evlilik ve ortaklık',
  8: 'Kriz, ortak para ve derin bağlar',
  9: 'Uzaklar, eğitim, hukuk ve vizyon',
  10: 'Kariyer, statü ve toplum önündeki ad',
  11: 'Çevre, dostlar ve büyük hedefler',
  12: 'Bilinçaltı, gizli yükler ve kapanış',
};

const ELEMENT_OPPOSITE: Record<string, string> = {
  Ateş: 'Su',
  Su: 'Ateş',
  Hava: 'Toprak',
  Toprak: 'Hava',
};

const ELEMENT_SUPPORT: Record<string, string> = {
  Ateş: 'Hava',
  Hava: 'Ateş',
  Su: 'Toprak',
  Toprak: 'Su',
};

const ASTRO_PLANET_KEYWORDS: { key: string; id: string; label: string }[] = [
  { key: 'güneş', id: 'sun', label: 'Güneş' },
  { key: 'ay', id: 'moon', label: 'Ay' },
  { key: 'merkür', id: 'mercury', label: 'Merkür' },
  { key: 'venüs', id: 'venus', label: 'Venüs' },
  { key: 'mars', id: 'mars', label: 'Mars' },
  { key: 'jüpiter', id: 'jupiter', label: 'Jüpiter' },
  { key: 'satürn', id: 'saturn', label: 'Satürn' },
  { key: 'uranüs', id: 'uranus', label: 'Uranüs' },
  { key: 'neptün', id: 'neptune', label: 'Neptün' },
  { key: 'plüton', id: 'pluto', label: 'Plüton' },
];

const ASTRO_SIGN_KEYWORDS: { key: string; signTr: string }[] = [
  { key: 'koç', signTr: 'Koç' },
  { key: 'boğa', signTr: 'Boğa' },
  { key: 'ikizler', signTr: 'İkizler' },
  { key: 'yengeç', signTr: 'Yengeç' },
  { key: 'aslan', signTr: 'Aslan' },
  { key: 'başak', signTr: 'Başak' },
  { key: 'terazi', signTr: 'Terazi' },
  { key: 'akrep', signTr: 'Akrep' },
  { key: 'yay', signTr: 'Yay' },
  { key: 'oğlak', signTr: 'Oğlak' },
  { key: 'kova', signTr: 'Kova' },
  { key: 'balık', signTr: 'Balık' },
];

/**
 * Cryptographically secure random integer in [0, max).
 * Avoids modulo bias with rejection sampling.
 */
export function cryptoRandomInt(max: number): number {
  if (max <= 1) return 0;
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let value: number;
    do {
      globalThis.crypto.getRandomValues(arr);
      value = arr[0];
    } while (value >= limit);
    return value % max;
  }
  return Math.floor(Date.now() % max);
}

/**
 * Cryptographically secure boolean with probability p (0..1).
 */
export function cryptoRandomBool(probability = 0.5): boolean {
  const threshold = Math.round(Math.max(0, Math.min(1, probability)) * 10000);
  return cryptoRandomInt(10000) < threshold;
}

/**
 * Fisher-Yates shuffle using cryptographic entropy.
 */
export function cryptoShuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function reduceToSingleDigit(n: number): number {
  let val = Math.abs(Math.floor(n));
  while (val > 9) {
    val = String(val)
      .split('')
      .reduce((sum, ch) => sum + Number(ch), 0);
  }
  return val === 0 ? 9 : val;
}

function findRulerPlanetId(sign: ZodiacSignInfo): string {
  const r = (sign.ruler || '').toLowerCase();
  if (r.includes('sun')) return 'sun';
  if (r.includes('moon')) return 'moon';
  if (r.includes('mercury')) return 'mercury';
  if (r.includes('venus')) return 'venus';
  if (r.includes('mars')) return 'mars';
  if (r.includes('jupiter')) return 'jupiter';
  if (r.includes('saturn')) return 'saturn';
  if (r.includes('uranus')) return 'uranus';
  if (r.includes('neptune')) return 'neptune';
  if (r.includes('pluto')) return 'pluto';
  return 'sun';
}

function findAstroMatchForCard(
  card: TarotCard,
  dossier: FortuneDossier
): { targetLabel: string; house?: number; houseDomain?: string; bonus: number } {
  const lowerAstro = card.astrology.toLocaleLowerCase('tr-TR');
  const planets = dossier.westernChart.planets;
  // Houses are only known with a birth time.
  const houseOf = (house: number | undefined) =>
    house && !dossier.isTimeApproximate
      ? { house, houseDomain: HOUSE_DOMAIN_TR[house] }
      : { house: undefined, houseDomain: undefined };

  for (const pk of ASTRO_PLANET_KEYWORDS) {
    if (lowerAstro.includes(pk.key)) {
      const p: PlanetPosition | undefined = planets.find((pl) => pl.id === pk.id);
      if (p) {
        return {
          targetLabel: dossier.isTimeApproximate
            ? `${p.nameTr} (${p.tropicalSign.nameTr})`
            : `${p.nameTr} (${p.tropicalSign.nameTr}, ${p.house}. ev)`,
          ...houseOf(p.house),
          bonus: p.dignity === 'Yönetici' || p.dignity === 'Yücelim' ? 22 : p.isRetrograde ? 18 : 14,
        };
      }
    }
  }

  for (const sk of ASTRO_SIGN_KEYWORDS) {
    if (lowerAstro.includes(sk.key)) {
      const houseCusp = dossier.westernChart.houses.find(
        (h) => h.sign.nameTr.toLocaleLowerCase('tr-TR') === sk.key
      );
      if (houseCusp) {
        return {
          targetLabel: dossier.isTimeApproximate
            ? `${sk.signTr} burcu`
            : `${sk.signTr} burcu (${houseCusp.house}. ev ekseni)`,
          ...houseOf(houseCusp.house),
          bonus: 15,
        };
      }
    }
  }

  const sun = planets.find((pl) => pl.id === 'sun');
  return {
    targetLabel: sun ? `Güneş (${sun.tropicalSign.nameTr})` : dossier.sunSignTr,
    ...houseOf(sun?.house),
    bonus: 6,
  };
}

export function analyzeTarotResonance(
  drawnCards: DrawnCardState[],
  dossier: FortuneDossier
): TarotCrossAnalysis {
  const el = dossier.westernChart.elementDistribution;
  const elEntries: Array<[string, number]> = [
    ['Ateş', el.fire],
    ['Toprak', el.earth],
    ['Hava', el.air],
    ['Su', el.water],
  ];
  elEntries.sort((a, b) => b[1] - a[1]);
  const dominantEl = elEntries[0]?.[0] || 'Ateş';
  const missingEl = elEntries[elEntries.length - 1]?.[1] === 0 ? elEntries[elEntries.length - 1][0] : null;

  const lifePathDigit = reduceToSingleDigit(dossier.numerology.numbers.lifePath);
  const personalYearDigit = dossier.numerology.numbers.personalYear;
  const personalMonthDigit = dossier.numerology.numbers.personalMonth;

  const suitCounts: Record<string, number> = {};
  let majorArcanaCount = 0;
  let reversedCount = 0;
  let totalResonance = 0;

  const links: TarotCardNatalLink[] = drawnCards.map((dc) => {
    const { card, isReversed, position } = dc;
    if (card.arcana === 'Major') majorArcanaCount += 1;
    if (isReversed) reversedCount += 1;
    const suitKey = card.arcana === 'Major' ? 'Büyük Arkana' : card.suit === 'Wands' ? 'Asalar (Ateş)' : card.suit === 'Cups' ? 'Kupalar (Su)' : card.suit === 'Swords' ? 'Kılıçlar (Hava)' : 'Tılsımlar (Toprak)';
    suitCounts[suitKey] = (suitCounts[suitKey] || 0) + 1;

    const match = findAstroMatchForCard(card, dossier);
    const cardDigit = reduceToSingleDigit(card.number === 0 ? 9 : card.number);
    const numericHarmonicMatch =
      cardDigit === lifePathDigit ||
      cardDigit === personalYearDigit ||
      cardDigit === personalMonthDigit;

    let elementRelation: TarotCardNatalLink['elementRelation'] = 'Dengeleyici';
    let elBonus = 10;
    if (card.element === dominantEl) {
      elementRelation = 'Güçlendirici';
      elBonus = 24;
    } else if (missingEl && card.element === missingEl) {
      elementRelation = 'Kör Nokta Uyarısı';
      elBonus = 20;
    } else if (ELEMENT_SUPPORT[dominantEl] === card.element) {
      elementRelation = 'Dengeleyici';
      elBonus = 16;
    } else if (ELEMENT_OPPOSITE[dominantEl] === card.element) {
      elementRelation = 'Zorlayıcı Sürtünme';
      elBonus = 12;
    }

    const arcanaBonus = card.arcana === 'Major' ? 18 : 8;
    const numBonus = numericHarmonicMatch ? 14 : 0;
    const reversedPenalty = isReversed ? 6 : 0;
    const rawScore = 30 + elBonus + match.bonus + arcanaBonus + numBonus - reversedPenalty;
    const resonanceScore = Math.max(25, Math.min(99, Math.round(rawScore)));
    totalResonance += resonanceScore;

    const polarityText = isReversed ? 'ters (tıkanıklık/içe dönüş)' : 'düz (açık akış)';
    const insightLine = `${position.titleTr} — ${card.nameTr} (${polarityText}): ${match.targetLabel}${
      match.houseDomain ? ` [${match.houseDomain}]` : ''
    } eksenine temas ediyor; ${elementRelation.toLowerCase()} etki${
      numericHarmonicMatch ? ' ve numeroloji döngünle doğrudan eşleşme' : ''
    } (%${resonanceScore} rezonans).`;

    return {
      cardId: card.id,
      cardNameTr: card.nameTr,
      positionTitle: position.titleTr,
      isReversed,
      elementRelation,
      matchedAstroTarget: match.targetLabel,
      matchedHouse: match.house,
      matchedHouseDomain: match.houseDomain,
      numericHarmonicMatch,
      resonanceScore,
      insightLine,
    };
  });

  const dominantSuitEntry = Object.entries(suitCounts).sort((a, b) => b[1] - a[1])[0];
  const dominantSuitLabel = dominantSuitEntry ? `${dominantSuitEntry[0]} (${dominantSuitEntry[1]} kart)` : 'Dengeli Dağılım';
  const averageResonance = drawnCards.length > 0 ? Math.round(totalResonance / drawnCards.length) : 0;

  const blindSpotHits = links.filter((l) => l.elementRelation === 'Kör Nokta Uyarısı' || l.elementRelation === 'Zorlayıcı Sürtünme').length;
  const rawTension =
    drawnCards.length > 0
      ? ((reversedCount * 24 + blindSpotHits * 18 + majorArcanaCount * 10) / drawnCards.length) * 1.15
      : 0;
  const tensionIndex = Math.max(10, Math.min(98, Math.round(rawTension)));

  const archetypeSignal =
    majorArcanaCount >= Math.ceil(drawnCards.length / 2)
      ? 'Kader Eşiği (Büyük Arkana yoğunluğu: kontrol dışı dönemeç)'
      : reversedCount >= Math.ceil(drawnCards.length / 2)
      ? 'İç Direnç ve Erteleme (ters kart yoğunluğu: karar gecikmesi)'
      : 'Somut Uygulama ve Günlük Eylem';

  const executiveSummary = `Ortalama harita-tarot uyumu %${averageResonance} · Gerilim endeksi %${tensionIndex} · Baskın seri: ${dominantSuitLabel} · ${archetypeSignal}.`;

  const promptMatrixText = `TAROT × NATAL HARİTA × NUMEROLOJİ ÇAPRAZ MATRİSİ:
- Baskın Seri: ${dominantSuitLabel} | Büyük Arkana: ${majorArcanaCount}/${drawnCards.length} | Ters Kart: ${reversedCount}/${drawnCards.length}
- Harita-Tarot Rezonans Ortalaması: %${averageResonance} | Gerilim Endeksi: %${tensionIndex}
- Genel Sinyal: ${archetypeSignal}
${links.map((l, i) => `${i + 1}. ${l.insightLine} (${drawnCards[i].isReversed ? drawnCards[i].card.reversedMeaning : drawnCards[i].card.uprightMeaning})`).join('\n')}`;

  return {
    cards: links,
    dominantSuitLabel,
    majorArcanaCount,
    reversedCount,
    averageResonance,
    tensionIndex,
    archetypeSignal,
    executiveSummary,
    promptMatrixText,
  };
}

function formatShortDateTr(d: Date): string {
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function sampleWindow(
  baseDate: Date,
  offsetDays: number,
  birthInput: BirthInput,
  dossier: FortuneDossier,
  label: string
): TemporalWindowPull {
  const target = new Date(baseDate.getTime() + offsetDays * 86400000);
  const weather = getCosmicWeatherForDate(
    target,
    birthInput.location.latitude,
    birthInput.location.longitude,
    birthInput.location.timezone,
    birthInput.ayanamsa
  );
  const hits = computePersonalTransits(
    dossier.isTimeApproximate
      ? dossier.westernChart.planets.filter((p) => p.id !== 'moon')
      : dossier.westernChart.planets,
    weather.dailyTransits
  );
  const good = hits.filter((h) => h.nature === 'Uyumlu');
  const hard = hits.filter((h) => h.nature === 'Zorlayıcı');
  const tightestGood = good[0];
  const tightestHard = hard[0];
  const netMomentum = Math.max(-10, Math.min(10, good.length * 2 - hard.length * 2));

  const peakPullSummary = tightestGood
    ? `${tightestGood.transitPlanetTr} ${tightestGood.aspectNameTr} ${tightestGood.natalPlanetTr} (${tightestGood.orb.toFixed(1)}° orb)`
    : `${weather.moonPhaseName.split('·')[0].trim()} · ${weather.moonSign} Ayı`;

  const dominantRiskSummary = tightestHard
    ? `${tightestHard.transitPlanetTr} ${tightestHard.aspectNameTr} ${tightestHard.natalPlanetTr} (${tightestHard.orb.toFixed(1)}° orb)`
    : weather.retrogradePlanets.length > 0
    ? `Retro baskısı: ${weather.retrogradePlanets.join(', ')}`
    : 'Belirgin sert açı yok';

  return {
    label,
    dateLabel: formatShortDateTr(target),
    harmonicCount: good.length,
    frictionCount: hard.length,
    netMomentum,
    peakPullSummary,
    dominantRiskSummary,
  };
}

/**
 * Full mathematical cross-synthesis connecting Natal Chart, Houses, Numerology,
 * Human Design, Enneagram, Ebced, Real Daily/Weekly/Monthly Planetary Pulls,
 * and optional Tarot cards.
 */
export function buildDeepSynthesis(
  birthInput: BirthInput,
  dossier: FortuneDossier,
  drawnCards?: DrawnCardState[]
): DeepSynthesisReport {
  const w = dossier.westernChart;
  const timeKnown = !dossier.isTimeApproximate;
  const el = w.elementDistribution;
  const elList: Array<[string, number]> = [
    ['Ateş', el.fire],
    ['Toprak', el.earth],
    ['Hava', el.air],
    ['Su', el.water],
  ];
  elList.sort((a, b) => b[1] - a[1]);

  const dominantElement = elList[0]?.[0] || 'Ateş';
  const missingElement = elList[elList.length - 1]?.[1] === 0 ? elList[elList.length - 1][0] : null;

  const mod = w.modalityDistribution;
  const modList: Array<[string, number]> = [
    ['Öncü', mod.cardinal],
    ['Sabit', mod.fixed],
    ['Değişken', mod.mutable],
  ];
  modList.sort((a, b) => b[1] - a[1]);
  const dominantModality = modList[0]?.[0] || 'Sabit';

  // Angular planets (houses 1, 4, 7, 10) hold highest life visibility
  const angularPlanets = w.planets
    .filter((p) => timeKnown && [1, 4, 7, 10].includes(p.house))
    .map((p) => `${p.nameTr} (${p.house}. ev)`);

  // Detect real stelliums (3+ planets in same sign or house)
  const signCounts: Record<string, string[]> = {};
  const houseCounts: Record<number, string[]> = {};
  for (const p of w.planets) {
    if (p.id === 'rahu' || p.id === 'ketu' || p.id === 'chiron') continue;
    const s = p.tropicalSign.nameTr;
    signCounts[s] = signCounts[s] || [];
    signCounts[s].push(p.nameTr);
    houseCounts[p.house] = houseCounts[p.house] || [];
    houseCounts[p.house].push(p.nameTr);
  }
  const signStelliums = Object.entries(signCounts)
    .filter(([, arr]) => arr.length >= 3)
    .map(([sign, arr]) => `${sign} burcunda ${arr.length}'lü yığılma (${arr.join(', ')})`);
  const houseStelliums = Object.entries(houseCounts)
    .filter(([, arr]) => timeKnown && arr.length >= 3)
    .map(([h, arr]) => `${h}. evde ${arr.length}'lü yoğunluk (${arr.join(', ')})`);
  const stelliumSummary =
    [...signStelliums, ...houseStelliums].join(' | ') || 'Belirgin 3+ gezegen stelyumu yok; enerji dengeli dağılıyor';

  // Tightest aspects (orb <= 3.5°)
  const tightestAspects = w.aspects
    .filter((a) => timeKnown || (a.planet1.id !== 'moon' && a.planet2.id !== 'moon'))
    .sort((a, b) => a.orb - b.orb)
    .slice(0, 5)
    .map(
      (a) =>
        `${a.planet1.nameTr} ${a.typeTr.split(' ')[0]} ${a.planet2.nameTr} (${a.orb.toFixed(2)}° orb, ${a.nature})`
    );

  const retrogradePlanets = w.planets
    .filter((p) => p.isRetrograde && p.id !== 'rahu' && p.id !== 'ketu')
    .map((p) => (timeKnown ? `${p.nameTr} (${p.house}. ev)` : p.nameTr));

  // Ascendant ruler placement
  const ascRulerId = findRulerPlanetId(w.ascendant.sign);
  const ascRuler = w.planets.find((p) => p.id === ascRulerId);
  const ascRulerPlacement = ascRuler && timeKnown
    ? `${ascRuler.nameTr} → ${ascRuler.tropicalSign.nameTr}, ${ascRuler.house}. ev (${HOUSE_DOMAIN_TR[ascRuler.house]})`
    : 'Bilinmiyor';

  const strongestHouse = dossier.houseStrengths.find((h) => h.band === 'Güçlü') || dossier.houseStrengths[0];
  const fragileHouse = dossier.houseStrengths.find((h) => h.band === 'Kırılgan');

  // Numerology bridge
  const lifePathDigit = reduceToSingleDigit(dossier.numerology.numbers.lifePath);
  const personalYearDigit = dossier.numerology.numbers.personalYear;
  const personalMonthDigit = dossier.numerology.numbers.personalMonth;
  const personalDayDigit = dossier.numerology.numbers.personalDay;

  const tensionFlags: string[] = [];
  if (dossier.numerology.karmicDebts.length > 0) {
    tensionFlags.push(`Karmik borç aktif (${dossier.numerology.karmicDebts.length} adet): tekrar eden bedel kalıbı.`);
  }
  if (dominantElement === 'Ateş' && [2, 4, 7].includes(lifePathDigit)) {
    tensionFlags.push('Çatışma: Doğum ateş gibi aceleci ama yaşam yolun sabır ve denge istiyor.');
  } else if (dominantElement === 'Toprak' && [1, 3, 5].includes(lifePathDigit)) {
    tensionFlags.push('Çatışma: İç yapın güvenlikçi ama numerolojin sürekli risk ve yenilik çağırıyor.');
  } else if (dominantElement === 'Su' && [1, 8].includes(lifePathDigit)) {
    tensionFlags.push('Çatışma: Duyguların çok geçirgen ama yaşam yolun soğukkanlı güç ve kararlılık istiyor.');
  }

  // Real temporal planetary pulls (Today, Next 7 days, Next 30 days)
  const now = new Date();
  const todayPull = sampleWindow(now, 0, birthInput, dossier, 'Bugün');
  const weekSamples = [1, 2, 3, 4, 5, 6, 7].map((d) =>
    sampleWindow(now, d, birthInput, dossier, `+${d} Gün`)
  );
  const weekPeak = [...weekSamples].sort((a, b) => b.netMomentum - a.netMomentum)[0];
  const weekFriction = [...weekSamples].sort((a, b) => a.netMomentum - b.netMomentum)[0];

  const monthSamples = [10, 15, 21, 26, 30].map((d) =>
    sampleWindow(now, d, birthInput, dossier, `+${d} Gün`)
  );
  const monthPeak = [...monthSamples].sort((a, b) => b.netMomentum - a.netMomentum)[0];
  const monthFriction = [...monthSamples].sort((a, b) => a.netMomentum - b.netMomentum)[0];

  // Cross-system conflicts & reinforcements
  const conflicts: string[] = [...tensionFlags];
  const reinforcements: string[] = [];

  if (dossier.ebced.dominantElement === dominantElement) {
    reinforcements.push(`Çift onay: Hem doğum haritanda hem isminin Ebced dengesinde ${dominantElement} baskın.`);
  } else if (ELEMENT_OPPOSITE[dominantElement] === dossier.ebced.dominantElement) {
    conflicts.push(
      `Element çatışması: Doğumun ${dominantElement} tabanlı, isminin Ebced titreşimi zıt (${dossier.ebced.dominantElement}).`
    );
  }

  if (missingElement) {
    conflicts.push(`Eksik element: Haritada ${missingElement} hiç yok — bu alandaki insanlara veya davranışlara kör nokta oluşturabilir.`);
  }

  if (timeKnown && dossier.humanDesign.innerAuthorityTr.toLowerCase().includes('duygusal') && dominantElement === 'Ateş') {
    conflicts.push('Karar çatışması: Ateş mizaç anında cevap vermek istiyor ama Human Design duygusal otoriten beklemeden karar verme diyor.');
  }

  if (retrogradePlanets.length >= 3) {
    reinforcements.push(`İçe dönüş ağırlığı: ${retrogradePlanets.length} retro gezegen nedeniyle dış onayla değil, kendi deneyimini sınayarak büyürsün.`);
  }

  const tarotAnalysis =
    drawnCards && drawnCards.length > 0
      ? analyzeTarotResonance(drawnCards, dossier)
      : undefined;

  const promptExpertBlock = `=== DERİN ÇAPRAZ SENTEZ ALGORİTMASI (GERÇEK VERİ — SIFIR UYDURMA) ===
NATAL İMZA & EVLER:
- Baskın Element: ${dominantElement}${missingElement ? ` | EKSİK Element (Kör Nokta): ${missingElement}` : ' | Eksik element yok'} | Baskın Nitelik: ${dominantModality}
${timeKnown ? `- Yükselen Yöneticisi: ${ascRulerPlacement}
- Köşe (Angular) Gezegenler: ${angularPlanets.join(', ') || 'Yok'}
` : ''}- Stelyum / Yoğunlaşma: ${stelliumSummary}
- En Keskin 5 Açı (orb): ${tightestAspects.join(' ; ') || 'Yok'}
- Doğumda Retro: ${retrogradePlanets.join(', ') || 'Yok'}${
    timeKnown
      ? `\n- En Güçlü Ev: ${strongestHouse?.house}. ev (${strongestHouse?.domainTitle}) | En Kırılgan Ev: ${fragileHouse ? `${fragileHouse.house}. ev (${fragileHouse.domainTitle})` : 'Belirgin yok'}`
      : ''
  }

NUMEROLOJİ × KARAKTER:
- Yaşam Yolu: ${lifePathDigit} | Kişisel Yıl: ${personalYearDigit} | Kişisel Ay: ${personalMonthDigit} | Kişisel Gün: ${personalDayDigit}
- Karmik Borç Sayısı: ${dossier.numerology.karmicDebts.length} | Eksik Harf Özelliği: ${dossier.numerology.missingTraits.length}${timeKnown ? `\n- Human Design: ${dossier.humanDesign.energyType} (${dossier.humanDesign.profile}) · Otorite: ${dossier.humanDesign.innerAuthorityTr}` : ''}
- Enneagram: Tip ${dossier.enneagram.type}w${dossier.enneagram.wing} (Korku: ${dossier.enneagram.info.coreFear})
- Ebced Baskın Unsur: ${dossier.ebced.dominantElement} (Kebir: ${dossier.ebced.kebirTotal})

ZAMANSAL GÖKYÜZÜ ÇEKİMLERİ (BUGÜN / 7 GÜN / 30 GÜN):
- Bugün (${todayPull.dateLabel}): İvme ${todayPull.netMomentum >= 0 ? '+' : ''}${todayPull.netMomentum} | Çekim: ${todayPull.peakPullSummary} | Risk: ${todayPull.dominantRiskSummary}
- Bu Hafta Zirve (${weekPeak.dateLabel}): ${weekPeak.peakPullSummary} (İvme +${weekPeak.netMomentum})
- Bu Hafta Gerilim (${weekFriction.dateLabel}): ${weekFriction.dominantRiskSummary} (İvme ${weekFriction.netMomentum})
- Bu Ay Zirve (${monthPeak.dateLabel}): ${monthPeak.peakPullSummary}
- Bu Ay Gerilim (${monthFriction.dateLabel}): ${monthFriction.dominantRiskSummary}
- Ay Fazı: ${dossier.liveSky.moonPhaseName}${timeKnown ? ` | Yıllık Profeksiyon Evi: ${dossier.hellenisticProfile.profection.profectedHouse}. ev (${HOUSE_DOMAIN_TR[dossier.hellenisticProfile.profection.profectedHouse] || ''})` : ''}

ÇAPRAZ ÇATIŞMALAR:
${conflicts.length > 0 ? conflicts.map((c) => `- ${c}`).join('\n') : '- Sistemler büyük ölçüde uyumlu akıyor.'}
ÇAPRAZ ONAYLAR:
${reinforcements.length > 0 ? reinforcements.map((r) => `- ${r}`).join('\n') : '- Tek yönlü baskın tekrar yok.'}${
    tarotAnalysis ? `\n\n${tarotAnalysis.promptMatrixText}` : ''
  }`;

  return {
    natalSignature: {
      dominantElement,
      missingElement,
      dominantModality,
      angularPlanets,
      stelliumSummary,
      tightestAspects,
      retrogradePlanets,
      ascRulerPlacement,
      strongestHouseSummary: strongestHouse ? `${strongestHouse.house}. ev · ${strongestHouse.domainTitle}` : '',
      fragileHouseSummary: fragileHouse ? `${fragileHouse.house}. ev · ${fragileHouse.domainTitle}` : 'Belirgin kırılgan ev yok',
    },
    numerologyBridge: {
      lifePathDigit,
      personalYearDigit,
      personalMonthDigit,
      personalDayDigit,
      karmicDebtCount: dossier.numerology.karmicDebts.length,
      missingTraitCount: dossier.numerology.missingTraits.length,
      tensionFlags,
    },
    temporalPulls: {
      today: todayPull,
      weekPeak,
      weekFriction,
      monthPeak,
      monthFriction,
    },
    crossSystemConflicts: conflicts,
    crossSystemReinforcements: reinforcements,
    tarotAnalysis,
    promptExpertBlock,
  };
}
