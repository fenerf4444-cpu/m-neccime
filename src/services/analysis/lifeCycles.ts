import type { BirthInput, WesternChartResult, ZodiacSignId } from '../../types';
import { ZODIAC_SIGNS, getHouseForLongitude, getMeanNodeLongitude, getPlanetLongitude, normalizeDegrees } from '../astronomyEngine';
import { HOUSE_AREA, SKY_NAMES } from '../personalSignalEngine';
import { SEASONS, guideOf, type CycleGuide } from './cycleGuides';
import { DAY_MS, YEAR_DAYS, findCrossing, jdOf, longitudeOf, msOf, progressedJd, signedArc } from './skyContacts';

/** The long planets: what a generation shares, and the ages at which they touch the birth chart. */

type Slow = 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'rahu';

export interface LifeCycle {
  id: string;
  title: string;
  planetTr: string;
  planet: Slow;
  basis: string;
  plain: string;
  advice: string;
  /** How it shows itself, what helps and what to avoid. */
  guide: CycleGuide;
  /** Where it lands in this person's chart, and when it last came round. */
  personal: string;
  /** Every pass; a planet that turns back can make three. */
  dates: Date[];
  age: number;
  state: 'past' | 'now' | 'next';
}

export interface GenerationMark {
  planetTr: string;
  signTr: string;
  text: string;
  personal: string;
  basis: string;
}

export interface LifeCyclesReport {
  cycles: LifeCycle[];
  current?: LifeCycle;
  next?: LifeCycle;
  /** The slow inner season: the progressed Moon moving away from the progressed Sun. */
  season: LifeSeason;
  generation: GenerationMark[];
  notes: string[];
}

interface CycleRule {
  planet: Slow;
  angle: number;
  /** Ages between which this contact can happen. */
  ages: [number, number];
  id: string;
  title: string;
  plain: string;
  advice: string;
}

const saturn = (id: string, angle: number, ages: [number, number], title: string, plain: string, advice: string): CycleRule => ({ planet: 'saturn', id, angle, ages, title, plain, advice });

const RULES: CycleRule[] = [
  saturn('s1', 90, [5, 10], 'İlk sorumluluk dönemi', 'Okul başladı. Kurallar da.', 'O yaşta senden ne beklendiğini hatırla.'),
  saturn('s2', 180, [12, 18], 'Kendi sınırını arama', '“Hayır” demeyi öğrendin. Kendi sınırını aradın.', 'O gün neye karşı çıktın? Bugün hâlâ önemli mi?'),
  saturn('s3', -90, [19, 25], 'Yetişkinliğe geçiş', 'Kendi ayaklarının üstünde durma zamanı.', 'Hepsini birden kurma. Bir temel seç.'),
  saturn('s4', 0, [27, 32], 'İlk Satürn dönüşü', 'Büyüdün. Şimdi hayat soruyor: Bu karar gerçekten senin mi?', 'Tek büyük karar seç. Adım adım ilerle.'),
  { planet: 'pluto', id: 'p1', angle: 90, ages: [34, 65], title: 'Güç ve bırakma dönemi', plain: 'Bırakamadığını bırakma zamanı. Yerine daha güçlüsü gelir.', advice: 'Elinde olmayanı bırak. Elindekine odaklan.' },
  { planet: 'uranus', id: 'u1', angle: 90, ages: [16, 25], title: 'İlk özgürlük arayışı', plain: 'Kendi yolunu denemek istedin.', advice: 'Denediklerinden hangisi hâlâ seninle?' },
  { planet: 'uranus', id: 'u2', angle: 180, ages: [37, 45], title: 'Yön değiştirme dönemi', plain: '“Ben gerçekten bunu mu istiyorum?” Bu soru kapını çalıyor.', advice: 'Önce küçük dene. Sonra değiştir.' },
  { planet: 'neptune', id: 'n1', angle: 90, ages: [37, 45], title: 'Anlam arayışı', plain: 'Eski hedef heyecan vermiyor. Yenisi henüz yolda.', advice: 'Büyük imzayı beklet. Dinlen, üret.' },
  saturn('s5', 180, [42, 48], 'Orta yaş gözden geçirmesi', 'Kurduğun düzene bakıyorsun: Bu bana hâlâ uyuyor mu?', 'Bir yükü devret.'),
  saturn('s6', 0, [56, 62], 'İkinci Satürn dönüşü', 'Çok şey biriktirdin. Şimdi sadeleş ve aktar.', 'Neyi sürdüreceğini yaz. Gerisini bırak.'),
  { planet: 'uranus', id: 'u3', angle: -90, ages: [58, 67], title: 'Yeni bir serbestlik', plain: 'Rolün değişiyor. Kendine yer aç.', advice: 'Hep merak ettiğin bir şeye haftada bir saat ayır.' },
  { planet: 'neptune', id: 'n2', angle: 180, ages: [78, 87], title: 'Geriye bakış ve bağışlama', plain: 'Geriye yumuşak gözle bakma zamanı.', advice: 'Anılarını sevdiğin birine anlat ya da yazdır.' },
  { planet: 'uranus', id: 'u4', angle: 0, ages: [82, 86], title: 'Uranüs dönüşü', plain: 'Bir ömür, tam bir tur. Kendin olmanın tadını çıkar.', advice: 'Seni sen yapan üç şeyi birine anlat.' },
  saturn('s7', 0, [86, 91], 'Üçüncü Satürn dönüşü', 'Uzun yolun bilgeliği sende.', 'Bir öğüdünü yazılı bırak.'),
  // The Moon's nodes come round in 18.6 years and stand reversed halfway.
  ...[1, 2, 3, 4].map<CycleRule>((n) => ({
    planet: 'rahu', id: `n${n}r`, angle: 0, ages: [n * 18.61 - 1.5, n * 18.61 + 1.5],
    title: 'Yön tazeleme dönemi', plain: 'Yönün tazeleniyor: Nereye gitmek istiyorsun?', advice: 'Seni büyüten tek bir hedef seç.',
  })),
  ...[1, 2, 3, 4].map<CycleRule>((n) => ({
    planet: 'rahu', id: `n${n}h`, angle: 180, ages: [(n - 0.5) * 18.61 - 1.5, (n - 0.5) * 18.61 + 1.5],
    title: 'Alışkanlıkla yüzleşme', plain: 'Eski bir alışkanlık yeni isteğinle karşı karşıya.', advice: 'Kolay olanı değil, sana iyi geleni seç.',
  })),
  ...[1, 2, 3, 4, 5, 6, 7].map<CycleRule>((n) => ({
    planet: 'jupiter', id: `j${n}`, angle: 0, ages: [n * 11.86 - 1.2, n * 11.86 + 1.2],
    title: 'Jüpiter dönüşü', plain: 'On iki yılda bir gelen büyük fırsat.',
    advice: 'Tek hedef seç. Ona yüklen.',
  })),
];

