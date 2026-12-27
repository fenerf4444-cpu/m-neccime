import type { BirthInput, PlanetId, ZodiacSignId } from '../../types';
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
  sections: ChildSection[];
  talk: string[];
  notes: string[];
}

const FEELING: Record<ZodiacSignId, [string, string, string]> = {
  aries: ['Duygusu hızlı gelir, hızlı geçer. Önce hareket eder, sonra ne hissettiğini anlar.', 'Önce biraz hareket etmesine izin ver, sonra konuş.', '“Hemen sakinleş” demek onu daha çok yorabilir.'],
  taurus: ['Tanıdık düzen, tanıdık kucak ve tanıdık yemek ona güven verir.', 'Değişikliği bir gün önceden anlat.', 'Acele ettirmek inadını artırabilir.'],
  gemini: ['Duygusunu konuşarak ya da soru sorarak gösterebilir.', '“Bugünün en komik anı neydi?” gibi küçük bir soruyla başla.', 'Çok soru sormasını yaramazlık sanma.'],
  cancer: ['Yakınlık ve ev onun için önemlidir. Kırıldığında içine çekilebilir.', 'Yanında sessizce otur, anlatmasını bekle.', 'Ağlamasını küçümseme.'],
  leo: ['Görülmek ve beğenilmek ona iyi gelir.', 'Sonucu değil, gösterdiği çabayı isim vererek öv.', 'Başkalarının yanında eleştirme.'],
  virgo: ['Küçük ayrıntılara takılabilir, hata yapmaktan çekinebilir.', '“Yanlış yapmak öğrenmenin parçası” de ve kendi hatanı anlat.', 'Yaptığı işi onun gözü önünde düzeltme.'],
  libra: ['Evde ses yükselince ilk etkilenenlerden biri olabilir.', 'İki seçenek sun, seçimini birlikte konuşun.', 'Onu iki kişi arasında bırakma.'],
  scorpio: ['Güçlü hisseder ama hemen anlatmayabilir.', '“Hazır olduğunda dinlerim” de ve sözünü tut.', 'Sırrını başkasına anlatma.'],
  sagittarius: ['Neşe, oyun ve açık hava onu toparlar.', 'Zor bir günün ardından birlikte dışarı çıkın.', 'Gereğinden uzun nasihat verme.'],
  capricorn: ['Yaşından olgun görünebilir, yardım istemeyi unutabilir.', 'İstemese de küçük bir destek öner.', '“Sen artık büyüdün” diyerek yük verme.'],
  aquarius: ['Kendi yöntemini bulmak ister. Üzgünken biraz mesafe isteyebilir.', 'Nedenini açıkla, yöntemi ona bırak.', 'Farklı oluşuyla dalga geçilmesine izin verme.'],
  pisces: ['Ortamın havasını kolayca hisseder. Hayal kurmak onu dinlendirir.', 'Yatmadan önce sakin bir masal ya da müzik zamanı ayır.', '“Abartıyorsun” demekten kaçın.'],
};

const LEARNING: Record<ZodiacSignId, [string, string]> = {
  aries: ['Kısa ve hareketli denemelerle daha kolay öğrenir.', 'Çalışmayı 10-15 dakikalık parçalara böl.'],
  taurus: ['Dokunarak ve tekrar ederek öğrenir. Yavaş başlar, kalıcı öğrenir.', 'Aynı konuyu farklı günlerde kısa kısa tekrar edin.'],
  gemini: ['Merakı çabuk uyanır, çabuk da başka yere geçebilir.', 'Öğrendiğini sana bir hikâye gibi anlatmasını iste.'],
  cancer: ['Sevdiği kişiden ve hikâyelerden daha kolay öğrenir.', 'Konuyu ailenizden bir anıyla bağla.'],
  leo: ['Gösterebileceği bir şey ortaya çıkarmak onu heveslendirir.', 'Küçük bir ev sunumu hazırlatın.'],
  virgo: ['Adım adım ve düzenli anlatımı sever.', 'Yapılacakları birlikte üç maddeye indirin.'],
  libra: ['Biriyle birlikte çalışınca daha istekli olabilir.', 'Bir arkadaşıyla ya da seninle eşli çalışsın.'],
  scorpio: ['Merak ettiği konuda derine iner.', 'Tek bir konuyu seçip sonuna kadar araştırmasına izin ver.'],
  sagittarius: ['Büyük resmi ve “neden”i duyunca ilgisi artar.', 'Önce bu bilginin nerede işe yaradığını anlat.'],
  capricorn: ['Net hedef ve görünür ilerleme ister.', 'Bitirdiği adımları işaretleyeceği bir çizelge yapın.'],
  aquarius: ['Deney yapmak ve kendi yolunu bulmak ister.', 'Aynı sonuca giden iki farklı yol denemesine izin verin.'],
  pisces: ['Resim, müzik ve hayal gücüyle öğrenir.', 'Konunun resmini çizmesini iste.'],
};

