import type { ZodiacSignId } from '../types';
import type { HdCenterId, HumanDesignDossier } from '../services/humanDesignEngine';

export type SystemId = 'western' | 'numerology' | 'hd' | 'enneagram' | 'ebced' | 'iching' | 'vedic' | 'chinese' | 'maya' | 'nucum';

export interface SystemGuide {
  id: SystemId;
  name: string;
  /** What a person would open this system for. */
  answers: string;
  origin: string;
  method: string;
  limit: string;
}

export const SYSTEM_GUIDES: SystemGuide[] = [
  {
    id: 'western',
    name: 'Batı Astrolojisi',
    answers: 'Nasıl birisin ve bugün gökyüzü sana ne yapıyor?',
    origin: 'Kökleri Babil gök kayıtlarına uzanır, bugünkü biçimini yaklaşık iki bin yıl önce Helenistik dönemde aldı.',
    method: 'Doğduğun an ve yer için Güneş, Ay ve gezegenlerin yeri hesaplanır. Burçlar karakteri, evler hayatın alanlarını, açılar ise bunların birbirini nasıl etkilediğini anlatır.',
    limit: 'Yükselen burç yaklaşık iki saatte bir değişir. Doğum saatin yanlışsa evler ve yükselen de yanlış çıkar.',
  },
  {
    id: 'vedic',
    name: 'Hint Astrolojisi',
    answers: 'Hangi gezegenin dönemindesin ve bu ne zaman bitiyor?',
    origin: 'Hindistan’ın yaşayan geleneğidir, adı Jyotish, yani ışık bilgisidir. Güneş’ten çok Ay’a bakar.',
    method: 'Gökyüzü burçlara göre değil, arkadaki yıldızlara göre ölçülür. Ay’ın doğduğun andaki yıldızı bulunur; bu yıldız 120 yıllık dönem sırasını başlatır.',
    limit: 'Burçların başlangıcı için birkaç ayrı ölçü vardır, en yaygını Lahiri’dir. Ölçü değişirse dönem tarihleri de kayar.',
  },
  {
    id: 'chinese',
    name: 'Çin Astrolojisi',
    answers: 'Hangi unsursun ve bu yıl sana nasıl davranıyor?',
    origin: 'BaZi, yani “sekiz işaret”, bugünkü biçimini Çin’de Tang ve Song dönemlerinde aldı. Hayvan burcu bunun sekizde biridir.',
    method: 'Doğum yılın, ayın, günün ve saatin birer çift işarete çevrilir. Günün işareti seni, ötekiler çevreni anlatır.',
    limit: 'Yılın ve günün ne zaman başladığı konusunda ekoller ayrılır. Şubat başında ya da gece yarısına yakın doğanlarda sonuç değişebilir.',
  },
  {
    id: 'maya',
    name: 'Maya Takvimi',
    answers: 'Hangi günün işaretini taşıyorsun, bugün ne işe yarar?',
    origin: '260 günlük kutsal sayım en az iki bin yıldır kullanılır. Guatemala’daki K’iche’ Mayaları bugün de bu sayımı tutar.',
    method: 'On üç sayı ile yirmi gün işareti birlikte döner. Gezegene bakmaz, yalnız günleri sayar. Bu yüzden doğum saati gerekmez.',
    limit: 'Günlerin anlamı köyden köye değişir. Buradaki anlamlar Smithsonian’ın K’iche’ kaynaklı listesinden sadeleştirildi.',
  },
  {
    id: 'nucum',
    name: 'Müneccim Geleneği',
    answers: 'Ömrünün hangi dönemindesin ve bugün hangi saat uygun?',
    origin: 'Osmanlı sarayında müneccimbaşı takvim hazırlar, önemli işler için uygun saati seçerdi. Bilgisi Ebû Ma’şer ve Bîrûnî’ye dayanır.',
    method: 'Üç hesap birleşir: ömrü gezegenlere paylaştıran firdaria, Ay’ın 28 menzili ve günün gezegen saatleri.',
    limit: 'Menziller her kaynakta aynı işe uygun görülmez. Saatler doğduğun şehre göredir; başka yerdeysen birkaç dakika ile birkaç saat oynar.',
  },
  {
    id: 'numerology',
    name: 'Numeroloji',
    answers: 'Hangi dönemdesin, neye başlamalı ve neyi bitirmelisin?',
    origin: 'Sayılara anlam verme geleneği Pisagor’a bağlanır. Bugün kullanılan harf tablosu 20. yüzyılın başında yaygınlaştı.',
    method: 'Doğum tarihin ve isminin harfleri sayıya çevrilir, tek haneye inene kadar toplanır. Adının her kelimesi ayrı hesaplanır, sonra toplanır. 11, 22 ve 33 ana sayıdır, olduğu gibi bırakılır.',
    limit: 'İsim sayısı, yazdığın isme göre değişir. Yöntem doğumda verilen tam adı esas alır; soyadın sonradan değiştiyse bugünkü adın ayrıca hesaplanır.',
  },
  {
    id: 'hd',
    name: 'Human Design',
    answers: 'Nasıl karar vermelisin ve enerjini nerede boşa harcıyorsun?',
    origin: '1987’de Ra Uru Hu tarafından kuruldu. Astrolojiyi, I Ching’in 64 heksagramını, Kabala’yı ve çakra düşüncesini birleştirir.',
    method: 'Gezegenlerin doğduğun andaki ve Güneş 88 derece gerideyken, yani yaklaşık üç ay önceki yerleri 64 kapıya yerleştirilir. Bir kanalın iki kapısı da doluysa bağladığı merkezler tanımlı olur.',
    limit: 'Doğum saatine duyarlıdır. Birkaç saatlik hata tipini ve otoriteni değiştirebilir.',
  },
  {
    id: 'enneagram',
    name: 'Enneagram',
    answers: 'Seni içten içe ne yönetiyor, sıkışınca ne yapıyorsun?',
    origin: 'Dokuz tipli bugünkü biçimini 20. yüzyılın ikinci yarısında Oscar Ichazo ve Claudio Naranjo geliştirdi.',
    method: 'Doğum tarihine bakmaz. Tipini korkun, isteğin ve sıkıştığında verdiğin tepki belirler. Oklar, zorlanınca ve rahatlayınca hangi tipe benzediğini gösterir.',
    limit: 'Tipini en iyi sen tanırsın. 104 çalışmayı inceleyen bir derleme, Enneagram testlerinin güvenilirliği için karışık sonuç buldu; kanat ve ok bilgisini destekleyen araştırma ise az. Sonucu bir etiket değil, bir ayna olarak kullan.',
  },
  {
    id: 'ebced',
    name: 'Ebced',
    answers: 'İsmin hangi sayıyı ve hangi unsuru taşıyor?',
    origin: 'Arap harflerinin sayı değerine dayanır. Osmanlı şairleri önemli olayların yılını bu hesapla dizelere gizlerdi; buna tarih düşürme denir.',
    method: 'Öz adındaki her harf Arap alfabesindeki karşılığının değerini alır ve toplanır. Toplamın 12’ye bölümünden kalan burcu, 9’a bölümünden kalan kök sayıyı verir.',
    limit: 'Soyadın katılmaz, çünkü bu gelenek soyadından eskidir. Latin harfleriyle yazılan bir ismin Arapça yazımı kesin değildir. Burada her harf için en yakın karşılık alınır, eski yazımla sonuç farklı çıkabilir.',
  },
  {
    id: 'iching',
    name: 'I Ching',
    answers: 'Aklındaki tek soruya bugün hangi açıdan bakmalısın?',
    origin: 'Yaklaşık üç bin yıllık Çin metni Değişimler Kitabı’dır. 64 heksagramın her biri bir durumu anlatır.',
    method: 'Üç para altı kez atılır ve her atış alttan yukarı bir çizgi olur. Toplam 6 ya da 9 gelirse çizgi değişir ve ikinci bir heksagram doğar.',
    limit: 'Sonuç haritandan değil, o anki atıştan gelir. Aynı soruyu arka arkaya sormak cevabı netleştirmez, karıştırır.',
  },
];

