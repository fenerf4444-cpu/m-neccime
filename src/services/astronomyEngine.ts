import {
  PlanetPosition,
  PlanetId,
  ZodiacSignId,
  ZodiacSignInfo,
  HouseCusp,
  AspectData,
  AspectType,
  WesternChartResult,
  BirthInput,
  DignityStatus,
} from '../types';
import {
  AstroTime,
  Body,
  C_AUDAY,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  HelioVector,
  SunPosition,
  Vector,
} from 'astronomy-engine';
import { CHIRON_START_JD, CHIRON_STEP_DAYS, CHIRON_XYZ } from '../data/chironEphemeris';
import { getBirthUtcOffset } from './timezoneService';

export const ZODIAC_SIGNS: ZodiacSignInfo[] = [
  { id: 'aries', index: 0, name: 'Aries', nameTr: 'Koç', symbol: '♈', element: 'Ateş', modality: 'Öncü', ruler: 'Mars', rulerTr: 'Mars', startDegree: 0, endDegree: 30, color: '#ef4444' },
  { id: 'taurus', index: 1, name: 'Taurus', nameTr: 'Boğa', symbol: '♉', element: 'Toprak', modality: 'Sabit', ruler: 'Venus', rulerTr: 'Venüs', startDegree: 30, endDegree: 60, color: '#10b981' },
  { id: 'gemini', index: 2, name: 'Gemini', nameTr: 'İkizler', symbol: '♊', element: 'Hava', modality: 'Değişken', ruler: 'Mercury', rulerTr: 'Merkür', startDegree: 60, endDegree: 90, color: '#f59e0b' },
  { id: 'cancer', index: 3, name: 'Cancer', nameTr: 'Yengeç', symbol: '♋', element: 'Su', modality: 'Öncü', ruler: 'Moon', rulerTr: 'Ay', startDegree: 90, endDegree: 120, color: '#38bdf8' },
  { id: 'leo', index: 4, name: 'Leo', nameTr: 'Aslan', symbol: '♌', element: 'Ateş', modality: 'Sabit', ruler: 'Sun', rulerTr: 'Güneş', startDegree: 120, endDegree: 150, color: '#f97316' },
  { id: 'virgo', index: 5, name: 'Virgo', nameTr: 'Başak', symbol: '♍', element: 'Toprak', modality: 'Değişken', ruler: 'Mercury', rulerTr: 'Merkür', startDegree: 150, endDegree: 180, color: '#84cc16' },
  { id: 'libra', index: 6, name: 'Libra', nameTr: 'Terazi', symbol: '♎', element: 'Hava', modality: 'Öncü', ruler: 'Venus', rulerTr: 'Venüs', startDegree: 180, endDegree: 210, color: '#06b6d4' },
  { id: 'scorpio', index: 7, name: 'Scorpio', nameTr: 'Akrep', symbol: '♏', element: 'Su', modality: 'Sabit', ruler: 'Mars', rulerTr: 'Mars/Plüton', startDegree: 210, endDegree: 240, color: '#e11d48' },
  { id: 'sagittarius', index: 8, name: 'Sagittarius', nameTr: 'Yay', symbol: '♐', element: 'Ateş', modality: 'Değişken', ruler: 'Jupiter', rulerTr: 'Jüpiter', startDegree: 240, endDegree: 270, color: '#8b5cf6' },
  { id: 'capricorn', index: 9, name: 'Capricorn', nameTr: 'Oğlak', symbol: '♑', element: 'Toprak', modality: 'Öncü', ruler: 'Saturn', rulerTr: 'Satürn', startDegree: 270, endDegree: 300, color: '#64748b' },
  { id: 'aquarius', index: 10, name: 'Aquarius', nameTr: 'Kova', symbol: '♒', element: 'Hava', modality: 'Sabit', ruler: 'Saturn', rulerTr: 'Satürn/Uranüs', startDegree: 300, endDegree: 330, color: '#3b82f6' },
  { id: 'pisces', index: 11, name: 'Pisces', nameTr: 'Balık', symbol: '♓', element: 'Su', modality: 'Değişken', ruler: 'Jupiter', rulerTr: 'Jüpiter/Neptün', startDegree: 330, endDegree: 360, color: '#a855f7' },
];

