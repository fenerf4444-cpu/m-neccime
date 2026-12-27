// Complete Pythagorean & Turkish-letter Numerology Mastery Engine
// The name is read the way worldnumerology.com (Hans Decoz) teaches it: name at birth, every word
// reduced on its own, 11, 22 and 33 kept. The name in use today is a separate, minor number.
// Computes: Life Path, Expression, Soul Urge, Personality, Maturity, Birth Day Gift,
// Karmic Debts (13, 14, 16, 19), Missing Name Traits (1-9), 4 Pinnacles & Challenges by age,
// and dynamic Personal Year / Personal Month / Personal Day energies — all translated to everyday Turkish.

import { plainLetter, readName, type NameInput } from './nameService';

export interface NameWord {
  role: 'given' | 'surname';
  letters: { ch: string; value: number; isVowel: boolean }[];
  sum: number;
  number: number;
}

/** The working behind the name numbers, word by word. */
export interface NameNumbers {
  /** The name at birth: given names, then the surname. */
  words: NameWord[];
  /** Sum of the numbers of the words, before the last reduction. */
  total: number;
  given: { text: string; number: number; story: string };
  surname: { text: string; number: number; story: string } | null;
  /** The number of the name in use today, when the surname has changed since birth. */
  current: { text: string; number: number } | null;
  isSplitKnown: boolean;
}

export interface NumerologyDossier {
  /** The name numbers are null when there is no name to read. */
  numbers: {
    lifePath: number;
    expression: number | null;
    soulUrge: number | null;
    personality: number | null;
    personalYear: number;
    personalMonth: number;
    personalDay: number;
  };
  lifePathArchetype: string;
  lifePathStory: string;
  nameExpressionStory: string;
  soulUrgeStory: string;
  personalityStory: string;
  maturityStory: string;
  birthDayGiftStory: string;
  karmicDebts: string[];
  /** False while the name or the surname is unknown; an empty `missingNumbers` then proves nothing. */
  isNameWhole: boolean;
  missingNumbers: number[];
  /** One line for each missing number, in the same order. */
  missingTraits: string[];
  activePinnacleStory: string;
  activeChallengeStory: string;
  previousPinnacleStory: string;
  pastPersonalYearStory: string;
  currentPersonalYearStory: string;
  futurePersonalYearStory: string;
  personalMonthStory: string;
  personalDayStory: string;
  personalYearTag: string;
  personalMonthTag: string;
  personalDayTag: string;
  matrixCounts: Record<number, number>;
  name: NameNumbers | null;
  currentCycleNature: 'atılgangiriş' | 'sabırbekleyiş' | 'sınavvedüzen' | 'değişimfırtınası' | 'hasatvegüç' | 'kapanışveeleme';
  numerologyShadowWarning: string;
}

const CYCLE_SHADOW_WARNINGS: Record<number, string> = {
  1: 'Sabırsızlık ve kimseyi dinlemeden tek başına fevri karar alıp köprüleri yakma riski var.',
  2: 'Kararsızlıkta boğulup başkalarının gönlünü hoş etmek uğruna kendi hakkını yedirme riski var.',
  3: 'Dağılma, gereksiz konuşma veya dedikoduya kapılıp asıl hedefi ıskalama ihtimali yüksek.',
  4: 'Aşırı inat, değişime direnç ve bitmek bilmeyen iş yükü yüzünden tükenmişlik tehlikesi belirgin.',
  5: 'Düşünmeden ani ayrılık, harcama savurganlığı ve verilen sözde duramama riski çok yüksek.',
  6: 'Aile veya sevgili yükünü tek başına sırtlanıp karşılığını alamayınca içten içe öfke biriktirme riski var.',
  7: 'Fazla içe kapanıp kuruntu üretme, insanlara güvenemeyip soğuk duvar örme eğilimi ağır basar.',
  8: 'Kontrol hırsı, para veya güç kavgasına girip yakınlarla sert sürtüşme yaşama riski var.',
  9: 'Eski defterleri kapatamadığın için yeni gelen şansları kendi elinle itme ve gereksiz fedakarlık riski var.',
};

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function sumDigits(val: number): number {
  return String(Math.abs(Math.floor(val)))
    .split('')
    .reduce((acc, d) => acc + Number(d), 0);
}

function reduceWithKarmic(num: number, keepMaster = true): { final: number; karmicDebt?: number } {
  let n = Math.abs(Math.floor(num));
  let karmicDebt: number | undefined;
  while (n > 9) {
    if (n === 13 || n === 14 || n === 16 || n === 19) {
      karmicDebt = n;
    }
    if (keepMaster && (n === 11 || n === 22 || n === 33)) {
      return { final: n, karmicDebt };
    }
    n = sumDigits(n);
  }
  return { final: n === 0 ? 9 : n, karmicDebt };
}

function reduceSimple(num: number, keepMaster = false): number {
  return reduceWithKarmic(num, keepMaster).final;
}

function mapCycleNature(curYear: number): NumerologyDossier['currentCycleNature'] {
  if (curYear === 1 || curYear === 3) return 'atılgangiriş';
  if (curYear === 2 || curYear === 6) return 'sabırbekleyiş';
  if (curYear === 4) return 'sınavvedüzen';
  if (curYear === 5) return 'değişimfırtınası';
  if (curYear === 8) return 'hasatvegüç';
  return 'kapanışveeleme';
}

