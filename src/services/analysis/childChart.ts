import type { BirthInput, PlanetId, ZodiacSignId } from '../../types';
import { AGE_TIPS, RHYTHM_BABY, bandOf, traitsOf, type ChildTrait } from './childTips';
import { buildChartAt, generateWesternChart } from '../astronomyEngine';

/**
 * A child's chart, written for the parent. It describes needs and conditions for learning and
 * growing. It never names a problem, a diagnosis or a future job, and nothing here is stored
 * or sent anywhere: the caller keeps the birth data only while the page is open.
 */

type Element = 'Ateş' | 'Toprak' | 'Hava' | 'Su';

export interface ChildSection {
  id: 'feeling' | 'learning' | 'friends' | 'energy' | 'limits' | 'joy' | 'rhythm';
  title: string;
  text: string;
  tryThis: string;
  avoid: string;
  basis: string;
}

export interface ChildReport {
  name: string;
  age: number;
  summary: string;
  /** What sets this child apart: the closest contacts of the chart. */
  traits: ChildTrait[];
  sections: ChildSection[];
  talk: string[];
  /** Questions a baby cannot answer are for the parent to watch for instead. */
  talkTitle: string;
  notes: string[];
}

const FEELING: Record<ZodiacSignId, [string, string]> = {
  aries: ['Duygusu hızlı gelir, hızlı geçer. Önce hareket eder, sonra ne hissettiğini anlar.', '“Hemen sakinleş” demek onu daha çok yorabilir.'],
  taurus: ['Tanıdık düzen, tanıdık kucak ve tanıdık yemek ona güven verir.', 'Acele ettirmek inadını artırabilir.'],
  gemini: ['Duygusunu konuşarak ya da soru sorarak gösterebilir.', 'Çok soru sormasını yaramazlık sanma.'],
  cancer: ['Yakınlık ve ev onun için önemlidir. Kırıldığında içine çekilebilir.', 'Ağlamasını küçümseme.'],
  leo: ['Görülmek ve beğenilmek ona iyi gelir.', 'Başkalarının yanında eleştirme.'],
  virgo: ['Küçük ayrıntılara takılabilir, hata yapmaktan çekinebilir.', 'Yaptığı işi onun gözü önünde düzeltme.'],
  libra: ['Evde ses yükselince ilk etkilenenlerden biri olabilir.', 'Onu iki kişi arasında bırakma.'],
  scorpio: ['Güçlü hisseder ama hemen anlatmayabilir.', 'Sırrını başkasına anlatma.'],
  sagittarius: ['Neşe, oyun ve açık hava onu toparlar.', 'Gereğinden uzun nasihat verme.'],
  capricorn: ['Yaşından olgun görünebilir, yardım istemeyi unutabilir.', '“Sen artık büyüdün” diyerek yük verme.'],
  aquarius: ['Kendi yöntemini bulmak ister. Üzgünken biraz mesafe isteyebilir.', 'Farklı oluşuyla dalga geçilmesine izin verme.'],
  pisces: ['Ortamın havasını kolayca hisseder. Hayal kurmak onu dinlendirir.', '“Abartıyorsun” demekten kaçın.'],
};

const LEARNING: Record<ZodiacSignId, string> = {
  aries: 'Kısa ve hareketli denemelerle daha kolay öğrenir.',
  taurus: 'Dokunarak ve tekrar ederek öğrenir. Yavaş başlar, kalıcı öğrenir.',
  gemini: 'Merakı çabuk uyanır, çabuk da başka yere geçebilir.',
  cancer: 'Sevdiği kişiden ve hikâyelerden daha kolay öğrenir.',
  leo: 'Gösterebileceği bir şey ortaya çıkarmak onu heveslendirir.',
  virgo: 'Adım adım ve düzenli anlatımı sever.',
  libra: 'Biriyle birlikte çalışınca daha istekli olabilir.',
  scorpio: 'Merak ettiği konuda derine iner.',
  sagittarius: 'Büyük resmi ve “neden”i duyunca ilgisi artar.',
  capricorn: 'Net hedef ve görünür ilerleme ister.',
  aquarius: 'Deney yapmak ve kendi yolunu bulmak ister.',
  pisces: 'Resim, müzik ve hayal gücüyle öğrenir.',
};

