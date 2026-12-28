import type { Phase, Relation } from '../services/schools/baziEngine';
import type { LordId } from '../services/schools/periodLords';

/** Plain Turkish for the deeper parts of the Chinese and the Vedic reading. */

/* ---------- Chinese: the ten gods ---------- */

export type TenGodKey = `${Relation}-${'like' | 'unlike'}`;

/** `like` means the same yin or yang as the day master. */
export const TEN_GODS: Record<TenGodKey, { hanzi: string; name: string; gift: string; risk: string; work: string; love: string }> = {
  'same-like': {
    hanzi: '比肩', name: 'Omuzdaş', gift: 'Kendi ayakların üstünde durursun, eşitlik ararsın.', risk: 'Yardım istemeyi yenilgi sayarsın.',
    work: 'Kendi alanın ve kendi kararın olunca verimin artar.', love: 'Yanında yönetecek birini değil, eşit bir yol arkadaşı istersin.',
  },
  'same-unlike': {
    hanzi: '劫財', name: 'Rakip dost', gift: 'Cesur ve hızlısın, kalabalığı peşinden sürüklersin.', risk: 'Parayı ve emeği paylaşırken payın karışır.',
    work: 'Rekabet seni diri tutar. Ortaklıkta payları baştan yaz.', love: 'Heyecanla bağlanırsın. İnatlaşınca yarışa döner, bunu erken fark et.',
  },
  'iFeed-like': {
    hanzi: '食神', name: 'Üreten', gift: 'Yumuşak bir yeteneğin var, ürettiğin insana iyi gelir.', risk: 'Rahatına düşünce işi ertelersin.',
    work: 'Yaratmak, öğretmek ve sunmak sana uyar. Zorla değil keyifle büyürsün.', love: 'Sıcak ve cömertsin. Birlikte yemek ve keyif bağını güçlendirir.',
  },
  'iFeed-unlike': {
    hanzi: '傷官', name: 'Keskin dil', gift: 'Eksik olanı hemen görür, yenisini kurarsın.', risk: 'Doğruyu sert söyleyince haklıyken yalnız kalırsın.',
    work: 'Kuralı yenileyen işlerde parlarsın. Katı bir üst seni söndürür.', love: 'Zekâ seni çeker. Eleştirini önce bir övgüyle aç.',
  },
  'iRule-unlike': {
    hanzi: '正財', name: 'Düzenli kazanç', gift: 'Emeğinin karşılığını adım adım alırsın.', risk: 'Fazla temkin seni aynı yerde tutar.',
    work: 'Hesap, plan ve düzenli gelir sana uyar.', love: 'Sevgini söz değil iş yaparak gösterirsin. Arada söylemeyi de dene.',
  },
  'iRule-like': {
    hanzi: '偏財', name: 'Fırsat kazancı', gift: 'Fırsatı ve doğru insanı çabuk bulursun.', risk: 'Aynı anda çok yere uzanınca elin boş kalır.',
    work: 'Satış, aracılık ve kendi işin sana uyar.', love: 'Canlı ve cömertsin. İlgini dağıtmadığını göstermen gerekir.',
  },
  'rulesMe-unlike': {
    hanzi: '正官', name: 'Düzen ve itibar', gift: 'Sorumluluk alırsın, insanlar sözüne güvenir.', risk: 'Kural uğruna kendi isteğini unutursun.',
    work: 'Yetkisi belli, basamakları açık bir kurum seni büyütür.', love: 'Ciddi ve sadıksın. Net bir söz sana güven verir.',
  },
  'rulesMe-like': {
    hanzi: '七殺', name: 'Baskı ve cesaret', gift: 'Zor anda en hızlı kararı sen verirsin.', risk: 'Sürekli alarmda yaşarsan tükenirsin.',
    work: 'Kriz, hedef ve yarış olan işlerde öne çıkarsın.', love: 'Güçlü insanlara çekilirsin. Güç savaşına dönmesin diye sınırını baştan söyle.',
  },
  'feedsMe-unlike': {
    hanzi: '正印', name: 'Koruyan bilgi', gift: 'Öğrenir, korur ve sakinleştirirsin.', risk: 'Hazırlanmaktan başlamaya sıra gelmez.',
    work: 'Eğitim, danışmanlık ve uzmanlık sana uyar.', love: 'Huzur ve şefkat ararsın. İhtiyacını söylemezsen kimse bilmez.',
  },
  'feedsMe-like': {
    hanzi: '偏印', name: 'Sıra dışı sezgi', gift: 'Kimsenin bakmadığı yerden bakar, derine inersin.', risk: 'İçine çekilince bağın kopar.',
    work: 'Araştırma, tasarım ve özel bir uzmanlık sana uyar.', love: 'Yalnız kalabildiğin bir ilişki seni yaşatır. Sessizliğini açıkla.',
  },
};