export const NAKSHATRAS = [
  { index: 1, name: 'Ashwini', lord: 'Ketu', degrees: 13.333333 },
  { index: 2, name: 'Bharani', lord: 'Venus', degrees: 26.666667 },
  { index: 3, name: 'Krittika', lord: 'Sun', degrees: 40.000000 },
  { index: 4, name: 'Rohini', lord: 'Moon', degrees: 53.333333 },
  { index: 5, name: 'Mrigashira', lord: 'Mars', degrees: 66.666667 },
  { index: 6, name: 'Ardra', lord: 'Rahu', degrees: 80.000000 },
  { index: 7, name: 'Punarvasu', lord: 'Jupiter', degrees: 93.333333 },
  { index: 8, name: 'Pushya', lord: 'Saturn', degrees: 106.666667 },
  { index: 9, name: 'Ashlesha', lord: 'Mercury', degrees: 120.000000 },
  { index: 10, name: 'Magha', lord: 'Ketu', degrees: 133.333333 },
  { index: 11, name: 'Purva Phalguni', lord: 'Venus', degrees: 146.666667 },
  { index: 12, name: 'Uttara Phalguni', lord: 'Sun', degrees: 160.000000 },
  { index: 13, name: 'Hasta', lord: 'Moon', degrees: 173.333333 },
  { index: 14, name: 'Chitra', lord: 'Mars', degrees: 186.666667 },
  { index: 15, name: 'Swati', lord: 'Rahu', degrees: 200.000000 },
  { index: 16, name: 'Vishakha', lord: 'Jupiter', degrees: 213.333333 },
  { index: 17, name: 'Anuradha', lord: 'Saturn', degrees: 226.666667 },
  { index: 18, name: 'Jyeshtha', lord: 'Mercury', degrees: 240.000000 },
  { index: 19, name: 'Mula', lord: 'Ketu', degrees: 253.333333 },
  { index: 20, name: 'Purva Ashadha', lord: 'Venus', degrees: 266.666667 },
  { index: 21, name: 'Uttara Ashadha', lord: 'Sun', degrees: 280.000000 },
  { index: 22, name: 'Shravana', lord: 'Moon', degrees: 293.333333 },
  { index: 23, name: 'Dhanishta', lord: 'Mars', degrees: 306.666667 },
  { index: 24, name: 'Shatabhisha', lord: 'Rahu', degrees: 320.000000 },
  { index: 25, name: 'Purva Bhadrapada', lord: 'Jupiter', degrees: 333.333333 },
  { index: 26, name: 'Uttara Bhadrapada', lord: 'Saturn', degrees: 346.666667 },
  { index: 27, name: 'Revati', lord: 'Mercury', degrees: 360.000000 },
];

export const VIMSOTTARI_LORDS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];

export const KP_SUB_DIVISIONS = [
  { lord: 'Ketu', proportion: 7 / 120 },
  { lord: 'Venus', proportion: 20 / 120 },
  { lord: 'Sun', proportion: 6 / 120 },
  { lord: 'Moon', proportion: 10 / 120 },
  { lord: 'Mars', proportion: 7 / 120 },
  { lord: 'Rahu', proportion: 18 / 120 },
  { lord: 'Jupiter', proportion: 16 / 120 },
  { lord: 'Saturn', proportion: 19 / 120 },
  { lord: 'Mercury', proportion: 17 / 120 },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function normalizeDegrees(deg: number): number {
  let b = deg % 360;
  if (b < 0) b += 360;
  return b;
}

export function calculateJulianDay(
  year: number,
  month: number,
  day: number,
  hour: number = 0,
  minute: number = 0,
  second: number = 0
): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const dayFraction = (hour + minute / 60 + second / 3600) / 24;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + dayFraction + b - 1524.5;
}

/**
 * Computes Ayanamsa according to selected model (Lahiri, B.V. Raman, or KP)
 */
export function calculateAyanamsa(jd: number, model: 'lahiri' | 'raman' | 'kp' = 'lahiri'): { value: number; label: string } {
  const referenceJd = 2451545.0; // J2000.0
  const diffYears = (jd - referenceJd) / 365.25;
  const precession = (50.290966 * diffYears) / 3600;

  if (model === 'raman') {
    // B.V. Raman ayanamsa at J2000.0 is ~22.4114°
    return {
      value: 22.4114 + precession,
      label: 'B.V. Raman',
    };
  }

  if (model === 'kp') {
    // Krishnamurti (KP New) ayanamsa at J2000.0 is ~23.7575°
    return {
      value: 23.7575 + precession,
      label: 'Krishnamurti (KP)',
    };
  }

  // Lahiri (Chitra Paksha) at J2000.0 is ~23.85657°
  return {
    value: 23.85657 + precession,
    label: 'Lahiri (Chitra Paksha)',
  };
}

export function calculateLahiriAyanamsa(jd: number): number {
  return calculateAyanamsa(jd, 'lahiri').value;
}

export function getObliquity(jd: number): number {
  const t = (jd - 2451545.0) / 36525;
  return 23.439291 - 0.0130042 * t - 0.00000016 * t * t + 0.000000504 * t * t * t;
}