const LIFE_PATH_MEANINGS: Record<number, { archetype: string; story: string }> = {
  1: {
    archetype: 'Öncü ve Tek Başına Yol Açan Ruh',
    story: 'Kimsenin arkasında durmaya gelemezsin; kendi kararını kendin verdiğin an şansın açılır.',
  },
  2: {
    archetype: 'Sezgisi Keskin Barış ve Bağ Kurucusu',
    story: 'İnsanların gizli niyetini tek bakışta anlarsın; değer verdiğin kişi için dağı taşı devirirsin.',
  },
  3: {
    archetype: 'Sözü Büyülü, Neşesi Bulaşıcı Anlatıcı',
    story: 'İçindeki yaratıcılığı ve konuşma gücünü sakladığında tıkanırsın; sahneye çıktığında parlıyorsun.',
  },
  4: {
    archetype: 'Sabırla Sağlam Temel Ören Usta',
    story: 'Kolay yoldan değil emeğinle yükselirsin; güvensiz insanı ve yarım işi hayatında barındırmazsın.',
  },
  5: {
    archetype: 'Özgürlüğüne Düşkün Değişim Rüzgarı',
    story: 'Aynı yerde sıkıştığında ruhun söner; yolculuk, hareket ve sürpriz değişiklikler seni diriltir.',
  },
  6: {
    archetype: 'Yuva Kuran, Koruyan ve Güzelleştiren Kalp',
    story: 'Sevdiklerinin yükünü omuzlamaya alışmışsın; ama kendini unuttuğunda kalbin kırılır.',
  },
  7: {
    archetype: 'Perde Arkasını Gören Derin Arayıcı',
    story: 'Söylenene hemen inanmaz, arkasını araştırırsın; kalabalıklar içinde bile kendi iç sesini dinlersin.',
  },
  8: {
    archetype: 'Güç, Para ve İtibar Sınavındaki Yönetici',
    story: 'Büyük oynarsın, küçük hesaplar sana dar gelir; emeğinin karşılığını er ya da geç fazlasıyla alırsın.',
  },
  9: {
    archetype: 'Gönlü Geniş, Eskiyi Kapatıp Yeniyi Başlatan Bilge',
    story: 'İnsanlara kolay kıyamazsın ama bir kere kırıldığında arkana bakmadan kapıyı kapatırsın.',
  },
  11: {
    archetype: 'Rüyaları ve Sezgileri Gerçeğe Çıkan Aydınlatıcı',
    story: 'İlk hissin güçlüdür, onu gerçeklerle tartınca başkalarına da yol gösterirsin.',
  },
  22: {
    archetype: 'Büyük Hayalleri Gerçeğe Çeviren Büyük Kurucu',
    story: 'Küçük hedefler seni oyalamaz; aklına koyduğun büyük planı sabırla gerçeğe dönüştürürsün.',
  },
  33: {
    archetype: 'Şefkati ve Sözüyle İnsanları İyileştiren Rehber',
    story: 'İnsanlar dertlerini gelip sana döker; sevgi ve sorumluluk arasında ince bir denge yürütürsün.',
  },
};

const EXPRESSION_MEANINGS: Record<number, string> = {
  1: 'İsmindeki titreşim seni girişken, sözünün eri ve başkasının emri altında ezilmeyen bir karaktere bürüyor.',
  2: 'İsmin seni ince düşünceli, diplomatik ve uyumu gözeten biri yapıyor; ancak hayır demeyi öğrenmen şart.',
  3: 'İsminin tınısı dikkat çeken bir çekicilik, espri zekası ve kendini kolay ifade etme gücü taşıyor.',
  4: 'İsmin sana güvenilirlik, düzen kurma becerisi ve zor zamanlarda herkesin aradığı sağlam duruşu veriyor.',
  5: 'İsmindeki harfler merak, hızlı zeka, yeni insanlara kolay karışma ve krizlerden kıvrakça sıyrılma gücü taşıyor.',
  6: 'İsmin sıcakkanlılık, estetik zevk ve çevrendekileri toparlayan koruyucu bir aura veriyor.',
  7: 'İsmin sana gizemli bir ağırlık, keskin gözlem gücü ve kolay kolay herkese açılmayan seçici bir tavır katıyor.',
  8: 'İsmindeki enerji maddi yönetim becerisi, hırs ve bulunduğun ortamda ağırlık kurma gücü taşıyor.',
  9: 'İsmin sana cömertlik, sanatkar bir duyarlılık ve insanları yargılamadan kavrayan geniş bir kalp veriyor.',
  11: 'İsmin sana güçlü sezgi ve ilham verme gücü katıyor. Hassaslığın da bir o kadar yüksek, kendine dinlenme payı bırak.',
  22: 'İsmin büyük bir fikri elle tutulur bir işe çevirme gücü taşıyor. Yükü tek başına taşıma.',
  33: 'İsmin öğretme, koruma ve iyileştirme gücü taşıyor. Herkese yetişmeye çalışırsan kendin tükenirsin.',
};