export type Strength = 'strong' | 'balanced' | 'weak';

export const STRENGTH_GUIDE: Record<Strength, { name: string; text: string }> = {
  strong: { name: 'Güçlü', text: 'Enerjin bol. Biriktirdikçe huzursuz olursun; üretmek, kazanmak ve sorumluluk almak seni rahatlatır.' },
  balanced: { name: 'Dengeli', text: 'Almayı da vermeyi de bilirsin. Tek bir yöne yüklenmek dengeni bozar, işle dinlenmeyi birlikte planla.' },
  weak: { name: 'Hassas', text: 'Bu zayıflık değil, inceliktir. Doğru insan ve bilgiyle beslenince açılırsın; her yükü tek başına alma.' },
};

/** How a phase is taken in, in everyday life. */
export const PHASE_FEED: Record<Phase, string> = {
  Ağaç: 'yeni bir şey öğrenmek, sabah yürüyüşü, bitki ve yeşil alan',
  Ateş: 'güneş ışığı, hareket, insan içine çıkmak ve kendini göstermek',
  Toprak: 'düzenli öğün, sabit saatler, evini toparlamak ve güvenilir insanlar',
  Metal: 'sadeleşmek, listeler, net sınırlar ve sessizlik',
  Su: 'uyku, su kenarı, okumak ve yalnız geçen zaman',
};

/** Which part of life a pillar stands for. */
export const PILLAR_AREA = { year: 'köklerin', month: 'işin', day: 'evin', hour: 'hayallerin' } as const;

export const YEAR_THEME: Record<Relation, { word: string; text: string }> = {
  same: { word: 'dayanışma', text: 'Dost kadar rakip de çoğalır. Birlikte yürü, payını yaz.' },
  feedsMe: { word: 'destek', text: 'Öğrenme ve yardım bulma yılı. Eğitim, danışman ve dinlenme öne çıkar.' },
  iFeed: { word: 'üretme', text: 'Fikrini gösterme yılı. Çok üretirsin, dinlenmeyi de programa koy.' },
  iRule: { word: 'kazanç', text: 'Para ve somut sonuç yılı. Hesabını tut, fazla işe uzanma.' },
  rulesMe: { word: 'sorumluluk', text: 'Kural ve yük artar, itibar da buradan gelir. Hızını düşür, düzgün yap.' },
};

/* ---------- Vedic ---------- */

/** What to watch in each of the 27 stars; the sentence unfolds the same symbol as the trait. */
export const NAKSHATRA_SHADOW: string[] = [
  'Başladığını bitirmeden yenisine koşarsın.', 'Yükü bırakmayı bilmezsen taşınamaz hâle gelir.', 'Sözün kesip attığında geri dönüşü zor olur.',
  'Büyüttüğün şeyi bırakamaz, sahiplenirsin.', 'Kuşku seni aramaktan yaşamaya geçirmez.', 'Fırtına geçmeden karar verirsen pişman olursun.',
  'Aynı yere fazla kez dönersin.', 'Herkese öğretirken kendini beslemeyi unutursun.', 'Kuşkun büyürse yakınını da iter.',
  'Gurur, özür dilemeni geciktirir.', 'Keyif uğruna zor işi ertelersin.', 'Sözüne fazla bağlı kalıp kendini harcarsın.',
  'Her şeyi elinde tutmak istersin, yorulursun.', 'Görünüşe takılıp özü kaçırabilirsin.', 'Bağlanmaktan kaçınca yalnız kalırsın.',
  'Kıyaslamak elindekinin tadını kaçırır.', 'Sadakatin tek taraflı kaldığında fark etmezsin.', 'Yükünü saklayınca kimse yardım edemez.',
  'Köke inerken sağlamı da sökebilirsin.', 'Haklı çıkmak, anlaşmanın önüne geçer.', 'Kendini herkesten sorumlu tutarsın.',
  'Duyduğun her söz seni etkiler.', 'Kalabalık içinde kendi sesini duyamazsın.', 'Yardımı geri çevirince çözüm uzar.',
  'İçindeki ateşi saklarsan birden patlar.', 'Çok sabreder, geç konuşursun.', 'Herkesi taşırken kendi yönünü kaybedersin.',
];