/** All moments the planet stands at the given angle to its own birth place, within the ages. */
function passes(planet: Slow, natal: number, angle: number, birthMs: number, [from, to]: [number, number]): number[] {
  const year = YEAR_DAYS * DAY_MS;
  const step = 12 * DAY_MS;
  const at = (ms: number) => (planet === 'rahu' ? getMeanNodeLongitude(jdOf(ms)) : getPlanetLongitude(planet, jdOf(ms)));
  const offsetAt = (ms: number) => signedArc(at(ms) - natal - angle);
  const hits: number[] = [];
  let previous = offsetAt(birthMs + from * year);
  for (let at = birthMs + from * year + step; at <= birthMs + to * year; at += step) {
    const offset = offsetAt(at);
    if (previous < 0 !== offset < 0 && Math.abs(previous - offset) < 30) hits.push(findCrossing(offsetAt, at - step, at));
    previous = offset;
  }
  return hits;
}

const aspectName = (angle: number) => (angle === 0 ? 'kavuşum' : Math.abs(angle) === 90 ? 'kare' : 'karşıt');

const cache = new Map<string, Omit<LifeCycle, 'state' | 'personal'>[]>();

const GENERATION: Record<'uranus' | 'neptune' | 'pluto', { about: string; bySign: Record<ZodiacSignId, string> }> = {
  uranus: {
    about: 'Kuşağının yeniliği aradığı alan',
    bySign: {
      aries: 'cesaret ve tek başına başlama', taurus: 'para, toprak ve üretim biçimi', gemini: 'haberleşme ve öğrenme', cancer: 'aile ve ev düzeni',
      leo: 'yaratıcılık ve kendini gösterme', virgo: 'iş ve günlük düzen', libra: 'ilişki ve eşitlik', scorpio: 'gizli kalan konuları açma',
      sagittarius: 'inanç, eğitim ve yolculuk', capricorn: 'kurumlar ve çalışma düzeni', aquarius: 'teknoloji ve topluluklar', pisces: 'sanat, hayal ve şefkat',
    },
  },
  neptune: {
    about: 'Kuşağının ortak hayali',
    bySign: {
      aries: 'yeni bir öncülük', taurus: 'güvenli ve sade bir hayat', gemini: 'her şeyi bilmek ve bağlanmak', cancer: 'yuva ve aidiyet',
      leo: 'parlamak ve sevilmek', virgo: 'işe yaramak ve iyileştirmek', libra: 'barış ve adil ilişki', scorpio: 'görünmeyeni anlamak',
      sagittarius: 'özgürlük ve büyük inançlar', capricorn: 'başarı ve sağlam kurumlar', aquarius: 'birbirine bağlı bir insanlık', pisces: 'sınırsız şefkat ve hayal',
    },
  },
  pluto: {
    about: 'Kuşağının kökten değiştirdiği konu',
    bySign: {
      aries: 'öncülük ve cesaret', taurus: 'mülkiyet ve kaynaklar', gemini: 'bilgi ve iletişim', cancer: 'aile ve vatan duygusu',
      leo: 'bireyin değeri', virgo: 'emek, sağlık ve hizmet', libra: 'evlilik ve ortaklık anlayışı', scorpio: 'tabular ve güven',
      sagittarius: 'inançlar ve sınırların açılması', capricorn: 'devlet, şirket ve otorite', aquarius: 'teknoloji ve topluluk gücü', pisces: 'maneviyat ve sınırlar',
    },
  },
};