export function getGMST(jd: number): number {
  const d = jd - 2451545.0;
  const t = d / 36525;
  const gmst = 280.46061837 + 360.98564736629 * d + 0.000387933 * t * t - (t * t * t) / 38710000;
  return normalizeDegrees(gmst);
}

export function getLST(jd: number, longitude: number): number {
  return normalizeDegrees(getGMST(jd) + longitude);
}

type RawPosition = { tropical: number; sidereal: number; speed: number; isRetrograde: boolean };

const J2000_JD = 2451545.0;

const PLANET_BODIES: [PlanetId, Body][] = [
  ['mercury', Body.Mercury],
  ['venus', Body.Venus],
  ['mars', Body.Mars],
  ['jupiter', Body.Jupiter],
  ['saturn', Body.Saturn],
  ['uranus', Body.Uranus],
  ['neptune', Body.Neptune],
  ['pluto', Body.Pluto],
];

/** Apparent geocentric longitude of the Sun (true ecliptic of date). */
export function calculateSunLongitude(jd: number): number {
  return normalizeDegrees(SunPosition(new AstroTime(jd - J2000_JD)).elon);
}

/** Heliocentric Chiron vector (J2000 equatorial, AU), 4-point Lagrange interpolation. */
function chironHelioVector(ttDays: number): [number, number, number] {
  const rows = CHIRON_XYZ.length / 3;
  const x = (ttDays + J2000_JD - CHIRON_START_JD) / CHIRON_STEP_DAYS;
  const i = Math.min(rows - 3, Math.max(1, Math.floor(x)));
  const t = x - i;
  const weights = [
    (-t * (t - 1) * (t - 2)) / 6,
    ((t + 1) * (t - 1) * (t - 2)) / 2,
    (-(t + 1) * t * (t - 2)) / 2,
    ((t + 1) * t * (t - 1)) / 6,
  ];
  const axis = (k: number) =>
    weights.reduce((sum, w, n) => sum + w * CHIRON_XYZ[(i - 1 + n) * 3 + k], 0) * 1e-5;
  return [axis(0), axis(1), axis(2)];
}

function chironLongitude(time: AstroTime): number {
  const earth = HelioVector(Body.Earth, time);
  let lightDays = 0;
  let geo = new Vector(0, 0, 0, time);
  for (let pass = 0; pass < 3; pass++) {
    const [x, y, z] = chironHelioVector(time.tt - lightDays);
    geo = new Vector(x - earth.x, y - earth.y, z - earth.z, time);
    lightDays = geo.Length() / C_AUDAY;
  }
  return Ecliptic(geo).elon;
}

/** Mean lunar node */
export const getMeanNodeLongitude = (jd: number): number => normalizeDegrees(125.04452 - 0.0529538083 * (jd - J2000_JD));

function calculateLongitudes(jd: number): Map<PlanetId, number> {
  const time = new AstroTime(jd - J2000_JD);
  const lon = new Map<PlanetId, number>();
  lon.set('sun', SunPosition(time).elon);
  lon.set('moon', EclipticGeoMoon(time).lon);
  for (const [id, body] of PLANET_BODIES) {
    lon.set(id, Ecliptic(GeoVector(body, time, true)).elon);
  }
  const rahu = getMeanNodeLongitude(jd);
  lon.set('rahu', rahu);
  lon.set('ketu', normalizeDegrees(rahu + 180));
  lon.set('chiron', chironLongitude(time));
  return lon;
}

/** Apparent geocentric longitude of one body, for scans that do not need the whole sky. */
export function getPlanetLongitude(
  id: Exclude<PlanetId, 'rahu' | 'ketu' | 'chiron'>,
  jd: number
): number {
  const time = new AstroTime(jd - J2000_JD);
  if (id === 'sun') return normalizeDegrees(SunPosition(time).elon);
  if (id === 'moon') return normalizeDegrees(EclipticGeoMoon(time).lon);
  const body = PLANET_BODIES.find(([planetId]) => planetId === id)![1];
  return normalizeDegrees(Ecliptic(GeoVector(body, time, true)).elon);
}

const TROPICAL_CACHE_LIMIT = 400;
const tropicalCache = new Map<number, Map<PlanetId, { lon: number; speed: number }>>();

function getTropicalState(jd: number): Map<PlanetId, { lon: number; speed: number }> {
  const cached = tropicalCache.get(jd);
  if (cached) return cached;

  const step = 0.02;
  const now = calculateLongitudes(jd);
  const next = calculateLongitudes(jd + step);
  const state = new Map<PlanetId, { lon: number; speed: number }>();
  for (const [id, lon] of now) {
    const diff = normalizeDegrees(next.get(id)! - lon + 180) - 180;
    state.set(id, { lon: normalizeDegrees(lon), speed: diff / step });
  }

  if (tropicalCache.size >= TROPICAL_CACHE_LIMIT) {
    tropicalCache.delete(tropicalCache.keys().next().value!);
  }
  tropicalCache.set(jd, state);
  return state;
}

