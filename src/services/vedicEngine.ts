import { getBirthUtcOffset } from './timezoneService';
import {
  PlanetPosition,
  PlanetId,
  BirthInput,
  VedicChartResult,
  PanchangaResult,
  VimshottariPeriod,
  ShadbalaPlanetScore,
  AshtakavargaData,
  VedicYogaInfo,
  VedicDoshaInfo,
  KPSystemResult,
  ZodiacSignInfo,
  HouseCusp,
} from '../types';
import {
  calculateJulianDay,
  calculateAyanamsa,
  calculatePlanetaryPositions,
  calculateAscendantAndMC,
  calculateHouseCusps,
  getObliquity,
  getLST,
  getDignity,
  ZODIAC_SIGNS,
  NAKSHATRAS,
  normalizeDegrees,
  getKPLords,
} from './astronomyEngine';

const VIMSOTTARI_YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

const VIMSOTTARI_SEQUENCE = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];

const VIMSOTTARI_TR_NAMES: Record<string, string> = {
  Ketu: 'Ketu',
  Venus: 'Venüs (Shukra)',
  Sun: 'Güneş (Surya)',
  Moon: 'Ay (Chandra)',
  Mars: 'Mars (Mangal)',
  Rahu: 'Rahu',
  Jupiter: 'Jüpiter (Guru)',
  Saturn: 'Satürn (Shani)',
  Mercury: 'Merkür (Budha)',
};

const PLANET_TR_FROM_EN: Record<string, string> = {
  Sun: 'Güneş',
  Moon: 'Ay',
  Mars: 'Mars',
  Mercury: 'Merkür',
  Jupiter: 'Jüpiter',
  Venus: 'Venüs',
  Saturn: 'Satürn',
  Rahu: 'Rahu',
  Ketu: 'Ketu',
};

const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
];

const YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana',
  'Atiganda', 'Sukarma', 'Dhriti', 'Shoola', 'Ganda',
  'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra',
  'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva',
  'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma',
  'Indra', 'Vaidhriti',
];

const KARANA_NAMES = [
  'Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti (Bhadra)',
];

const WEEKDAY_NAMES = [
  'Pazar (Ravivara)', 'Pazartesi (Somavara)', 'Salı (Mangalavara)',
  'Çarşamba (Budhavara)', 'Perşembe (Guruvara)', 'Cuma (Shukravara)', 'Cumartesi (Shanivara)',
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Computes true local Sunrise & Sunset using Solar Declination, Equation of Time & Hour Angle
 */
export function calculateLocalSunTimes(date: Date, lat: number, lon: number, tz: number): { sunriseMin: number; sunsetMin: number } {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000);
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  // Equation of time (minutes)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  // Solar declination (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const clampedLat = Math.max(-65, Math.min(65, lat)) * DEG2RAD;
  const zenith = 90.833 * DEG2RAD;
  const cosH0 = Math.max(-0.99, Math.min(0.99, (Math.cos(zenith) - Math.sin(clampedLat) * Math.sin(decl)) / (Math.cos(clampedLat) * Math.cos(decl))));
  const hourAngleDeg = Math.acos(cosH0) * RAD2DEG;

  const solarNoonMin = 720 - 4 * lon - eqTime + tz * 60;
  const sunriseMin = Math.round(solarNoonMin - hourAngleDeg * 4);
  const sunsetMin = Math.round(solarNoonMin + hourAngleDeg * 4);

  return { sunriseMin, sunsetMin };
}

