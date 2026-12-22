import {
  DailyCosmicOverview,
  DailySignHoroscope,
  PlanetPosition,
  PlanetId,
  PersonalTransitAspect,
} from '../types';
import {
  calculateJulianDay,
  calculateAyanamsa,
  calculatePlanetaryPositions,
  calculateAspects,
  getKPLords,
  getDignity,
  ZODIAC_SIGNS,
  normalizeDegrees,
} from './astronomyEngine';
import { calculatePanchanga, calculateLocalSunTimes } from './vedicEngine';

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastVisitDate: string;
  todayVisited: boolean;
  milestoneTitle: string;
}

export function getDailyStreak(): StreakState {
  const todayStr = new Date().toISOString().split('T')[0];
  let stored: string | null = null;
  try {
    stored = localStorage.getItem('cosmic_user_streak');
  } catch {
    stored = null;
  }

  if (!stored) {
    const initial: StreakState = {
      currentStreak: 1,
      longestStreak: 1,
      lastVisitDate: todayStr,
      todayVisited: true,
      milestoneTitle: 'Yıldız Çırağı (1. Gün)',
    };
    try {
      localStorage.setItem('cosmic_user_streak', JSON.stringify(initial));
    } catch {
      // ignore
    }
    return initial;
  }

  try {
    const data: StreakState = JSON.parse(stored);
    if (data.lastVisitDate === todayStr) {
      data.todayVisited = true;
      return data;
    }

    const lastDate = new Date(data.lastVisitDate);
    const todayDate = new Date(todayStr);
    const diffDays = Math.round((todayDate.getTime() - lastDate.getTime()) / 86400000);

    if (diffDays === 1) {
      data.currentStreak += 1;
      if (data.currentStreak > data.longestStreak) {
        data.longestStreak = data.currentStreak;
      }
    } else if (diffDays > 1) {
      data.currentStreak = 1;
    }

    data.lastVisitDate = todayStr;
    data.todayVisited = true;

    if (data.currentStreak >= 30) data.milestoneTitle = 'Kadim Gökyüzü Bilgesi (30+ Gün)';
    else if (data.currentStreak >= 14) data.milestoneTitle = 'Yıldız Rehberi (2 Hafta)';
    else if (data.currentStreak >= 7) data.milestoneTitle = 'Kozmik Yolcu (7 Gün)';
    else if (data.currentStreak >= 3) data.milestoneTitle = 'Gök Kubbe Dostu (3 Gün)';
    else data.milestoneTitle = 'Yıldız Çırağı';

    localStorage.setItem('cosmic_user_streak', JSON.stringify(data));
    return data;
  } catch {
    return {
      currentStreak: 1,
      longestStreak: 1,
      lastVisitDate: todayStr,
      todayVisited: true,
      milestoneTitle: 'Yıldız Çırağı',
    };
  }
}

