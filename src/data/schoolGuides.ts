import type { AnimalBond, Relation } from '../services/schools/baziEngine';

/** Plain Turkish for the results of the Vedic, Chinese, Maya and Ottoman traditions. */

/** Symbols and guardians follow the classical list of the 27 stars; `trait` unfolds the symbol. */
export const NAKSHATRA_GUIDE: { symbol: string; deity: string; trait: string }[] = [
  { symbol: 'at başı', deity: 'Aşvin ikizleri', trait: 'Hızlı başlarsın, yardıma ilk sen koşarsın.' },
  { symbol: 'rahim', deity: 'Yama', trait: 'Ağır yükü taşır, bitmesi gerekeni bitirirsin.' },
  { symbol: 'bıçak ve alev', deity: 'Agni', trait: 'Lafı dolandırmaz, yanlış olanı kesip atarsın.' },
  { symbol: 'öküz arabası', deity: 'Brahma', trait: 'Emek verdiğin şeyi büyütür, güzelleştirirsin.' },
  { symbol: 'geyik başı', deity: 'Soma', trait: 'Hep arar, hep sorarsın. Bulduğunla yetinmek sana zor gelir.' },
  { symbol: 'gözyaşı damlası', deity: 'Rudra', trait: 'Sarsıntıdan sonra yenilenirsin. Duygunu saklamazsın.' },
  { symbol: 'ok kılıfı', deity: 'Aditi', trait: 'Düştüğün yerden kalkar, ikinci denemede bulursun.' },
  { symbol: 'inek memesi', deity: 'Brihaspati', trait: 'Beslemeyi ve öğretmeyi bilirsin. İnsanlar sana güvenir.' },
  { symbol: 'kıvrılmış yılan', deity: 'Nagalar', trait: 'İnsanın içini okursun. Güvenmeden açılmazsın.' },
  { symbol: 'taht', deity: 'Atalar', trait: 'Köküne ve itibarına düşkünsün. Saygı görmek istersin.' },
  { symbol: 'yatağın ön ayakları', deity: 'Bhaga', trait: 'Keyfi ve sevgiyi bilirsin. Dinlenmeden üretemezsin.' },
  { symbol: 'yatağın arka ayakları', deity: 'Aryaman', trait: 'Verdiğin sözü tutar, dostluğu uzun sürdürürsün.' },
  { symbol: 'el', deity: 'Savitar', trait: 'Elinden iş gelir. Kontrolü bırakmak seni zorlar.' },
  { symbol: 'parlak mücevher', deity: 'Tvaştar', trait: 'Güzel olanı kurar ve tasarlarsın. Göze çarparsın.' },
  { symbol: 'rüzgârda filiz', deity: 'Vayu', trait: 'Bağımsızsın, eğilir ama kırılmazsın.' },
  { symbol: 'zafer takı', deity: 'İndra ve Agni', trait: 'Hedefe kilitlenirsin. Vardığında hemen yenisini ararsın.' },
  { symbol: 'lotus', deity: 'Mitra', trait: 'Zor yerde dostluk kurar, sadık kalırsın.' },
  { symbol: 'muska ve küpe', deity: 'İndra', trait: 'Sorumluluğu üstlenir, yakınlarını korursun. Yükünü de saklarsın.' },
  { symbol: 'kök demeti', deity: 'Nirriti', trait: 'Meselenin köküne inersin. Gerekirse sökmekten korkmazsın.' },
  { symbol: 'fildişi ve yelpaze', deity: 'Sular', trait: 'Kolay pes etmezsin, inandığını savunursun.' },
  { symbol: 'fildişi', deity: 'Vişvedevalar', trait: 'Geç de olsa kalıcı kazanırsın. Sözün ağırdır.' },
  { symbol: 'kulak', deity: 'Vişnu', trait: 'Dinleyerek öğrenirsin. Duyduğunu doğru yere taşırsın.' },
  { symbol: 'davul', deity: 'Sekiz Vasu', trait: 'Ritmi sen tutarsın. Kalabalıkla iyi çalışırsın.' },
  { symbol: 'boş çember', deity: 'Varuna', trait: 'Yalnız çalışır, sırrı saklar, çözümü kendin bulursun.' },
  { symbol: 'kılıç', deity: 'Aja Ekapada', trait: 'İki yüzün var: dışarıda sakin, içeride ateşli.' },
  { symbol: 'ikizler', deity: 'Ahir Budhnya', trait: 'Derin ve sabırlısın. Öfkeni tutmayı bilirsin.' },
  { symbol: 'balık', deity: 'Puşan', trait: 'Yol gösterir, kimseyi geride bırakmazsın.' },
];