const FRIENDS: Record<Element, [string, string, string]> = {
  Ateş: ['Oyunu başlatan taraf olmayı sevebilir.', 'Sıra bekleme oyunları oynayın.', 'Her oyunu kazanması gerekmediğini kızmadan göster.'],
  Toprak: ['Az ama tanıdık arkadaşla rahat eder.', 'Kalabalık yerine bir arkadaşını eve çağırın.', 'Hemen kaynaşmasını bekleme.'],
  Hava: ['Konuşarak arkadaş edinir, farklı insanları merak eder.', 'Bir arkadaşına küçük bir not ya da resim hazırlasın.', 'Bir günde çok plan yapıp onu yorma.'],
  Su: ['Yakın bağ kurar, bir söze uzun süre üzülebilir.', 'Kırıldığında ne duymak istediğini sor.', 'Küslüğü onun yerine hemen çözmeye çalışma.'],
};
const ENERGY: Record<Element, [string, string, string]> = {
  Ateş: ['Enerjisi dışa dönüktür, durmak ona zor gelebilir.', 'Her gün koşup oynayacağı bir zaman ayır.', 'Enerjisini ceza ile bastırma.'],
  Toprak: ['Enerjisini yavaş ve dayanıklı kullanır.', 'Yapı, bahçe, mutfak gibi elle yapılan işler verin.', 'Tempo için başkasıyla kıyaslama.'],
  Hava: ['Zihni bedeninden hızlı yorulabilir.', 'Ekransız, sakin bir mola saati belirleyin.', 'Aynı anda üç iş verme.'],
  Su: ['Gücü ruh hâline göre değişebilir.', 'Yüzme, dans ya da müzik eşliğinde hareket deneyin.', 'İsteksiz gününü tembellik sayma.'],
};
const LIMITS: Record<Element, [string, string, string]> = {
  Ateş: ['Kuralı, nedenini bilirse daha kolay kabul eder.', 'Kısa ve net konuş, seçeneği iki ile sınırla.', 'Bağırarak yarışa girme.'],
  Toprak: ['Tutarlı kural ona güven verir.', 'Aynı kuralı her gün aynı biçimde uygula.', 'Kuralı bir gün koyup bir gün kaldırma.'],
  Hava: ['Kuralı konuşmak ve soru sormak ister.', 'Bir ev kuralını birlikte yazın.', '“Çünkü ben öyle dedim” ile bitirme.'],
  Su: ['Ses tonuna, söylenen sözden çok tepki verebilir.', 'Sınırı sakin bir sesle koy, sonra yakınlık göster.', 'Küserek ya da sevgini çekerek ceza verme.'],
};
const JOY: Record<Element, [string, string, string]> = {
  Ateş: ['Denemek, keşfetmek ve cesaret göstermek onu parlatır.', 'Bu hafta ilk kez yapacağı küçük bir şey seçsin.', 'Başarısını hemen daha büyüğüyle değiştirme.'],
  Toprak: ['Elle tutulur bir şey yapıp bitirmek ona güven verir.', 'Birlikte bir şey ekin ya da yapın.', 'Yarım kalan işini onun yerine bitirme.'],
  Hava: ['Sormak, anlatmak ve icat etmek onu canlandırır.', 'Bir “merak defteri” tutun.', 'Sorusunu “sonra” deyip unutma.'],
  Su: ['Hayal kurmak, bakım vermek ve sanat onu besler.', 'Duygusuna uygun bir şarkı ya da resim seçsin.', 'Hassaslığını eksiklik gibi anlatma.'],
};
const RHYTHM: Record<'Öncü' | 'Sabit' | 'Değişken', [string, string, string]> = {
  Öncü: ['Yeni ortama kendi başlatırsa daha kolay alışır.', 'İlk adımı ona bırak: “Önce hangisini yapalım?”', 'Kararı tümüyle onun yerine verme.'],
  Sabit: ['Yeni ortama ısınması zaman alabilir.', 'Yeni yeri önceden gezin, tanıdık bir eşya götürün.', 'Sabırsız davranıp zorlamaktan kaçın.'],
  Değişken: ['Yeni ortama uyum sağlar, ama çabuk dağılabilir.', 'Günün sonuna sabit bir alışkanlık koyun.', 'Programı her gün değiştirme.'],
};

