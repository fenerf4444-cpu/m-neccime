import type { LocationCoordinates, PlanetId, PlanetPosition, WesternChartResult, ZodiacSignInfo } from '../../types';
import { buildChartAt, getDignity, getPlanetLongitude } from '../astronomyEngine';
import { redirectFor } from '../decisionEngine';
import type { SkyPlanet } from '../personalSignalEngine';
import { rulerIdOf } from './lifeAreas';
import { DAY_MS, findCrossing, jdOf, separation, signedArc } from './skyContacts';

/**
 * Horary: the chart of the moment a question is asked. The rules are the ones William Lilly's
 * tradition uses (seven planets, sign rulers, Regiomontanus houses, applying aspects that
 * complete before a planet leaves its sign). The outcome is a leaning, never a verdict.
 */

type Classical = 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
const CLASSICAL: Classical[] = ['moon', 'mercury', 'venus', 'sun', 'mars', 'jupiter', 'saturn'];
/** Half of each planet's orb; two planets are in aspect within the sum of theirs. */
const MOIETY: Record<Classical, number> = { sun: 7.5, moon: 6, mercury: 3.5, venus: 3.5, mars: 3.75, jupiter: 4.5, saturn: 4.5 };
const ASPECTS = [
  { angle: 0, nameTr: 'kavuşum', tone: 1 },
  { angle: 60, nameTr: 'sekstil', tone: 1 },
  { angle: 90, nameTr: 'kare', tone: -0.4 },
  { angle: 120, nameTr: 'üçgen', tone: 1.2 },
  { angle: 180, nameTr: 'karşıt', tone: -0.8 },
];

export type HoraryTopicId = 'love' | 'work' | 'money' | 'home' | 'study' | 'travel' | 'lost' | 'child' | 'friend' | 'deal';

export const HORARY_TOPICS: { id: HoraryTopicId; label: string; house: number; example: string }[] = [
  { id: 'love', label: 'İlişki', house: 7, example: 'Onunla yeniden görüşecek miyiz?' },
  { id: 'work', label: 'İş', house: 10, example: 'Bu iş başvurum olumlu sonuçlanır mı?' },
  { id: 'money', label: 'Para', house: 2, example: 'Alacağım para bu ay gelir mi?' },
  { id: 'home', label: 'Ev, taşınma', house: 4, example: 'Baktığım evi tutabilecek miyim?' },
  { id: 'study', label: 'Eğitim', house: 9, example: 'Bu bölüme kabul edilir miyim?' },
  { id: 'travel', label: 'Uzak yolculuk', house: 9, example: 'Bu yolculuk planladığım gibi olur mu?' },
  { id: 'deal', label: 'Ortaklık', house: 7, example: 'Bu ortaklık yürür mü?' },
  { id: 'lost', label: 'Kayıp eşya', house: 2, example: 'Kaybettiğim anahtarı bulur muyum?' },
  { id: 'child', label: 'Çocuk', house: 5, example: 'Çocuğum yeni okuluna alışır mı?' },
  { id: 'friend', label: 'Arkadaş', house: 11, example: 'Arkadaşımla aramız düzelir mi?' },
];

const NOT_FOR_HORARY: [RegExp, string][] = [
  [/(^|\s)öl(üm|ece|ür|dü)|ne kadar yaşa|vefat/, 'Ölüm ve ömür hakkındaki soruları harita cevaplamaz. Bu soru içini sıkıyorsa güvendiğin biriyle ya da bir uzmanla konuşman iyi gelir.'],
  [/aldat|ihanet|gizli gizli|suçlu|çaldı mı|kim çaldı|yalan söylüyor mu/, 'Başka birinin gizlediği bir şeyi ya da suçunu harita kanıtlayamaz. Soruyu kendin için sor: “Bu konuyu onunla konuşmam işe yarar mı?”'],
];

/** Says what is wrong with a question, or null when a chart can be cast for it. */
export function checkQuestion(question: string): string | null {
  const text = question.trim();
  if (text.split(/\s+/).length < 3) return 'Sorunu bir cümleyle yaz. Örnek: “Bu iş başvurum olumlu sonuçlanır mı?”';
  if ((text.match(/\?/g) ?? []).length > 1) return 'Aynı anda tek soru sorulur. En çok merak ettiğini bırak, diğerini sonra sor.';
  const lower = text.toLocaleLowerCase('tr-TR');
  return redirectFor(text) ?? NOT_FOR_HORARY.find(([words]) => words.test(lower))?.[1] ?? null;
}