/** What a sign adds when the Sun, the Moon or the ascendant stands in it. */
export const SIGN_ROLES: Record<ZodiacSignId, { sun: string; moon: string; asc: string }> = {
  aries: {
    sun: 'Beklemek seni yorar. Başlatan sen olduğunda gücün yerine gelir.',
    moon: 'Çabuk parlar, çabuk sönersin. Kırıldığını önce öfke olarak gösterirsin.',
    asc: 'İnsanlar seni doğrudan ve cesur bulur, bazen de aceleci.',
  },
  taurus: {
    sun: 'Güven duyduğun yerde büyürsün. Acele ettirildiğinde inatlaşırsın.',
    moon: 'Seni düzen, iyi yemek ve tanıdık yüzler sakinleştirir. Ani değişim huzurunu kaçırır.',
    asc: 'İlk izlenimin sakin ve güvenilir. Seni yerinden oynatmak zordur.',
  },
  gemini: {
    sun: 'Merak ettikçe canlanırsın. Tek bir işe kapanınca dağılırsın.',
    moon: 'Duygunu konuşarak anlarsın. Konuşacak kimse yoksa kafanda döndürürsün.',
    asc: 'Konuşkan ve kıvrak görünürsün. İnsanlar seninle kolay sohbet açar.',
  },
  cancer: {
    sun: 'Sahiplendiğin insanlar için çok güçlüsün. Kendin için istemekte zorlanırsın.',
    moon: 'Her şeyi hisseder ve kolay unutmazsın. Güvenmediğin yerde kabuğuna çekilirsin.',
    asc: 'Yumuşak ve koruyucu görünürsün, ama hemen açılmazsın.',
  },
  leo: {
    sun: 'Emeğinin görülmesine ihtiyacın var. Takdir edildiğinde herkesi ısıtırsın.',
    moon: 'Sevildiğini duymak istersin. Önemsenmediğinde gururun konuşur.',
    asc: 'Girdiğin yerde fark edilirsin. İnsanlar senden önce sıcaklık, sonra liderlik bekler.',
  },
  virgo: {
    sun: 'Bir şeyi düzeltmek sana iyi gelir. Kusura takılınca bütünü gözden kaçırırsın.',
    moon: 'Kaygını iş yaparak yatıştırırsın. Kendine başkalarından daha sert davranırsın.',
    asc: 'Dikkatli ve ölçülü görünürsün. İnsanlar sana ayrıntıyı emanet eder.',
  },
  libra: {
    sun: 'Denge ve adalet seni ayakta tutar. Kimseyi kırmamak için kararını geciktirirsin.',
    moon: 'Kavga ortamı seni hemen yorar. Huzur için sustuğun şeyler içinde birikir.',
    asc: 'Nazik ve uyumlu görünürsün. İnsanlar aralarını bulmanı bekler.',
  },
  scorpio: {
    sun: 'Yüzeyde kalamazsın, ya tam girersin ya hiç. Güvenin kırılırsa kapıyı kapatırsın.',
    moon: 'Çok derin hissedersin ama az belli edersin. Kuşku başlayınca kanıt ararsın.',
    asc: 'Az konuşup çok gözlersin. İnsanlar ağırlığını hemen hisseder.',
  },
  sagittarius: {
    sun: 'Ufkun daralınca keyfin kaçar. Yeni yer, yeni bilgi ve açık söz seni besler.',
    moon: 'Sıkıntıdan gülerek ya da uzaklaşarak çıkarsın. Kısıtlanmak seni huzursuz eder.',
    asc: 'Açık sözlü ve neşeli görünürsün. Bazen sözün niyetinden önce gider.',
  },
  capricorn: {
    sun: 'Uzun yolu göze alırsın. Dinlenmeyi hak edilmesi gereken bir şey sanırsın.',
    moon: 'Duygunu kontrol altında tutarsın. Yardım istemek sana zor gelir.',
    asc: 'Ciddi ve olgun görünürsün. İnsanlar sana erken sorumluluk verir.',
  },
  aquarius: {
    sun: 'Kendi fikrinle yaşamak istersin. Kalıba sokulduğunda uzaklaşırsın.',
    moon: 'Duyguna dışarıdan bakarsın. Yakınların bunu soğukluk sanabilir.',
    asc: 'Farklı ve biraz mesafeli görünürsün. İnsanlar seni kolay unutmaz.',
  },
  pisces: {
    sun: 'Sezgin ve hayal gücün kuvvetli. Sınır koymadığında başkasının yükünü taşırsın.',
    moon: 'Ortamın duygusunu sünger gibi çekersin. Yalnız kalmadan neyin sana ait olduğunu bilemezsin.',
    asc: 'Yumuşak ve biraz dalgın görünürsün. İnsanlar sana kolay içini döker.',
  },
};