export function getCosmicWeatherForDate(
  targetDate: Date,
  lat: number = 41.0082,
  lon: number = 28.9784,
  tz: number = 3,
  ayanamsaModel: 'lahiri' | 'raman' | 'kp' = 'lahiri'
): DailyCosmicOverview {
  const year = targetDate.getUTCFullYear();
  const month = targetDate.getUTCMonth() + 1;
  const day = targetDate.getUTCDate();
  const utcHours = targetDate.getUTCHours() + targetDate.getUTCMinutes() / 60;

  const jd = calculateJulianDay(year, month, day, utcHours);
  const ayanamsaVal = calculateAyanamsa(jd, ayanamsaModel).value;
  const positions = calculatePlanetaryPositions(jd, ayanamsaVal);

  const sunPos = positions.get('sun')!;
  const moonPos = positions.get('moon')!;

  const sunSign = ZODIAC_SIGNS[Math.floor(sunPos.tropical / 30) % 12];
  const moonSign = ZODIAC_SIGNS[Math.floor(moonPos.tropical / 30) % 12];
  const moonKp = getKPLords(moonPos.sidereal);

  const moonPhaseAngle = normalizeDegrees(moonPos.tropical - sunPos.tropical);
  const illumination = Math.round((1 - Math.cos(moonPhaseAngle * (Math.PI / 180))) * 50);

  let moonPhaseName = 'Yeni Ay';
  if (moonPhaseAngle >= 337.5 || moonPhaseAngle < 22.5) moonPhaseName = 'Yeni Ay · Niyet Başlangıcı';
  else if (moonPhaseAngle < 67.5) moonPhaseName = 'Hilal · İlk Filizlenme';
  else if (moonPhaseAngle < 112.5) moonPhaseName = 'İlk Dördün · Eyleme Geçiş';
  else if (moonPhaseAngle < 157.5) moonPhaseName = 'Büyüyen Ay · Gelişim';
  else if (moonPhaseAngle < 202.5) moonPhaseName = 'Dolunay · Zirve ve Aydınlanma';
  else if (moonPhaseAngle < 247.5) moonPhaseName = 'Küçülen Ay · Paylaşım';
  else if (moonPhaseAngle < 292.5) moonPhaseName = 'Son Dördün · Arınma';
  else moonPhaseName = 'Balsamik Ay · Dinlenme ve Teslimiyet';

  const elementsCount: Record<string, number> = { Ateş: 0, Toprak: 0, Hava: 0, Su: 0 };
  (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as PlanetId[]).forEach((p) => {
    const raw = positions.get(p);
    if (raw) {
      const s = ZODIAC_SIGNS[Math.floor(raw.tropical / 30) % 12];
      elementsCount[s.element] = (elementsCount[s.element] || 0) + 1;
    }
  });

  let dominantElement = 'Ateş';
  let maxCount = -1;
  for (const [el, count] of Object.entries(elementsCount)) {
    if (count > maxCount) {
      maxCount = count;
      dominantElement = el;
    }
  }

  const cosmicLuckyNumber = ((Math.floor(jd * 13) + Math.floor(moonPos.tropical * 7) + day * 3) % 99) + 1;

  const colorMap: Record<string, string> = {
    Ateş: 'Yakut Kırmızısı & Pirinç Altını',
    Toprak: 'Zümrüt Yeşili & Bronz',
    Hava: 'Safir Mavisi & Gümüş',
    Su: 'Derin İndigo & İnci',
  };
  const cosmicEnergyColor = colorMap[dominantElement] || 'Altın & Obsidyen';

  const panchanga = calculatePanchanga(sunPos.sidereal, moonPos.sidereal, targetDate, lat, lon, tz);
  const { sunriseMin, sunsetMin } = calculateLocalSunTimes(targetDate, lat, lon, tz);

  const trackedPlanets: { id: PlanetId; name: string; nameTr: string; glyph: string }[] = [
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
  ];

  const retrogradePlanets: string[] = [];

  const dailyTransits: PlanetPosition[] = trackedPlanets.map((tp) => {
    const raw = positions.get(tp.id)!;
    const sign = ZODIAC_SIGNS[Math.floor(raw.tropical / 30) % 12];
    const sidSign = ZODIAC_SIGNS[Math.floor(raw.sidereal / 30) % 12];
    const deg = raw.tropical % 30;
    const sidDeg = raw.sidereal % 30;
    const kp = getKPLords(raw.sidereal);

    if (raw.isRetrograde) {
      retrogradePlanets.push(tp.nameTr);
    }

    return {
      id: tp.id,
      name: tp.name,
      nameTr: tp.nameTr,
      glyph: tp.glyph,
      tropicalLongitude: raw.tropical,
      siderealLongitude: raw.sidereal,
      speed: raw.speed,
      isRetrograde: raw.isRetrograde,
      tropicalSign: sign,
      tropicalDegreeInSign: Math.floor(deg),
      tropicalMinutes: Math.floor((deg - Math.floor(deg)) * 60),
      tropicalSeconds: 0,
      house: sign.index + 1,
      dignity: getDignity(tp.id, sign.id),
      siderealSign: sidSign,
      siderealDegreeInSign: Math.floor(sidDeg),
      siderealMinutes: Math.floor((sidDeg - Math.floor(sidDeg)) * 60),
      vedicDignity: getDignity(tp.id, sidSign.id),
      nakshatraIndex: kp.nakshatraIndex,
      nakshatraName: kp.nakshatraName,
      nakshatraLord: kp.nakshatraLord,
      nakshatraPada: kp.pada,
      starLord: kp.starLord,
      subLord: kp.subLord,
    };
  });

  const liveAspects = calculateAspects(dailyTransits);

  const horoscopes: DailySignHoroscope[] = ZODIAC_SIGNS.map((sign) => {
    const sunSignDiff = (sunSign.index - sign.index + 12) % 12;
    const moonSignDiff = (moonSign.index - sign.index + 12) % 12;

    let general = '';
    let love = '';
    let career = '';
    let luckyTime = '13:00 - 15:00';

    if (sunSignDiff === 0) {
      general = `Güneş burcunuzda ilerlerken canlılık, görünürlük ve kişisel irade en üst düzeyde. Ay'ın ${moonSign.nameTr} konumu içsel sezginizi keskinleştiriyor.`;
      love = `Doğrudan ve içten ifadeler ilişkide sıcaklığı artırıyor; inisiyatif almak için güçlü bir gün.`;
      career = `Liderlik gerektiren kararları açıklamak ve yeni projeleri başlatmak için uygun gökyüzü.`;
      luckyTime = '11:00 - 13:00';
    } else if (sunSignDiff === 4 || sunSignDiff === 8) {
      general = `Güneş ile ${sign.element} elementi üzerinden kurduğunuz üçgen uyum akışkanlık ve doğal destek getiriyor. Ay ${moonSign.nameTr} burcunda ritmi dengeliyor.`;
      love = `Ortak hedefler ve sıcak paylaşımlar yakınlığı derinleştirir.`;
      career = `Yaratıcı fikirleriniz ve uzun vadeli planlarınız kolayca karşılık buluyor.`;
      luckyTime = '15:00 - 17:30';
    } else if (sunSignDiff === 6) {
      general = `Güneş karşıt burcunuzda ilerlerken ikili ilişkiler ve ortaklıklar odak noktanız. Empati ve denge kurmak günü kazandırır.`;
      love = `Karşılıklı beklentileri açıkça dinlemek pürüzleri hızla çözer.`;
      career = `İş birliklerinde diplomatik ve yapıcı tavrınız ortak zemini güçlendirir.`;
      luckyTime = '17:00 - 19:00';
    } else if (sunSignDiff === 3 || sunSignDiff === 9) {
      general = `Kare açılar eski alışkanlıkları gözden geçirip somut adım atmanız için dinamik bir gerilim üretiyor. ${moonSign.nameTr} Ay'ı sağduyu çağırıyor.`;
      love = `Ani tepkiler yerine sakin ve net sınırlar koymak ilişkiyi korur.`;
      career = `Detayları iki kez kontrol ederek ilerlemek uzun vadeli sağlamlık getirir.`;
      luckyTime = '09:30 - 11:30';
    } else {
      general = `Günlük düzeninizi sadeleştirmek, yarım işleri tamamlamak ve zihinsel berraklık kazanmak için verimli bir gökyüzü.`;
      love = `Sakin ve samimi sohbetler duygusal güveni tazeler.`;
      career = `Arka plandaki planlama ve teknik düzenlemeler yarınki atılımın temelini kurar.`;
      luckyTime = moonSignDiff === 0 ? '10:00 - 12:30' : '13:30 - 15:30';
    }

    const signLuckyNum = ((cosmicLuckyNumber + sign.index * 7) % 99) + 1;

    return {
      signId: sign.id,
      signNameTr: sign.nameTr,
      symbol: sign.symbol,
      element: sign.element,
      general,
      love,
      career,
      luckyNumber: signLuckyNum,
      luckyTime,
      energyColor: cosmicEnergyColor,
    };
  });

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const targetIsoDate = `${targetDate.getFullYear()}-${pad2(targetDate.getMonth() + 1)}-${pad2(targetDate.getDate())}`;

  return {
    targetIsoDate,
    currentDate: targetDate.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    }),
    currentTimeStr: targetDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    sunSign: sunSign.nameTr,
    moonSign: moonSign.nameTr,
    moonNakshatra: `${moonKp.nakshatraName} (Pada ${moonKp.pada})`,
    moonPhaseName,
    moonPhaseAngle,
    moonIlluminationPercent: illumination,
    dominantElement,
    cosmicLuckyNumber,
    cosmicEnergyColor,
    retrogradePlanets,
    muhurtas: {
      sunrise: panchanga.sunrise,
      sunset: panchanga.sunset,
      sunriseMin,
      sunsetMin,
      brahma: panchanga.brahmaMuhurta,
      abhijit: panchanga.abhijitMuhurta,
      rahuKalam: panchanga.rahuKalam,
      gulikaKalam: panchanga.gulikaKalam,
      yamagandam: panchanga.yamagandam,
    },
    dailyTransits,
    liveAspects,
    horoscopes,
  };
}