/** The nine steps from the birth star to the day's star. */
export const TARA_GUIDE: { name: string; tone: 'good' | 'mixed' | 'hard'; text: string }[] = [
  { name: 'Canma, doğum yıldızı', tone: 'mixed', text: 'Ay bugün doğum yıldızının sırasında. Duyguların öne çıkar; yeni iş yerine kendinle ilgilen.' },
  { name: 'Sampat, kazanç', tone: 'good', text: 'Para, alışveriş ve anlaşma konuşmak için uygun bir gün.' },
  { name: 'Vipat, engel', tone: 'hard', text: 'Aksilik günü sayılır. Yeni bir şey başlatma, elindekini koru.' },
  { name: 'Kşema, esenlik', tone: 'good', text: 'Güven günü. Yarım kalanı toparlamak ve barışmak için kullan.' },
  { name: 'Pratyari, karşı çıkış', tone: 'hard', text: 'Karşı çıkan biri çıkabilir. Tartışmayı uzatma, imzayı ertele.' },
  { name: 'Sadhaka, başarma', tone: 'good', text: 'İş bitirme günü. En çok ertelediğin konuyu bugün ele al.' },
  { name: 'Vadha, sert gün', tone: 'hard', text: 'Dokuz günün en sert sayılanı. Büyük kararı birkaç gün beklet.' },
  { name: 'Mitra, dost', tone: 'good', text: 'Dost günü. Yardım istemek ve buluşmak için uygun.' },
  { name: 'Parama Mitra, yakın dost', tone: 'good', text: 'Sırada en yumuşak sayılan gün. Gönül almak ve birlikte iş yapmak kolaylaşır.' },
];

/** Images of the ten day stems; the sentence unfolds the image. */
export const DAY_MASTER_GUIDE: { image: string; text: string }[] = [
  { image: 'orman ağacı', text: 'Dik durur, yukarı büyürsün. Eğilmek sana zor gelir.' },
  { image: 'sarmaşık ve çiçek', text: 'Yolunu bükülerek bulursun. Doğru desteğe tutununca hızla büyürsün.' },
  { image: 'güneş', text: 'Açık ve sıcaksın, herkese ışık verirsin. Saklanmak sana göre değil.' },
  { image: 'mum alevi', text: 'Tek kişiyi ısıtmayı bilirsin. İnce düşünür, rüzgârdan çabuk etkilenirsin.' },
  { image: 'dağ', text: 'Yerinden oynamazsın. İnsanlar sana yaslanır, sen de geç değişirsin.' },
  { image: 'bahçe toprağı', text: 'Büyütür, beslersin. Herkese yetişmeye çalışınca yorulursun.' },
  { image: 'dövülmüş çelik', text: 'Net ve cesursun. Zorluk seni keskinleştirir.' },
  { image: 'mücevher', text: 'Titiz ve incesin. Değerinin görülmesini istersin.' },
  { image: 'nehir', text: 'Durmaz, yolunu açarsın. Yatağın yoksa taşarsın.' },
  { image: 'çiy ve yağmur', text: 'Sessizce içeri sızarsın. Sezgin güçlü, sınırın incedir.' },
];