export const HD_TYPE_REASON: Record<HumanDesignDossier['energyType'], string> = {
  Manifestör: 'Sakral merkezin açık, ama bir motor merkezin boğazına bağlı. Bu yüzden tipin Manifestör.',
  Jeneratör: 'Sakral merkezin tanımlı, ama boğazına bağlanan bir motor yok. Bu yüzden tipin Jeneratör.',
  'Manifesting Jeneratör': 'Sakral merkezin tanımlı ve bir motor merkezin boğazına bağlı. Bu yüzden tipin Manifesting Jeneratör.',
  Projektör: 'Sakral merkezin açık ve boğazına bağlanan bir motor yok. Bu yüzden tipin Projektör.',
  Reflektör: 'Dokuz merkezinin hepsi açık. Bu yüzden tipin Reflektör.',
};

/** How a center behaves when a full channel keeps it steady, and when it is open to others. */
export const HD_CENTER_GUIDE: Record<HdCenterId, { defined: string; open: string }> = {
  head: {
    defined: 'Kafanda hep bir soru var. Her soruyu cevaplamak zorunda değilsin.',
    open: 'Başkalarının sorularını dert edinirsin. "Bu gerçekten benim meselem mi?" diye sor.',
  },
  ajna: {
    defined: 'Düşünme biçimin sabittir. Fikrini değiştirmek için zamana ihtiyacın olur.',
    open: 'Her görüşü anlayabilirsin. Emin görünmek zorunda değilsin.',
  },
  throat: {
    defined: 'Kendine özgü, tutarlı bir ifade tarzın var. Sözün iz bırakır.',
    open: 'Fark edilmek için fazla konuşabilirsin. Sorulduğunda konuşunca daha çok dinlenirsin.',
  },
  g: {
    defined: 'Kim olduğunu ve yönünü içten bilirsin. Seni yolundan çevirmek zordur.',
    open: 'Yönünü bulunduğun yer ve insanlar belirler. Mekân sana iyi gelmiyorsa kal diye zorlama.',
  },
  heart: {
    defined: 'Söz verince arkasında durursun. Dinlenmeden yeni söz verme.',
    open: 'Kendini kanıtlamak için söz verip yorulursun. Kanıtlayacak bir şeyin yok.',
  },
  sacral: {
    defined: 'Sevdiğin işte uzun süre dayanırsın. Sevmediğin işte çabuk sönersin.',
    open: 'Başkalarının enerjisini alıp fazla çalışırsın. Yorulmadan önce bırak.',
  },
  spleen: {
    defined: 'İçine doğan ilk uyarı güvenilirdir ve bir kez gelir. Onu ertelersen kaçırırsın.',
    open: 'Sana iyi gelmeyen kişiye ya da düzene güven için tutunabilirsin. Alışkanlığı güvenlik sanma.',
  },
  solar: {
    defined: 'Duygun dalga dalga gelir. Tepe ya da dip anında karar verme.',
    open: 'Ortamdaki duyguyu büyütüp kendininmiş gibi yaşarsın. Kavgadan kaçmak için susma.',
  },
  root: {
    defined: 'Baskı altında kendi temponu koruyabilirsin.',
    open: 'İşi bitirip kurtulmak için acele edersin, sonra yenisi gelir. Acele başkasının olabilir.',
  },
};

