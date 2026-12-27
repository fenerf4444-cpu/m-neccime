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
    headline: { open: 'Kalbin için yumuşak bir yıl', mixed: 'Yakınlaşma ve netleşme birlikte geliyor', tense: 'İlişkide açık konuşma yılı' },
    plain: {
      open: 'Yakınlaşmak ve gönül almak bu dönemde daha kolay.',
      mixed: 'Yakınlaştıran konular da var, konuşulması gereken konular da. İkisini aynı anda yaşayabilirsin.',
      tense: 'Beklentini söylemezsen aynı kırgınlık geri gelebilir. Açık konuşmak işini kolaylaştırır.',
    },
    question: 'İlişkilerinde söylemeyi ertelediğin tek cümle ne?',
  },
  {
    id: 'work', label: 'İş ve hedefler', houses: [6, 10],
    headline: { open: 'Emeğin daha görünür', mixed: 'Büyüyen iş, artan sorumluluk', tense: 'İşte yükünü yeniden düzenleme yılı' },
    plain: {
      open: 'İşte adım atmak ve kendini göstermek için destek var.',
      mixed: 'Önün açılırken yükün de artabilir. Neyi üstleneceğini seçmek önemli.',
      tense: 'Her şeyi tek başına taşımaya çalışma. Bir sorumluluğu azaltmak iyi gelir.',
    },
    question: 'Hangi sorumluluğu sürdürmek, hangisini bırakmak istiyorsun?',
  },
  {
    id: 'money', label: 'Para ve değer', houses: [2, 8],
    headline: { open: 'Parada daha rahat bir akış', mixed: 'Kazanç ve hesap aynı masada', tense: 'Bütçeni sıkı tutma yılı' },
    plain: {
      open: 'Emeğinin karşılığını istemek için uygun bir dönem.',
      mixed: 'Fırsat da çıkabilir, beklenmedik gider de. Plan yaparsan ikisini de yönetirsin.',
      tense: 'Büyük harcamayı ve ortak para işini yazıya dökmeden başlatma.',
    },
    question: 'Paranı en çok ne rahatlatır: daha çok kazanmak mı, bir gideri kapatmak mı?',
  },
  {
    id: 'home', label: 'Ev ve aile', houses: [4],
    headline: { open: 'Evde huzur bulma yılı', mixed: 'Evde hem yakınlık hem değişim', tense: 'Aile içinde sınır çizme yılı' },
    plain: {
      open: 'Evin ve yakınların sana bu dönemde daha iyi geliyor.',
      mixed: 'Evde güzel gelişmelerle düzen değişikliği yan yana gelebilir.',
      tense: 'Evdeki bir konu ilgini istiyor. Susmak yerine sakin bir zamanda konuş.',
    },
    question: 'Evinde neyi değiştirsen kendini daha rahat hissedersin?',
  },
  {
    id: 'mind', label: 'İletişim ve öğrenme', houses: [3, 9],
    headline: { open: 'Öğrenmek ve anlatmak kolaylaşıyor', mixed: 'Çok fikir, dikkatli söz', tense: 'Sözü ve yazıyı iki kez kontrol et' },
    plain: {
      open: 'Başvuru, eğitim ve beklettiğin konuşmalar için uygun bir dönem.',
      mixed: 'Aklına çok fikir gelir. Hepsini birden yapmak yerine birini bitir.',
      tense: 'Yanlış anlaşılma kolaylaşıyor. Tarihi, rakamı ve mesajı yeniden oku.',
    },
    question: 'Bu yıl öğrenmek istediğin tek şey ne olurdu?',
  },
  {
    id: 'self', label: 'Kendin ve yönün', houses: [1, 12],
    headline: { open: 'Kendine güvenin toparlanıyor', mixed: 'Eski hâlinle yeni hâlin arasında', tense: 'Kendini yeniden tanıma yılı' },
    plain: {
      open: 'Ne istediğini bilmek ve söylemek kolaylaşıyor.',
      mixed: 'Bir yanın değişmek, bir yanın aynı kalmak istiyor. İkisi de normal.',
      tense: 'Kendini başkalarına kanıtlamaya harcadığın gücü azalt. Dinlenmek de plana girsin.',
    },
    question: 'Bugün kimseye açıklama yapmak zorunda olmasan neyi seçerdin?',
  },
  {
    id: 'circle', label: 'Çevre ve planlar', houses: [11],
    headline: { open: 'Doğru insanlarla büyüme yılı', mixed: 'Çevren değişirken planların netleşiyor', tense: 'Kalabalığı seyreltme yılı' },
    plain: {
      open: 'Arkadaşların ve tanıdıkların işini kolaylaştırabilir.',
      mixed: 'Yeni insanlar gelirken bazı bağlar gevşeyebilir.',
      tense: 'Herkese yetişmeye çalışma. Sana iyi gelen insanlara zaman ayır.',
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