/** How a day feels by the bond between its element and the person's. */
export const RELATION_GUIDE: Record<Relation, { how: string; text: string }> = {
  same: { how: 'senin unsurunla aynı', text: 'Kendi gücünle iş görürsün. Yardım kadar rekabet de çıkabilir, payını baştan konuş.' },
  feedsMe: { how: 'senin unsurunu besler', text: 'Destek alma günü. Öğren, danış, dinlen; hepsini tek başına yapma.' },
  iFeed: { how: 'senin unsurundan beslenir', text: 'Üretme ve anlatma günü. Fikrini göster, ama enerjini bir işe harca.' },
  iRule: { how: 'senin yönettiğin unsur', text: 'Para ve sonuç günü. Hesabı kitabı aç, somut bir iş bitir.' },
  rulesMe: { how: 'seni sınırlayan unsur', text: 'Kural ve sorumluluk günü. Acele etme, işini düzgün yap; baskı kalıcı değil.' },
};

export const PHASE_MEANING: Record<string, string> = {
  Ağaç: 'büyüme ve plan', Ateş: 'coşku ve görünürlük', Toprak: 'güven ve denge', Metal: 'kural ve netlik', Su: 'akış ve sezgi',
};

/** The bond between the birth animal and the animal of a year. */
export const YEAR_BOND_GUIDE: Record<AnimalBond, string> = {
  same: 'Kendi hayvanının yılı. Gelenekte dikkat yılıdır: gösterişten çok sağlam adım iste.',
  clash: 'Karşı hayvanının yılı. Taşınma, iş ya da düzen değişikliği gündeme gelebilir. Direnmek yerine planla.',
  pair: 'Eş hayvanının yılı. Doğru kişiyle ortaklık ve destek kolaylaşır.',
  trio: 'Üçlü uyumunun yılı. Ekip işi ve yeni çevre sana yarar.',
  none: 'Hayvanınla özel bir bağı yok. Yılı kendi emeğin belirler.',
};