/** The lord of the rising sign in each house, after the classical list of placements. */
export const LAGNA_LORD_GUIDE: string[] = [
  'Yolunu kendin açarsın. Kendine baktığında hayatın da toparlanır.',
  'Hayatın kazanmak, aile ve söz etrafında döner. Sesin ağırlık taşır.',
  'Cesaretin ve elindeki beceri seni taşır. Emek vermeden gelen seni doyurmaz.',
  'Evin ve köklerin merkezin. İçeride huzur yoksa dışarıda da verim olmaz.',
  'Fikrin ve yaratıcılığınla tanınırsın. Öğrenmek ve öğretmek seni büyütür.',
  'Zorluk ve rekabet içinde güçlenirsin. Yükünü ve sağlığını ihmal etmemen gerekir.',
  'Hayatın ortaklık ve ilişkiyle şekillenir. Doğru eş yolunu açar.',
  'Ani değişimlerden geçer, her seferinde derinleşirsin. Gizli olanı araştırmak sana uyar.',
  'Öğretmenler, inanç ve uzak yerler şansını açar.',
  'Adın işinle anılır. Kazandığını kendi emeğinle kazanırsın.',
  'Dostların ve geniş çevren kazanç kapındır.',
  'İçe dönmek, yalnızlık ve uzak yerler seni besler. Enerjini ve paranı boşa akıtmamaya bak.',
];

/** The planet that stands furthest in its sign: the lesson life keeps returning to. */
export const SOUL_PLANET_GUIDE: Partial<Record<LordId, string>> = {
  sun: 'Görülmek ve kendi adınla var olmak istersin. Dersin, alkış olmadan da değerini bilmek.',
  moon: 'Bakmak ve bağ kurmak istersin. Dersin, herkesi beslerken kendini unutmamak.',
  mars: 'Kazanmak ve korumak istersin. Dersin, gücünü öfkeye değil işe vermek.',
  mercury: 'Bilmek ve anlatmak istersin. Dersin, az söz söyleyip sözünün arkasında durmak.',
  jupiter: 'Anlam ve bilgelik ararsın. Dersin, haklı olmaktan çok dinlemeyi seçmek.',
  venus: 'Sevgi ve güzellik ararsın. Dersin, sevilmek için kendinden vazgeçmemek.',
  saturn: 'Kalıcı bir şey kurmak istersin. Dersin, yükü sevgiyle ve zamanında taşımak.',
};

export const WORK_PLANET_GUIDE: Partial<Record<LordId, string>> = {
  sun: 'yönetmek ve öne çıkmak', moon: 'insana bakmak ve halkla çalışmak', mars: 'mücadele, teknik ve hız isteyen işler', mercury: 'yazı, hesap, ticaret ve iletişim',
  jupiter: 'öğretmek, danışmanlık ve hukuk', venus: 'güzellik, sanat ve ilişki yönetimi', saturn: 'düzen, yapı ve uzun soluklu emek',
};

export const PARTNER_PLANET_GUIDE: Partial<Record<LordId, string>> = {
  sun: 'kendine güvenen ve ağırlığı olan', moon: 'şefkatli ve duygusu açık', mars: 'cesur ve enerjik', mercury: 'konuşkan ve zeki',
  jupiter: 'bilgili ve yol gösteren', venus: 'zarif ve sevgisini belli eden', saturn: 'ciddi, sabırlı ve sorumluluk alan',
};

export type YogaId = 'gajakesari' | 'budhaditya' | 'ruchaka' | 'bhadra' | 'hamsa' | 'malavya' | 'shasha';

export const YOGA_GUIDE: Record<YogaId, { name: string; rule: string; text: string }> = {
  gajakesari: { name: 'Gajakesari, fil ve aslan', rule: 'Jüpiter, Ay’dan sayınca köşe evde', text: 'Bilginle saygı kazanırsın. Sözün ve aklın kazancını adım adım büyütür.' },
  budhaditya: { name: 'Budhaditya, parlak zihin', rule: 'Güneş ve Merkür aynı burçta', text: 'Çabuk kavrar, iyi anlatırsın. Sık görülen bir bağdır, onu değerli yapan çalışmandır.' },
  ruchaka: { name: 'Ruchaka, savaşçı', rule: 'Mars köşe evde ve güçlü burcunda', text: 'Cesaretin ve bedenin güçlü sayılır. Önden gittiğin işte kazanırsın.' },
  bhadra: { name: 'Bhadra, bilgin', rule: 'Merkür köşe evde ve güçlü burcunda', text: 'Sözün, yazın ve ticaret aklın öne çıkar.' },
  hamsa: { name: 'Hamsa, kuğu', rule: 'Jüpiter köşe evde ve güçlü burcunda', text: 'Adil ve bilge görülürsün. Akıl vermeyi abartmamaya bak.' },
  malavya: { name: 'Malavya, zarafet', rule: 'Venüs köşe evde ve güçlü burcunda', text: 'Çekicilik, sanat ve rahat yaşam senin alanın. İlişkide şanslı sayılırsın.' },
  shasha: { name: 'Shasha, sabırlı otorite', rule: 'Satürn köşe evde ve güçlü burcunda', text: 'Yetkin yavaş ama kalıcı büyür. Zaman senin lehine çalışır.' },
};
