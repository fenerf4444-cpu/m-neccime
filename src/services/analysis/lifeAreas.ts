import type { WesternChartResult } from '../../types';
import type { NatalPointId } from '../personalSignalEngine';

export type AreaId = 'love' | 'work' | 'money' | 'home' | 'mind' | 'self' | 'circle';
export type AreaTone = 'open' | 'mixed' | 'tense';

export interface LifeArea {
  id: AreaId;
  label: string;
  houses: number[];
  headline: Record<AreaTone, string>;
  /** One everyday sentence, without a single astrology word. */
  plain: Record<AreaTone, string>;
  question: string;
}

export const LIFE_AREAS: LifeArea[] = [
  {
    id: 'love', label: 'Aşk ve ilişki', houses: [5, 7],
    headline: { open: 'Aşkta kapılar açık', mixed: 'Aşkta hem yakınlık hem hesap', tense: 'Aşkta susma, konuş' },
    plain: {
      open: 'Yaklaşmak kolay. İlk adımı sen at.',
      mixed: 'Kalbin ısınıyor. Konular da açılıyor. İkisinden de kaçma.',
      tense: 'İçine atarsan büyür. Söylersen küçülür.',
    },
    question: 'İlişkilerinde söylemeyi ertelediğin tek cümle ne?',
  },
  {
    id: 'work', label: 'İş ve hedefler', houses: [6, 10],
    headline: { open: 'İşte sahne senin', mixed: 'İşte büyüyorsun, yükün de', tense: 'İşte yükü hafiflet' },
    plain: {
      open: 'Emeğin görünüyor. Kendini göster.',
      mixed: 'Her işe evet deme. En değerlisini seç.',
      tense: 'Hepsini tek başına taşıma. Birini bırak.',
    },
    question: 'Hangi sorumluluğu sürdürmek, hangisini bırakmak istiyorsun?',
  },
  {
    id: 'money', label: 'Para ve değer', houses: [2, 8],
    headline: { open: 'Parada rahat nefes', mixed: 'Kazanç var, gider de var', tense: 'Cüzdanını sıkı tut' },
    plain: {
      open: 'Emeğinin karşılığını iste.',
      mixed: 'Önce plan yap. Sonra harca.',
      tense: 'Büyük harcamayı beklet. Anlaşmayı yazıya dök.',
    },
    question: 'Paranı en çok ne rahatlatır: daha çok kazanmak mı, bir gideri kapatmak mı?',
  },
  {
    id: 'home', label: 'Ev ve aile', houses: [4],
    headline: { open: 'Evde huzur zamanı', mixed: 'Evde sevinç de var, değişim de', tense: 'Evde sınırını çiz' },
    plain: {
      open: 'Evin sana iyi geliyor. Yakınlarına vakit ayır.',
      mixed: 'Düzen değişebilir. Birlikte karar verin.',
      tense: 'Biriken konuyu sakince konuş.',
    },
    question: 'Evinde neyi değiştirsen kendini daha rahat hissedersin?',
  },
  {
    id: 'mind', label: 'İletişim ve öğrenme', houses: [3, 9],
    headline: { open: 'Sözün etkili', mixed: 'Fikir çok, seçim az', tense: 'İki kez oku, bir kez gönder' },
    plain: {
      open: 'Beklettiğin konuşmayı yap. Başvurunu gönder.',
      mixed: 'On fikri bırak. Birini bitir.',
      tense: 'Yanlış anlaşılmak kolay. Tarihi ve rakamı kontrol et.',
    },
    question: 'Bu yıl öğrenmek istediğin tek şey ne olurdu?',
  },
  {
    id: 'self', label: 'Kendin ve yönün', houses: [1, 12],
    headline: { open: 'Özgüvenin geri geliyor', mixed: 'Eski sen, yeni sen', tense: 'Kendine yüklenme' },
    plain: {
      open: 'Ne istediğini biliyorsun. Söyle.',
      mixed: 'Bir yanın değişmek istiyor. Acele etme, dinle.',
      tense: 'Kimseye bir şey kanıtlamak zorunda değilsin. Dinlen.',
    },
    question: 'Bugün kimseye açıklama yapmak zorunda olmasan neyi seçerdin?',
  },
  {
    id: 'circle', label: 'Çevre ve planlar', houses: [11],
    headline: { open: 'Doğru insanlar yanında', mixed: 'Çevren yenileniyor', tense: 'Kalabalığı azalt' },
    plain: {
      open: 'Yardım iste. Kapı açan çıkar.',
      mixed: 'Gelen de var, giden de. Sana iyi geleni tut.',
      tense: 'Herkese yetişme. Seni yoranı uzak tut.',
    },
    question: 'Planını anlattığında seni gerçekten destekleyen kim?',
  },
];

export const areaOf = (id: AreaId): LifeArea => LIFE_AREAS.find((a) => a.id === id)!;
export const areaOfHouse = (house: number): LifeArea => LIFE_AREAS.find((a) => a.houses.includes(house))!;

/** What a point of the chart speaks about in everyone's chart. */
const NATURAL: Record<NatalPointId, Partial<Record<AreaId, number>>> = {
  sun: { self: 1, work: 0.4 },
  moon: { home: 1, love: 0.4 },
  mercury: { mind: 1 },
  venus: { love: 1, money: 0.5 },
  mars: { self: 0.6, work: 0.6 },
  jupiter: { mind: 0.6, money: 0.6 },
  saturn: { work: 0.9 },
  asc: { self: 1 },
  mc: { work: 1 },
};

/** Traditional rulers, because each sign then has exactly one. */
export const rulerIdOf = (ruler: string): NatalPointId => ruler.toLowerCase() as NatalPointId;

/** Weighs the areas a point speaks about: by nature, by the house it stands in and those it rules. */
export function areasOfPoint(
  id: NatalPointId,
  house: number | undefined,
  chart: WesternChartResult,
  timeUnknown: boolean
): Partial<Record<AreaId, number>> {
  const areas = { ...NATURAL[id] };
  const add = (area: AreaId, weight: number) => {
    areas[area] = Math.max(areas[area] ?? 0, weight);
  };
  if (!timeUnknown && id !== 'asc' && id !== 'mc') {
    if (house) add(areaOfHouse(house).id, 0.8);
    for (const cusp of chart.houses) {
      if (rulerIdOf(cusp.sign.ruler) === id) add(areaOfHouse(cusp.house).id, 0.55);
    }
  }
  return areas;
}