/** Names as used in Yucatán and among the K'iche'; people and uses follow the Smithsonian's day list. */
export const MAYA_DAYS: { name: string; kiche: string; image: string; person: string; use: string }[] = [
  { name: 'Imix', kiche: 'Imox', image: 'su ve yeryüzü', person: 'Sezgin derindir. Kafan dolunca suya bakmak bile seni toparlar.', use: 'evdeki bir derdi konuşmak' },
  { name: 'Ik’', kiche: 'Iq’', image: 'rüzgâr', person: 'Düşünceli ve sosyalsin. Hava gibi yer değiştirmek sana iyi gelir.', use: 'bir sıkıntıyı bitirmek' },
  { name: 'Ak’b’al', kiche: 'Aq’ab’al', image: 'şafak', person: 'Alçakgönüllü, ciddi ve dayanıklısın. Karanlığın sonunu görürsün.', use: 'kalbindekini söylemek' },
  { name: 'K’an', kiche: 'K’at', image: 'ağ ve ateş', person: 'Biriktirir, bir araya getirirsin. Kendini fazla yüke dolamamaya bak.', use: 'düğüm olmuş bir işi çözmek' },
  { name: 'Chikchan', kiche: 'Kan', image: 'tüylü yılan', person: 'Bilge ve içtensin. Haksızlığa dayanamazsın.', use: 'doğruyu söylemek ve barışmak' },
  { name: 'Kimi', kiche: 'Kame', image: 'ölüm ve baykuş', person: 'Güçlüsün, çok şey atlattın. Bitişi başlangıca çevirirsin.', use: 'yanlış bir tercihi bırakmak' },
  { name: 'Manik’', kiche: 'Kej', image: 'geyik', person: 'Başkasını savunursun. Çabuk öfkelenir, sağlam durursun.', use: 'birinin yanında durmak' },
  { name: 'Lamat', kiche: 'Q’anil', image: 'tohum', person: 'Ektiğin tutar. Arada sırtını sıvazlayacak birine ihtiyaç duyarsın.', use: 'yeni bir şeyin tohumunu atmak' },
  { name: 'Muluk', kiche: 'Toj', image: 'adak ve ateş', person: 'Ara bulursun ve kendi kendine öğrenirsin.', use: 'borç ödemek ve teşekkür etmek' },
  { name: 'Ok', kiche: 'Tz’i’', image: 'köpek', person: 'Zeki ve sadıksın. Kıskançlığına dikkat et.', use: 'adil bir karar vermek' },
  { name: 'Chuwen', kiche: 'B’atz’', image: 'zamanın ipliği', person: 'Geçmişi bugüne bağlarsın. Elinden sanat ve zanaat gelir.', use: 'uzun sürecek bir işe başlamak' },
  { name: 'Eb’', kiche: 'E', image: 'yol', person: 'Yol açar, yol gösterirsin. Yerinde saymak seni yorar.', use: 'yola çıkmak ve evlilik konuşmak' },
  { name: 'B’en', kiche: 'Aj', image: 'mısır ve kamış', person: 'Akıllı ve şanslı sayılırsın. Havan çabuk değişir.', use: 'ev ve aile için iyi bir adım atmak' },
  { name: 'Ix', kiche: 'I’x', image: 'jaguar', person: 'Canlı ve güçlüsün. Sezgin aklından hızlı davranır.', use: 'gücünü toplamak' },
  { name: 'Men', kiche: 'Tz’ikin', image: 'kuş', person: 'İyi kalpli ve romantiksin. İşin ticaret yanını da görürsün.', use: 'iş ve para konuşmak' },
  { name: 'Kib’', kiche: 'Ajmaq', image: 'affetme', person: 'Cesur ve değişkensin. Affettikçe hafiflersin.', use: 'hatayı düzeltmek ve şükretmek' },
  { name: 'Kab’an', kiche: 'No’j', image: 'akıl', person: 'Tedbirlisin, sözüne danışılır.', use: 'akıl danışmak ve anlaşmak' },
  { name: 'Etz’nab’', kiche: 'Tijax', image: 'çakmaktaşı', person: 'Cesur ve onaransın. Çabuk parlayabilirsin.', use: 'zararlı bir bağı kesmek' },
  { name: 'Kawak', kiche: 'Kawoq', image: 'yağmur fırtınası', person: 'İyi tahmin eder, iyi tartarsın.', use: 'bir projeyi ilerletmek' },
  { name: 'Ajaw', kiche: 'Ajpu’', image: 'güneş', person: 'Yeteneklisin ama çabuk parlarsın.', use: 'ortak bir fikri hayata geçirmek' },
];

/**
 * The 28 stations with TDV's order. Sources give differing uses; only those kept here are the ones that
 * the Agrippa list and the modern compilation do not contradict.
 */