const SOUL_URGE_MEANINGS: Record<number, string> = {
  1: 'İçten içe kimseye muhtaç olmadan kendi ayakların üzerinde zafer kazanmak istiyorsun.',
  2: 'Kalbini gerçekten açtığında tek arzun huzurlu, sadık ve seni ince yerinden anlayan bir eşlik.',
  3: 'Ruhun neşe, takdir edilmek ve kendini özgürce ifade edebileceğin canlı bir hayat istiyor.',
  4: 'En derin ihtiyacın belirsizliğin bitmesi, güvenebileceğin net bir düzen ve sağlam yarınlar.',
  5: 'İçinde zincire vurulamayan bir merak var; kısıtlandığın her ilişkiden ya da işten kaçmak istersin.',
  6: 'Kalbini en çok sevildiğini hissettiğin sıcak bir ev, vefa ve karşılıklı emek mutlu ediyor.',
  7: 'Ruhun sığ sohbetlerden sıkılır; kendi alanını, derinliği ve sessiz saygıyı arar.',
  8: 'İçten içe büyük başarı görmek, maddi olarak kimsenin eline bakmamak ve saygı duyulmak istersin.',
  9: 'Ruhun anlamlı bir iz bırakmak, kırgınlıkları affedip hafiflemiş şekilde yoluna bakmak istiyor.',
  11: 'İçten içe sıradan bir hayattan fazlasını, insanlara ilham verecek bir anlam istiyorsun.',
  22: 'İçten içe senden sonra da ayakta kalacak büyük bir şey kurmak istiyorsun.',
  33: 'İçten içe sevdiklerinin iyi olduğunu görmek ve bunda payın olsun istiyorsun.',
};

const PERSONALITY_OUTER_MASK: Record<number, string> = {
  1: 'Dışarıdan ilk bakışta kararlı, kendi bildiğini okuyan ve kimseye kolay boyun eğmeyen biri gibi görünüyorsun.',
  2: 'İnsanlar seni ilk gördüğünde nazik, uyumlu ve dinleyen biri sanıyor; oysa içinde çok daha keskin sınırlar var.',
  3: 'Dışarıya neşeli, konuşkan ve kolay kaynaşan bir enerji yayıyorsun; insanlar dertlerini unutmak için yanında durur.',
  4: 'İlk izlenimde ciddi, güvenilir ve kolay kolay taviz vermeyen sağlam bir duruş sergiliyorsun.',
  5: 'İnsanlar seni merak uyandıran, hareketli, özgür ruhlu ve her an sürpriz yapabilecek biri olarak görüyor.',
  6: 'Dışarıya güven veren, sıcakkanlı ve sorumluluk sahibi bir hava veriyorsun; bu yüzden herkes ilk sana yaslanır.',
  7: 'İlk bakışta mesafeli, gizemli ve kolay çözülemeyen bir havan var; insanlar senden biraz çekinir.',
  8: 'Odaya girdiğinde güçlü, otoriter ve ne istediğini bilen bir ağırlık hissediliyor.',
  9: 'Dışarıdan görmüş geçirmiş, hoşgörülü ve karizmatik bir olgunluk taşıyorsun.',
  11: 'İlk bakışta farklı, sezgili ve biraz gergin bir ışığın var; insanlar seni kolay unutmuyor.',
  22: 'Dışarıdan büyük işlerin altından kalkacak kadar sağlam ve planlı görünüyorsun.',
  33: 'Dışarıdan şefkatli ve bilge görünüyorsun; insanlar akıl danışmak için sana geliyor.',
};

/** Given name: the side that people on first-name terms meet. */
const GIVEN_NAME_MEANINGS: Record<number, string> = {
  1: 'Yakınların seni kendi kararını veren, öne çıkan biri olarak tanır.',
  2: 'Yakınların seni dinleyen, arayı bulan biri olarak tanır.',
  3: 'Yakınların seni konuşan, güldüren, ortamı açan biri olarak tanır.',
  4: 'Yakınların seni sözünde duran, işi bitiren biri olarak tanır.',
  5: 'Yakınların seni meraklı, yerinde duramayan biri olarak tanır.',
  6: 'Yakınların seni kollayan, ilk aranan biri olarak tanır.',
  7: 'Yakınların seni az konuşan, çok gören biri olarak tanır.',
  8: 'Yakınların seni ne istediğini bilen, güçlü biri olarak tanır.',
  9: 'Yakınların seni eli açık, geniş gönüllü biri olarak tanır.',
  11: 'Yakınların seni sezgisi güçlü, ilham veren biri olarak tanır.',
  22: 'Yakınların seni büyük düşünen ve düşündüğünü kuran biri olarak tanır.',
  33: 'Yakınların seni şefkatli, akıl danışılan biri olarak tanır.',
};

/** Surname: what the family shares. */
const SURNAME_MEANINGS: Record<number, string> = {
  1: 'Aile adın bağımsızlığı öne koyar: kendi ayakların üzerinde dur.',
  2: 'Aile adın birlikte hareket etmeyi öne koyar: kimseyi geride bırakma.',
  3: 'Aile adın sözü ve neşeyi öne koyar: kendini göster.',
  4: 'Aile adın emeği ve düzeni öne koyar: sağlam iş yap.',
  5: 'Aile adın değişimi öne koyar: yeni yerden ve yeni işten korkma.',
  6: 'Aile adın sorumluluğu öne koyar: önce ev, önce aile.',
  7: 'Aile adın bilgiyi ve mahremiyeti öne koyar: her şeyi anlatma, araştır.',
  8: 'Aile adın başarıyı ve gücü öne koyar: hakkını al.',
  9: 'Aile adın paylaşmayı öne koyar: elindekini böl.',
  11: 'Aile adın sezgiyi ve örnek olmayı öne koyar: yol göster.',
  22: 'Aile adın kalıcı işler kurmayı öne koyar: iz bırak.',
  33: 'Aile adın korumayı ve öğretmeyi öne koyar: elinden tut.',
};