/** What a channel does while it runs, keyed by its gates as listed in HD_CHANNELS. */
export const HD_CHANNEL_GUIDE: Record<string, string> = {
  '64-47': 'eski anılar anlam kazanır, taşlar yerine oturur',
  '61-24': 'bir konu durup dururken aklında netleşir',
  '63-4': 'kuşku duyduğun şeye mantıklı bir cevap ararsın',
  '17-62': 'fikrini ayrıntı ve örnekle anlatırsın',
  '43-23': 'kendine özgü bir görüşü başkalarına açıklarsın',
  '11-56': 'anlatacak hikâyen ve paylaşacak fikrin çoğalır',
  '16-48': 'tekrar ettikçe ustalaşır, becerini gösterirsin',
  '20-57': 'o an sezdiğini hemen söylersin',
  '20-34': 'düşünmeden işe girişir, çok şey bitirirsin',
  '20-10': 'olduğun gibi davranmak ve bunu söylemek kolaylaşır',
  '31-7': 'insanlar yön göstermeni bekler',
  '8-1': 'yaptığın özgün iş dikkat çeker',
  '33-13': 'insanlar sırrını açar, sen de geçmişten ders çıkarırsın',
  '45-21': 'para ve yönetim konusunda kontrolü eline almak istersin',
  '12-22': 'havandaysan sözün çok etkiler, değilsen susmak iyidir',
  '35-36': 'yeni bir deneyim ararsın, duygusu da yoğun olur',
  '10-57': 'bedenin sana neyin doğru olduğunu anında söyler',
  '10-34': 'kendi bildiğin yolda yürümekte ısrar edersin',
  '25-51': 'seni sarsan bir şey cesaretini ortaya çıkarır',
  '15-5': 'kendi ritmini bulur, çevreni de ona uydurursun',
  '2-14': 'emeğin ve paran doğru yöne akar',
  '46-29': 'evet dediğin işe tüm gövdenle girersin',
  '57-34': 'içgüdün ve gücün aynı anda çalışır, hızlı tepki verirsin',
  '50-27': 'birini koruma ve ona bakma isteğin artar',
  '44-26': 'insanların ne istediğini sezer, ikna edersin',
  '32-54': 'yükselme isteğin artar, kalıcı olanı seçersin',
  '28-38': 'uğruna mücadele etmeye değer olanı ararsın',
  '18-58': 'aksayan şeyi görür ve düzeltmek istersin',
  '37-40': 'aile ve dostluk içinde al-ver dengesi öne çıkar',
  '59-6': 'biriyle aranızdaki duvar kolay iner',
  '53-42': 'başladığın şeyi sonuna kadar götürmek istersin',
  '60-3': 'tıkanan bir konuda ani bir yenilik doğar',
  '52-9': 'yerinde durup tek işe odaklanabilirsin',
  '19-49': 'kimin sana ihtiyacı olduğunu ve kimin sınırı aştığını hissedersin',
  '39-55': 'duygun hızlı değişir, içinden yaratıcılık da çıkar',
  '41-30': 'yeni bir şey yaşama arzun kabarır',
};

