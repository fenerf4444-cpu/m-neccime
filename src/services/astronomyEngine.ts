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

interface JplOrbitalElements {
  a: number;
  e: number;
  i: number;
  O: number;
  wBar: number;
  L: number;
  da?: number;
  de?: number;
  di?: number;
  dO?: number;
  dwBar?: number;
  dL: number;
}

// NASA JPL Standish (1800 AD – 2050 AD) J2000.0 ecliptic orbital elements
const JPL_ELEMENTS: Record<
  'earth' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'chiron',
  JplOrbitalElements
> = {
  earth: {
    a: 1.00000261, e: 0.01671123, i: -0.00001531, O: 0, wBar: 102.93768193, L: 100.46457166,
    da: 0.00000562, de: -0.00004392, di: -0.01294668, dO: 0, dwBar: 0.32327364, dL: 35999.37244981,
  },
  mercury: {
    a: 0.38709927, e: 0.20563593, i: 7.00497902, O: 48.33076593, wBar: 77.45779628, L: 252.25032350,
    da: 0.00000037, de: 0.00001906, di: -0.00594749, dO: -0.12534081, dwBar: 0.16047689, dL: 149472.67411175,
  },
  venus: {
    a: 0.72333566, e: 0.00677672, i: 3.39467605, O: 76.67984255, wBar: 131.60246718, L: 181.97909950,
    da: 0.00000390, de: -0.00004107, di: -0.00078890, dO: -0.27769418, dwBar: 0.00268329, dL: 58517.81538729,
  },
  mars: {
    a: 1.52371034, e: 0.09339410, i: 1.84969142, O: 49.55953891, wBar: 336.04084209, L: 355.43299958,
    da: 0.00001847, de: 0.00007882, di: -0.00813131, dO: -0.29257343, dwBar: 0.44441088, dL: 19140.30268499,
  },
  jupiter: {
    a: 5.20288700, e: 0.04838624, i: 1.30439695, O: 100.47390909, wBar: 14.72847983, L: 34.39644051,
    da: -0.00011607, de: -0.00013253, di: -0.00183714, dO: 0.20469106, dwBar: 0.21252668, dL: 3034.74612775,
  },
  saturn: {
    a: 9.53667594, e: 0.05386179, i: 2.48599187, O: 113.66242448, wBar: 92.59887831, L: 49.95424423,
    da: -0.00125060, de: -0.00050991, di: 0.00193609, dO: -0.28867794, dwBar: -0.41897216, dL: 1222.49362201,
  },
  uranus: {
    a: 19.18916464, e: 0.04725744, i: 0.77263783, O: 74.01692503, wBar: 170.95427630, L: 313.23810451,
    da: -0.00196176, de: -0.00004397, di: -0.00242939, dO: 0.04240589, dwBar: 0.40805281, dL: 428.48202785,
  },
  neptune: {
    a: 30.06992276, e: 0.00859048, i: 1.77004347, O: 131.78422574, wBar: 44.96476227, L: 304.87997031,
    da: 0.00026291, de: 0.00005105, di: 0.00035372, dO: -0.00508664, dwBar: -0.32241464, dL: 218.45945325,
  },
  pluto: {
    a: 39.48211675, e: 0.24882730, i: 17.14001206, O: 110.30393684, wBar: 224.06891629, L: 238.92903833,
    da: -0.00031596, de: 0.00005170, di: 0.00481813, dO: -0.01183482, dwBar: -0.04062942, dL: 145.20780515,
  },
  // 2060 Chiron (J2000 osculating baseline referenced to perihelion 1996-02-14, JD 2450127.5)
  chiron: {
    a: 13.684, e: 0.3798, i: 6.931, O: 209.296, wBar: 188.584, L: 216.184,
    dL: 711.17827,
  },
};

function solveKeplerEquation(meanAnomalyDeg: number, eccentricity: number): number {
  const M = normalizeDegrees(meanAnomalyDeg) * DEG2RAD;
  let E = M + eccentricity * Math.sin(M) * (1 + eccentricity * Math.cos(M));
  for (let iter = 0; iter < 10; iter++) {
    const delta = (E - eccentricity * Math.sin(E) - M) / (1 - eccentricity * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < 1e-10) break;
  }
  return E;
}