const FRIENDS: Record<Element, [string, string]> = {
  Ateş: ['Oyunu başlatan taraf olmayı sevebilir.', 'Her oyunu kazanması gerekmediğini kızmadan göster.'],
  Toprak: ['Az ama tanıdık arkadaşla rahat eder.', 'Hemen kaynaşmasını bekleme.'],
  Hava: ['Konuşarak arkadaş edinir, farklı insanları merak eder.', 'Bir günde çok plan yapıp onu yorma.'],
  Su: ['Yakın bağ kurar, bir söze uzun süre üzülebilir.', 'Küslüğü onun yerine hemen çözmeye çalışma.'],
};
const ENERGY: Record<Element, [string, string]> = {
  Ateş: ['Enerjisi dışa dönüktür, durmak ona zor gelebilir.', 'Enerjisini ceza ile bastırma.'],
  Toprak: ['Enerjisini yavaş ve dayanıklı kullanır.', 'Tempo için başkasıyla kıyaslama.'],
  Hava: ['Zihni bedeninden hızlı yorulabilir.', 'Aynı anda üç iş verme.'],
  Su: ['Gücü ruh hâline göre değişebilir.', 'İsteksiz gününü tembellik sayma.'],
};
const LIMITS: Record<Element, [string, string]> = {
  Ateş: ['Kuralı, nedenini bilirse daha kolay kabul eder.', 'Bağırarak yarışa girme.'],
  Toprak: ['Tutarlı kural ona güven verir.', 'Kuralı bir gün koyup bir gün kaldırma.'],
  Hava: ['Kuralı konuşmak ve soru sormak ister.', '“Çünkü ben öyle dedim” ile bitirme.'],
  Su: ['Ses tonuna, söylenen sözden çok tepki verebilir.', 'Küserek ya da sevgini çekerek ceza verme.'],
};
const JOY: Record<Element, [string, string]> = {
  Ateş: ['Denemek, keşfetmek ve cesaret göstermek onu parlatır.', 'Başarısını hemen daha büyüğüyle değiştirme.'],
  Toprak: ['Elle tutulur bir şey yapıp bitirmek ona güven verir.', 'Yarım kalan işini onun yerine bitirme.'],
  Hava: ['Sormak, anlatmak ve icat etmek onu canlandırır.', 'Sorusunu “sonra” deyip unutma.'],
  Su: ['Hayal kurmak, bakım vermek ve sanat onu besler.', 'Hassaslığını eksiklik gibi anlatma.'],
};
const RHYTHM: Record<'Öncü' | 'Sabit' | 'Değişken', [string, string, string]> = {
  Öncü: ['Yeni ortama kendi başlatırsa daha kolay alışır.', 'İlk adımı ona bırak: “Önce hangisini yapalım?”', 'Kararı tümüyle onun yerine verme.'],
  Sabit: ['Yeni ortama ısınması zaman alabilir.', 'Yeni yeri önceden gezin, tanıdık bir eşya götürün.', 'Sabırsız davranıp zorlamaktan kaçın.'],
  Değişken: ['Yeni ortama uyum sağlar, ama çabuk dağılabilir.', 'Günün sonuna sabit bir alışkanlık koyun.', 'Programı her gün değiştirme.'],
};

const TALK: [number, string[]][] = [
  [2, ['Neye bakıyor, neye uzanıyor?', 'Hangi ses onu yatıştırıyor?', 'Günün hangi saatinde en neşeli?']],
  [6, ['Bugün seni ne güldürdü?', 'Şimdi neyle oynamak istersin?', 'Kucak ister misin, yoksa yan yana mı oturalım?']],
  [12, ['Bugün en kolay ve en zor şey neydi?', 'Bunu tek başına mı denemek istersin, birlikte mi?', 'Sana nasıl yardım edersem iyi gelir?']],
  [99, ['Fikrimi mi istersin, yoksa sadece dinleyeyim mi?', 'Bu konuda karar senin olsa ne yapardın?', 'Ne zaman konuşursak rahat edersin?']],
];

export function ageOn(birthDate: string, now: Date): number {
  const [y, m, d] = birthDate.split('-').map(Number);
  const before = now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d);
  return now.getFullYear() - y - (before ? 1 : 0);
}

/** Both readings side by side, for a day on which the Moon changed sign. */
const eitherOf = (a: [string, string], b: [string, string]): [string, string] => [
  `İki olasılık var. ${a[0]} Ya da: ${b[0]}`,
  `${a[1]} ${b[1]}`,
];