const MATURITY_MEANINGS: Record<number, string> = {
  1: 'Hayatının olgunluk evresinde kimseye bağlı kalmadan kendi işinin veya düzeninin mutlak lideri olacaksın.',
  2: 'Yıllar ilerledikçe aceleciliğin yerini derin bir diplomasi, doğru ortaklıklar ve kalıcı huzur alacak.',
  3: 'Olgunlaştıkça kendini sözle, sanatla ya da insanlara ilham vererek çok daha özgür ifade edeceksin.',
  4: 'İkinci baharında dağınık olan ne varsa sağlam bir mülke, kalıcı bir düzene ve güvenliğe oturuyor.',
  5: 'Yaş aldıkça kalıplarından sıyrılıp daha fazla yolculuk, yenilik ve esneklik içinde yaşayacaksın.',
  6: 'Olgunluk çağında seni en çok mutlu edecek güç sağlam bir yuva, saygınlık ve çevrene kol kanat germek olacak.',
  7: 'Zamanla kalabalıklardan çekilip derin bilgelik, uzmanlık ve keskin sezgiyle yol gösteren bir konuma geçersin.',
  8: 'İlerleyen yıllarda maddi güç, büyük yönetim sorumluluğu ve hak ettiğin itibarın hasadını toplarsın.',
  9: 'Hayatının ikinci yarısında eski kırgınlıkları bırakıp geniş kitlelere dokunan cömert bir etki kuracaksın.',
};

const KARMIC_DEBT_EXPLANATIONS: Record<number, string> = {
  13: 'Yarım bırakma ve sabır sınavı: Kolay yoldan sonuç beklediğinde işler tıkanır; adım adım emek verdiğinde ise kimsenin yıkamayacağı kadar sağlam yükselirsin.',
  14: 'Özgürlük ve aşırılık sınavı: İlişkilerde ya da harcamalarda "anlık hevese" kapıldığında elindekini dağıtma riskin var; dengeyi kurduğunda büyük şans yakalarsın.',
  16: 'Gurur ve uyanış sınavı: Zaman zaman sahte güven duyduğun yapılar ya da yanlış ilişkiler bir anda dağılır; bu yıkım seni kibrinden arındırıp gerçek gücüne uyandırmak içindir.',
  19: 'Güç ve yalnızlık sınavı: "Her şeyi tek başıma hallederim" inadı yüzünden destek istemeyi reddettiğinde çok yoruluyorsun; paylaşmayı öğrendiğinde gerçek otorite gelir.',
};

const MISSING_NUMBER_BLINDSPOTS: Record<number, string> = {
  1: 'Kendi hakkını ilk anda savunmakta bazen geç kalma ve inisiyatifi başkasına bırakma eğilimi.',
  2: 'Sabırsızlık ve karşındakinin ince duygusal sinyallerini aceleyle gözden kaçırma riski.',
  3: 'İçindekini neşeyle dışa vurmak yerine ciddiyete gömülüp kendini kısıtlama hali.',
  4: 'Düzen, plan ve rutin işlerde çabuk sıkılıp dağınıklığa düşme riski.',
  5: 'Alışkanlıklarını ve konfor alanını terk edip yeni ortamlara girmekte zorlanma.',
  6: 'Yakınların sorumluluğu ile kendi özgürlüğün arasında denge kurmakta zorlanma.',
  7: 'Olayların yüzeyine hızlıca kanıp derindeki niyeti sorgulamayı erteleme riski.',
  8: 'Parayı elde tutma, fiyat biçme ve hakkın olan maddi karşılığı netçe isteme konusunda çekingenlik.',
  9: 'Vadesi dolmuş kişilere ve geçmiş kırgınlıklara fazla takılıp kolay bırakamama hali.',
};

const PINNACLE_THEMES: Record<number, string> = {
  1: 'Kendi ayakların üzerinde durup sıfırdan yol açtığın, cesaret gerektiren dönem',
  2: 'Sabır, iş birliği ve ince ilişkiler üzerinden yükseldiğin dönem',
  3: 'Sözün, yaratıcılığın ve sosyal çevrenin seni parlatıp kazanç getirdiği dönem',
  4: 'Sıkı çalışma, düzen kurma ve kalıcı temel attığın ciddi inşa dönemi',
  5: 'Değişim, seyahat, sürpriz dönüşümler ve kalıpları kırdığın hareket dönemi',
  6: 'Yuva, aile sorumluluğu, aşk ve koruyucu bağların merkezde olduğu dönem',
  7: 'İçe dönüş, uzmanlaşma, insan eleme ve sezgilerin keskinleştiği dönem',
  8: 'Maddi güç, kariyer zirvesi, otorite ve büyük kazanç sınavı dönemi',
  9: 'Geniş bakış açısı, tamamlanmalar ve insanlara rehberlik ettiğin olgun dönem',
};