function getHeliocentricJ2000(el: JplOrbitalElements, daysSinceJ2000: number): { x: number; y: number; z: number } {
  const T = daysSinceJ2000 / 36525;
  const a = el.a + (el.da || 0) * T;
  const e = el.e + (el.de || 0) * T;
  const inc = (el.i + (el.di || 0) * T) * DEG2RAD;
  const nodeDeg = el.O + (el.dO || 0) * T;
  const node = normalizeDegrees(nodeDeg) * DEG2RAD;
  const wBar = normalizeDegrees(el.wBar + (el.dwBar || 0) * T);
  const L = normalizeDegrees(el.L + el.dL * T);
  const argPeri = normalizeDegrees(wBar - nodeDeg) * DEG2RAD;
  const meanAnomaly = normalizeDegrees(L - wBar);

  const E = solveKeplerEquation(meanAnomaly, e);
  const xOrb = a * (Math.cos(E) - e);
  const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const r = Math.hypot(xOrb, yOrb);
  const trueAnomaly = Math.atan2(yOrb, xOrb);
  const u = trueAnomaly + argPeri;

  const cosO = Math.cos(node);
  const sinO = Math.sin(node);
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  return {
    x: r * (cosO * cosU - sinO * sinU * cosI),
    y: r * (sinO * cosU + cosO * sinU * cosI),
    z: r * (sinU * sinI),
  };
}

export function calculatePlanetaryPositions(
  jd: number,
  ayanamsaVal: number
): Map<PlanetId, { tropical: number; sidereal: number; speed: number; isRetrograde: boolean }> {
  const d = jd - 2451545.0;
  const positions = new Map<PlanetId, { tropical: number; sidereal: number; speed: number; isRetrograde: boolean }>();

  const computeBody = (id: PlanetId, func: (days: number) => number) => {
    const dt = 0.05;
    const pos1 = func(d);
    const pos2 = func(d + dt);
    let diff = pos2 - pos1;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speed = diff / dt;
    const isRetrograde = speed < 0;
    const tropical = normalizeDegrees(pos1);
    const sidereal = normalizeDegrees(tropical - ayanamsaVal);
    positions.set(id, { tropical, sidereal, speed, isRetrograde });
  };

  const computeGeocentricFromJpl = (bodyKey: Exclude<keyof typeof JPL_ELEMENTS, 'earth'>, days: number) => {
    const T = days / 36525;
    const precessionDeg = 1.3969713 * T + 0.0003086 * T * T;
    const earth = getHeliocentricJ2000(JPL_ELEMENTS.earth, days);
    const body = getHeliocentricJ2000(JPL_ELEMENTS[bodyKey], days);
    const lonJ2000 = Math.atan2(body.y - earth.y, body.x - earth.x) * RAD2DEG;
    const omega = normalizeDegrees(125.04 - 0.052954 * days);
    const nutation = -0.00478 * Math.sin(omega * DEG2RAD);
    return normalizeDegrees(lonJ2000 + precessionDeg + nutation);
  };

  // 1. SUN (Geocentric apparent ecliptic longitude from Earth's J2000 vector)
  computeBody('sun', (days) => {
    const T = days / 36525;
    const precessionDeg = 1.3969713 * T + 0.0003086 * T * T;
    const earth = getHeliocentricJ2000(JPL_ELEMENTS.earth, days);
    const omega = normalizeDegrees(125.04 - 0.052954 * days);
    const apparentSun = Math.atan2(-earth.y, -earth.x) * RAD2DEG + precessionDeg - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);
    return normalizeDegrees(apparentSun);
  });

  // 2. MOON (Meeus truncated ELP2000 terms)
  computeBody('moon', (days) => {
    const l0 = normalizeDegrees(218.3164477 + 13.17639648 * days);
    const m = normalizeDegrees(134.9633964 + 13.06499295 * days);
    const f = normalizeDegrees(93.2720950 + 13.22935024 * days);
    const ms = normalizeDegrees(357.5291092 + 0.98560028 * days);
    const dAngle = normalizeDegrees(297.8501921 + 12.19074912 * days);

    const eqCenter = 6.288774 * Math.sin(m * DEG2RAD) + 0.213618 * Math.sin(2 * m * DEG2RAD);
    const evection = 1.274027 * Math.sin((2 * dAngle - m) * DEG2RAD);
    const variation = 0.658314 * Math.sin(2 * dAngle * DEG2RAD);
    const annualEq = -0.185116 * Math.sin(ms * DEG2RAD);
    const redEcl = -0.114332 * Math.sin(2 * f * DEG2RAD);
    const extra1 = 0.058793 * Math.sin((2 * dAngle - 2 * m) * DEG2RAD);
    const extra2 = 0.057066 * Math.sin((2 * dAngle - ms - m) * DEG2RAD);
    const extra3 = 0.053322 * Math.sin((2 * dAngle + m) * DEG2RAD);
    const extra4 = 0.045758 * Math.sin((2 * dAngle - ms) * DEG2RAD);

    return l0 + eqCenter + evection + variation + annualEq + redEcl + extra1 + extra2 + extra3 + extra4;
  });

  // 3–10. Planets (Mercury..Pluto) & 12. Chiron via JPL 3D Keplerian elements
  computeBody('mercury', (days) => computeGeocentricFromJpl('mercury', days));
  computeBody('venus', (days) => computeGeocentricFromJpl('venus', days));
  computeBody('mars', (days) => computeGeocentricFromJpl('mars', days));
  computeBody('jupiter', (days) => computeGeocentricFromJpl('jupiter', days));
  computeBody('saturn', (days) => computeGeocentricFromJpl('saturn', days));
  computeBody('uranus', (days) => computeGeocentricFromJpl('uranus', days));
  computeBody('neptune', (days) => computeGeocentricFromJpl('neptune', days));
  computeBody('pluto', (days) => computeGeocentricFromJpl('pluto', days));

  // 11. RAHU (Mean North Node) & KETU (South Node)
  computeBody('rahu', (days) => normalizeDegrees(125.04452 - 0.0529538083 * days));

  const rahuPos = positions.get('rahu')!;
  const ketuTrop = normalizeDegrees(rahuPos.tropical + 180);
  const ketuSid = normalizeDegrees(ketuTrop - ayanamsaVal);
  positions.set('ketu', {
    tropical: ketuTrop,
    sidereal: ketuSid,
    speed: rahuPos.speed,
    isRetrograde: true,
  });

  // 12. CHIRON (2060 Chiron)
  computeBody('chiron', (days) => computeGeocentricFromJpl('chiron', days));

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

function signedAngleDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function raToEclipticLongitude(raDeg: number, epsDeg: number): number {
  const ra = raDeg * DEG2RAD;
  const eps = epsDeg * DEG2RAD;
  return normalizeDegrees(Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(eps)) * RAD2DEG);
}

/**
 * Exact iterative Placidus semi-arc house cusp solver for intermediate houses (11, 12, 2, 3).
 * - H11: RAMC + (1/3) * DSA, H12: RAMC + (2/3) * DSA   (DSA = 90° + AD)
 * - H2:  IC - (2/3) * NSA,   H3:  IC - (1/3) * NSA     (NSA = 90° - AD)
 */
function solvePlacidusCusp(
  ramcDeg: number,
  latDeg: number,
  epsDeg: number,
  houseNum: 2 | 3 | 11 | 12
): number | null {
  const eps = epsDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;
  const icRa = normalizeDegrees(ramcDeg + 180);
  const isUpper = houseNum === 11 || houseNum === 12;
  const fraction = houseNum === 11 || houseNum === 3 ? 1 / 3 : 2 / 3;

  let cuspRa = normalizeDegrees(isUpper ? ramcDeg + fraction * 90 : icRa - fraction * 90);

  for (let iter = 0; iter < 40; iter++) {
    const lambdaRad = raToEclipticLongitude(cuspRa, epsDeg) * DEG2RAD;
    const decl = Math.asin(Math.sin(eps) * Math.sin(lambdaRad));
    const tanProduct = Math.tan(phi) * Math.tan(decl);
    if (!Number.isFinite(tanProduct) || Math.abs(tanProduct) >= 0.999999) {
      return null; // Circumpolar fallback
    }

    const ad = Math.asin(tanProduct) * RAD2DEG;
    const semiArc = isUpper ? 90 + ad : 90 - ad;
    const targetRa = normalizeDegrees(isUpper ? ramcDeg + fraction * semiArc : icRa - fraction * semiArc);
    const delta = signedAngleDiff(targetRa, cuspRa);
    cuspRa = targetRa;
    if (Math.abs(delta) < 1e-6) {
      break;
    }
  }

  return raToEclipticLongitude(cuspRa, epsDeg);
}