export function buildChildReport(input: BirthInput, now = new Date()): ChildReport {
  const chart = generateWesternChart(input);
  const planet = (id: PlanetId) => chart.planets.find((p) => p.id === id)!;
  const timeUnknown = Boolean(input.timeUnknown);
  const notes: string[] = [];
  const age = Math.max(0, ageOn(input.birthDate, now));
  const band = bandOf(age);
  if (band === 0) notes.push('Henüz çok küçük. Yazılanların bir kısmını büyüdükçe göreceksin. Öneriler ise bugünkü yaşına göre.');

  let moonSign = planet('moon').tropicalSign;
  let moonBasis = `Ay ${moonSign.nameTr} burcunda`;
  let feeling = FEELING[moonSign.id];
  let limits = LIMITS[moonSign.element];
  let moonElements = [moonSign.element];
  if (timeUnknown) {
    // The placeholder is noon, so half a day to either side covers the whole birthday.
    const at = (days: number) =>
      buildChartAt({
        jd: chart.telemetry.julianDay + days,
        latitude: input.location.latitude,
        longitude: input.location.longitude,
        houseSystem: input.houseSystem,
        ayanamsa: input.ayanamsa,
      }).planets.find((p) => p.id === 'moon')!.tropicalSign;
    const [early, late] = [at(-0.5), at(0.5)];
    if (early.id !== late.id) {
      moonSign = early;
      moonBasis = `Ay o gün ${early.nameTr} burcundan ${late.nameTr} burcuna geçti`;
      feeling = eitherOf(FEELING[early.id], FEELING[late.id]);
      moonElements = [...new Set([early.element, late.element])];
      limits = eitherOf(LIMITS[early.element], LIMITS[late.element]);
      notes.push('Doğum saati bilinmediği için Ay burcu kesin değil. Hangisi tanıdık geliyorsa onu dikkate al.');
    }
    notes.push('Doğum saati bilinmediği için yükselen burç ve evler kullanılmadı.');
  }

  const section = (id: ChildSection['id'], title: string, [text, avoid]: [string, string], tryThis: string, basis: string): ChildSection => ({
    id, title, text, tryThis, avoid, basis,
  });
  const byElement = (id: PlanetId, table: Record<Element, [string, string]>) => table[planet(id).tropicalSign.element];
  const tip = (id: keyof typeof AGE_TIPS, elements: Element[]) => elements.map((e) => AGE_TIPS[id][e][band]).join(' ');
  const tipOf = (id: keyof typeof AGE_TIPS, from: PlanetId) => tip(id, [planet(from).tropicalSign.element]);
  const basisOf = (id: PlanetId) => `${planet(id).nameTr} ${planet(id).tropicalSign.nameTr} burcunda`;
  const learning = LEARNING[planet('mercury').tropicalSign.id];

  const sections = [
    section('feeling', 'Duygusu ve ihtiyacı', feeling, tip('feeling', moonElements), moonBasis),
    section('learning', 'Nasıl öğrenir', [learning, 'Hızını kardeşiyle ya da arkadaşıyla kıyaslama.'], tipOf('learning', 'mercury'), basisOf('mercury')),
    section('friends', 'Arkadaşlık', byElement('venus', FRIENDS), tipOf('friends', 'venus'), basisOf('venus')),
    section('energy', 'Enerjisi ve hareketi', byElement('mars', ENERGY), tipOf('energy', 'mars'), basisOf('mars')),
    section('limits', 'Kural ve sınır', limits, tip('limits', moonElements), moonBasis),
    section('joy', 'Onu neşelendiren', byElement('sun', JOY), tipOf('joy', 'sun'), basisOf('sun')),
  ];
  if (!timeUnknown) {
    const [text, tryThis, avoid] = RHYTHM[chart.ascendant.sign.modality];
    sections.push(
      section('rhythm', 'Yeni bir ortama girerken', [text, avoid], band === 0 ? RHYTHM_BABY : tryThis, `Yükselen ${chart.ascendant.sign.nameTr}`)
    );
  }

  return {
    name: input.name.trim().split(/\s+/)[0] || 'Çocuğun',
    age,
    summary: `${feeling[0]} ${learning}`,
    traits: traitsOf(chart, timeUnknown),
    sections,
    talkTitle: band === 0 ? 'Bu hafta izleyeceğin üç şey' : 'Yaşına uygun üç soru',
    talk: TALK.find(([until]) => age <= until)![1],
    notes,
  };
}