const PERSONAL = ['sun', 'moon', 'mercury', 'venus', 'mars'];
const PERSONAL_AREA: Record<string, string> = { sun: 'kimliğine', moon: 'duygularına', mercury: 'düşünme biçimine', venus: 'sevme biçimine', mars: 'mücadele gücüne' };

function generationOf(chart: WesternChartResult, timeUnknown: boolean): GenerationMark[] {
  return (['uranus', 'neptune', 'pluto'] as const).map((id) => {
    const planet = chart.planets.find((p) => p.id === id)!;
    const link = chart.aspects
      .filter((a) => [a.planet1.id, a.planet2.id].includes(id))
      .map((a) => ({ other: a.planet1.id === id ? a.planet2 : a.planet1, a }))
      .filter(({ other }) => PERSONAL.includes(other.id) && !(timeUnknown && other.id === 'moon'))
      .sort((x, y) => x.a.orb - y.a.orb)[0];
    const area = timeUnknown ? '' : `Senin haritanda bu, ${HOUSE_AREA[planet.house]} alanında yaşanır.`;
    const touch = link ? `Bu kuşak teması doğrudan ${PERSONAL_AREA[link.other.id]} dokunuyor.` : 'Bu tema sende kişisel bir gezegene sıkı bağlanmıyor, daha çok çevrenle birlikte yaşanır.';
    return {
      planetTr: planet.nameTr,
      signTr: planet.tropicalSign.nameTr,
      text: `${GENERATION[id].about}: ${GENERATION[id].bySign[planet.tropicalSign.id]}.`,
      personal: `${area} ${touch}`.trim(),
      basis: [
        `${planet.nameTr} ${planet.tropicalSign.nameTr} burcunda`,
        !timeUnknown && `${planet.house}. evde`,
        link && `${link.other.nameTr} ile ${link.a.typeTr.replace(/\s*\(.*/, '').toLocaleLowerCase('tr-TR')} (${link.a.orb.toFixed(1).replace('.', ',')}°)`,
      ].filter(Boolean).join(', '),
    };
  });
}

export interface LifeSeason {
  index: number;
  name: string;
  from: Date;
  to: Date;
  plain: string;
  advice: string;
  personal: string;
  nextName: string;
  /** Start of the current round of about 29.5 years. Undefined in the first years of life. */
  opened?: Date;
  basis: string;
}

const seasonCache = new Map<string, number[]>();

/**
 * The progressed lunation cycle: one day after birth stands for one year of life, and the
 * eight shapes of the Moon each last about three and a half years.
 */
function seasonOf(chart: WesternChartResult, timeUnknown: boolean, now: Date): LifeSeason {
  const birthJd = chart.telemetry.julianDay;
  const birthMs = msOf(birthJd);
  const gapAt = (ms: number) => {
    const jd = progressedJd(birthJd, ms);
    return normalizeDegrees(getPlanetLongitude('moon', jd) - getPlanetLongitude('sun', jd));
  };
  const key = String(birthJd);
  const year = YEAR_DAYS * DAY_MS;
  let turns = seasonCache.get(key);
  if (!turns) {
    turns = [];
    let previous = gapAt(birthMs);
    for (let at = birthMs + year / 2; at <= birthMs + 125 * year; at += year / 2) {
      const gap = gapAt(at);
      const edge = Math.floor(gap / 45) * 45;
      if (Math.floor(previous / 45) * 45 !== edge) turns.push(findCrossing((ms) => signedArc(gapAt(ms) - edge), at - year / 2, at));
      previous = gap;
    }
    if (seasonCache.size > 20) seasonCache.clear();
    seasonCache.set(key, turns);
  }
  const index = Math.floor(gapAt(now.getTime()) / 45) % 8;
  const from = turns.filter((t) => t <= now.getTime()).at(-1) ?? birthMs;
  const to = turns.find((t) => t > now.getTime())!;
  const opened = turns.filter((t) => t <= now.getTime() && Math.floor(normalizeDegrees(gapAt(t + DAY_MS)) / 45) === 0).at(-1);
  const moon = getPlanetLongitude('moon', progressedJd(birthJd, now.getTime()));
  const house = timeUnknown ? undefined : getHouseForLongitude(moon, chart.houses);
  const season = SEASONS[index];
  return {
    index,
    name: season.name,
    from: new Date(from),
    to: new Date(to),
    plain: season.plain,
    advice: season.advice,
    personal: house ? `Şu an en çok ${HOUSE_AREA[house]} konusunda büyüyorsun.` : '',
    nextName: SEASONS[(index + 1) % 8].name,
    opened: opened ? new Date(opened) : undefined,
    basis: `İlerletilmiş Ay, ilerletilmiş Güneş’ten ${Math.round(gapAt(now.getTime()))}° uzakta (${season.moon})${house ? `, ${house}. evde` : ''}`,
  };
}