/**
 * Apparent geocentric positions. Planets, Sun and Moon come from astronomy-engine
 * (VSOP87 / NOVAS based, about 1 arcminute); Chiron from a sampled ephemeris table.
 */
export function calculatePlanetaryPositions(
  jd: number,
  ayanamsaVal: number
): Map<PlanetId, RawPosition> {
  const positions = new Map<PlanetId, RawPosition>();
  for (const [id, { lon, speed }] of getTropicalState(jd)) {
    positions.set(id, {
      tropical: lon,
      sidereal: normalizeDegrees(lon - ayanamsaVal),
      speed,
      isRetrograde: speed < 0,
    });
  }
  return positions;
}

export function calculateAscendantAndMC(
  lstDeg: number,
  latDeg: number,
  obliquityDeg: number
): { asc: number; mc: number } {
  const ramc = lstDeg * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;

  let mc = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * RAD2DEG;
  mc = normalizeDegrees(mc);

  const y = Math.cos(ramc);
  const x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  let asc = Math.atan2(y, x) * RAD2DEG;
  asc = normalizeDegrees(asc);

  return { asc, mc };
}

/**
 * Iterative Placidus semi-arc house cusp solver for intermediate houses (11, 12, 2, 3)
 */
function solvePlacidusCusp(
  ramcDeg: number,
  latDeg: number,
  epsDeg: number,
  fraction: number, // 1/3 or 2/3
  isNocturnal: boolean
): number {
  const eps = epsDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;

  // Diurnal cusps (11, 12) are measured forward from the MC,
  // nocturnal cusps (2, 3) backward from the IC.
  const startRa = isNocturnal ? ramcDeg + 180 : ramcDeg;
  const direction = isNocturnal ? -1 : 1;
  let cuspRa = normalizeDegrees(startRa + direction * fraction * 90);

  for (let iter = 0; iter < 15; iter++) {
    const lambda = Math.atan2(Math.sin(cuspRa * DEG2RAD), Math.cos(cuspRa * DEG2RAD) * Math.cos(eps));
    const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const tanProduct = Math.tan(phi) * Math.tan(decl);
    if (Math.abs(tanProduct) >= 0.999) break; // Polar fallback

    const ad = Math.asin(tanProduct) * RAD2DEG;
    const semiArc = isNocturnal ? 90 - ad : 90 + ad;
    const targetRa = normalizeDegrees(startRa + direction * fraction * semiArc);
    if (Math.abs(targetRa - cuspRa) < 0.001) {
      cuspRa = targetRa;
      break;
    }
    cuspRa = targetRa;
  }

  const lonRad = Math.atan2(Math.sin(cuspRa * DEG2RAD), Math.cos(cuspRa * DEG2RAD) * Math.cos(eps));
  return normalizeDegrees(lonRad * RAD2DEG);
}

/** Ecliptic longitude rising over a horizon with the given pole height, for an oblique ascension. */
function risingLongitude(obliqueAscensionDeg: number, poleDeg: number, epsDeg: number): number {
  return calculateAscendantAndMC(obliqueAscensionDeg - 90, poleDeg, epsDeg).asc;
}

/** Regiomontanus: the equator is cut into twelve equal parts and projected onto the ecliptic. */
function regiomontanusCusps(ramc: number, lat: number, eps: number, asc: number, mc: number): number[] {
  const poleOf = (sine: number) => Math.atan(Math.tan(lat * DEG2RAD) * sine) * RAD2DEG;
  const outer = poleOf(0.5);
  const inner = poleOf(Math.cos(30 * DEG2RAD));
  const h11 = risingLongitude(ramc + 30, outer, eps);
  const h12 = risingLongitude(ramc + 60, inner, eps);
  const h2 = risingLongitude(ramc + 120, inner, eps);
  const h3 = risingLongitude(ramc + 150, outer, eps);
  const east = [asc, h2, h3, normalizeDegrees(mc + 180), normalizeDegrees(h11 + 180), normalizeDegrees(h12 + 180)];
  return [...east, ...east.map((cusp) => normalizeDegrees(cusp + 180))];
}

export type HouseSystem = BirthInput['houseSystem'] | 'regiomontanus';

/**
 * Calculates house cusps for Placidus, Regiomontanus, Whole Sign, or Equal House
 */