function areCuspsStrictlyOrdered(cusps: number[]): boolean {
  if (cusps.length !== 12) return false;
  let total = 0;
  for (let i = 0; i < 12; i++) {
    const span = normalizeDegrees(cusps[(i + 1) % 12] - cusps[i]);
    if (!(span > 0.1 && span < 179.9)) return false;
    total += span;
  }
  return Math.abs(total - 360) < 0.01;
}

/**
 * Calculates house cusps for Placidus, Whole Sign, or Equal House
 */
export function calculateHouseCusps(
  ascDeg: number,
  mcDeg: number,
  latDeg: number,
  system: 'placidus' | 'whole_sign' | 'equal',
  ayanamsaVal: number,
  lstDeg?: number,
  obliquityDeg: number = 23.4393
): HouseCusp[] {
  let rawHouses: number[] = [];

  if (system === 'whole_sign') {
    const ascSignIndex = Math.floor(ascDeg / 30);
    for (let h = 0; h < 12; h++) {
      rawHouses.push(((ascSignIndex + h) % 12) * 30);
    }
  } else if (system === 'equal') {
    for (let h = 0; h < 12; h++) {
      rawHouses.push(normalizeDegrees(ascDeg + h * 30));
    }
  } else {
    const ic = normalizeDegrees(mcDeg + 180);
    const dsc = normalizeDegrees(ascDeg + 180);

    if (typeof lstDeg === 'number' && Math.abs(latDeg) < 66.5) {
      const h11 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 11);
      const h12 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 12);
      const h2 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 2);
      const h3 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 3);

      if (h11 !== null && h12 !== null && h2 !== null && h3 !== null) {
        const candidate = [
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
          h12,
        ];
        if (areCuspsStrictlyOrdered(candidate)) {
          rawHouses = candidate;
        }
      }
    }

    // Polar / fallback: Porphyry quadrant trisection
    if (rawHouses.length === 0) {
      const arcLower = normalizeDegrees(ic - ascDeg);
      const h2 = normalizeDegrees(ascDeg + arcLower / 3);
      const h3 = normalizeDegrees(ascDeg + (2 * arcLower) / 3);
      const arcUpper = normalizeDegrees(ascDeg - mcDeg);
      const h11 = normalizeDegrees(mcDeg + arcUpper / 3);
      const h12 = normalizeDegrees(mcDeg + (2 * arcUpper) / 3);
      rawHouses = [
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
        h12,
      ];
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

      let diff = Math.abs(p1.tropicalLongitude - p2.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;

      for (const def of aspectDefs) {
        const currentOrb = Math.abs(diff - def.angle);
        if (currentOrb <= def.orb) {
          const dt = 0.01;
          const nextL1 = normalizeDegrees(p1.tropicalLongitude + p1.speed * dt);
          const nextL2 = normalizeDegrees(p2.tropicalLongitude + p2.speed * dt);
          let nextDiff = Math.abs(nextL1 - nextL2);
          if (nextDiff > 180) nextDiff = 360 - nextDiff;
          const isApplying = Math.abs(nextDiff - def.angle) < currentOrb;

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

const HOUSE_SYSTEM_LABELS: Record<BirthInput['houseSystem'], string> = {
  placidus: 'Placidus',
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

  const utcHour = hour - input.location.timezone;
  const jd = calculateJulianDay(year, month, day, utcHour, minute);
  const ayanamsa = calculateAyanamsa(jd, input.ayanamsa);
  const obliquity = getObliquity(jd);
  const gmst = getGMST(jd);
  const lst = getLST(jd, input.location.longitude);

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
      houseSystemLabel: HOUSE_SYSTEM_LABELS[input.houseSystem],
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
