import type { BirthInput, PlanetId, WesternChartResult } from '../types';
import { calculateJulianDay, getPlanetLongitude, normalizeDegrees } from './astronomyEngine';
import type { ProfectionInsight } from './hellenisticEngine';
import type { NumerologyDossier } from './numerologyEngine';

/**
 * Turns one person's chart into dated, ranked facts ("signals"). Every sentence a reading shows
 * is composed from a computed aspect, date, house or number, so two charts only read alike when
 * the underlying data is alike.
 */

type SkyPlanet = Exclude<PlanetId, 'rahu' | 'ketu' | 'chiron'>;
type NatalPointId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'asc'
  | 'mc';
type AspectKind = 'hard' | 'soft' | 'conj';
type Tense = 'past' | 'now' | 'future';

interface NatalPoint {
  id: NatalPointId;
  nameTr: string;
  longitude: number;
  /** Missing when the birth time is unknown, because houses cannot be computed then. */
  house?: number;
}

export interface TransitWindow {
  transitId: SkyPlanet;
  transitTr: string;
  natalId: NatalPointId;
  natalTr: string;
  natalHouse?: number;
  aspectTr: string;
  kind: AspectKind;
  start: Date;
  peak: Date;
  end: Date;
  /** Smallest distance from the exact aspect inside the window, in degrees. */
  orb: number;
}

export interface PersonalSignal {
  id: string;
  horizon: 'past' | 'today' | 'future' | 'natal' | 'numerology';
  /** The calculated data behind the text, shown to the user. */
  basis: string;
  title: string;
  story: string;
  advice: string;
  weight: number;
  planetIds: string[];
  houseNumbers: number[];
  window?: TransitWindow;
}

export interface PersonalSignalReport {
  /** The strongest signal of this chart right now; the first reading opens with it. */
  lead: PersonalSignal;
  past: PersonalSignal[];
  current: PersonalSignal[];
  upcoming: PersonalSignal[];
  natal: PersonalSignal[];
  numerology: PersonalSignal[];
  all: PersonalSignal[];
  promptBlock: string;
}

const DAY_MS = 86400000;

const SKY_NAMES: Record<SkyPlanet, string> = {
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
};

const ASPECT_POINTS: { offset: number; nameTr: string; kind: AspectKind }[] = [
  { offset: 0, nameTr: 'kavuşum', kind: 'conj' },
  { offset: 60, nameTr: 'sekstil', kind: 'soft' },
  { offset: 300, nameTr: 'sekstil', kind: 'soft' },
  { offset: 90, nameTr: 'kare', kind: 'hard' },
  { offset: 270, nameTr: 'kare', kind: 'hard' },
  { offset: 120, nameTr: 'üçgen', kind: 'soft' },
  { offset: 240, nameTr: 'üçgen', kind: 'soft' },
  { offset: 180, nameTr: 'karşıt', kind: 'hard' },
];

/** What each natal point stands for, as the subject of a sentence. */
const NATAL_SUBJECT: Record<NatalPointId, string> = {
  sun: 'kimliğin ve yön duygun',
  moon: 'iç huzurun ve yakınlarınla bağın',
  mercury: 'konuşmaların ve karar verme biçimin',
  venus: 'sevgi hayatın ve parayla ilişkin',
  mars: 'mücadele gücün ve öfken',
  jupiter: 'büyüme isteğin ve inancın',
  saturn: 'sorumlulukların ve sınırların',
  asc: 'insanlarda bıraktığın izlenim',
  mc: 'mesleğin ve itibarın',
};

const PLANET_SUBJECT: Record<string, string> = {
  ...NATAL_SUBJECT,
  uranus: 'özgürlük ihtiyacın',
  neptune: 'hayallerin ve sezgin',
  pluto: 'kontrol isteğin',
  chiron: 'eski yaran',
  rahu: 'ileriye çeken hırsın',
  ketu: 'bırakamadığın alışkanlığın',
};

export const HOUSE_AREA: Record<number, string> = {
  1: 'kişisel duruş',
  2: 'para ve kazanç',
  3: 'iletişim ve yakın çevre',
  4: 'ev ve aile',
  5: 'aşk ve yaratıcılık',
  6: 'günlük iş ve sağlık',
  7: 'evlilik ve ortaklık',
  8: 'ortak para ve güven',
  9: 'eğitim, hukuk ve uzaklar',
  10: 'iş ve itibar',
  11: 'dostlar ve hedefler',
  12: 'iç dünya ve kapanışlar',
};