export interface Testimony {
  text: string;
  /** Positive when the tradition counts it for the matter, negative when against. */
  lean: number;
  basis: string;
}

export type HoraryLean = 'for' | 'mixed' | 'against';

export interface HoraryReport {
  question: string;
  topicLabel: string;
  askedAtUtc: string;
  askedAtLocal: string;
  place: string;
  chart: WesternChartResult;
  asker: { planetTr: string; signTr: string; house: number };
  matter: { planetTr: string; signTr: string; house: number; ofHouse: number };
  lean: HoraryLean;
  headline: string;
  plain: string;
  testimonies: Testimony[];
  moon: { signTr: string; last?: string; next?: string; voidOfCourse: boolean };
  cautions: string[];
  timing?: string;
  rules: string[];
}

const HEADLINE: Record<HoraryLean, { headline: string; plain: string }> = {
  for: { headline: 'Göstergeler destekliyor', plain: 'Harita bu işin yoluna girmesini destekleyen işaretler taşıyor. Yine de sonucu senin adımın ve karşı tarafın kararı belirler.' },
  mixed: { headline: 'Göstergeler karışık', plain: 'Harita net bir yön göstermiyor. Eksik bir bilgi var ya da konu henüz olgunlaşmamış olabilir.' },
  against: { headline: 'Göstergeler şimdilik desteklemiyor', plain: 'Harita bu işin şu hâliyle zorlandığını söylüyor. Bu kesin bir hayır değildir, yolu ya da zamanı değiştirmeyi düşün.' },
};

const classicalOf = (chart: WesternChartResult, id: Classical): PlanetPosition => chart.planets.find((p) => p.id === id)!;
const lon = (id: Classical, ms: number) => getPlanetLongitude(id as SkyPlanet, jdOf(ms));
const orbOf = (a: Classical, b: Classical) => MOIETY[a] + MOIETY[b];
const degrees = (n: number) => `${n.toFixed(1).replace('.', ',')}°`;

/** When the planet leaves the sign it is in, looking at most a year ahead. */
function signExit(id: Classical, ms: number): number {
  const sign = Math.floor(lon(id, ms) / 30);
  const step = id === 'moon' ? DAY_MS / 6 : DAY_MS;
  for (let at = ms + step; at < ms + 366 * DAY_MS; at += step) {
    if (Math.floor(lon(id, at) / 30) !== sign) return at;
  }
  return ms + 366 * DAY_MS;
}

interface NextAspect {
  at: number;
  aspect: (typeof ASPECTS)[number];
}

/** The next exact aspect of two planets that completes before either of them changes sign. */
function nextPerfection(a: Classical, b: Classical, ms: number, until: number): NextAspect | null {
  const step = a === 'moon' || b === 'moon' ? DAY_MS / 12 : DAY_MS / 2;
  const gapAt = (at: number) => signedArc(lon(a, at) - lon(b, at));
  let best: NextAspect | null = null;
  for (const aspect of ASPECTS) {
    for (const side of aspect.angle === 0 || aspect.angle === 180 ? [1] : [1, -1]) {
      const offsetAt = (at: number) => signedArc(gapAt(at) - side * aspect.angle);
      let previous = offsetAt(ms);
      for (let at = ms + step; at <= until && (!best || at - step < best.at); at += step) {
        const offset = offsetAt(at);
        if (previous < 0 !== offset < 0 && Math.abs(previous - offset) < 30) {
          const exact = findCrossing(offsetAt, at - step, at);
          if (exact <= until && (!best || exact < best.at)) best = { at: exact, aspect };
          break;
        }
        previous = offset;
      }
    }
  }
  return best;
}

/** The aspect the Moon has just left, back to where it entered its sign. */
function lastMoonAspect(ms: number): { text: string; planet: Classical } | null {
  const sign = Math.floor(lon('moon', ms) / 30);
  let best: { at: number; planet: Classical; nameTr: string } | null = null;
  const step = DAY_MS / 12;
  for (const planet of CLASSICAL.filter((p) => p !== 'moon')) {
    for (const aspect of ASPECTS) {
      for (const side of aspect.angle === 0 || aspect.angle === 180 ? [1] : [1, -1]) {
        const offsetAt = (at: number) => signedArc(lon('moon', at) - lon(planet, at) - side * aspect.angle);
        let later = offsetAt(ms);
        for (let at = ms - step; at > ms - 2.6 * DAY_MS && Math.floor(lon('moon', at) / 30) === sign; at -= step) {
          const offset = offsetAt(at);
          if (later < 0 !== offset < 0 && Math.abs(later - offset) < 30) {
            if (!best || at > best.at) best = { at, planet, nameTr: aspect.nameTr };
            break;
          }
          later = offset;
        }
      }
    }
  }
  return best && { text: `${NAMES[best.planet]} ile ${best.nameTr}`, planet: best.planet };
}