const CHALLENGE_THEMES: Record<number, string> = {
  0: 'Her yönden özgür seçim yapma sınavı; dağılmadan kendi merkezini seçmelisin.',
  1: 'Başkasının gölgesinde kalmadan kendi kararının arkasında dik durmayı öğrenme sınavı.',
  2: 'Fazla alınganlık ya da aşırı uyumluluk arasında kendine saygıyı koruma sınavı.',
  3: 'İçindeki yeteneği eleştirilme korkusuyla saklamadan ortaya koyma sınavı.',
  4: 'Erteleme ve dağınıklıktan kurtulup sabırlı bir düzen kurma sınavı.',
  5: 'Değişim korkusu ya da ölçüsüz savurganlık arasında sağlıklı özgürlük kurma sınavı.',
  6: 'İnsanları kontrol etmeye çalışmadan veya kendini kurban etmeden sevme sınavı.',
  7: 'İnsanlara tamamen kapanıp şüpheyle yaşamak yerine sağduyulu güven kurma sınavı.',
  8: 'Para ve güç hırsına yenilmeden adil, korkusuz bir yönetim kurma sınavı.',
};

const PERSONAL_YEAR_EVENTS: Record<number, { past: string; present: string; future: string }> = {
  1: {
    past: 'Geçen yıl eski bir sayfayı kapatıp tek başına yepyeni bir başlangıca adım attın.',
    present: 'Bu yıl senin için sıfırdan başlama, cesur karar alma ve yeni kapıları tek başına açma yılı.',
    future: 'Gelecek yıl hayatında taptaze bir sayfa açılıyor; kimseyi beklemeden kendi yolunu çiziyorsun.',
  },
  2: {
    past: 'Geçen yıl sabırla beklediğin, ikili ilişkilerde ve ortaklıklarda incelik sınavı verdiğin bir yıldı.',
    present: 'Bu yıl tek başına koşma yılı değil; bir iş birliği, yakınlık ya da kalp bağı yavaş yavaş olgunlaşıyor.',
    future: 'Önümüzdeki yıl ince dokunuşların, beklenen bir yakınlaşmanın ve sabırla kurulan dengenin yılı olacak.',
  },
  3: {
    past: 'Geçen yıl sözlerin, sosyal çevren ve kalbini neşelendirmek isteyen arayışların öne çıktı.',
    present: 'Bu yıl görünür olacağın, yeni insanlarla tanışıp keyfini ve yaratıcılığını tazeleyeceğin bir dönem.',
    future: 'Gelecek yıl yüzünün güleceği, kutlamaların, keyifli sohbetlerin ve şanslı tesadüflerin yılı.',
  },
  4: {
    past: 'Geçen yıl çok çalıştın, düzen kurmaya çabaladın ve hayatındaki çürük tahtaları onarmak zorunda kaldın.',
    present: 'Bu yıl sağlam temel atma yılı; dağınık işleri toplayıp geleceğini garantiye alma zamanı.',
    future: 'Önümüzdeki yıl emeğinin karşılığını somut olarak göreceğin, taşların yerine oturacağı ciddi bir düzen geliyor.',
  },
  5: {
    past: 'Geçen yıl yerinde duramadın; ani değişiklikler, sürpriz gelişmeler ve özgürlük isteği seni sarstı.',
    present: 'Bu yıl hareket, seyahat, sürpriz haberler ve alışkanlıkları kıran hızlı değişimler yılı.',
    future: 'Gelecek yıl monotonluk tamamen dağılıyor; hiç beklemediğin bir değişiklik önünü açacak.',
  },
  6: {
    past: 'Geçen yıl aile, ev ve sorumluluklar ön plandaydı; kalbinle sevdiklerin arasında koşturdun.',
    present: 'Bu yıl ev, aile ve aşk bağlarında sorumluluk alıp kalbini sıcak tuttuğun bir yıl.',
    future: 'Önümüzdeki yıl yuvada huzur, ilişkide ciddiyet veya kalbini ısıtan bir bağ kapını çalacak.',
  },
  7: {
    past: 'Geçen yıl içine döndün, insanları eledin ve kimin gerçek dost olduğunu acı ya da tatlı şekilde gördün.',
    present: 'Bu yıl kalabalıktan biraz çekilip aklını toplama, gizli gerçekleri fark etme ve doğru kararı tartma yılı.',
    future: 'Gelecek yıl sezgilerin seni şaşırtmayacak; gürültüyü susturup en doğru hamleyi sessizce yapacaksın.',
  },
  8: {
    past: 'Geçen yıl para, kariyer ve güç dengelerinde ciddi sınavlar verdin; hak ettiğini alma mücadelesi yaşadın.',
    present: 'Bu yıl maddi sıçrama, hakkın olanı geri alma ve iş hayatında sözünü geçirme yılı.',
    future: 'Önümüzdeki yıl cüzdanının ve itibarının güçleneceği, geçmiş emeklerin hasadını toplayacağın yıl geliyor.',
  },
  9: {
    past: 'Geçen yıl ömrünü doldurmuş insanları, işleri veya alışkanlıkları hayatından temizlediğin büyük bir kapanıştı.',
    present: 'Bu yıl artık sana yük olan ne varsa bırakıp yeni doğacak döneme yer açtığın arınma yılı.',
    future: 'Gelecek yıl eski bir defteri tamamen kapatıp hafiflemiş şekilde yepyeni bir döngüye hazırlanacaksın.',
  },
};