export function getDailyCosmicWeather(
  lat: number = 41.0082,
  lon: number = 28.9784,
  tz: number = 3,
  ayanamsaModel: 'lahiri' | 'raman' | 'kp' = 'lahiri'
): DailyCosmicOverview {
  return getCosmicWeatherForDate(new Date(), lat, lon, tz, ayanamsaModel);
}

/**
 * Computes exact live transits hitting the user's natal planets
 */
export function computePersonalTransits(natalPlanets: PlanetPosition[], liveTransits: PlanetPosition[]): PersonalTransitAspect[] {
  const results: PersonalTransitAspect[] = [];
  const defs: { angle: number; orb: number; nameTr: string; symbol: string; nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr' }[] = [
    { angle: 0, orb: 3.5, nameTr: 'Kavuşum', symbol: '☌', nature: 'Nötr' },
    { angle: 60, orb: 2.5, nameTr: 'Sekstil', symbol: '⚹', nature: 'Uyumlu' },
    { angle: 90, orb: 3.0, nameTr: 'Kare', symbol: '□', nature: 'Zorlayıcı' },
    { angle: 120, orb: 3.5, nameTr: 'Üçgen', symbol: '△', nature: 'Uyumlu' },
    { angle: 180, orb: 3.5, nameTr: 'Karşıt', symbol: '☍', nature: 'Zorlayıcı' },
  ];

  const keyNatal = natalPlanets.filter((p) => ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(p.id));

  for (const tr of liveTransits) {
    for (const nat of keyNatal) {
      let diff = Math.abs(tr.tropicalLongitude - nat.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;

      for (const d of defs) {
        const orb = Math.abs(diff - d.angle);
        if (orb <= d.orb) {
          let interpretation = '';
          if (d.nature === 'Uyumlu') {
            interpretation = `Transit ${tr.nameTr}, doğum haritanızdaki ${nat.nameTr} (${nat.house}. Ev) ile destekleyici akış kuruyor; fırsatları değerlendirmek kolaylaşır.`;
          } else if (d.nature === 'Zorlayıcı') {
            interpretation = `Transit ${tr.nameTr}, natal ${nat.nameTr} (${nat.house}. Ev) ile dinamik gerilim oluşturuyor; bilinçli adım ve sabır gerektirir.`;
          } else {
            interpretation = `Transit ${tr.nameTr}, natal ${nat.nameTr} (${nat.house}. Ev) üzerinde doğrudan yoğunlaşma ve yeni döngü başlatıyor.`;
          }

          results.push({
            transitPlanetTr: tr.nameTr,
            transitGlyph: tr.glyph,
            natalPlanetTr: nat.nameTr,
            natalGlyph: nat.glyph,
            aspectNameTr: d.nameTr,
            aspectSymbol: d.symbol,
            nature: d.nature,
            orb,
            interpretation,
          });
          break;
        }
      }
    }
  }

  return results.sort((a, b) => a.orb - b.orb).slice(0, 12);
}