const TRANSIT_ACTION: Record<SkyPlanet, Record<AspectKind, Record<Tense, string>>> = {
  pluto: {
    hard: {
      past: 'bir güç ve kontrol mücadelesinin ortasında kaldı',
      now: 'bir güç ve kontrol mücadelesinin ortasında',
      future: 'bir güç ve kontrol mücadelesiyle sınanacak',
    },
    soft: {
      past: 'yıkılmadan, derinden dönüştü',
      now: 'yıkılmadan, derinden dönüşüyor',
      future: 'yıkılmadan, derinden dönüşecek',
    },
    conj: {
      past: 'geri dönüşü olmayan bir dönüşüme girdi',
      now: 'geri dönüşü olmayan bir dönüşümden geçiyor',
      future: 'geri dönüşü olmayan bir dönüşüme girecek',
    },
  },
  neptune: {
    hard: {
      past: 'bulanıklaştı; neyin gerçek olduğunu seçmek zorlaştı',
      now: 'bulanık; neyin gerçek olduğunu seçmek zorlaşıyor',
      future: 'bulanıklaşacak; neyin gerçek olduğunu seçmek zorlaşabilir',
    },
    soft: {
      past: 'sezgiden ve hayal gücünden beslendi',
      now: 'sezgiden ve hayal gücünden besleniyor',
      future: 'sezgiden ve hayal gücünden beslenecek',
    },
    conj: {
      past: 'eski netliğini yitirip yeni bir anlam aramaya başladı',
      now: 'eski netliğini yitirip yeni bir anlam arıyor',
      future: 'eski netliğini yitirip yeni bir anlam arayacak',
    },
  },
  uranus: {
    hard: {
      past: 'beklenmedik bir kırılmayla sarsıldı',
      now: 'beklenmedik değişikliklerle sarsılıyor',
      future: 'beklenmedik bir değişiklikle sarsılabilir',
    },
    soft: {
      past: 'alışılmışın dışına rahatça çıktı',
      now: 'alışılmışın dışına rahatça çıkıyor',
      future: 'alışılmışın dışına rahatça çıkacak',
    },
    conj: {
      past: 'kökten değişmeye başladı',
      now: 'kökten değişiyor',
      future: 'kökten değişmeye başlayacak',
    },
  },
  saturn: {
    hard: {
      past: 'ciddi bir sınavdan geçti; gecikme ve yük getirmiş olabilir',
      now: 'ciddi bir sınavdan geçiyor; gecikme ve yük hissettirebilir',
      future: 'ciddi bir sınavdan geçecek; gecikme ve yük getirebilir',
    },
    soft: {
      past: 'emekle sağlamlaştı',
      now: 'emekle sağlamlaşıyor',
      future: 'emekle sağlamlaşacak',
    },
    conj: {
      past: 'baştan kurulmak zorunda kaldı',
      now: 'baştan kuruluyor',
      future: 'baştan kurulmak zorunda kalacak',
    },
  },
  jupiter: {
    hard: {
      past: 'abartıya ve fazla söz vermeye açık kaldı',
      now: 'abartıya ve fazla söz vermeye açık',
      future: 'abartıya ve fazla söz vermeye açık olacak',
    },
    soft: {
      past: 'destek gördü ve genişledi',
      now: 'destek görüyor ve genişliyor',
      future: 'destek görecek ve genişleyecek',
    },
    conj: {
      past: 'on iki yılda bir gelen büyüme döngüsüne girdi',
      now: 'on iki yılda bir gelen büyüme döngüsünde',
      future: 'on iki yılda bir gelen büyüme döngüsüne girecek',
    },
  },
  mars: {
    hard: {
      past: 'acele ve çatışma yüzünden gerildi',
      now: 'acele ve çatışma yüzünden gergin',
      future: 'acele ve çatışma yüzünden gerilebilir',
    },
    soft: {
      past: 'hız ve cesaret kazandı',
      now: 'hız ve cesaret kazanıyor',
      future: 'hız ve cesaret kazanacak',
    },
    conj: {
      past: 'kızıştı ve seni harekete zorladı',
      now: 'kızışıyor ve seni harekete zorluyor',
      future: 'kızışacak ve seni harekete zorlayacak',
    },
  },
  sun: {
    hard: {
      past: 'açık bir yüzleşmeyle sınandı',
      now: 'açık bir yüzleşmeyle sınanıyor',
      future: 'açık bir yüzleşmeyle sınanacak',
    },
    soft: {
      past: 'görünür oldu ve takdir gördü',
      now: 'görünür ve takdire açık',
      future: 'görünür olacak ve takdire açılacak',
    },
    conj: {
      past: 'gündeminin merkezine oturdu',
      now: 'gündeminin merkezinde',
      future: 'gündeminin merkezine oturacak',
    },
  },
  mercury: {
    hard: {
      past: 'yanlış anlaşılmalarla yoruldu',
      now: 'yanlış anlaşılmalara açık',
      future: 'yanlış anlaşılmalara açık olacak',
    },
    soft: {
      past: 'doğru bir konuşmayla rahatladı',
      now: 'doğru bir konuşmayla rahatlıyor',
      future: 'doğru bir konuşmayla rahatlayacak',
    },
    conj: {
      past: 'konuşulmadan geçilemeyen konu haline geldi',
      now: 'konuşulmadan geçilemeyen konu haline geliyor',
      future: 'konuşulmadan geçilemeyen konu haline gelecek',
    },
  },
  venus: {
    hard: {
      past: 'beklenti farkı yüzünden tatsızlaştı',
      now: 'beklenti farkı yüzünden tatsızlaşıyor',
      future: 'beklenti farkı yüzünden tatsızlaşabilir',
    },
    soft: {
      past: 'yumuşadı ve ilgi gördü',
      now: 'yumuşuyor ve ilgi görüyor',
      future: 'yumuşayacak ve ilgi görecek',
    },
    conj: {
      past: 'sevgi ve keyif ihtiyacını öne çıkardı',
      now: 'sevgi ve keyif ihtiyacını öne çıkarıyor',
      future: 'sevgi ve keyif ihtiyacını öne çıkaracak',
    },
  },
  moon: {
    hard: {
      past: 'hassaslaştı',
      now: 'hassas',
      future: 'birkaç saatliğine hassaslaşacak',
    },
    soft: {
      past: 'rahatladı',
      now: 'rahat',
      future: 'birkaç saatliğine rahatlayacak',
    },
    conj: {
      past: 'duygusal olarak öne çıktı',
      now: 'duygusal olarak öne çıkıyor',
      future: 'birkaç saatliğine duygusal olarak öne çıkacak',
    },
  },
};

