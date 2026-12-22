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

export function calculatePlanetaryPositions(
  jd: number,
  ayanamsaVal: number
): Map<PlanetId, { tropical: number; sidereal: number; speed: number; isRetrograde: boolean }> {
  const d = jd - 2451545.0;
  const positions = new Map<PlanetId, { tropical: number; sidereal: number; speed: number; isRetrograde: boolean }>();

  const computeBody = (id: PlanetId, func: (days: number) => number) => {
    const pos1 = func(d);
    const pos2 = func(d + 0.02);
    let diff = pos2 - pos1;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speed = diff / 0.02;
    const isRetrograde = speed < 0;
    const tropical = normalizeDegrees(pos1);
    const sidereal = normalizeDegrees(tropical - ayanamsaVal);
    positions.set(id, { tropical, sidereal, speed, isRetrograde });
  };

  const earthHelio = (days: number) => {
    const g = normalizeDegrees(357.52911 + 0.98560028 * days);
    const l0 = normalizeDegrees(280.46646 + 0.98564736 * days);
    const e = 0.016708634;
    const eqCenter =
      (2 * e - (e * e * e) / 4) * Math.sin(g * DEG2RAD) * RAD2DEG +
      ((5 * e * e) / 4) * Math.sin(2 * g * DEG2RAD) * RAD2DEG;
    const sunGeoL = l0 + eqCenter;
    const earthL = normalizeDegrees(sunGeoL + 180);
    const rEarth =
      1.00014 -
      0.01671 * Math.cos(g * DEG2RAD) -
      0.00014 * Math.cos(2 * g * DEG2RAD);
    return { sunGeoL, earthL, rEarth };
  };

  // 1. SUN (Geocentric apparent ecliptic longitude)
  computeBody('sun', (days) => {
    const { sunGeoL } = earthHelio(days);
    // Nutation & aberration correction (~ -0.00569° - 0.00478° sin Omega)
    const omega = normalizeDegrees(125.04 - 0.052954 * days);
    return sunGeoL - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);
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

  // 3. MERCURY
  computeBody('mercury', (days) => {
    const m = normalizeDegrees(174.7948 + 4.09233445 * days);
    const wBar = normalizeDegrees(77.4561 + 0.0000116 * days);
    const e = 0.20563;
    const a = 0.387098;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD) + 0.5 * e * e * RAD2DEG * Math.sin(2 * m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 4. VENUS
  computeBody('venus', (days) => {
    const m = normalizeDegrees(50.4161 + 1.60213034 * days);
    const wBar = normalizeDegrees(131.5637 + 0.0000038 * days);
    const e = 0.006772;
    const a = 0.723332;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 5. MARS
  computeBody('mars', (days) => {
    const m = normalizeDegrees(19.3730 + 0.52402068 * days);
    const wBar = normalizeDegrees(336.0602 + 0.0000419 * days);
    const e = 0.093405;
    const a = 1.523679;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD) + 0.5 * e * e * RAD2DEG * Math.sin(2 * m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 6. JUPITER
  computeBody('jupiter', (days) => {
    const m = normalizeDegrees(20.0202 + 0.08308529 * days);
    const wBar = normalizeDegrees(14.3312 + 0.0000180 * days);
    const e = 0.048498;
    const a = 5.20260;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD) + 0.5 * e * e * RAD2DEG * Math.sin(2 * m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    // Jupiter-Saturn great inequality perturbation (~0.33° sin)
    const mSat = normalizeDegrees(317.0207 + 0.03344414 * days);
    const pert = -0.332 * Math.sin((2 * m - 5 * mSat - 67.6) * DEG2RAD);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG + pert);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 7. SATURN
  computeBody('saturn', (days) => {
    const m = normalizeDegrees(317.0207 + 0.03344414 * days);
    const mJup = normalizeDegrees(20.0202 + 0.08308529 * days);
    const wBar = normalizeDegrees(93.0572 + 0.0000537 * days);
    const e = 0.055546;
    const a = 9.55491;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD) + 0.5 * e * e * RAD2DEG * Math.sin(2 * m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const pert = 0.812 * Math.sin((2 * mJup - 5 * m - 67.6) * DEG2RAD);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG + pert);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 8. URANUS
  computeBody('uranus', (days) => {
    const m = normalizeDegrees(142.5905 + 0.01172580 * days);
    const wBar = normalizeDegrees(173.0052 + 0.0000409 * days);
    const e = 0.047318;
    const a = 19.2184;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 9. NEPTUNE
  computeBody('neptune', (days) => {
    const m = normalizeDegrees(256.228 + 0.00598103 * days);
    const wBar = normalizeDegrees(48.120 + 0.0000389 * days);
    const e = 0.008606;
    const a = 30.1104;
    const E = m + e * RAD2DEG * Math.sin(m * DEG2RAD);
    const xv = a * (Math.cos(E * DEG2RAD) - e);
    const yv = a * Math.sqrt(1 - e * e) * Math.sin(E * DEG2RAD);
    const r = Math.hypot(xv, yv);
    const helio = normalizeDegrees(wBar + Math.atan2(yv, xv) * RAD2DEG);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helio * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.sin(helio * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

  // 10. PLUTO (inclined eccentric orbit projected onto ecliptic)
  computeBody('pluto', (days) => {
    const s = normalizeDegrees(50.03 + 0.03345965 * days);
    const p = normalizeDegrees(238.95 + 0.00396879 * days);
    const helioLon = 238.9508 + 0.00396879 * days + 14.34 * Math.sin(p * DEG2RAD) - 3.91 * Math.cos(p * DEG2RAD) + 1.1 * Math.sin(2 * p * DEG2RAD);
    const helioLat = -3.9082 - 5.453 * Math.sin(p * DEG2RAD) + 14.975 * Math.cos(p * DEG2RAD) - 0.1 * Math.sin(s * DEG2RAD);
    const r = 40.72 + 6.68 * Math.sin(p * DEG2RAD) - 6.90 * Math.cos(p * DEG2RAD);
    const { earthL, rEarth } = earthHelio(days);
    const x = r * Math.cos(helioLat * DEG2RAD) * Math.cos(helioLon * DEG2RAD) - rEarth * Math.cos(earthL * DEG2RAD);
    const y = r * Math.cos(helioLat * DEG2RAD) * Math.sin(helioLon * DEG2RAD) - rEarth * Math.sin(earthL * DEG2RAD);
    return normalizeDegrees(Math.atan2(y, x) * RAD2DEG);
  });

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

  // 12. CHIRON
  computeBody('chiron', (days) => normalizeDegrees(200.0 + 0.0195 * days));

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

  // Initial guess on ecliptic
  const startRa = isNocturnal ? ramcDeg + 180 : ramcDeg;
  let cuspRa = normalizeDegrees(startRa + fraction * 90);

  for (let iter = 0; iter < 15; iter++) {
    const lambda = Math.atan2(Math.sin(cuspRa * DEG2RAD), Math.cos(cuspRa * DEG2RAD) * Math.cos(eps));
    const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
    const tanProduct = Math.tan(phi) * Math.tan(decl);
    if (Math.abs(tanProduct) >= 0.999) break; // Polar fallback

    const ad = Math.asin(tanProduct) * RAD2DEG;
    const semiArc = isNocturnal ? 90 + ad : 90 - ad;
    const targetRa = normalizeDegrees(startRa + fraction * semiArc);
    if (Math.abs(targetRa - cuspRa) < 0.001) {
      cuspRa = targetRa;
      break;
    }
    cuspRa = targetRa;
  }

  const lonRad = Math.atan2(Math.sin(cuspRa * DEG2RAD), Math.cos(cuspRa * DEG2RAD) * Math.cos(eps));
  return normalizeDegrees(lonRad * RAD2DEG);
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
  } else {
    // Placidus: use true Placidus when LST is available and |lat| < 66.5
    const ic = normalizeDegrees(mcDeg + 180);
    const dsc = normalizeDegrees(ascDeg + 180);

    if (typeof lstDeg === 'number' && Math.abs(latDeg) < 66.5) {
      const h11 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 1 / 3, false);
      const h12 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 2 / 3, false);
      const h2 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 1 / 3, true);
      const h3 = solvePlacidusCusp(lstDeg, latDeg, obliquityDeg, 2 / 3, true);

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

      let diff = Math.abs(p1.tropicalLongitude - p2.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;

      for (const def of aspectDefs) {
        const currentOrb = Math.abs(diff - def.angle);
        if (currentOrb <= def.orb) {
          const isApplying =
            (p1.speed > p2.speed && p1.tropicalLongitude < p2.tropicalLongitude) ||
            (p2.speed > p1.speed && p2.tropicalLongitude < p1.tropicalLongitude);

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