const TALK: [number, string[]][] = [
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
const eitherOf = (a: [string, string, string], b: [string, string, string]): [string, string, string] => [
  `İki olasılık var. ${a[0]} Ya da: ${b[0]}`,
  `${a[1]} ${b[1]}`,
  `${a[2]} ${b[2]}`,
];

export function buildChildReport(input: BirthInput, now = new Date()): ChildReport {
  const chart = generateWesternChart(input);
  const planet = (id: PlanetId) => chart.planets.find((p) => p.id === id)!;
  const timeUnknown = Boolean(input.timeUnknown);
  const notes: string[] = [];
  const age = Math.max(0, ageOn(input.birthDate, now));

  let moonSign = planet('moon').tropicalSign;
  let moonBasis = `Ay ${moonSign.nameTr} burcunda`;
  let feeling = FEELING[moonSign.id];
  let limits = LIMITS[moonSign.element];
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
      limits = eitherOf(LIMITS[early.element], LIMITS[late.element]);
      notes.push('Doğum saati bilinmediği için Ay burcu kesin değil. Hangisi tanıdık geliyorsa onu dikkate al.');
    }
    notes.push('Doğum saati bilinmediği için yükselen burç ve evler kullanılmadı.');
  }

  const section = (id: ChildSection['id'], title: string, [text, tryThis, avoid]: [string, string, string], basis: string): ChildSection => ({
    id, title, text, tryThis, avoid, basis,
  });
  const byElement = (id: PlanetId, table: Record<Element, [string, string, string]>) => table[planet(id).tropicalSign.element];
  const basisOf = (id: PlanetId) => `${planet(id).nameTr} ${planet(id).tropicalSign.nameTr} burcunda`;
  const learning = LEARNING[planet('mercury').tropicalSign.id];

  const sections = [
    section('feeling', 'Duygusu ve ihtiyacı', feeling, moonBasis),
    section('learning', 'Nasıl öğrenir', [...learning, 'Hızını kardeşiyle ya da arkadaşıyla kıyaslama.'], basisOf('mercury')),
    section('friends', 'Arkadaşlık', byElement('venus', FRIENDS), basisOf('venus')),
    section('energy', 'Enerjisi ve hareketi', byElement('mars', ENERGY), basisOf('mars')),
    section('limits', 'Kural ve sınır', limits, moonBasis),
    section('joy', 'Onu neşelendiren', byElement('sun', JOY), basisOf('sun')),
  ];
  if (!timeUnknown) {
    sections.push(
      section('rhythm', 'Yeni bir ortama girerken', RHYTHM[chart.ascendant.sign.modality], `Yükselen ${chart.ascendant.sign.nameTr}`)
    );
  }

  return {
    name: input.name.trim().split(/\s+/)[0] || 'Çocuğun',
    age,
    summary: `${feeling[0]} ${learning[0]}`,
    sections,
    talk: TALK.find(([until]) => age <= until)![1],
    notes,
  };
}