const TRANSIT_ADVICE: Record<SkyPlanet, Record<AspectKind, string>> = {
  pluto: {
    hard: 'Kazanmaya değil, neyi kontrol edemediğini kabul etmeye odaklan.',
    soft: 'Uzun süredir ertelediğin köklü değişikliği küçük adımlarla başlat.',
    conj: 'Biten şeyi diriltmeye çalışma; yerine ne koyacağını seç.',
  },
  neptune: {
    hard: 'Söz, borç ve imza konularını yazılı hale getir; varsayımla karar verme.',
    soft: 'Sezgini dinle ama ilk adımı ölçülebilir bir plana bağla.',
    conj: 'Acele tanım koyma; netleşmeyen konuda geri dönülmez karar verme.',
  },
  uranus: {
    hard: 'Tek plana bağlanma; bir yedek yol hazırla ve ani kararı bir gün beklet.',
    soft: 'Denemediğin yöntemi bu dönemde dene, riski küçük tut.',
    conj: 'Değişime direnmek yerine neyin mutlaka kalacağını belirle.',
  },
  saturn: {
    hard: 'Yükü azalt, bir sorumluluğu bırak ya da süresini uzat.',
    soft: 'Şimdi kurduğun düzen kalıcı olur; rutini bozma.',
    conj: 'Kestirme arama; temeli eksik olan parçayı önce tamamla.',
  },
  jupiter: {
    hard: 'Yeni söz vermeden önce eldekilerin maliyetini hesapla.',
    soft: 'Teklif iste, başvur, görüş; kapı çalmadan açılmaz.',
    conj: 'Büyütmek istediğin tek konuyu seç ve kaynağını ona ayır.',
  },
  mars: {
    hard: 'Tartışmayı yazıya dökmeden önce bir gece beklet.',
    soft: 'Ertelediğin zor işi bu günlerde bitir.',
    conj: 'Enerjini tek hedefe ver; aynı anda iki cephe açma.',
  },
  sun: {
    hard: 'Eleştiriyi kişisel alma, içindeki tek somut noktayı düzelt.',
    soft: 'Emeğini görünür kıl; istediğini açıkça söyle.',
    conj: 'Bu konuyu başkasına bırakma, kararı kendin ver.',
  },
  mercury: {
    hard: 'Mesajı göndermeden tekrar oku, tarihi ve rakamı teyit et.',
    soft: 'Beklettiğin konuşmayı yap.',
    conj: 'Konuyu tek cümlede özetle ve karşı tarafa sor.',
  },
  venus: {
    hard: 'Beklentini ima etme, söyle; keyif harcamasını ertele.',
    soft: 'Gönül almak ya da yakınlaşmak için ilk adımı sen at.',
    conj: 'Neyin sana iyi geldiğini seç ve ona zaman ayır.',
  },
  moon: {
    hard: 'O saatlerde önemli konuşmayı açma.',
    soft: 'İçten bir konuşmayı o saatlere bırak.',
    conj: 'Duygunu not et, kararı ertesi güne bırak.',
  },
};