export function calculateHouseCusps(
  ascDeg: number,
  mcDeg: number,
  latDeg: number,
  system: HouseSystem,
  ayanamsaVal: number,
  lstDeg?: number,
  obliquityDeg: number = 23.4393
): HouseCusp[] {
  const rawHouses: number[] = [];

  if (system === 'whole_sign') {
    const ascSignIndex = Math.floor(ascDeg / 30);
    for (let h = 0; h < 12; h++) {
      rawHouses.push(((ascSignIndex + h) % 12) * 30);
    }
  } else if (system === 'equal') {
    for (let h = 0; h < 12; h++) {
      rawHouses.push(normalizeDegrees(ascDeg + h * 30));
    }
  } else if (system === 'regiomontanus' && typeof lstDeg === 'number') {
    rawHouses.push(...regiomontanusCusps(lstDeg, latDeg, obliquityDeg, ascDeg, mcDeg));
  } else {
    // Placidus: use true Placidus when LST is available and |lat| < 66.5
    const ic = normalizeDegrees(mcDeg + 180);
    const dsc = normalizeDegrees(ascDeg + 180);

    if (typeof lstDeg === 'number' && Math.abs(latDeg) < 66.5) {
      const h11 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 1 / 3, false);
      const h12 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 2 / 3, false);
      const h2 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 2 / 3, true);
      const h3 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 1 / 3, true);

      // Verify monotonic ordering; fall back to trisection if near polar distortion
      const arc11 = normalizeDegrees(h11 - mcDeg);
      const arc12 = normalizeDegrees(h12 - mcDeg);
      const arcAsc = normalizeDegrees(ascDeg - mcDeg);

      if (arc11 > 0 && arc12 > arc11 && arcAsc > arc12) {
        rawHouses.push(
          ascDeg,
          h2,
          h3,
          ic,
          normalizeDegrees(h11 + 180),
          normalizeDegrees(h12 + 180),
          dsc,
          normalizeDegrees(h2 + 180),
          normalizeDegrees(h3 + 180),
          mcDeg,
          h11,
          h12
        );
      }
    }

    if (rawHouses.length === 0) {
      const arc1 = normalizeDegrees(ic - ascDeg);
      const h2 = normalizeDegrees(ascDeg + arc1 / 3);
      const h3 = normalizeDegrees(ascDeg + (2 * arc1) / 3);
      const arc2 = normalizeDegrees(dsc - ic);
      const h5 = normalizeDegrees(ic + arc2 / 3);
      const h6 = normalizeDegrees(ic + (2 * arc2) / 3);
      rawHouses.push(
        ascDeg, h2, h3, ic, h5, h6,
        dsc, normalizeDegrees(h2 + 180), normalizeDegrees(h3 + 180),
        mcDeg, normalizeDegrees(h5 + 180), normalizeDegrees(h6 + 180)
      );
    }
  }

  return rawHouses.map((trop, i) => {
    const sid = normalizeDegrees(trop - ayanamsaVal);
    const signIndex = Math.floor(trop / 30) % 12;
    const sidSignIndex = Math.floor(sid / 30) % 12;
    const degInSign = trop % 30;
    const sidDegInSign = sid % 30;

    return {
      house: i + 1,
      tropicalLongitude: trop,
      siderealLongitude: sid,
      sign: ZODIAC_SIGNS[signIndex],
      siderealSign: ZODIAC_SIGNS[sidSignIndex],
      degreeInSign: Math.floor(degInSign),
      minutes: Math.floor((degInSign - Math.floor(degInSign)) * 60),
      siderealDegreeInSign: Math.floor(sidDegInSign),
      siderealMinutes: Math.floor((sidDegInSign - Math.floor(sidDegInSign)) * 60),
    };
  });
}

export function getHouseForLongitude(deg: number, cusps: HouseCusp[]): number {
  for (let i = 0; i < 12; i++) {
    const curCusp = cusps[i].tropicalLongitude;
    const nextCusp = cusps[(i + 1) % 12].tropicalLongitude;
    if (nextCusp > curCusp) {
      if (deg >= curCusp && deg < nextCusp) return i + 1;
    } else {
      if (deg >= curCusp || deg < nextCusp) return i + 1;
    }
  }
  return 1;
}