export function buildLifeCycles(input: BirthInput, chart: WesternChartResult, now = new Date()): LifeCyclesReport {
  const birthMs = msOf(chart.telemetry.julianDay);
  const timeUnknown = Boolean(input.timeUnknown);
  const key = String(chart.telemetry.julianDay);
  let found = cache.get(key);
  if (!found) {
    found = RULES.flatMap((rule) => {
      const natal = longitudeOf(chart, rule.planet);
      const hits = passes(rule.planet, natal, rule.angle, birthMs, rule.ages);
      if (hits.length === 0) return [];
      const planetTr = rule.planet === 'rahu' ? 'Ay düğümü' : SKY_NAMES[rule.planet];
      return [{
        id: rule.id,
        title: rule.title,
        planetTr,
        planet: rule.planet,
        guide: guideOf(rule.id),
        basis: `Gökyüzündeki ${planetTr}, doğumdaki ${planetTr} ile ${aspectName(rule.angle)}. Doğumdaki yeri: ${ZODIAC_SIGNS[Math.floor(natal / 30)].nameTr}`,
        plain: rule.plain,
        advice: rule.advice,
        dates: hits.map((ms) => new Date(ms)),
        age: Math.floor((hits[0] - birthMs) / (YEAR_DAYS * DAY_MS)),
      }];
    }).sort((a, b) => a.dates[0].getTime() - b.dates[0].getTime());
    if (cache.size > 20) cache.clear();
    cache.set(key, found);
  }

  const margin = 120 * DAY_MS;
  const cycles = found.map<LifeCycle>((c) => {
    const start = c.dates[0].getTime() - margin;
    const end = c.dates[c.dates.length - 1].getTime() + margin;
    const planet = chart.planets.find((p) => p.id === c.planet)!;
    const before = found!.filter((x) => x.title === c.title && x.dates[0] < c.dates[0]).at(-1);
    const personal = [
      !timeUnknown && `Sende bu dönem en çok ${HOUSE_AREA[planet.house]} konusunda hissedilir.`,
      before && `Bir önceki ${before.dates[0].getFullYear()} yılındaydı. O yılı hatırla.`,
    ].filter(Boolean).join(' ');
    return { ...c, personal, state: now.getTime() < start ? 'next' : now.getTime() > end ? 'past' : 'now' };
  });
  return {
    cycles,
    current: cycles.find((c) => c.state === 'now'),
    next: cycles.find((c) => c.state === 'next'),
    season: seasonOf(chart, timeUnknown, now),
    generation: generationOf(chart, timeUnknown),
    notes: timeUnknown ? ['Doğum saati bilinmediği için ev yorumu yapılmadı. Uzun dönem tarihleri saatten çok az etkilenir; mevsim tarihleri altı ay kadar kayabilir.'] : [],
  };
}

export function describeCyclesForAi(r: LifeCyclesReport): string {
  const line = (c: LifeCycle) => `${c.title} (${c.age} yaş, ${c.dates.map((d) => d.toISOString().slice(0, 10)).join(', ')}): ${c.basis}. ${c.personal}`;
  return [
    'YAŞAM DÖNGÜLERİ (hesaplanmış):',
    r.current ? `- Şu an: ${line(r.current)}` : '- Şu an tam bir döngünün içinde değil.',
    r.next ? `- Sırada: ${line(r.next)}` : '',
    `- Yaşam mevsimi: ${r.season.name} (${r.season.from.toISOString().slice(0, 7)} – ${r.season.to.toISOString().slice(0, 7)}), ${r.season.basis}. Konu: ${r.season.plain} ${r.season.personal} Sıradaki: ${r.season.nextName}`,
    ...r.generation.map((g) => `- ${g.basis}: ${g.text}`),
    'Kuşak temasını kişisel özellik gibi anlatma.',
  ].filter(Boolean).join('\n');
}