/** Checkable statements, so a saved prediction can later be marked right or wrong. */
const PREDICTION: Record<NatalPointId, Record<'hard' | 'soft', string>> = {
  sun: {
    hard: 'kararını savunman gereken bir itiraz ya da engel çıkacak',
    soft: 'yaptığın bir iş için açık bir onay ya da takdir alacaksın',
  },
  moon: {
    hard: 'evde ya da yakın biriyle duygusal bir gerginlik yaşanacak',
    soft: 'yakın biriyle aranızı rahatlatan bir an yaşanacak',
  },
  mercury: {
    hard: 'bir mesaj, evrak ya da randevu düzeltme gerektirecek',
    soft: 'beklediğin bir cevap ya da yararlı bir haber gelecek',
  },
  venus: {
    hard: 'ilişkide ya da harcamada beklentin karşılanmayacak ve bunu konuşman gerekecek',
    soft: 'ilgi, davet ya da küçük bir maddi rahatlık göreceksin',
  },
  mars: {
    hard: 'sabrını zorlayan bir tartışma ya da aksama yaşanacak',
    soft: 'ertelediğin bir işi bitirip rahatlayacaksın',
  },
  jupiter: {
    hard: 'fazla iyimser davrandığın bir plan küçülecek ya da pahalıya gelecek',
    soft: 'büyümene yarayan bir teklif, davet ya da öğrenme fırsatı çıkacak',
  },
  saturn: {
    hard: 'bir sorumluluk ağırlaşacak ya da bir sonuç gecikecek',
    soft: 'uzun süredir uğraştığın bir iş kalıcı bir düzene oturacak',
  },
  asc: {
    hard: 'biri tavrını yanlış yorumlayacak ve kendini açıklaman gerekecek',
    soft: 'yeni biriyle tanışacak ya da ilk izlenimin işine yarayacak',
  },
  mc: {
    hard: 'işte bir üstünle ya da hedefinle ilgili baskı artacak',
    soft: 'işte görünürlüğünü artıran bir gelişme olacak',
  },
};

const PLANET_WEIGHT: Record<SkyPlanet, number> = {
  pluto: 10,
  neptune: 9,
  uranus: 9.5,
  saturn: 9,
  jupiter: 6.5,
  mars: 3,
  sun: 2,
  venus: 1.6,
  mercury: 1.5,
  moon: 1,
};

const NATAL_WEIGHT: Record<NatalPointId, number> = {
  sun: 1.5,
  moon: 1.5,
  asc: 1.4,
  mc: 1.4,
  venus: 1.2,
  mars: 1.2,
  mercury: 1.15,
  saturn: 0.9,
  jupiter: 0.85,
};

const KIND_WEIGHT: Record<AspectKind, number> = { conj: 1.3, hard: 1.2, soft: 1 };

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const signedArc = (deg: number) => normalizeDegrees(deg + 180) - 180;