export function getDignity(planet: PlanetId, signId: ZodiacSignId): DignityStatus {
  const rulerships: Record<PlanetId, ZodiacSignId[]> = {
    sun: ['leo'],
    moon: ['cancer'],
    mercury: ['gemini', 'virgo'],
    venus: ['taurus', 'libra'],
    mars: ['aries', 'scorpio'],
    jupiter: ['sagittarius', 'pisces'],
    saturn: ['capricorn', 'aquarius'],
    uranus: ['aquarius'],
    neptune: ['pisces'],
    pluto: ['scorpio'],
    rahu: [],
    ketu: [],
    chiron: ['virgo'],
  };

  const exaltations: Record<PlanetId, ZodiacSignId> = {
    sun: 'aries',
    moon: 'taurus',
    mercury: 'virgo',
    venus: 'pisces',
    mars: 'capricorn',
    jupiter: 'cancer',
    saturn: 'libra',
    uranus: 'scorpio',
    neptune: 'cancer',
    pluto: 'leo',
    rahu: 'taurus',
    ketu: 'scorpio',
    chiron: 'sagittarius',
  };

  const falls: Record<PlanetId, ZodiacSignId> = {
    sun: 'libra',
    moon: 'scorpio',
    mercury: 'pisces',
    venus: 'virgo',
    mars: 'cancer',
    jupiter: 'capricorn',
    saturn: 'aries',
    uranus: 'taurus',
    neptune: 'capricorn',
    pluto: 'aquarius',
    rahu: 'scorpio',
    ketu: 'taurus',
    chiron: 'gemini',
  };

  const detriments: Record<PlanetId, ZodiacSignId[]> = {
    sun: ['aquarius'],
    moon: ['capricorn'],
    mercury: ['sagittarius', 'pisces'],
    venus: ['scorpio', 'aries'],
    mars: ['libra', 'taurus'],
    jupiter: ['gemini', 'virgo'],
    saturn: ['cancer', 'leo'],
    uranus: ['leo'],
    neptune: ['virgo'],
    pluto: ['taurus'],
    rahu: [],
    ketu: [],
    chiron: ['pisces'],
  };

  if (rulerships[planet]?.includes(signId)) return 'Yönetici';
  if (exaltations[planet] === signId) return 'Yücelim';
  if (falls[planet] === signId) return 'Düşüş';
  if (detriments[planet]?.includes(signId)) return 'Zararlı';
  return 'Nötr';
}

export function getKPLords(longitude: number): {
  starLord: string;
  subLord: string;
  nakshatraIndex: number;
  nakshatraName: string;
  nakshatraLord: string;
  pada: number;
} {
  const norm = normalizeDegrees(longitude);
  const nakSpan = 360 / 27;
  const nakIndex = Math.floor(norm / nakSpan) % 27;
  const nak = NAKSHATRAS[nakIndex];
  const remInNak = norm % nakSpan;
  const pada = Math.floor(remInNak / (360 / 108)) + 1;

  const startLordIndex = VIMSOTTARI_LORDS.indexOf(nak.lord);
  let accumulatedDeg = 0;
  let subLord = nak.lord;

  for (let i = 0; i < 9; i++) {
    const curLordIndex = (startLordIndex + i) % 9;
    const curLordName = VIMSOTTARI_LORDS[curLordIndex];
    const subSpan = nakSpan * (KP_SUB_DIVISIONS.find((s) => s.lord === curLordName)?.proportion || 1 / 9);
    accumulatedDeg += subSpan;
    if (remInNak <= accumulatedDeg + 1e-6) {
      subLord = curLordName;
      break;
    }
  }

  return {
    starLord: nak.lord,
    subLord,
    nakshatraIndex: nakIndex + 1,
    nakshatraName: nak.name,
    nakshatraLord: nak.lord,
    pada: Math.min(4, Math.max(1, pada)),
  };
}

export function calculateAspects(planets: PlanetPosition[]): AspectData[] {
  const aspects: AspectData[] = [];
  const aspectDefs: {
    type: AspectType;
    typeTr: string;
    symbol: string;
    angle: number;
    orb: number;
    color: string;
    nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
  }[] = [
    { type: 'conjunction', typeTr: 'Kavuşum', symbol: '☌', angle: 0, orb: 8, color: '#D4A359', nature: 'Nötr' },
    { type: 'sextile', typeTr: 'Sekstil (60°)', symbol: '⚹', angle: 60, orb: 6, color: '#34D399', nature: 'Uyumlu' },
    { type: 'square', typeTr: 'Kare (90°)', symbol: '□', angle: 90, orb: 7, color: '#F87171', nature: 'Zorlayıcı' },
    { type: 'trine', typeTr: 'Üçgen (120°)', symbol: '△', angle: 120, orb: 8, color: '#38BDF8', nature: 'Uyumlu' },
    { type: 'opposition', typeTr: 'Karşıt (180°)', symbol: '☍', angle: 180, orb: 8, color: '#FB923C', nature: 'Zorlayıcı' },
  ];

  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const p1 = planets[i];
      const p2 = planets[j];
      // The lunar nodes are opposite each other in every chart, so that says nothing about a person.
      if (p1.id === 'rahu' && p2.id === 'ketu') continue;

      let diff = Math.abs(p1.tropicalLongitude - p2.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;

      for (const def of aspectDefs) {
        const currentOrb = Math.abs(diff - def.angle);
        if (currentOrb <= def.orb) {
          // Applying means the orb is still shrinking as both planets move.
          const futureStep = 0.05;
          const futureDiff = Math.abs(
            normalizeDegrees(
              p1.tropicalLongitude +
                p1.speed * futureStep -
                (p2.tropicalLongitude + p2.speed * futureStep) +
                180
            ) - 180
          );
          const isApplying = Math.abs(futureDiff - def.angle) < currentOrb;

          aspects.push({
            planet1: p1,
            planet2: p2,
            type: def.type,
            typeTr: def.typeTr,
            symbol: def.symbol,
            angle: def.angle,
            exactAngle: diff,
            orb: currentOrb,
            isApplying,
            color: def.color,
            nature: def.nature,
          });
          break;
        }
      }
    }
  }

  return aspects.sort((a, b) => a.orb - b.orb);
}