const NAMES: Record<Classical, string> = { sun: 'Güneş', moon: 'Ay', mercury: 'Merkür', venus: 'Venüs', mars: 'Mars', jupiter: 'Jüpiter', saturn: 'Satürn' };

const receives = (host: Classical, guest: PlanetPosition): boolean =>
  ['Yönetici', 'Yücelim'].includes(getDignity(host as PlanetId, guest.tropicalSign.id));

function strengthOf(p: PlanetPosition, sun: PlanetPosition, who: string): Testimony[] {
  const out: Testimony[] = [];
  if (p.dignity === 'Yönetici' || p.dignity === 'Yücelim') {
    out.push({ text: `${who} güçlü bir yerde.`, lean: 0.8, basis: `${p.nameTr} ${p.tropicalSign.nameTr} burcunda (${p.dignity.toLocaleLowerCase('tr-TR')})` });
  } else if (p.dignity === 'Düşüş' || p.dignity === 'Zararlı') {
    out.push({ text: `${who} zorlandığı bir yerde.`, lean: -0.6, basis: `${p.nameTr} ${p.tropicalSign.nameTr} burcunda (${p.dignity.toLocaleLowerCase('tr-TR')})` });
  }
  if (p.isRetrograde && p.id !== 'sun' && p.id !== 'moon') {
    out.push({ text: `${who} geri dönüyor ya da fikrini değiştiriyor olabilir.`, lean: -0.3, basis: `${p.nameTr} geri harekette` });
  }
  const fromSun = separation(p.tropicalLongitude, sun.tropicalLongitude);
  if (p.id !== 'sun' && p.id !== 'moon' && fromSun <= 8.5 && p.tropicalSign.id === sun.tropicalSign.id) {
    out.push(
      fromSun <= 17 / 60
        ? { text: `${who} tam merkezde, olağanüstü görünür.`, lean: 1, basis: `${p.nameTr} Güneş’in kalbinde (${degrees(fromSun)})` }
        : { text: `${who} şu an gücünü gösteremiyor.`, lean: -0.8, basis: `${p.nameTr} yanık, Güneş’e ${degrees(fromSun)} uzakta` }
    );
  }
  return out;
}