export function calculatePanchanga(
  sunSidereal: number,
  moonSidereal: number,
  date: Date,
  lat: number,
  lon: number,
  tz: number
): PanchangaResult {
  const diff = normalizeDegrees(moonSidereal - sunSidereal);
  const tithiIndex = Math.floor(diff / 12) % 30;
  const tithiNumber = tithiIndex + 1;
  const tithiName = TITHI_NAMES[tithiIndex];
  const paksha = tithiNumber <= 15 ? 'Shukla (Aydınlık)' : 'Krishna (Karanlık)';

  const nakSpan = 360 / 27;
  const nakIndex = Math.floor(moonSidereal / nakSpan) % 27;
  const nak = NAKSHATRAS[nakIndex];
  const remInNak = moonSidereal % nakSpan;
  const pada = Math.min(4, Math.floor(remInNak / (360 / 108)) + 1);

  const yogaSum = normalizeDegrees(sunSidereal + moonSidereal);
  const yogaIndex = Math.floor(yogaSum / nakSpan) % 27;
  const yogaName = YOGA_NAMES[yogaIndex];

  const karanaIndex = Math.floor(diff / 6) % 60;
  let karanaName = '';
  if (karanaIndex === 0) karanaName = 'Kintughna (Sabit)';
  else if (karanaIndex >= 57) {
    if (karanaIndex === 57) karanaName = 'Shakuni (Sabit)';
    else if (karanaIndex === 58) karanaName = 'Chatushpada (Sabit)';
    else karanaName = 'Naga (Sabit)';
  } else {
    karanaName = KARANA_NAMES[(karanaIndex - 1) % 7];
  }

  const dayOfWeek = date.getDay();
  const vaara = WEEKDAY_NAMES[dayOfWeek];

  const { sunriseMin, sunsetMin } = calculateLocalSunTimes(date, lat, lon, tz);

  const formatMinutes = (m: number) => {
    const safeM = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(safeM / 60);
    const min = safeM % 60;
    return `${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
  };

  const sunrise = formatMinutes(sunriseMin);
  const sunset = formatMinutes(sunsetMin);

  const brahmaMuhurta = `${formatMinutes(sunriseMin - 96)} - ${formatMinutes(sunriseMin - 48)}`;
  const solarNoon = Math.floor((sunriseMin + sunsetMin) / 2);
  const abhijitMuhurta = `${formatMinutes(solarNoon - 24)} - ${formatMinutes(solarNoon + 24)}`;

  const dayPart = (sunsetMin - sunriseMin) / 8;
  const rahuParts = [8, 2, 7, 5, 6, 4, 3]; // Sun=8th, Mon=2nd, Tue=7th, Wed=5th, Thu=6th, Fri=4th, Sat=3rd
  const rahuPart = rahuParts[dayOfWeek];
  const rahuKalam = `${formatMinutes(Math.round(sunriseMin + (rahuPart - 1) * dayPart))} - ${formatMinutes(Math.round(sunriseMin + rahuPart * dayPart))}`;

  const yamaParts = [5, 4, 3, 2, 1, 7, 6];
  const yamaPart = yamaParts[dayOfWeek];
  const yamagandam = `${formatMinutes(Math.round(sunriseMin + (yamaPart - 1) * dayPart))} - ${formatMinutes(Math.round(sunriseMin + yamaPart * dayPart))}`;

  const gulikaParts = [7, 6, 5, 4, 3, 2, 1];
  const gulikaPart = gulikaParts[dayOfWeek];
  const gulikaKalam = `${formatMinutes(Math.round(sunriseMin + (gulikaPart - 1) * dayPart))} - ${formatMinutes(Math.round(sunriseMin + gulikaPart * dayPart))}`;

  const chandraBalam = [2, 4, 7, 8, 9, 12].includes(tithiNumber % 12) ? 'Güçlü ve Koruyucu' : 'Dengeli ve İstikrarlı';
  const pushkaraYoga = [3, 7, 12, 16, 21, 25].includes(nakIndex + 1);

  return {
    tithiNumber,
    tithiName,
    paksha,
    nakshatraNumber: nakIndex + 1,
    nakshatraName: nak.name,
    nakshatraLord: nak.lord,
    nakshatraPada: pada,
    yogaNumber: yogaIndex + 1,
    yogaName,
    karanaNumber: karanaIndex + 1,
    karanaName,
    vaara,
    sunrise,
    sunset,
    brahmaMuhurta,
    abhijitMuhurta,
    rahuKalam,
    gulikaKalam,
    yamagandam,
    chandraBalam,
    pushkaraYoga,
  };
}

function getNavamsaSignIndex(sidDeg: number): number {
  const signIdx = Math.floor(sidDeg / 30) % 12;
  const degInSign = sidDeg % 30;
  const navamsaInSign = Math.floor(degInSign / (30 / 9)); // 0..8

  let startNavamsa = 0;
  const elementMod = signIdx % 4;
  if (elementMod === 0) startNavamsa = 0; // Fire -> Aries
  else if (elementMod === 1) startNavamsa = 9; // Earth -> Capricorn
  else if (elementMod === 2) startNavamsa = 6; // Air -> Libra
  else startNavamsa = 3; // Water -> Cancer

  return (startNavamsa + navamsaInSign) % 12;
}

export function calculateNavamsa(
  planets: PlanetPosition[],
  siderealAscDeg: number
): {
  d9Chart: { planetId: PlanetId; planet: string; glyph: string; sign: ZodiacSignInfo; house: number }[];
  d9LagnaSign: ZodiacSignInfo;
} {
  const d9LagnaSignIdx = getNavamsaSignIndex(siderealAscDeg);
  const d9LagnaSign = ZODIAC_SIGNS[d9LagnaSignIdx];

  const d9Chart = planets.map((p) => {
    const navSignIdx = getNavamsaSignIndex(p.siderealLongitude);
    const navSign = ZODIAC_SIGNS[navSignIdx];
    const house = ((navSignIdx - d9LagnaSignIdx + 12) % 12) + 1;

    return {
      planetId: p.id,
      planet: p.nameTr,
      glyph: p.glyph,
      sign: navSign,
      house,
    };
  });

  return { d9Chart, d9LagnaSign };
}

function getDasamsaSignIndex(sidDeg: number): number {
  const signIdx = Math.floor(sidDeg / 30) % 12;
  const degInSign = sidDeg % 30;
  const part = Math.min(9, Math.floor(degInSign / 3)); // 0..9 (3° each)
  // Parashara D10: odd signs (0,2,4... i.e. Aries=0) start from same sign; even signs start from 9th from sign
  const isOddSign = signIdx % 2 === 0;
  const startSign = isOddSign ? signIdx : (signIdx + 8) % 12;
  return (startSign + part) % 12;
}

export function calculateDasamsa(
  planets: PlanetPosition[],
  siderealAscDeg: number
): {
  d10Chart: { planetId: PlanetId; planet: string; glyph: string; sign: ZodiacSignInfo; house: number }[];
  d10LagnaSign: ZodiacSignInfo;
} {
  const d10LagnaSignIdx = getDasamsaSignIndex(siderealAscDeg);
  const d10LagnaSign = ZODIAC_SIGNS[d10LagnaSignIdx];

  const d10Chart = planets.map((p) => {
    const d10SignIdx = getDasamsaSignIndex(p.siderealLongitude);
    const d10Sign = ZODIAC_SIGNS[d10SignIdx];
    const house = ((d10SignIdx - d10LagnaSignIdx + 12) % 12) + 1;

    return {
      planetId: p.id,
      planet: p.nameTr,
      glyph: p.glyph,
      sign: d10Sign,
      house,
    };
  });

  return { d10Chart, d10LagnaSign };
}

export function calculateVimshottariDasa(moonSidereal: number, birthDateStr: string): VimshottariPeriod[] {
  const birthDate = new Date(birthDateStr);
  const now = new Date();
  const msPerYear = 365.2425 * 86400000;

  const nakSpan = 360 / 27;
  const nakIndex = Math.floor(moonSidereal / nakSpan) % 27;
  const remInNak = moonSidereal % nakSpan;
  const startingLord = NAKSHATRAS[nakIndex].lord;

  const totalYearsOfLord = VIMSOTTARI_YEARS[startingLord] || 7;
  const elapsedRatio = remInNak / nakSpan;
  const balanceYears = totalYearsOfLord * (1 - elapsedRatio);

  const periods: VimshottariPeriod[] = [];
  let currentStartDate = new Date(birthDate.getTime());
  const startIndex = VIMSOTTARI_SEQUENCE.indexOf(startingLord);

  for (let i = 0; i < 9; i++) {
    const lord = VIMSOTTARI_SEQUENCE[(startIndex + i) % 9];
    const fullDuration = VIMSOTTARI_YEARS[lord];
    const actualDuration = i === 0 ? balanceYears : fullDuration;
    const nextEndDate = new Date(currentStartDate.getTime() + actualDuration * msPerYear);

    const isActive = now >= currentStartDate && now < nextEndDate;
    const progressPercent = isActive
      ? Math.min(100, Math.max(0, Math.round(((now.getTime() - currentStartDate.getTime()) / (nextEndDate.getTime() - currentStartDate.getTime())) * 100)))
      : now >= nextEndDate
      ? 100
      : 0;

    // Sub-periods (Bhuktis)
    const subPeriods: VimshottariPeriod['subPeriods'] = [];
    const lordIdx = VIMSOTTARI_SEQUENCE.indexOf(lord);
    // For the first birth Dasa, track backwards from theoretical start to skip already-elapsed bhuktis before birth
    const theoreticalStart = i === 0
      ? new Date(nextEndDate.getTime() - fullDuration * msPerYear)
      : currentStartDate;
    let subStart = new Date(theoreticalStart.getTime());

    for (let b = 0; b < 9; b++) {
      const bhuktiLord = VIMSOTTARI_SEQUENCE[(lordIdx + b) % 9];
      const bhuktiYears = (fullDuration * VIMSOTTARI_YEARS[bhuktiLord]) / 120;
      const subEnd = new Date(subStart.getTime() + bhuktiYears * msPerYear);

      if (subEnd > currentStartDate) {
        const clampedStart = subStart < currentStartDate ? currentStartDate : subStart;
        const isBhuktiActive = now >= clampedStart && now < subEnd;
        subPeriods.push({
          bhuktiLord,
          bhuktiLordTr: VIMSOTTARI_TR_NAMES[bhuktiLord] || bhuktiLord,
          startDate: clampedStart.toISOString().split('T')[0],
          endDate: subEnd.toISOString().split('T')[0],
          isActive: isBhuktiActive,
        });
      }
      subStart = subEnd;
    }

    periods.push({
      lord,
      lordTr: VIMSOTTARI_TR_NAMES[lord] || lord,
      startDate: currentStartDate.toISOString().split('T')[0],
      endDate: nextEndDate.toISOString().split('T')[0],
      years: Math.round(actualDuration * 10) / 10,
      isActive,
      progressPercent,
      subPeriods,
    });

    currentStartDate = nextEndDate;
  }

  return periods;
}

export function calculateShadbala(
  planets: PlanetPosition[],
  birthDateObj: Date,
  siderealAscDeg: number,
  obliquityDeg: number,
  sunriseMin: number
): ShadbalaPlanetScore[] {
  const classicalPlanets: PlanetId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const requiredRupas: Record<string, number> = {
    sun: 6.5,
    moon: 6.0,
    mars: 5.0,
    mercury: 7.0,
    jupiter: 6.5,
    venus: 5.5,
    saturn: 5.0,
  };

  // Parashara Naisargika Bala (natural permanent Virupas)
  const naturalStrengths: Record<string, number> = {
    sun: 60.0,
    moon: 51.43,
    venus: 42.86,
    jupiter: 34.29,
    mercury: 25.71,
    mars: 17.14,
    saturn: 8.57,
  };

  // Deepest debilitation degrees in sidereal zodiac
  const debilitationDeg: Record<string, number> = {
    sun: 190,     // Libra 10°
    moon: 213,    // Scorpio 3°
    mars: 118,    // Cancer 28°
    mercury: 345, // Pisces 15°
    jupiter: 275, // Capricorn 5°
    venus: 177,   // Virgo 27°
    saturn: 20,   // Aries 20°
  };

  // Zero-DigBala cusps relative to Lagna
  const zeroDigHouseOffset: Record<string, number> = {
    sun: 90,      // IC (4th)
    mars: 90,     // IC (4th)
    jupiter: 180, // DSC (7th)
    mercury: 180, // DSC (7th)
    saturn: 0,    // ASC (1st)
    moon: 270,    // MC (10th)
    venus: 270,   // MC (10th)
  };

  const weekdayRulerByDow: PlanetId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const horaSequence: PlanetId[] = ['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'];

  const sunP = planets.find((x) => x.id === 'sun');
  const moonP = planets.find((x) => x.id === 'moon');
  const elongation = sunP && moonP ? normalizeDegrees(moonP.siderealLongitude - sunP.siderealLongitude) : 90;
  const isWaxing = elongation <= 180;
  const pakshaAngle = isWaxing ? elongation : 360 - elongation; // 0..180

  const birthMinutes = birthDateObj.getHours() * 60 + birthDateObj.getMinutes();
  // Local solar noon & midnight distances for Natonnata Bala
  const minutesFromMidnight = Math.min(birthMinutes, 1440 - birthMinutes); // 0 at midnight, 720 at noon
  const dow = birthDateObj.getDay();
  const varaLord = weekdayRulerByDow[dow];

  // Planetary Hora calculation from sunrise
  const minsSinceSunrise = ((birthMinutes - sunriseMin) % 1440 + 1440) % 1440;
  const horaIdx = Math.floor(minsSinceSunrise / 60);
  const startHoraOffset = horaSequence.indexOf(varaLord);
  const horaLord = horaSequence[(startHoraOffset + horaIdx) % 7];

  // Benefic vs malefic classification for Paksha & Drik Bala
  const isNaturalBenefic = (pid: PlanetId) =>
    pid === 'jupiter' || pid === 'venus' || pid === 'mercury' || (pid === 'moon' && pakshaAngle > 60);

  const scores: ShadbalaPlanetScore[] = [];

  for (const pid of classicalPlanets) {
    const p = planets.find((x) => x.id === pid);
    if (!p) continue;

    // 1. STHANA BALA: Uchcha Bala + Dignity + Kendra + Odd/Even + Drekkana
    let diffDeb = Math.abs(p.siderealLongitude - debilitationDeg[pid]);
    if (diffDeb > 180) diffDeb = 360 - diffDeb;
    const uchchaBala = (diffDeb / 180) * 60;

    let vargaBala = 30;
    if (p.vedicDignity === 'Yücelim') vargaBala = 95;
    else if (p.vedicDignity === 'Yönetici') vargaBala = 85;
    else if (p.vedicDignity === 'Nötr') vargaBala = 45;
    else if (p.vedicDignity === 'Zararlı') vargaBala = 25;
    else if (p.vedicDignity === 'Düşüş') vargaBala = 12;

    const kendraBala = [1, 4, 7, 10].includes(p.house) ? 60 : [2, 5, 8, 11].includes(p.house) ? 30 : 15;
    const degPart = p.siderealDegreeInSign;
    const drekkanaBala =
      ((pid === 'sun' || pid === 'mars' || pid === 'jupiter') && degPart < 10) ||
      ((pid === 'venus' || pid === 'moon') && degPart >= 10 && degPart < 20) ||
      ((pid === 'saturn' || pid === 'mercury') && degPart >= 20)
        ? 15
        : 0;
    const sthana = uchchaBala + vargaBala + kendraBala + drekkanaBala;

    // 2. DIG BALA (exact arc from zero-strength house cusp)
    const zeroPoint = normalizeDegrees(siderealAscDeg + zeroDigHouseOffset[pid]);
    let digArc = Math.abs(p.siderealLongitude - zeroPoint);
    if (digArc > 180) digArc = 360 - digArc;
    const dig = (digArc / 180) * 60;

    // 3. KALA BALA: Natonnata + Paksha + Vara/Hora + Ayana
    let natonnata = 60;
    if (pid === 'sun' || pid === 'jupiter' || pid === 'venus') {
      natonnata = (minutesFromMidnight / 720) * 60;
    } else if (pid === 'moon' || pid === 'mars' || pid === 'saturn') {
      natonnata = ((720 - minutesFromMidnight) / 720) * 60;
    }

    let pakshaBala = 30;
    if (pid === 'moon') {
      pakshaBala = (pakshaAngle / 180) * 120;
    } else if (pid === 'jupiter' || pid === 'venus' || pid === 'mercury') {
      pakshaBala = (pakshaAngle / 180) * 60;
    } else {
      pakshaBala = ((180 - pakshaAngle) / 180) * 60;
    }

    const varaBala = varaLord === pid ? 45 : 0;
    const horaBala = horaLord === pid ? 60 : 0;

    // Ayana Bala based on tropical declination sin(eps)*sin(lon)
    const declRad = Math.asin(Math.sin(obliquityDeg * DEG2RAD) * Math.sin(p.tropicalLongitude * DEG2RAD));
    const declDeg = declRad * RAD2DEG;
    const maxDecl = obliquityDeg || 23.44;
    let ayanaBala = 30;
    if (pid === 'sun' || pid === 'mars' || pid === 'jupiter' || pid === 'venus') {
      ayanaBala = ((maxDecl + declDeg) / (2 * maxDecl)) * 60;
    } else if (pid === 'moon' || pid === 'saturn') {
      ayanaBala = ((maxDecl - declDeg) / (2 * maxDecl)) * 60;
    } else {
      ayanaBala = ((maxDecl + Math.abs(declDeg)) / (2 * maxDecl)) * 60;
    }
    const kala = natonnata + pakshaBala + varaBala + horaBala + ayanaBala;

    // 4. CHESTA BALA (motional / synodic strength)
    let chesta = 30;
    if (pid === 'sun') {
      chesta = ayanaBala; // Sun's Chesta is Ayana Bala in Parashara
    } else if (pid === 'moon') {
      chesta = Math.min(60, (pakshaAngle / 180) * 60);
    } else if (p.isRetrograde) {
      chesta = 60;
    } else {
      const avgSpeed: Record<string, number> = {
        mercury: 1.38,
        venus: 1.2,
        mars: 0.52,
        jupiter: 0.083,
        saturn: 0.033,
      };
      const ratio = Math.min(1.5, Math.abs(p.speed) / (avgSpeed[pid] || 0.5));
      chesta = Math.max(15, 60 - ratio * 25);
    }

    // 5. NAISARGIKA BALA
    const naisargika = naturalStrengths[pid] || 30;

    // 6. DRIK BALA (7-planet Parashari Graha Drishti aspects)
    let drikNet = 15; // neutral baseline
    for (const aspectorId of classicalPlanets) {
      if (aspectorId === pid) continue;
      const asp = planets.find((x) => x.id === aspectorId);
      if (!asp) continue;

      const diffLon = normalizeDegrees(p.siderealLongitude - asp.siderealLongitude);
      const relHouse = Math.floor(diffLon / 30) + 1;

      let aspectWeight = 0;
      if (relHouse === 7) aspectWeight = 60;
      else if (aspectorId === 'mars' && (relHouse === 4 || relHouse === 8)) aspectWeight = 60;
      else if (aspectorId === 'jupiter' && (relHouse === 5 || relHouse === 9)) aspectWeight = 60;
      else if (aspectorId === 'saturn' && (relHouse === 3 || relHouse === 10)) aspectWeight = 60;
      else if ([5, 9].includes(relHouse)) aspectWeight = 30;
      else if ([4, 8].includes(relHouse)) aspectWeight = 45;

      if (aspectWeight > 0) {
        const contribution = (aspectWeight / 4);
        drikNet += isNaturalBenefic(aspectorId) ? contribution : -contribution;
      }
    }
    const drik = Math.max(0, Math.min(60, drikNet));

    const totalVirupas = Math.round(sthana + dig + kala + chesta + naisargika + drik);
    const totalRupas = Math.round((totalVirupas / 60) * 100) / 100;
    const req = requiredRupas[pid] || 5.0;
    const reqVirupas = Math.round(req * 60);
    const strengthPercentage = Math.round((totalRupas / req) * 100);

    scores.push({
      planet: p.name,
      planetTr: p.nameTr,
      sthanaBala: Math.round(sthana),
      digBala: Math.round(dig),
      kalaBala: Math.round(kala),
      chestaBala: Math.round(chesta),
      naisargikaBala: Math.round(naisargika),
      drikBala: Math.round(drik),
      totalVirupas,
      totalRupas,
      requiredRupas: req,
      requiredVirupas: reqVirupas,
      strengthPercentage,
      isStrong: totalRupas >= req,
    });
  }

  return scores;
}

export function calculateAshtakavarga(planets: PlanetPosition[]): AshtakavargaData {
  // Classical Parashara Bindu matrices per planet relative to their sidereal sign
  const rules: Record<string, number[]> = {
    Güneş: [1, 2, 4, 7, 8, 9, 10, 11],
    Ay: [1, 3, 6, 7, 10, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Merkür: [1, 3, 5, 6, 9, 10, 11, 12],
    Jüpiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venüs: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Satürn: [1, 2, 4, 7, 8, 9, 10, 11],
  };

  const classical: { id: PlanetId; label: string }[] = [
    { id: 'sun', label: 'Güneş' },
    { id: 'moon', label: 'Ay' },
    { id: 'mars', label: 'Mars' },
    { id: 'mercury', label: 'Merkür' },
    { id: 'jupiter', label: 'Jüpiter' },
    { id: 'venus', label: 'Venüs' },
    { id: 'saturn', label: 'Satürn' },
  ];

  const planetBindus: Record<string, number[]> = {};
  const sarvashtakavarga = Array(12).fill(0);

  for (const target of classical) {
    const arr = Array(12).fill(0);
    const targetPlanet = planets.find((p) => p.id === target.id);
    const targetHouse = targetPlanet ? targetPlanet.house : 1;
    const beneficRel = rules[target.label] || [1, 4, 7, 10];

    for (let h = 1; h <= 12; h++) {
      let score = 0;
      for (const ref of classical) {
        const refPlanet = planets.find((p) => p.id === ref.id);
        if (!refPlanet) continue;
        const relHouse = ((h - refPlanet.house + 12) % 12) + 1;
        if (beneficRel.includes(relHouse)) score += 1;
      }
      const ascRel = ((h - targetHouse + 12) % 12) + 1;
      if ([1, 3, 6, 10, 11].includes(ascRel)) score += 1;
      arr[h - 1] = Math.min(8, score);
      sarvashtakavarga[h - 1] += arr[h - 1];
    }
    planetBindus[target.label] = arr;
  }

  const totalBindus = sarvashtakavarga.reduce((a, b) => a + b, 0);

  return {
    sarvashtakavarga,
    planetBindus,
    totalBindus,
  };
}

export function detectYogas(planets: PlanetPosition[]): VedicYogaInfo[] {
  const yogas: VedicYogaInfo[] = [];

  const sun = planets.find((p) => p.id === 'sun')!;
  const moon = planets.find((p) => p.id === 'moon')!;
  const mercury = planets.find((p) => p.id === 'mercury')!;
  const venus = planets.find((p) => p.id === 'venus')!;
  const mars = planets.find((p) => p.id === 'mars')!;
  const jupiter = planets.find((p) => p.id === 'jupiter')!;
  const saturn = planets.find((p) => p.id === 'saturn')!;

  const kendras = [1, 4, 7, 10];

  // 1. Gajakesari Yoga
  const jupFromMoon = ((jupiter.house - moon.house + 12) % 12) + 1;
  yogas.push({
    id: 'gajakesari',
    name: 'Gajakesari Yoga (Fil ve Aslan Asaleti)',
    type: 'Raja Yoga',
    isPresent: kendras.includes(jupFromMoon),
    planetsInvolved: ['Ay', 'Jüpiter'],
    description: 'Jüpiter, Ay\'a göre köşe (Kendra: 1, 4, 7 veya 10.) evdedir.',
    result: 'Yüksek itibar, derin bilgelik, cömertlik, liderlik gücü ve kalıcı saygınlık sağlar.',
  });

  // 2. Budhaditya Yoga
  yogas.push({
    id: 'budhaditya',
    name: 'Budhaditya Yoga (Güneş & Merkür Zekası)',
    type: 'Dhana Yoga',
    isPresent: sun.siderealSign.id === mercury.siderealSign.id,
    planetsInvolved: ['Güneş', 'Merkür'],
    description: 'Güneş ve Merkür Vedik haritada aynı burçta kavuşum halindedir.',
    result: 'Keskin entelektüel yetenek, hitabet gücü, analitik ustalık ve idari başarı kazandırır.',
  });

  // 3. Chandra-Mangala Yoga
  const moonMarsDist = ((mars.house - moon.house + 12) % 12) + 1;
  yogas.push({
    id: 'chandra_mangala',
    name: 'Chandra-Mangala Yoga (Maddi Güç & Ticaret)',
    type: 'Dhana Yoga',
    isPresent: moonMarsDist === 1 || moonMarsDist === 7,
    planetsInvolved: ['Ay', 'Mars'],
    description: 'Ay ve Mars aynı burçta kavuşur ya da karşılıklı 7. evden birbirini görür.',
    result: 'Ticari zeka, gayrimenkul kazanımları, kararlılık ve finansal girişimcilik getirir.',
  });

  // 4. Pancha Mahapurusha Yogas (All 5)
  yogas.push({
    id: 'ruchaka',
    name: 'Ruchaka Mahapurusha Yoga (Komutan)',
    type: 'Mahapurusha',
    isPresent: kendras.includes(mars.house) && ['aries', 'scorpio', 'capricorn'].includes(mars.siderealSign.id),
    planetsInvolved: ['Mars'],
    description: 'Mars bir Kendra evde kendi burcunda (Koç/Akrep) veya yüceliminde (Oğlak) yer alır.',
    result: 'Cesaret, fiziksel dayanıklılık, stratejik liderlik ve zafer iradesi verir.',
  });

  yogas.push({
    id: 'bhadra',
    name: 'Bhadra Mahapurusha Yoga (Bilgin)',
    type: 'Mahapurusha',
    isPresent: kendras.includes(mercury.house) && ['gemini', 'virgo'].includes(mercury.siderealSign.id),
    planetsInvolved: ['Merkür'],
    description: 'Merkür köşe evde İkizler veya Başak burcunda konumlanır.',
    result: 'Üstün zeka, iletişim ustalığı, ticari başarı ve çok yönlü öğrenme kapasitesi sunar.',
  });

  yogas.push({
    id: 'hamsa',
    name: 'Hamsa Mahapurusha Yoga (Kutsal Kuğu)',
    type: 'Mahapurusha',
    isPresent: kendras.includes(jupiter.house) && ['sagittarius', 'pisces', 'cancer'].includes(jupiter.siderealSign.id),
    planetsInvolved: ['Jüpiter'],
    description: 'Jüpiter köşe evde Yay, Balık veya Yengeç burcundadır.',
    result: 'Ruhsal olgunluk, etik liderlik, adalet duygusu ve bilgelik getirir.',
  });

  yogas.push({
    id: 'malavya',
    name: 'Malavya Mahapurusha Yoga (Sanat & Zarafet)',
    type: 'Mahapurusha',
    isPresent: kendras.includes(venus.house) && ['taurus', 'libra', 'pisces'].includes(venus.siderealSign.id),
    planetsInvolved: ['Venüs'],
    description: 'Venüs köşe evde Boğa, Terazi veya Balık burcundadır.',
    result: 'Estetik zevkler, konforlu yaşam, çekicilik, sanatsal ilham ve uyumlu ilişkiler sağlar.',
  });

  yogas.push({
    id: 'sasa',
    name: 'Sasa Mahapurusha Yoga (Sarsılmaz Otorite)',
    type: 'Mahapurusha',
    isPresent: kendras.includes(saturn.house) && ['capricorn', 'aquarius', 'libra'].includes(saturn.siderealSign.id),
    planetsInvolved: ['Satürn'],
    description: 'Satürn köşe evde Oğlak, Kova veya Terazi burcundadır.',
    result: 'Muazzam sabır, organizasyon kurma gücü, uzun vadeli kalıcı otorite kazandırır.',
  });

  // 5. Amala Yoga
  yogas.push({
    id: 'amala',
    name: 'Amala Yoga (Lekesiz Şan & Saygın Kariyer)',
    type: 'Raja Yoga',
    isPresent: [jupiter.house, venus.house, mercury.house].includes(10),
    planetsInvolved: ['10. Ev', 'Jüpiter / Venüs / Merkür'],
    description: 'Haritanın 10. evinde doğal bir iyicil gezegen yer alır.',
    result: 'Toplum önünde saygın itibar, etik mesleki başarı ve kalıcı takdir getirir.',
  });

  // 6. Viparita Raja Yoga
  yogas.push({
    id: 'viparita',
    name: 'Viparita Raja Yoga (Krizden Doğan Zafer)',
    type: 'Viparita',
    isPresent: [6, 8, 12].includes(saturn.house) || [6, 8, 12].includes(mars.house),
    planetsInvolved: ['Satürn / Mars', '6, 8, 12. Evler'],
    description: 'Zorlu Dusthana evlerinin enerjileri birbirini nötralize ederek tersine döner.',
    result: 'Engelleri fırsata çevirme, rekabetten galip çıkma ve beklenmedik sıçramalar yaratır.',
  });

  return yogas;
}

export function detectDoshas(planets: PlanetPosition[]): VedicDoshaInfo[] {
  const doshas: VedicDoshaInfo[] = [];

  const mars = planets.find((p) => p.id === 'mars')!;
  const rahu = planets.find((p) => p.id === 'rahu')!;
  const ketu = planets.find((p) => p.id === 'ketu')!;
  const saturn = planets.find((p) => p.id === 'saturn')!;
  const moon = planets.find((p) => p.id === 'moon')!;
  const jupiter = planets.find((p) => p.id === 'jupiter')!;

  // 1. Manglik Dosha
  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const isMarsInManglikHouse = manglikHouses.includes(mars.house);
  const jupRel = ((mars.house - jupiter.house + 12) % 12) + 1;
  const isCancelled =
    ['aries', 'scorpio', 'capricorn'].includes(mars.siderealSign.id) ||
    [1, 5, 7, 9].includes(jupRel);

  let manglikSeverity: VedicDoshaInfo['severity'] = 'Yok';
  if (isMarsInManglikHouse) {
    manglikSeverity = isCancelled ? 'Hafif' : [7, 8].includes(mars.house) ? 'Yüksek' : 'Orta';
  }

  doshas.push({
    id: 'manglik',
    name: 'Manglik (Kuja) Dosha',
    isPresent: isMarsInManglikHouse,
    isCancelled: isMarsInManglikHouse && isCancelled,
    severity: manglikSeverity,
    description: isMarsInManglikHouse
      ? `Mars ${mars.house}. evde yerleşmiştir.${isCancelled ? ' Ancak asalet konumu veya Jüpiter bakışı sayesinde dosha büyük ölçüde iptal (Bhanga) olmuştur.' : ' İlişkilerde tutkulu enerji ve sabırlı iletişim gerektirir.'}`
      : 'Haritanızda Manglik Dosha bulunmamaktadır.',
    remedy: isMarsInManglikHouse
      ? 'Salı günleri sabır pratikleri, fiziksel spor ile Mars enerjisini dengelemek ve açık iletişim kurmak önerilir.'
      : 'Ek sağaltım gerekmez.',
  });

  // 2. Kal Sarpa Dosha
  const rahuLon = rahu.siderealLongitude;
  const ketuLon = ketu.siderealLongitude;
  let allBetween1 = true;
  let allBetween2 = true;

  for (const pid of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as PlanetId[]) {
    const pl = planets.find((p) => p.id === pid)!;
    const l = pl.siderealLongitude;
    if (rahuLon < ketuLon) {
      if (!(l >= rahuLon && l <= ketuLon)) allBetween1 = false;
      if (!(l >= ketuLon || l <= rahuLon)) allBetween2 = false;
    } else {
      if (!(l >= rahuLon || l <= ketuLon)) allBetween1 = false;
      if (!(l >= ketuLon && l <= rahuLon)) allBetween2 = false;
    }
  }

  const isKalSarpa = allBetween1 || allBetween2;
  doshas.push({
    id: 'kalsarpa',
    name: 'Kal Sarpa Dosha (Düğüm Ekseni Döngüsü)',
    isPresent: isKalSarpa,
    isCancelled: false,
    severity: isKalSarpa ? 'Orta' : 'Yok',
    description: isKalSarpa
      ? 'Tüm klasik gezegenler Rahu-Ketu ekseninin tek tarafında toplanmıştır. Yaşamın ilk yarısında yoğun deneyim, olgunluk döneminde büyük sıçrama verir.'
      : 'Gezegenler Rahu-Ketu düğüm ekseninin iki yanına dengeli dağılmıştır.',
    remedy: isKalSarpa
      ? 'Düzenli nefes ve farkındalık pratikleri, doğa ile temas ve odaklanmış uzun vadeli hedefler denge sağlar.'
      : 'Ek sağaltım gerekmez.',
  });

  // 3. Sade Sati (Natal Satürn-Ay ilişkisi)
  const saturnHouseFromMoon = ((saturn.house - moon.house + 12) % 12) + 1;
  const isSadeSati = [12, 1, 2].includes(saturnHouseFromMoon);
  const phaseName =
    saturnHouseFromMoon === 12
      ? '1. Aşama (Yükselen Hazırlık)'
      : saturnHouseFromMoon === 1
      ? '2. Aşama (Zirve Dönüşümü)'
      : '3. Aşama (Olgunlaşma ve Kapanış)';

  doshas.push({
    id: 'sadesati',
    name: 'Natal Ay - Satürn Yakınlığı (Doğumsal Sade Sati Etkisi)',
    isPresent: isSadeSati,
    isCancelled: false,
    severity: isSadeSati ? 'Orta' : 'Yok',
    description: isSadeSati
      ? `Doğum haritanızda Satürn, Ay burcunuza göre ${saturnHouseFromMoon}. evde (${phaseName}) yer alır. Duygusal dayanıklılık ve erken olgunlaşma verir.`
      : 'Satürn doğum haritanızda Ay ile bitişik (12, 1, 2) konumda değildir.',
    remedy: isSadeSati
      ? 'Cumartesi günleri sadeleşme, disiplinli uyku/çalışma rutini ve öz-şefkat Satürn sınavlarını güce dönüştürür.'
      : 'Normal günlük akış yeterlidir.',
  });

  return doshas;
}

/**
 * Authentic 4-Level KP Significators & Cusp Sub-Lords
 */
function buildKPSystem(planets: PlanetPosition[], siderealCusps: HouseCusp[]): KPSystemResult {
  const cuspSubLords = siderealCusps.map((cusp) => {
    const kp = getKPLords(cusp.siderealLongitude);
    const sIdx = Math.floor(cusp.siderealLongitude / 30) % 12;
    const signInfo = ZODIAC_SIGNS[sIdx];
    return {
      house: cusp.house,
      degree: cusp.siderealDegreeInSign + cusp.siderealMinutes / 60,
      sign: signInfo.nameTr,
      signLord: signInfo.ruler,
      starLord: kp.starLord,
      subLord: kp.subLord,
    };
  });

  // Map each planet (English name) to houses it owns via sidereal cusps
  const ownedHousesByLord = new Map<string, number[]>();
  for (const cusp of cuspSubLords) {
    const arr = ownedHousesByLord.get(cusp.signLord) || [];
    arr.push(cusp.house);
    ownedHousesByLord.set(cusp.signLord, arr);
  }

  const planetSignificators = planets.map((p) => {
    // Level A: Houses occupied by p's Star Lord
    const starPlanet = planets.find((x) => x.name === p.starLord);
    const levelA = starPlanet ? [starPlanet.house] : [];

    // Level B: House occupied by p itself
    const levelB = [p.house];

    // Level C: Houses owned by p's Star Lord
    const levelC = ownedHousesByLord.get(p.starLord) || [];

    // Level D: Houses owned by p itself
    const levelD = ownedHousesByLord.get(p.name) || [];

    const combined = Array.from(new Set([...levelA, ...levelB, ...levelC, ...levelD])).sort((a, b) => a - b);

    return {
      planet: p.name,
      planetTr: p.nameTr,
      starLord: PLANET_TR_FROM_EN[p.starLord] || p.starLord,
      subLord: PLANET_TR_FROM_EN[p.subLord] || p.subLord,
      levelA,
      levelB,
      levelC,
      levelD,
      signifyingHouses: combined,
    };
  });

  return {
    cuspSubLords,
    planetSignificators,
  };
}

export function generateVedicChart(input: BirthInput): VedicChartResult {
  const [yRaw, mRaw, dRaw] = (input.birthDate || '1995-05-15').split('-').map(Number);
  const [hRaw, minRaw] = (input.birthTime || '12:00').split(':').map(Number);
  const year = Number.isFinite(yRaw) && yRaw > 1800 ? yRaw : 1995;
  const month = Number.isFinite(mRaw) && mRaw >= 1 && mRaw <= 12 ? mRaw : 5;
  const day = Number.isFinite(dRaw) && dRaw >= 1 && dRaw <= 31 ? dRaw : 15;
  const hour = Number.isFinite(hRaw) ? hRaw : 12;
  const minute = Number.isFinite(minRaw) ? minRaw : 0;
  const birthDateObj = new Date(year, month - 1, day, hour, minute);

  const birthUtcOffset = getBirthUtcOffset(input);
  const utcHour = hour - birthUtcOffset;
  const jd = calculateJulianDay(year, month, day, utcHour, minute);
  const ayanamsa = calculateAyanamsa(jd, input.ayanamsa);
  const rawPositions = calculatePlanetaryPositions(jd, ayanamsa.value);

  const sunRaw = rawPositions.get('sun')!;
  const moonRaw = rawPositions.get('moon')!;

  const panchanga = calculatePanchanga(
    sunRaw.sidereal,
    moonRaw.sidereal,
    birthDateObj,
    input.location.latitude,
    input.location.longitude,
    birthUtcOffset
  );

  const lst = getLST(jd, input.location.longitude);
  const obliquity = getObliquity(jd);
  const { asc, mc } = calculateAscendantAndMC(lst, input.location.latitude, obliquity);
  const houses = calculateHouseCusps(
    asc,
    mc,
    input.location.latitude,
    input.houseSystem,
    ayanamsa.value,
    lst,
    obliquity
  );

  const sidAsc = normalizeDegrees(asc - ayanamsa.value);
  const ascSignIdx = Math.floor(sidAsc / 30) % 12;

  const planetConfigs: { id: PlanetId; name: string; nameTr: string; glyph: string }[] = [
    { id: 'sun', name: 'Sun', nameTr: 'Güneş', glyph: '☉' },
    { id: 'moon', name: 'Moon', nameTr: 'Ay', glyph: '☽' },
    { id: 'mars', name: 'Mars', nameTr: 'Mars', glyph: '♂' },
    { id: 'mercury', name: 'Mercury', nameTr: 'Merkür', glyph: '☿' },
    { id: 'jupiter', name: 'Jupiter', nameTr: 'Jüpiter', glyph: '♃' },
    { id: 'venus', name: 'Venus', nameTr: 'Venüs', glyph: '♀' },
    { id: 'saturn', name: 'Saturn', nameTr: 'Satürn', glyph: '♄' },
    { id: 'rahu', name: 'Rahu', nameTr: 'Rahu', glyph: '☊' },
    { id: 'ketu', name: 'Ketu', nameTr: 'Ketu', glyph: '☋' },
  ];

  const planets: PlanetPosition[] = planetConfigs.map((conf) => {
    const raw = rawPositions.get(conf.id)!;
    const sidSignIdx = Math.floor(raw.sidereal / 30) % 12;
    const sidSign = ZODIAC_SIGNS[sidSignIdx];
    const sidDeg = raw.sidereal % 30;
    const tropSign = ZODIAC_SIGNS[Math.floor(raw.tropical / 30) % 12];

    const vedicHouse = ((sidSignIdx - ascSignIdx + 12) % 12) + 1;
    const kp = getKPLords(raw.sidereal);

    return {
      id: conf.id,
      name: conf.name,
      nameTr: conf.nameTr,
      glyph: conf.glyph,
      tropicalLongitude: raw.tropical,
      siderealLongitude: raw.sidereal,
      speed: raw.speed,
      isRetrograde: raw.isRetrograde,
      tropicalSign: tropSign,
      tropicalDegreeInSign: Math.floor(raw.tropical % 30),
      tropicalMinutes: Math.floor(((raw.tropical % 30) - Math.floor(raw.tropical % 30)) * 60),
      tropicalSeconds: 0,
      house: vedicHouse,
      dignity: getDignity(conf.id, tropSign.id),
      siderealSign: sidSign,
      siderealDegreeInSign: Math.floor(sidDeg),
      siderealMinutes: Math.floor((sidDeg - Math.floor(sidDeg)) * 60),
      vedicDignity: getDignity(conf.id, sidSign.id),
      nakshatraIndex: kp.nakshatraIndex,
      nakshatraName: kp.nakshatraName,
      nakshatraLord: kp.nakshatraLord,
      nakshatraPada: kp.pada,
      starLord: kp.starLord,
      subLord: kp.subLord,
    };
  });

  const d1Chart = planets;
  const { d9Chart, d9LagnaSign } = calculateNavamsa(planets, sidAsc);
  const { d10Chart, d10LagnaSign } = calculateDasamsa(planets, sidAsc);
  const vimshottariDasa = calculateVimshottariDasa(moonRaw.sidereal, input.birthDate);
  const { sunriseMin } = calculateLocalSunTimes(
    birthDateObj,
    input.location.latitude,
    input.location.longitude,
    birthUtcOffset
  );
  const shadbala = calculateShadbala(planets, birthDateObj, sidAsc, obliquity, sunriseMin);
  const ashtakavarga = calculateAshtakavarga(planets);
  const yogas = detectYogas(planets);
  const doshas = detectDoshas(planets);
  const kpSystem = buildKPSystem(planets, houses);

  const lagnaSign = ZODIAC_SIGNS[ascSignIdx];
  const lagna: HouseCusp = {
    house: 1,
    tropicalLongitude: asc,
    siderealLongitude: sidAsc,
    sign: ZODIAC_SIGNS[Math.floor(asc / 30) % 12],
    siderealSign: lagnaSign,
    degreeInSign: Math.floor(asc % 30),
    minutes: Math.floor(((asc % 30) - Math.floor(asc % 30)) * 60),
    siderealDegreeInSign: Math.floor(sidAsc % 30),
    siderealMinutes: Math.floor(((sidAsc % 30) - Math.floor(sidAsc % 30)) * 60),
  };

  return {
    panchanga,
    lagna,
    ayanamsaDeg: ayanamsa.value,
    ayanamsaLabel: ayanamsa.label,
    d1Chart,
    d9Chart,
    d9LagnaSign,
    d10Chart,
    d10LagnaSign,
    vimshottariDasa,
    shadbala,
    ashtakavarga,
    yogas,
    doshas,
    kpSystem,
  };
}