/** Lines of a trigram, bottom to top, 1 for an unbroken line. */
export const TRIGRAMS: Record<string, { name: string; meaning: string }> = {
  '111': { name: 'Gök', meaning: 'güç ve başlatma' },
  '000': { name: 'Yer', meaning: 'kabul ve sabır' },
  '100': { name: 'Gök gürültüsü', meaning: 'sarsıntı ve hareket' },
  '010': { name: 'Su', meaning: 'risk ve derinlik' },
  '001': { name: 'Dağ', meaning: 'durma ve sınır' },
  '011': { name: 'Rüzgâr', meaning: 'yavaş ve sürekli etki' },
  '101': { name: 'Ateş', meaning: 'netlik ve görünürlük' },
  '110': { name: 'Göl', meaning: 'keyif ve açık söz' },
};

/** The planet of each weekday in the old tradition, Sunday first, and what the day was used for. */
export const DAY_RULERS: { day: string; planet: string; use: string }[] = [
  { day: 'Pazar', planet: 'Güneş', use: 'görünür olmak ve kendi kararını söylemek' },
  { day: 'Pazartesi', planet: 'Ay', use: 'ev, aile ve dinlenme' },
  { day: 'Salı', planet: 'Mars', use: 'zor işe girişmek ve cesaret isteyen konuşma' },
  { day: 'Çarşamba', planet: 'Merkür', use: 'yazışma, evrak ve pazarlık' },
  { day: 'Perşembe', planet: 'Jüpiter', use: 'başvuru, eğitim ve destek istemek' },
  { day: 'Cuma', planet: 'Venüs', use: 'gönül almak ve güzelleştirmek' },
  { day: 'Cumartesi', planet: 'Satürn', use: 'düzen kurmak ve yarım işi bitirmek' },
];