export function formatDayTr(d: Date, withYear = false): string {
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}

function julianDayOf(ms: number): number {
  const d = new Date(ms);
  return calculateJulianDay(
    d.getUTCFullYear(),
    d.getUTCMonth() + 1,
    d.getUTCDate(),
    d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600
  );
}

/** Same for everyone, so it is computed once per planet and range and shared between charts. */
const longitudeCache = new Map<string, number[]>();

function longitudeSeries(planet: SkyPlanet, fromMs: number, stepMs: number, count: number) {
  const key = `${planet}|${fromMs}|${stepMs}|${count}`;
  const cached = longitudeCache.get(key);
  if (cached) return cached;
  const series = Array.from({ length: count }, (_, i) =>
    getPlanetLongitude(planet, julianDayOf(fromMs + i * stepMs))
  );
  if (longitudeCache.size >= 40) longitudeCache.delete(longitudeCache.keys().next().value!);
  longitudeCache.set(key, series);
  return series;
}

export function getNatalPoints(western: WesternChartResult, timeUnknown: boolean): NatalPoint[] {
  const ids: NatalPointId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const points = western.planets
    // The Moon moves about 13 degrees a day: without a birth time its place is only a guess.
    .filter((p) => ids.includes(p.id as NatalPointId) && !(timeUnknown && p.id === 'moon'))
    .map<NatalPoint>((p) => ({
      id: p.id as NatalPointId,
      nameTr: p.nameTr,
      longitude: p.tropicalLongitude,
      house: timeUnknown ? undefined : p.house,
    }));
  if (!timeUnknown) {
    points.push(
      { id: 'asc', nameTr: 'Yükselen', longitude: western.ascendant.tropicalLongitude, house: 1 },
      { id: 'mc', nameTr: 'Tepe Noktası', longitude: western.midheaven.tropicalLongitude, house: 10 }
    );
  }
  return points;
}

/** Finds every period in which a moving planet stays within `maxOrb` of an aspect to the chart. */
export function findTransitWindows(
  points: NatalPoint[],
  planets: SkyPlanet[],
  from: Date,
  to: Date,
  stepDays: number,
  maxOrb: number
): TransitWindow[] {
  const stepMs = stepDays * DAY_MS;
  const startMs = Math.floor(from.getTime() / stepMs) * stepMs;
  const count = Math.ceil((to.getTime() - startMs) / stepMs) + 1;
  const windows: TransitWindow[] = [];

  for (const planet of planets) {
    const series = longitudeSeries(planet, startMs, stepMs, count);
    for (const point of points) {
      for (const aspect of ASPECT_POINTS) {
        const target = point.longitude + aspect.offset;
        let open: { start: number; end: number; peak: number; orb: number } | null = null;
        let previous = signedArc(series[0] - target);

        const close = () => {
          if (!open) return;
          windows.push({
            transitId: planet,
            transitTr: SKY_NAMES[planet],
            natalId: point.id,
            natalTr: point.nameTr,
            natalHouse: point.house,
            aspectTr: aspect.nameTr,
            kind: aspect.kind,
            start: new Date(open.start),
            peak: new Date(open.peak),
            end: new Date(open.end),
            orb: open.orb,
          });
          open = null;
        };

        for (let i = 0; i < count; i++) {
          const at = startMs + i * stepMs;
          const delta = signedArc(series[i] - target);
          const crossed = i > 0 && previous * delta < 0 && Math.abs(previous - delta) < 30;
          const inside = Math.abs(delta) <= maxOrb;
          if (inside || crossed) {
            const exactAt = crossed
              ? at - stepMs + (stepMs * Math.abs(previous)) / Math.abs(previous - delta)
              : at;
            const orb = crossed ? 0 : Math.abs(delta);
            open ??= { start: exactAt, end: exactAt, peak: exactAt, orb };
            open.end = inside ? at : exactAt;
            if (orb < open.orb) {
              open.orb = orb;
              open.peak = exactAt;
            }
          }
          if (!inside) close();
          previous = delta;
        }
        close();
      }
    }
  }
  return windows;
}

export function windowWeight(w: TransitWindow): number {
  return PLANET_WEIGHT[w.transitId] * NATAL_WEIGHT[w.natalId] * KIND_WEIGHT[w.kind];
}