const PERSONAL_MONTH_THEMES: Record<number, { tag: string; story: string }> = {
  1: { tag: 'Başlangıç Ayı', story: 'Bu ay beklemede kalan bir işi kendi elinle başlatma ve net tavır koyma ayı.' },
  2: { tag: 'Sabır ve Bağ Ayı', story: 'Bu ay sert çıkmak yerine ince diplomasiyle karşı tarafı tartma ve bekleme ayı.' },
  3: { tag: 'Haber ve Görünürlük Ayı', story: 'Bu ay telefon trafiğinin arttığı, sürpriz konuşmaların ve sosyal fırsatların aktığı bir ay.' },
  4: { tag: 'Düzen ve Hesap Ayı', story: 'Bu ay işleri toparlama, bütçeyi sıkma ve ertelenen pratik sorumlulukları çözme ayı.' },
  5: { tag: 'Değişim ve Hareket Ayı', story: 'Bu ay ani plan değişiklikleri, kısa yollar ve hiç beklenmedik haberler getirmeye açık.' },
  6: { tag: 'Yuva ve Gönül Ayı', story: 'Bu ay aile, ev içi konular ve ilişkide sorumluluk alma meseleleri öne çıkıyor.' },
  7: { tag: 'İçe Dönüş ve Eleme Ayı', story: 'Bu ay acele karar verme; kimin samimi kimin çıkar peşinde olduğunu sessizce göreceksin.' },
  8: { tag: 'Para ve Güç Ayı', story: 'Bu ay maddi alacak verecek, iş görüşmeleri ve hakkın olanı isteme ayı.' },
  9: { tag: 'Kapanış ve Temizlik Ayı', story: 'Bu ay seni yoran yarım kalmış bir defteri kapatıp yüklerinden kurtulma ayı.' },
};

const PERSONAL_DAY_THEMES: Record<number, { tag: string; story: string }> = {
  1: { tag: 'Cesur Hamle Günü', story: 'Bugün beklediğin adımı atmak ve net bir başlangıç yapmak için güçlü.' },
  2: { tag: 'İnce Denge Günü', story: 'Bugün tartışmaya girmeden karşındakinin gerçek niyetini dinleme günü.' },
  3: { tag: 'Söz ve Haber Günü', story: 'Bugün beklenen bir mesaj gelebilir veya kuracağın cümle işini çözebilir.' },
  4: { tag: 'Somut İş Günü', story: 'Bugün hayal değil, yarım kalan evrak, bütçe ve pratik işleri bitirme günü.' },
  5: { tag: 'Sürpriz Değişim Günü', story: 'Bugün planın aniden değişebilir; esnek kalırsan yeni kapı yakalarsın.' },
  6: { tag: 'Kalp ve Aile Günü', story: 'Bugün sevdiklerinle ilgili bir mesele veya gönül işleri öne çıkıyor.' },
  7: { tag: 'Sezgi ve Sükunet Günü', story: 'Bugün içine doğan şüpheyi ciddiye al, kimseye acele sırrını açma.' },
  8: { tag: 'Kazanç ve Karar Günü', story: 'Bugün para, iş pazarlığı ve dik duruş gerektiren görüşmeler için uygun.' },
  9: { tag: 'Bırakma ve Kapanış Günü', story: 'Bugün eski bir konuyu uzatmadan noktalayıp hafifleme günü.' },
};

function readWord(text: string, role: NameWord['role']): NameWord | null {
  const letters = Array.from(text.normalize('NFC')).flatMap((ch) => {
    const plain = plainLetter(ch);
    const value = PYTHAGOREAN_MAP[plain];
    return value ? [{ ch: ch.toLocaleUpperCase('tr-TR'), value, isVowel: VOWELS.has(plain) }] : [];
  });
  if (letters.length === 0) return null;
  const sum = letters.reduce((n, l) => n + l.value, 0);
  return { role, letters, sum, number: reduceSimple(sum, true) };
}

/** Each word is reduced on its own, 11, 22 and 33 kept, and the results are added. */
const sumWords = (words: NameWord[], pick: (l: NameWord['letters'][number]) => boolean = () => true): number =>
  words.reduce((total, w) => {
    const sum = w.letters.filter(pick).reduce((n, l) => n + l.value, 0);
    return total + (sum ? reduceSimple(sum, true) : 0);
  }, 0);

/** Reads the name at birth, as the method asks; the name in use today only gets a number of its own. */
function readNameNumbers(person: NameInput): NameNumbers | null {
  const { given, surname, birthSurname, isSplitKnown } = readName(person);
  const read = (texts: string[], role: NameWord['role']) =>
    texts.map((t) => readWord(t, role)).filter((w): w is NameWord => w !== null);
  const first = read(given, 'given');
  if (first.length === 0) return null;
  const familyName = birthSurname.length > 0 ? birthSurname : surname;
  const family = read(familyName, 'surname');
  const givenNumber = reduceSimple(sumWords(first), true);
  const familyNumber = reduceSimple(sumWords(family), true);
  return {
    words: [...first, ...family],
    total: sumWords([...first, ...family]),
    given: { text: given.join(' '), number: givenNumber, story: GIVEN_NAME_MEANINGS[givenNumber] },
    surname:
      family.length > 0
        ? { text: familyName.join(' '), number: familyNumber, story: SURNAME_MEANINGS[familyNumber] }
        : null,
    current:
      birthSurname.length > 0 && surname.length > 0
        ? {
            text: [...given, ...surname].join(' '),
            number: reduceSimple(sumWords([...first, ...read(surname, 'surname')]), true),
          }
        : null,
    isSplitKnown,
  };
}