const HOUSE_SYSTEM_LABELS: Record<HouseSystem, string> = {
  placidus: 'Placidus',
  regiomontanus: 'Regiomontanus',
  whole_sign: 'Whole Sign',
  equal: 'Equal House',
};

export function generateWesternChart(input: BirthInput): WesternChartResult {
  const [yRaw, mRaw, dRaw] = (input.birthDate || '1995-05-15').split('-').map(Number);
  const [hRaw, minRaw] = (input.birthTime || '12:00').split(':').map(Number);
  const year = Number.isFinite(yRaw) && yRaw > 1800 ? yRaw : 1995;
  const month = Number.isFinite(mRaw) && mRaw >= 1 && mRaw <= 12 ? mRaw : 5;
  const day = Number.isFinite(dRaw) && dRaw >= 1 && dRaw <= 31 ? dRaw : 15;
  const hour = Number.isFinite(hRaw) ? hRaw : 12;
  const minute = Number.isFinite(minRaw) ? minRaw : 0;

  const utcHour = hour - getBirthUtcOffset(input);
  return buildChartAt({
    jd: calculateJulianDay(year, month, day, utcHour, minute),
    latitude: input.location.latitude,
    longitude: input.location.longitude,
    houseSystem: input.houseSystem,
    ayanamsa: input.ayanamsa,
  });
}

export interface ChartMoment {
  /** Julian Day, universal time. */
  jd: number;
  latitude: number;
  longitude: number;
  houseSystem: HouseSystem;
  ayanamsa: BirthInput['ayanamsa'];
}