export function describeWindowClause(w: TransitWindow, tense: Tense): string {
  return `${NATAL_SUBJECT[w.natalId]} ${TRANSIT_ACTION[w.transitId][w.kind][tense]}`;
}

export function describeWindowHeadline(w: TransitWindow, tense: Tense): string {
  return capitalize(describeWindowClause(w, tense).split(';')[0]);
}

export function describeWindowBasis(w: TransitWindow): string {
  const exact = w.orb < 0.05 ? 'tam açı' : `en yakın ${w.orb.toFixed(1).replace('.', ',')}°`;
  return `Gökyüzündeki ${w.transitTr}, doğum haritandaki ${w.natalTr} ile ${w.aspectTr} · ${formatDayTr(w.peak, true)} (${exact})`;
}

export function describeWindowAdvice(w: TransitWindow): string {
  return TRANSIT_ADVICE[w.transitId][w.kind];
}

export function describeWindowPrediction(w: TransitWindow): string {
  // Conjunctions of heavy planets are felt as pressure, those of light ones as an opening.
  const heavy = ['saturn', 'neptune', 'pluto', 'mars', 'uranus'].includes(w.transitId);
  const tone = w.kind === 'conj' ? (heavy ? 'hard' : 'soft') : w.kind;
  return PREDICTION[w.natalId][tone];
}

/** "ev ve aile alanında " before a clause. The ascendant and midheaven already name their area. */
export function describeWindowArea(w: TransitWindow): string {
  if (!w.natalHouse || w.natalId === 'asc' || w.natalId === 'mc') return '';
  return `${HOUSE_AREA[w.natalHouse]} alanında `;
}

/** Slow planets often cross the same point two or three times; the earlier pass is worth naming. */
function describeEarlierPass(w: TransitWindow, all: TransitWindow[]): string {
  const earlier = all
    .filter(
      (o) =>
        o.transitId === w.transitId &&
        o.natalId === w.natalId &&
        o.aspectTr === w.aspectTr &&
        o.end < w.start
    )
    .at(-1);
  return earlier ? `Aynı etki ${formatDayTr(earlier.peak, true)} civarında da yaşandı.` : '';
}

function transitSignal(
  w: TransitWindow,
  horizon: 'past' | 'today' | 'future',
  now: Date,
  all: TransitWindow[]
): PersonalSignal {
  const tense: Tense = horizon === 'today' ? 'now' : horizon;
  const clause = `${describeWindowArea(w)}${describeWindowClause(w, tense)}`;
  const opening =
    horizon === 'today'
      ? `${capitalize(clause)}. Bu etki ${formatDayTr(w.start, true)} – ${formatDayTr(w.end, true)} arasında sürüyor.`
      : `${formatDayTr(w.peak, true)} civarında ${clause}.`;
  const distance = Math.abs(w.peak.getTime() - now.getTime()) / DAY_MS;
  return {
    id: '',
    horizon,
    basis: describeWindowBasis(w),
    title: describeWindowHeadline(w, tense),
    story: [opening, describeEarlierPass(w, all)].filter(Boolean).join(' '),
    advice: describeWindowAdvice(w),
    weight: windowWeight(w) / (1 + distance / 150),
    planetIds: w.natalId === 'asc' || w.natalId === 'mc' ? [w.transitId] : [w.transitId, w.natalId],
    houseNumbers: w.natalHouse ? [w.natalHouse] : [],
    window: w,
  };
}

const NATAL_LINK: Record<AspectKind, { text: string; advice: string }> = {
  hard: {
    text: 'birbirini zorluyor; biri öne çıkınca öteki bedel ödüyor',
    advice: 'İkisi çatıştığında kararı ertele, önce hangisinin acil olduğunu yaz.',
  },
  soft: {
    text: 'birbirini besliyor; birini çalıştırınca öteki de açılıyor',
    advice: 'Zorlandığında bu ikiliye dön, en az eforla sonuç aldığın yer burası.',
  },
  conj: {
    text: 'tek bir düğüm gibi çalışıyor; ikisini ayrı ayrı yönetmek zor',
    advice: 'Birini değiştirmek istiyorsan ötekini de hesaba kat.',
  },
};