export function buildNumerologyDossier(
  person: string | NameInput,
  birthDate: string,
  now = new Date()
): NumerologyDossier {
  const who = typeof person === 'string' ? { name: person } : person;
  const name = readNameNumbers(who);
  const words = name?.words ?? [];

  const matrixCounts: Record<number, number> = {
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0,
  };
  for (const { value } of words.flatMap((w) => w.letters)) matrixCounts[value] += 1;

  // Without the surname half the letters are unknown, so nothing can be called missing yet.
  const isNameWhole = name !== null && (name.surname !== null || name.isSplitKnown);
  const missingNumbers = isNameWhole
    ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => matrixCounts[n] === 0)
    : [];
  const missingTraits = missingNumbers.map((n) => MISSING_NUMBER_BLINDSPOTS[n]);

  const [bYear, bMonth, bDay] = birthDate.split('-').map(Number);

  // Component-based reduction preserves master numbers & karmic debts accurately
  const redMonth = reduceSimple(bMonth, true);
  const redDay = reduceSimple(bDay, true);
  const redYear = reduceSimple(sumDigits(bYear), true);
  const lifePathRaw = redMonth + redDay + redYear;
  const lpRes = reduceWithKarmic(lifePathRaw, true);
  const lifePathNum = lpRes.final;

  const nameResult = (total: number) => (total ? reduceWithKarmic(total, true) : null);
  const exprRes = nameResult(sumWords(words));
  const soulRes = nameResult(sumWords(words, (l) => l.isVowel));
  const persRes = nameResult(sumWords(words, (l) => !l.isVowel));

  const maturityNum = exprRes && reduceSimple(reduceSimple(lifePathNum, false) + exprRes.final, false);
  const birthDayRed = reduceSimple(bDay, false);

  const karmicDebtCodes = new Set<number>();
  [lpRes, exprRes, soulRes, persRes].map((r) => r?.karmicDebt).forEach((d) => {
    if (d) karmicDebtCodes.add(d);
  });
  if ([13, 14, 16, 19].includes(bDay)) {
    karmicDebtCodes.add(bDay);
  }
  const karmicDebts = Array.from(karmicDebtCodes).map((code) => KARMIC_DEBT_EXPLANATIONS[code]);

  // 4 Pinnacles & Challenges based on current age
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  const nowDay = now.getDate();
  const currentAge = Math.max(0, nowYear - bYear - (nowMonth < bMonth || (nowMonth === bMonth && nowDay < bDay) ? 1 : 0));

  const lpSingle = reduceSimple(lifePathNum, false);
  const p1EndAge = 36 - lpSingle;
  const p2EndAge = p1EndAge + 9;
  const p3EndAge = p2EndAge + 9;

  const mSimple = reduceSimple(bMonth, false);
  const dSimple = reduceSimple(bDay, false);
  const ySimple = reduceSimple(sumDigits(bYear), false);

  const pin1 = reduceSimple(mSimple + dSimple, false);
  const pin2 = reduceSimple(dSimple + ySimple, false);
  const pin3 = reduceSimple(pin1 + pin2, false);
  const pin4 = reduceSimple(mSimple + ySimple, false);

  const ch1 = Math.abs(mSimple - dSimple);
  const ch2 = Math.abs(dSimple - ySimple);
  const ch3 = Math.abs(ch1 - ch2);
  const ch4 = Math.abs(mSimple - ySimple);

  let activePin = pin1;
  let prevPin = pin1;
  let activeCh = ch1;
  let stageLabel = `${p1EndAge} yaşına kadar süren ilk kuruluş evresindesin`;

  if (currentAge > p3EndAge) {
    activePin = pin4;
    prevPin = pin3;
    activeCh = ch4;
    stageLabel = `${p3EndAge} yaş sonrası olgun hasat evresindesin`;
  } else if (currentAge > p2EndAge) {
    activePin = pin3;
    prevPin = pin2;
    activeCh = ch3;
    stageLabel = `${p2EndAge + 1}–${p3EndAge} yaş arası ustalık evresindesin`;
  } else if (currentAge > p1EndAge) {
    activePin = pin2;
    prevPin = pin1;
    activeCh = ch2;
    stageLabel = `${p1EndAge + 1}–${p2EndAge} yaş arası ikinci yükseliş evresindesin`;
  }

  const activePinnacleStory = `Şu an ${stageLabel}: ${PINNACLE_THEMES[activePin] || PINNACLE_THEMES[1]}.`;
  const previousPinnacleStory =
    currentAge > p1EndAge
      ? `Bir önceki hayat evrende ise (${PINNACLE_THEMES[prevPin] || PINNACLE_THEMES[1]}) seni şekillendirdi.`
      : 'Henüz hayatının ilk ana yükseliş evresinin temelini örüyorsun.';
  const activeChallengeStory = CHALLENGE_THEMES[activeCh] || CHALLENGE_THEMES[1];

  // Dynamic Personal Year / Month / Day
  const pastPersonalYear = reduceSimple(sumDigits(bMonth) + sumDigits(bDay) + sumDigits(nowYear - 1), false);
  const curPersonalYear = reduceSimple(sumDigits(bMonth) + sumDigits(bDay) + sumDigits(nowYear), false);
  const futPersonalYear = reduceSimple(sumDigits(bMonth) + sumDigits(bDay) + sumDigits(nowYear + 1), false);
  const curPersonalMonth = reduceSimple(curPersonalYear + nowMonth, false);
  const curPersonalDay = reduceSimple(curPersonalMonth + nowDay, false);

  const lpInfo = LIFE_PATH_MEANINGS[lifePathNum] || LIFE_PATH_MEANINGS[1];
  const exprStory = exprRes ? EXPRESSION_MEANINGS[exprRes.final] : '';
  const soulStory = soulRes ? SOUL_URGE_MEANINGS[soulRes.final] : '';
  const personalityStory = persRes ? PERSONALITY_OUTER_MASK[persRes.final] : '';
  const maturityStory = maturityNum ? MATURITY_MEANINGS[maturityNum] : '';
  const birthDayGiftStory =
    bDay === 11 || bDay === 22
      ? 'Doğduğun gün sana keskin bir sezgi, insanları etkileme ve büyük planları sezme yeteneği veriyor.'
      : `Doğum günün karakterine şu doğal hediyeyi katıyor: ${LIFE_PATH_MEANINGS[birthDayRed]?.story || lpInfo.story}`;

  const pastYearStory = PERSONAL_YEAR_EVENTS[pastPersonalYear]?.past || PERSONAL_YEAR_EVENTS[1].past;
  const curYearStory = PERSONAL_YEAR_EVENTS[curPersonalYear]?.present || PERSONAL_YEAR_EVENTS[1].present;
  const futYearStory = PERSONAL_YEAR_EVENTS[futPersonalYear]?.future || PERSONAL_YEAR_EVENTS[1].future;
  const shadowWarn = CYCLE_SHADOW_WARNINGS[curPersonalYear] || CYCLE_SHADOW_WARNINGS[4];

  const monthObj = PERSONAL_MONTH_THEMES[curPersonalMonth] || PERSONAL_MONTH_THEMES[1];
  const dayObj = PERSONAL_DAY_THEMES[curPersonalDay] || PERSONAL_DAY_THEMES[1];

  return {
    numbers: {
      lifePath: lifePathNum,
      expression: exprRes?.final ?? null,
      soulUrge: soulRes?.final ?? null,
      personality: persRes?.final ?? null,
      personalYear: curPersonalYear,
      personalMonth: curPersonalMonth,
      personalDay: curPersonalDay,
    },
    lifePathArchetype: lpInfo.archetype,
    lifePathStory: lpInfo.story,
    nameExpressionStory: exprStory,
    soulUrgeStory: soulStory,
    personalityStory,
    maturityStory,
    birthDayGiftStory,
    karmicDebts,
    isNameWhole,
    missingNumbers,
    missingTraits,
    activePinnacleStory,
    activeChallengeStory,
    previousPinnacleStory,
    pastPersonalYearStory: pastYearStory,
    currentPersonalYearStory: curYearStory,
    futurePersonalYearStory: futYearStory,
    personalMonthStory: monthObj.story,
    personalDayStory: dayObj.story,
    personalYearTag: PERSONAL_YEAR_EVENTS[curPersonalYear]?.present.slice(0, 36) || 'Kişisel Yıl',
    personalMonthTag: monthObj.tag,
    personalDayTag: dayObj.tag,
    matrixCounts,
    name,
    currentCycleNature: mapCycleNature(curPersonalYear),
    numerologyShadowWarning: shadowWarn,
  };
}