export const MANSION_GUIDE: { name: string; image: string; good: string; avoid: string }[] = [
  { name: 'Şeretân', image: 'koçun boynuzları', good: 'yola çıkmak ve işe başlamak', avoid: 'ortaklık kurmak' },
  { name: 'Butayn', image: 'koçun karnı', good: 'değerli bir şeyi aramak ve yetkiliyle görüşmek', avoid: 'deniz yolculuğu' },
  { name: 'Süreyyâ', image: 'Ülker yıldızları', good: 'zanaat, iş ve kazanç', avoid: 'evlilik adımı' },
  { name: 'Deberân', image: 'boğanın gözü', good: 'elindeki işte çalışmak', avoid: 'yapı işine başlamak ve dostla tartışmak' },
  { name: 'Hak’a', image: 'avcının başı', good: 'yolculuk, ders ve büyüklerden destek istemek', avoid: 'kalabalık işlere girmek' },
  { name: 'Hen’a', image: 'ikizlerin ayağı', good: 'sevgi ve dostluk', avoid: 'bakıma ve onarıma başlamak' },
  { name: 'Zirâ', image: 'aslanın pençesi', good: 'kazanç, dostluk ve sevgi', avoid: 'dava ve resmî çekişme' },
  { name: 'Nesre', image: 'aslanın burnu', good: 'sevgi, dostluk ve kara yolculuğu', avoid: 'işe adam almak' },
  { name: 'Tarf', image: 'aslanın gözü', good: 'kendini korumak ve sınır çizmek', avoid: 'yola çıkmak' },
  { name: 'Cebhe', image: 'aslanın alnı', good: 'yapı işi ve sevgi', avoid: 'uzun yol' },
  { name: 'Zübre', image: 'aslanın yelesi', good: 'yolculuk, kazanç ve yetkiliden istekte bulunmak', avoid: 'ağırdan almak' },
  { name: 'Sarfe', image: 'havanın dönüşü', good: 'ekim, hasat ve işe yerleşmek', avoid: 'deniz yolculuğu ve ilişki kararı' },
  { name: 'Avvâ', image: 'havlayan köpekler', good: 'kazanç, yolculuk ve sevgi', avoid: 'aşırıya kaçmak' },
  { name: 'Simâk', image: 'yüksekteki yıldız', good: 'sevgi ve deniz yolculuğu', avoid: 'kara yolculuğu' },
  { name: 'Gafr', image: 'örtü', good: 'kazı, birikim ve para işi', avoid: 'yolculuk ve aile içi tartışma' },
  { name: 'Zübânâ', image: 'akrebin kıskacı', good: 'alım satım', avoid: 'yolculuk ve evlilik adımı' },
  { name: 'İklîl', image: 'taç', good: 'kalıcı sevgi, yapı ve yükselme', avoid: 'riskli alışveriş' },
  { name: 'Kalb', image: 'akrebin kalbi', good: 'sağlam yapı kurmak', avoid: 'aile içi tartışma ve öfkeyle iş yapmak' },
  { name: 'Şevle', image: 'akrebin kuyruğu', good: 'zor bir işin üstüne gitmek', avoid: 'deniz yolculuğu ve ortaklık' },
  { name: 'Neâim', image: 'deve kuşları', good: 'hayvan bakımı ve ortak çalışma', avoid: 'evlilik ve para kararı' },
  { name: 'Belde', image: 'yıldızsız alan', good: 'hasat, kazanç ve yapı', avoid: 'evlilik adımı' },
  { name: 'Sa’dü’z-Zâbih', image: 'kurban kesenin yıldızı', good: 'toparlanmak ve bir yükten kurtulmak', avoid: 'evlilik ve ortaklık' },
  { name: 'Sa’dü Bula’', image: 'yutanın yıldızı', good: 'toparlanmak ve bir bağdan özgürleşmek', avoid: 'evlilik adımı' },
  { name: 'Sa’dü’s-Suûd', image: 'uğurların uğuru', good: 'yeni iş, sevgi ve evlilik', avoid: 'deniz yolculuğu' },
  { name: 'Sa’dü’l-Ahbiye', image: 'çadırların yıldızı', good: 'yapı işi ve haber göndermek', avoid: 'yeni dostluk ve evlilik adımı' },
  { name: 'Ferü’l-Evvel', image: 'kovanın ön ağzı', good: 'sevgi, dostluk ve kara yolculuğu', avoid: 'deniz yolculuğu' },
  { name: 'Ferü’s-Sânî', image: 'kovanın arka ağzı', good: 'ticaret, ekim ve toparlanmak', avoid: 'yapı işi ve deniz yolculuğu' },
  { name: 'Batnü’l-Hût', image: 'balığın karnı', good: 'evlilik, ticaret ve yolculuk', avoid: 'kendini yormak' },
];

/** What an hour was picked for. */
export const HOUR_USE: Record<string, string> = {
  sun: 'yetkiliyle görüşmek', moon: 'ev işi ve kısa yol', mars: 'cesaret isteyen iş', mercury: 'yazışma ve pazarlık',
  jupiter: 'başvuru, imza ve destek istemek', venus: 'gönül almak ve buluşmak', saturn: 'toprak, yapı ve düzen işi',
};