function natalSignals(western: WesternChartResult, timeUnknown: boolean): PersonalSignal[] {
  const personal = ['sun', 'moon', 'mercury', 'venus', 'mars'];
  return western.aspects
    .filter(
      ({ planet1: a, planet2: b }) =>
        (personal.includes(a.id) || personal.includes(b.id)) &&
        // The south node always mirrors the north node, so it would only repeat the same fact.
        a.id !== 'ketu' &&
        b.id !== 'ketu' &&
        !(timeUnknown && (a.id === 'moon' || b.id === 'moon'))
    )
    .map((asp) => {
      const { planet1: a, planet2: b } = asp;
      const kind: AspectKind =
        asp.type === 'conjunction' ? 'conj' : asp.nature === 'Zorlayıcı' ? 'hard' : 'soft';
      const houses = timeUnknown ? [] : Array.from(new Set([a.house, b.house]));
      const areas = houses.map((h) => HOUSE_AREA[h]).join(' ile ');
      const place = areas ? ` Bunu en çok ${areas} alanında yaşıyorsun.` : '';
      return {
        id: '',
        horizon: 'natal' as const,
        basis: `Doğum haritanda ${a.nameTr} (${a.tropicalSign.nameTr}) ${asp.typeTr.split(' ')[0].toLocaleLowerCase('tr-TR')} ${b.nameTr} (${b.tropicalSign.nameTr}) · ${asp.orb.toFixed(1).replace('.', ',')}° orb`,
        title: `${a.nameTr} ile ${b.nameTr} bağı`,
        story: `${capitalize(PLANET_SUBJECT[a.id])} ile ${PLANET_SUBJECT[b.id]} ${NATAL_LINK[kind].text}.${place}`,
        advice: NATAL_LINK[kind].advice,
        weight: 6 / (1 + asp.orb),
        planetIds: [a.id, b.id],
        houseNumbers: houses,
      };
    })
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 4);
}

/** Whether the personal year number asks for movement or for waiting. */
const YEAR_ASKS_MOVEMENT: Record<number, boolean> = {
  1: true, 2: false, 3: true, 4: false, 5: true, 6: false, 7: false, 8: true, 9: false,
};

function describeCrossCheck(year: number, w: TransitWindow | undefined): string {
  if (!w) return '';
  const wantsMove = YEAR_ASKS_MOVEMENT[year];
  const skyOpens = w.kind === 'soft' || (w.kind === 'conj' && w.transitId === 'jupiter');
  const pair = `Kişisel yıl sayın ${year} ile ${w.transitTr}–${w.natalTr} etkisi`;
  if (wantsMove && skyOpens) return `${pair} aynı yönde: ikisi de adım atmayı destekliyor.`;
  if (wantsMove) return `${pair} çelişiyor: sayın hareket istiyor, gökyüzü önce hazırlık diyor.`;
  if (skyOpens) return `${pair} birbirini dengeliyor: kapı açık ama sayın acele etmemeni söylüyor.`;
  return `${pair} aynı uyarıyı yapıyor: yeni yük alma, eldekini tamamla.`;
}

function numerologySignals(
  num: NumerologyDossier,
  lead: TransitWindow | undefined,
  profection: ProfectionInsight | undefined
): PersonalSignal[] {
  const n = num.numbers;
  const base = { id: '', horizon: 'numerology' as const, planetIds: [] };
  const signals: PersonalSignal[] = [
    {
      ...base,
      basis: `Kişisel yıl ${n.personalYear} · yaşam yolu ${n.lifePath}`,
      title: `Kişisel yıl ${n.personalYear}`,
      story: [num.currentPersonalYearStory, describeCrossCheck(n.personalYear, lead)]
        .filter(Boolean)
        .join(' '),
      advice: num.numerologyShadowWarning,
      weight: 5,
      houseNumbers: [],
    },
    {
      ...base,
      basis: `Kişisel ay ${n.personalMonth} · kişisel gün ${n.personalDay}`,
      title: `${num.personalMonthTag}, ${num.personalDayTag}`,
      story: `${num.personalMonthStory} ${num.personalDayStory}`,
      advice: num.activeChallengeStory,
      weight: 3,
      houseNumbers: [],
    },
  ];
  if (profection) {
    signals.push({
      ...base,
      basis: `${profection.age} yaş profeksiyonu · ${profection.profectedHouse}. ev · yıl yöneticisi ${profection.lordOfYearTr}`,
      title: `${profection.age} yaşın konusu: ${HOUSE_AREA[profection.profectedHouse]}`,
      story: `${profection.age} yaşında haritanın ${HOUSE_AREA[profection.profectedHouse]} alanı açılıyor. Yılı ${profection.lordOfYearTr} yönetiyor: ${PLANET_SUBJECT[profection.lordOfYearId]} bu yaşta belirleyici.`,
      advice: `Bu yaşın büyük kararlarını ${HOUSE_AREA[profection.profectedHouse]} açısından tart.`,
      weight: 5.5,
      planetIds: [profection.lordOfYearId],
      houseNumbers: [profection.profectedHouse],
    });
  }
  return signals;
}