/** The sums behind the numbers, written out so a person can check them by hand. */
export function explainNumerology(person: string | NameInput, birthDate: string, now = new Date()): string[] {
  const { numbers, name } = buildNumerologyDossier(person, birthDate, now);
  const [year, month, day] = birthDate.split('-').map(Number);
  const arrow = (from: number, to: number) => (from === to ? `${from}` : `${from} → ${to}`);
  const parts = [reduceSimple(day, true), reduceSimple(month, true), reduceSimple(sumDigits(year), true)];
  const yearSum = sumDigits(month) + sumDigits(day) + sumDigits(now.getFullYear());
  const [m, d] = [now.getMonth() + 1, now.getDate()];
  return [
    `Yaşam yolu: gün ${arrow(day, parts[0])}, ay ${arrow(month, parts[1])}, yıl ${year} → ${arrow(sumDigits(year), parts[2])}. Toplam ${arrow(parts[0] + parts[1] + parts[2], numbers.lifePath)}.`,
    ...(name
      ? [
          `İsim: ${name.words
            .map((w) => `${w.letters.map((l) => l.ch).join('')} ${w.letters.map((l) => l.value).join(' + ')} = ${arrow(w.sum, w.number)}`)
            .join('; ')}. Toplam ${arrow(name.total, numbers.expression!)}.`,
          'İç istek sayısı yalnız sesli, görünüş sayısı yalnız sessiz harflerden aynı yolla çıkar. Y, Türkçede sessizdir.',
        ]
      : []),
    `Kişisel yıl: doğum günün ve ayın ile ${now.getFullYear()} yılının rakamları. Toplam ${arrow(yearSum, numbers.personalYear)}.`,
    `Bugün: kişisel yıl ${numbers.personalYear} + ay ${m} = ${arrow(numbers.personalYear + m, numbers.personalMonth)}; ${numbers.personalMonth} + gün ${d} = ${arrow(numbers.personalMonth + d, numbers.personalDay)}.`,
  ];
}