/** The sky at any moment and place: a birth, a solar return or the time a question was asked. */
export function buildChartAt({ jd, latitude, longitude, houseSystem, ayanamsa: ayanamsaModel }: ChartMoment): WesternChartResult {
  const ayanamsa = calculateAyanamsa(jd, ayanamsaModel);
  const obliquity = getObliquity(jd);
  const gmst = getGMST(jd);
  const lst = getLST(jd, longitude);

  const { asc, mc } = calculateAscendantAndMC(lst, latitude, obliquity);
  const houses = calculateHouseCusps(
    asc,
    mc,
    latitude,
    houseSystem,
    ayanamsa.value,
    lst,
    obliquity
  );
  const rawPositions = calculatePlanetaryPositions(jd, ayanamsa.value);

  const planetConfigs: { id: PlanetId; name: string; nameTr: string; glyph: string }[] = [
    { id: 'sun', name: 'Sun', nameTr: 'Güneş', glyph: '☉' },
    { id: 'moon', name: 'Moon', nameTr: 'Ay', glyph: '☽' },
    { id: 'mercury', name: 'Mercury', nameTr: 'Merkür', glyph: '☿' },
    { id: 'venus', name: 'Venus', nameTr: 'Venüs', glyph: '♀' },
    { id: 'mars', name: 'Mars', nameTr: 'Mars', glyph: '♂' },
    { id: 'jupiter', name: 'Jupiter', nameTr: 'Jüpiter', glyph: '♃' },
    { id: 'saturn', name: 'Saturn', nameTr: 'Satürn', glyph: '♄' },
    { id: 'uranus', name: 'Uranus', nameTr: 'Uranüs', glyph: '♅' },
    { id: 'neptune', name: 'Neptune', nameTr: 'Neptün', glyph: '♆' },
    { id: 'pluto', name: 'Pluto', nameTr: 'Plüton', glyph: '♇' },
    { id: 'rahu', name: 'North Node', nameTr: 'Kuzey Düğüm', glyph: '☊' },
    { id: 'ketu', name: 'South Node', nameTr: 'Güney Düğüm', glyph: '☋' },
    { id: 'chiron', name: 'Chiron', nameTr: 'Kiron', glyph: '⚷' },
  ];

  const planets: PlanetPosition[] = [];
  const elementDistribution = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalityDistribution = { cardinal: 0, fixed: 0, mutable: 0 };

  for (const config of planetConfigs) {
    const raw = rawPositions.get(config.id)!;
    const tropSignIdx = Math.floor(raw.tropical / 30) % 12;
    const tropSign = ZODIAC_SIGNS[tropSignIdx];
    const tropDeg = raw.tropical % 30;
    const houseNum = getHouseForLongitude(raw.tropical, houses);

    const sidSignIdx = Math.floor(raw.sidereal / 30) % 12;
    const sidSign = ZODIAC_SIGNS[sidSignIdx];
    const sidDeg = raw.sidereal % 30;

    const kp = getKPLords(raw.sidereal);
    const dignity = getDignity(config.id, tropSign.id);
    const vedicDignity = getDignity(config.id, sidSign.id);

    if (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].includes(config.id)) {
      if (tropSign.element === 'Ateş') elementDistribution.fire++;
      else if (tropSign.element === 'Toprak') elementDistribution.earth++;
      else if (tropSign.element === 'Hava') elementDistribution.air++;
      else if (tropSign.element === 'Su') elementDistribution.water++;

      if (tropSign.modality === 'Öncü') modalityDistribution.cardinal++;
      else if (tropSign.modality === 'Sabit') modalityDistribution.fixed++;
      else if (tropSign.modality === 'Değişken') modalityDistribution.mutable++;
    }

    planets.push({
      id: config.id,
      name: config.name,
      nameTr: config.nameTr,
      glyph: config.glyph,
      tropicalLongitude: raw.tropical,
      siderealLongitude: raw.sidereal,
      speed: raw.speed,
      isRetrograde: raw.isRetrograde,
      tropicalSign: tropSign,
      tropicalDegreeInSign: Math.floor(tropDeg),
      tropicalMinutes: Math.floor((tropDeg - Math.floor(tropDeg)) * 60),
      tropicalSeconds: Math.round(((tropDeg - Math.floor(tropDeg)) * 60 - Math.floor((tropDeg - Math.floor(tropDeg)) * 60)) * 60),
      house: houseNum,
      dignity,
      siderealSign: sidSign,
      siderealDegreeInSign: Math.floor(sidDeg),
      siderealMinutes: Math.floor((sidDeg - Math.floor(sidDeg)) * 60),
      vedicDignity,
      nakshatraIndex: kp.nakshatraIndex,
      nakshatraName: kp.nakshatraName,
      nakshatraLord: kp.nakshatraLord,
      nakshatraPada: kp.pada,
      starLord: kp.starLord,
      subLord: kp.subLord,
    });
  }

  const aspects = calculateAspects(planets);
  const ascSid = normalizeDegrees(asc - ayanamsa.value);
  const mcSid = normalizeDegrees(mc - ayanamsa.value);

  const ascCusp: HouseCusp = {
    house: 1,
    tropicalLongitude: asc,
    siderealLongitude: ascSid,
    sign: ZODIAC_SIGNS[Math.floor(asc / 30) % 12],
    siderealSign: ZODIAC_SIGNS[Math.floor(ascSid / 30) % 12],
    degreeInSign: Math.floor(asc % 30),
    minutes: Math.floor(((asc % 30) - Math.floor(asc % 30)) * 60),
    siderealDegreeInSign: Math.floor(ascSid % 30),
    siderealMinutes: Math.floor(((ascSid % 30) - Math.floor(ascSid % 30)) * 60),
  };

  const mcCusp: HouseCusp = {
    house: 10,
    tropicalLongitude: mc,
    siderealLongitude: mcSid,
    sign: ZODIAC_SIGNS[Math.floor(mc / 30) % 12],
    siderealSign: ZODIAC_SIGNS[Math.floor(mcSid / 30) % 12],
    degreeInSign: Math.floor(mc % 30),
    minutes: Math.floor(((mc % 30) - Math.floor(mc % 30)) * 60),
    siderealDegreeInSign: Math.floor(mcSid % 30),
    siderealMinutes: Math.floor(((mcSid % 30) - Math.floor(mcSid % 30)) * 60),
  };

  return {
    telemetry: {
      julianDay: jd,
      gmstDeg: gmst,
      lstDeg: lst,
      obliquityDeg: obliquity,
      ayanamsaDeg: ayanamsa.value,
      ayanamsaLabel: ayanamsa.label,
      houseSystemLabel: HOUSE_SYSTEM_LABELS[houseSystem],
    },
    ascendant: ascCusp,
    midheaven: mcCusp,
    houses,
    planets,
    aspects,
    elementDistribution,
    modalityDistribution,
  };
}