export function castHorary(params: {
  question: string;
  topic: HoraryTopicId;
  askedAt: Date;
  location: LocationCoordinates;
}): HoraryReport {
  const { question, askedAt, location } = params;
  const topic = HORARY_TOPICS.find((t) => t.id === params.topic)!;
  const ms = askedAt.getTime();
  const chart = buildChartAt({
    jd: jdOf(ms),
    latitude: location.latitude,
    longitude: location.longitude,
    houseSystem: 'regiomontanus',
    ayanamsa: 'lahiri',
  });
  const ruler = (sign: ZodiacSignInfo) => rulerIdOf(sign.ruler) as Classical;
  const askerId = ruler(chart.ascendant.sign);
  const matterId = ruler(chart.houses[topic.house - 1].sign);
  const asker = classicalOf(chart, askerId);
  const matter = classicalOf(chart, matterId);
  const sun = classicalOf(chart, 'sun');
  const moon = classicalOf(chart, 'moon');
  const testimonies: Testimony[] = [];
  let timing: string | undefined;

  const when = (at: number) => {
    const days = (at - ms) / DAY_MS;
    if (days < 1.5) return 'bir gün içinde';
    if (days < 10) return `yaklaşık ${Math.round(days)} gün içinde`;
    if (days < 60) return `yaklaşık ${Math.round(days / 7)} hafta içinde`;
    return `yaklaşık ${Math.round(days / 30)} ay içinde`;
  };
  const meeting = (a: Classical, b: Classical): NextAspect | null => {
    const gap = separation(lon(a, ms), lon(b, ms));
    const inOrb = ASPECTS.some((x) => Math.abs(gap - x.angle) <= orbOf(a, b));
    if (!inOrb) return null;
    const next = nextPerfection(a, b, ms, Math.min(signExit(a, ms), signExit(b, ms)));
    // It must be the aspect they are already moving into, not a later one.
    return next && Math.abs(gap - next.aspect.angle) <= orbOf(a, b) ? next : null;
  };

  const same = askerId === matterId;
  const direct = same ? null : meeting(askerId, matterId);
  if (same) {
    testimonies.push({ text: 'Sen ve sorduğun konu aynı gezegenle anlatılıyor; sonuç büyük ölçüde sana bağlı.', lean: 0.5, basis: `1. ev ile ${topic.house}. evin yöneticisi aynı: ${NAMES[askerId]}` });
  } else if (direct) {
    testimonies.push({
      text: direct.aspect.tone > 0 ? 'Seni ve konuyu anlatan gezegenler birbirine yaklaşıyor.' : 'Gezegenler buluşuyor ama zorlanarak; sonuç emek ya da pazarlık isteyebilir.',
      lean: direct.aspect.tone * 2,
      basis: `${NAMES[askerId]} ve ${NAMES[matterId]} ${direct.aspect.nameTr} açısına yaklaşıyor`,
    });
    timing = `İki gezegenin açısı ${when(direct.at)} tamamlanıyor. Bu sembolik bir süredir, randevu tarihi değildir.`;
  }

  // The Moon speaks for the asker as well, unless she already stands for the matter.
  const moonExit = signExit('moon', ms);
  const moonMeetings = CLASSICAL.filter((p) => p !== 'moon')
    .map((planet) => ({ planet: planet as Classical, next: nextPerfection('moon', planet, ms, moonExit) }))
    .filter((x): x is { planet: Classical; next: NextAspect } => x.next !== null)
    .sort((a, b) => a.next.at - b.next.at);
  const nextMoon = moonMeetings[0];
  const speaks = (planet: Classical) => planet === askerId || planet === matterId;
  const lastMoon = lastMoonAspect(ms);
  const voidOfCourse = moonMeetings.length === 0;
  if (!direct && !same && matterId !== 'moon' && askerId !== 'moon') {
    const toMatter = moonMeetings.find((x) => x.planet === matterId);
    if (toMatter) {
      testimonies.push({
        text: toMatter.next.aspect.tone > 0 ? 'Ay konunun gezegenine gidiyor; bağ dolaylı da olsa kuruluyor.' : 'Ay konunun gezegenine sert bir açıyla gidiyor; sonuç zorlanarak gelebilir.',
        lean: toMatter.next.aspect.tone * 1.3,
        basis: `Ay, ${NAMES[matterId]} ile ${toMatter.next.aspect.nameTr} açısına ilerliyor`,
      });
      timing ??= `Ay bu açıyı ${when(toMatter.next.at)} tamamlıyor. Bu sembolik bir süredir.`;
    }
    // A quick planet that leaves one and reaches the other carries the matter between them.
    if (lastMoon && nextMoon && speaks(lastMoon.planet) && nextMoon.planet !== lastMoon.planet && speaks(nextMoon.planet)) {
      testimonies.push({ text: 'Araya giren biri ya da bir haber iki tarafı buluşturabilir.', lean: 1, basis: `Işık aktarımı: Ay ${NAMES[lastMoon.planet]} gezegeninden ${NAMES[nextMoon.planet]} gezegenine geçiyor` });
    }
    const heavier = CLASSICAL.filter(
      (p) => CLASSICAL.indexOf(p) > Math.max(CLASSICAL.indexOf(askerId), CLASSICAL.indexOf(matterId))
    );
    const collector = heavier.find((p) => {
      const first = meeting(askerId, p);
      const second = meeting(matterId, p);
      return first && second && first.aspect.tone > 0 && second.aspect.tone > 0;
    });
    if (collector) {
      testimonies.push({ text: 'Daha güçlü bir kişi ya da kurum iki tarafı bir araya getirebilir.', lean: 0.8, basis: `Işık toplanması: ${NAMES[askerId]} ve ${NAMES[matterId]}, ${NAMES[collector]} gezegenine yaklaşıyor` });
    }
  }
  if (!same && !direct && testimonies.length === 0) {
    testimonies.push({ text: 'Seni ve konuyu birleştiren bir açı bulunmuyor.', lean: -0.7, basis: `${NAMES[askerId]} ile ${NAMES[matterId]} arasında yaklaşan açı yok` });
  }

  if (!same) {
    const askerWelcomes = receives(askerId, matter);
    const matterWelcomes = receives(matterId, asker);
    if (askerWelcomes && matterWelcomes) {
      testimonies.push({ text: 'İki taraf da birbirine kapı açıyor.', lean: 1.2, basis: `Karşılıklı ağırlama: ${NAMES[askerId]} ve ${NAMES[matterId]} birbirini ağırlıyor` });
    } else if (matterWelcomes) {
      testimonies.push({ text: 'Konunun senin üzerinde gücü var; istekli olan taraf sensin.', lean: 0.2, basis: `${NAMES[askerId]}, ${NAMES[matterId]} gezegeninin ağırlandığı burçta` });
    } else if (askerWelcomes) {
      testimonies.push({ text: 'Karşı taraf ya da konu sana dönük duruyor.', lean: 0.6, basis: `${NAMES[matterId]}, ${NAMES[askerId]} gezegeninin ağırlandığı burçta` });
    }
  }
  testimonies.push(...strengthOf(asker, sun, 'Seni anlatan gezegen'));
  if (!same) testimonies.push(...strengthOf(matter, sun, 'Konuyu anlatan gezegen'));
  if (voidOfCourse) {
    testimonies.push({ text: 'Ay burcunu bitirmeden başka bir açı yapmıyor; konu olduğu gibi kalma eğiliminde.', lean: -0.6, basis: 'Ay boşlukta' });
  }

  const ascDegree = chart.ascendant.tropicalLongitude % 30;
  const moonLongitude = moon.tropicalLongitude;
  const cautions = [
    ascDegree < 3 && 'Yükselen burcun ilk 3 derecesinde: soru için erken olabilir, konu henüz netleşmemiş.',
    ascDegree > 27 && 'Yükselen burcun son 3 derecesinde: konu büyük ölçüde belli olmuş ya da çok beklenmiş olabilir.',
    voidOfCourse && 'Ay boşlukta: işler beklenenden yavaş ilerleyebilir.',
    moonLongitude >= 195 && moonLongitude <= 225 && 'Ay “yanık yol” denen bölgede: soruyu sorarken duygun yoğun olabilir.',
    classicalOf(chart, 'saturn').house === 7 && 'Satürn 7. evde: gelenek, yorumlayanın yanılabileceğini hatırlatır.',
  ].filter((x): x is string => Boolean(x));

  const score = testimonies.reduce((n, t) => n + t.lean, 0);
  const lean: HoraryLean = score >= 1.2 ? 'for' : score <= -1.2 ? 'against' : 'mixed';
  const timeZone = location.timeZoneId;
  return {
    question: question.trim(),
    topicLabel: topic.label,
    askedAtUtc: askedAt.toISOString(),
    askedAtLocal: askedAt.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short', timeZone }),
    place: location.city,
    chart,
    asker: { planetTr: NAMES[askerId], signTr: asker.tropicalSign.nameTr, house: asker.house },
    matter: { planetTr: NAMES[matterId], signTr: matter.tropicalSign.nameTr, house: matter.house, ofHouse: topic.house },
    lean,
    ...HEADLINE[lean],
    testimonies: testimonies.sort((a, b) => Math.abs(b.lean) - Math.abs(a.lean)),
    moon: {
      signTr: moon.tropicalSign.nameTr,
      last: lastMoon?.text,
      next: nextMoon && `${NAMES[nextMoon.planet]} ile ${nextMoon.next.aspect.nameTr}`,
      voidOfCourse,
    },
    cautions,
    timing,
    rules: [
      'Harita, “Haritayı aç” düğmesine bastığın an ve yazdığın yer için hesaplandı.',
      'Ev sistemi Regiomontanus. Yalnız yedi klasik gezegen ve geleneksel burç yöneticileri kullanıldı.',
      `Soran kişi 1. evle, konu ${topic.house}. evle okundu. Türetilmiş ev kullanılmadı.`,
      'Bir açı, gezegenlerden biri burç değiştirmeden tamamlanıyorsa sayıldı.',
      'Aynı soruyu arka arkaya sormak cevabı netleştirmez.',
    ],
  };
}

export function describeHoraryForAi(r: HoraryReport): string {
  return [
    `SORU HARİTASI (hesaplanmış, ${r.askedAtLocal}, ${r.place}): "${r.question}"`,
    `- Genel yön: ${r.headline}`,
    `- Soran: ${r.asker.planetTr} ${r.asker.signTr}, ${r.asker.house}. ev; konu: ${r.matter.planetTr} ${r.matter.signTr}, ${r.matter.house}. ev`,
    ...r.testimonies.map((t) => `- ${t.basis}: ${t.text}`),
    ...r.cautions.map((c) => `- Uyarı: ${c}`),
    r.timing ? `- Süre: ${r.timing}` : '- Süre hesaplanmadı, tarih verme.',
    'Kesin evet ya da hayır deme. Göstergelerin yönünü, belirsizliği ve kişinin atabileceği adımı söyle.',
  ].join('\n');
}