/** Keeps the strongest entries, but not several about the same natal point. */
function pickDistinct(signals: PersonalSignal[], limit: number): PersonalSignal[] {
  const used = new Set<string>();
  const sorted = [...signals].sort((a, b) => b.weight - a.weight);
  const distinct = sorted.filter((s) => {
    const key = s.window!.natalId;
    if (used.has(key)) return false;
    used.add(key);
    return true;
  });
  return distinct.slice(0, limit);
}

export function buildPersonalSignals(params: {
  input: BirthInput;
  western: WesternChartResult;
  numerology: NumerologyDossier;
  profection: ProfectionInsight;
  timeUnknown: boolean;
  now?: Date;
}): PersonalSignalReport {
  const { western, numerology, profection, timeUnknown, now = new Date() } = params;
  const points = getNatalPoints(western, timeUnknown);
  const windows = findTransitWindows(
    points,
    ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'],
    new Date(now.getTime() - 365 * DAY_MS),
    new Date(now.getTime() + 365 * DAY_MS),
    2,
    1
  );

  const nowMs = now.getTime();
  const isActive = (w: TransitWindow) => w.start.getTime() <= nowMs && w.end.getTime() >= nowMs;
  const asSignals = (list: TransitWindow[], horizon: 'past' | 'today' | 'future', limit: number) =>
    pickDistinct(list.map((w) => transitSignal(w, horizon, now, windows)), limit);

  const past = asSignals(windows.filter((w) => w.end.getTime() < nowMs), 'past', 4);
  const current = asSignals(windows.filter(isActive), 'today', 3);
  const upcoming = asSignals(windows.filter((w) => w.start.getTime() > nowMs), 'future', 4);
  const natal = natalSignals(western, timeUnknown);
  const transitLead = [...past, ...current, ...upcoming].sort((a, b) => b.weight - a.weight)[0];
  const numbers = numerologySignals(
    numerology,
    (current[0] || upcoming[0])?.window,
    timeUnknown ? undefined : profection
  );

  const all = [...current, ...past, ...upcoming, ...natal, ...numbers].map((s, i) =>
    Object.assign(s, { id: `S${i + 1}` })
  );
  const lead = transitLead || [...natal, ...numbers].sort((a, b) => b.weight - a.weight)[0];

  const line = (s: PersonalSignal) => `- [${s.id}] ${s.basis}. Anlamı: ${s.story}`;
  const section = (title: string, list: PersonalSignal[]) =>
    list.length > 0 ? `${title}:\n${list.map(line).join('\n')}` : '';

  const promptBlock = [
    'KİŞİYE ÖZEL SİNYALLER (HESAPLANMIŞ TARİH VE AÇILAR; OKUMANIN ANA KAYNAĞI):',
    `BUGÜNÜN TARİHİ: ${formatDayTr(now, true)}`,
    `AÇILIŞ SİNYALİ: [${lead.id}]`,
    timeUnknown
      ? 'DOĞUM SAATİ BİLİNMİYOR: ev, yükselen, tepe noktası ve Ay derecesi hesaplanamaz. Bunlardan söz etme.'
      : '',
    section('ŞU AN ETKİN', current),
    section('SON 12 AYDA YAŞANAN', past),
    section('ÖNÜMÜZDEKİ 12 AY', upcoming),
    section('DOĞUŞTAN GELEN', natal),
    section('SAYILAR VE YAŞ DÖNGÜSÜ', numbers),
  ]
    .filter(Boolean)
    .join('\n');

  return { lead, past, current, upcoming, natal, numerology: numbers, all, promptBlock };
}
