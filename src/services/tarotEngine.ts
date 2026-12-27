import { TarotCard, TarotSpreadConfig, DrawnCardState, TarotReadingResult } from '../types';
import { cryptoRandomBool, cryptoShuffle } from './deepSynthesisEngine';

const MAJOR_ARCANA_FILES: Record<number, string> = {
  0: 'RWS_Tarot_00_Fool.jpg',
  1: 'RWS_Tarot_01_Magician.jpg',
  2: 'RWS_Tarot_02_High_Priestess.jpg',
  3: 'RWS_Tarot_03_Empress.jpg',
  4: 'RWS_Tarot_04_Emperor.jpg',
  5: 'RWS_Tarot_05_Hierophant.jpg',
  6: 'RWS_Tarot_06_Lovers.jpg',
  7: 'RWS_Tarot_07_Chariot.jpg',
  8: 'RWS_Tarot_08_Strength.jpg',
  9: 'RWS_Tarot_09_Hermit.jpg',
  10: 'RWS_Tarot_10_Wheel_of_Fortune.jpg',
  11: 'RWS_Tarot_11_Justice.jpg',
  12: 'RWS_Tarot_12_Hanged_Man.jpg',
  13: 'RWS_Tarot_13_Death.jpg',
  14: 'RWS_Tarot_14_Temperance.jpg',
  15: 'RWS_Tarot_15_Devil.jpg',
  16: 'RWS_Tarot_16_Tower.jpg',
  17: 'RWS_Tarot_17_Star.jpg',
  18: 'RWS_Tarot_18_Moon.jpg',
  19: 'RWS_Tarot_19_Sun.jpg',
  20: 'RWS_Tarot_20_Judgement.jpg',
  21: 'RWS_Tarot_21_World.jpg',
};

export function getTarotCardImageFileName(card: TarotCard): string {
  if (card.imageFileName) return card.imageFileName;
  if (card.arcana === 'Major') {
    return MAJOR_ARCANA_FILES[card.number] || 'RWS_Tarot_00_Fool.jpg';
  }
  const numStr = String(card.number).padStart(2, '0');
  const suitPrefix =
    card.suit === 'Wands'
      ? 'Wands'
      : card.suit === 'Cups'
      ? 'Cups'
      : card.suit === 'Swords'
      ? 'Swords'
      : 'Pents';
  return `${suitPrefix}${numStr}.jpg`;
}

export function getTarotCardImageUrl(card: TarotCard): string {
  return `/tarot/${getTarotCardImageFileName(card).replace(/\.\w+$/, '')}.webp`;
}

export const TAROT_SPREADS: TarotSpreadConfig[] = [
  {
    id: 'single',
    nameTr: 'Günün Kartı & Rehberlik',
    cardCount: 1,
    descriptionTr: 'Günün enerjisini anlamak veya aklınızdaki tek bir soruya net yanıt almak için tek kartlık odaklanma.',
    positions: [
      { index: 1, titleTr: 'Kozmik Rehberlik', descriptionTr: 'Bugünün ana enerjisi, dikkat etmeniz gereken konu ve mesaj.' },
    ],
  },
  {
    id: 'cross_challenge',
    nameTr: 'Durum ve Engel (2 Kart)',
    cardCount: 2,
    descriptionTr: 'Hızlı ve berrak analiz: sizi neyin desteklediğini ve neyin önünüzde engel oluşturduğunu ortaya koyar.',
    positions: [
      { index: 1, titleTr: 'Temel Durum', descriptionTr: 'Meselenin merkezindeki aktif güç.' },
      { index: 2, titleTr: 'Karşıt Güç / Engel', descriptionTr: 'Yolunuzu tıkayan veya aşılması gereken sınav.' },
    ],
  },
  {
    id: 'past_present_future',
    nameTr: 'Geçmiş - Şimdi - Gelecek',
    cardCount: 3,
    descriptionTr: 'Zaman çizgisi boyunca enerjilerin akışını, mevcut duruma yol açan geçmişi ve olası gelişmeleri aydınlatır.',
    positions: [
      { index: 1, titleTr: 'Geçmişin Kökleri', descriptionTr: 'Bu durumu yaratan geçmiş deneyimler veya bilinçaltı inançlar.' },
      { index: 2, titleTr: 'Mevcut Durum (Şimdi)', descriptionTr: 'Şu anki gerçeklik, duygular ve aktif enerjiler.' },
      { index: 3, titleTr: 'Olası Gelecek', descriptionTr: 'Mevcut yön korunursa enerjinin evrileceği potansiyel.' },
    ],
  },
  {
    id: 'mind_body_soul',
    nameTr: 'Zihin - Beden - Ruh Dengesi',
    cardCount: 3,
    descriptionTr: 'Kişisel bütünlüğün ve içsel uyumun üç temel boyutunu inceleyen denge açılımı.',
    positions: [
      { index: 1, titleTr: 'Zihin (Mental Durum)', descriptionTr: 'Düşünce kalıplarınız ve zihinsel berraklık.' },
      { index: 2, titleTr: 'Beden (Maddi Alan)', descriptionTr: 'Fiziksel enerji seviyeniz, sağlık ve günlük rutinler.' },
      { index: 3, titleTr: 'Ruh (Manevi Yön)', descriptionTr: 'Sezgileriniz ve yüksek benliğinizin mesajı.' },
    ],
  },
  {
    id: 'situation_action_outcome',
    nameTr: 'Durum - Eylem - Sonuç',
    cardCount: 3,
    descriptionTr: 'Bir karar aşamasında ne yapılması gerektiğini ve atılacak adımın getireceği neticeyi gösterir.',
    positions: [
      { index: 1, titleTr: 'Durumun Özü', descriptionTr: 'Mevcut şartların gerçek yüzü ve görünmeyen dinamikler.' },
      { index: 2, titleTr: 'Tavsiye Edilen Eylem', descriptionTr: 'Atmanız gereken cesur adım veya tutum.' },
      { index: 3, titleTr: 'Ulaşılacak Netice', descriptionTr: 'Bu eylemin hayatınıza getireceği sonuç veya ders.' },
    ],
  },
  {
    id: 'love_relationship',
    nameTr: 'Aşk & İlişki Dinamiği (4 Kart)',
    cardCount: 4,
    descriptionTr: 'İki insan arasındaki duygusal bağı, gizli beklentileri, ortak sınavı ve ilişkinin geleceğini çözümler.',
    positions: [
      { index: 1, titleTr: 'Sizin Kalbiniz', descriptionTr: 'İlişkiye kattığınız duygular ve beklentileriniz.' },
      { index: 2, titleTr: 'Karşı Tarafın Enerjisi', descriptionTr: 'Size karşı hisleri ve bilinçaltı yaklaşımı.' },
      { index: 3, titleTr: 'Ortak Bağ ve Sınav', descriptionTr: 'İlişkinin ruhsal amacı veya aranızdaki temel sınav.' },
      { index: 4, titleTr: 'İlişkinin Geleceği', descriptionTr: 'Birlikte varabileceğiniz ortak harmoni ve potansiyel.' },
    ],
  },
  {
    id: 'career_wealth',
    nameTr: 'Kariyer & Bolluk Kapısı (4 Kart)',
    cardCount: 4,
    descriptionTr: 'İş hayatı, finansal fırsatlar, saklı yetenekler ve başarı için izlenecek strateji.',
    positions: [
      { index: 1, titleTr: 'Mevcut Mesleki Güç', descriptionTr: 'Şu anki konumunuz ve en büyük avantajınız.' },
      { index: 2, titleTr: 'Açılan Fırsat Kapısı', descriptionTr: 'Yaklaşan potansiyel kazançlar veya yeni projeler.' },
      { index: 3, titleTr: 'Mesleki Engel', descriptionTr: 'Sizi yavaşlatan rekabet, şüphe veya alışkanlık.' },
      { index: 4, titleTr: 'Başarı Stratejisi', descriptionTr: 'Kariyerinizde ilerlemenizi sağlayacak bilge adım.' },
    ],
  },
  {
    id: 'celtic_cross',
    nameTr: 'Büyük Kelt Haçı (10 Kart)',
    cardCount: 10,
    descriptionTr: 'Tarot geleneğinin en kapsamlı açılımı. Konunun geçmişinden geleceğine tüm boyutlarını analiz eder.',
    positions: [
      { index: 1, titleTr: '1. Merkez (Şimdiki An)', descriptionTr: 'Konunun kalbinde yatan temel atmosfer.' },
      { index: 2, titleTr: '2. Çapraz Güç / Engel', descriptionTr: 'Merkezi kesen, zorlayan veya dönüştüren etki.' },
      { index: 3, titleTr: '3. Bilinçaltı Kökler', descriptionTr: 'Durumu besleyen derin inançlar ve temel.' },
      { index: 4, titleTr: '4. Yakın Geçmiş', descriptionTr: 'Etkisi henüz yeni azalan geçmiş olaylar.' },
      { index: 5, titleTr: '5. Taç (Bilinçli Hedef)', descriptionTr: 'Ulaşmak istediğiniz ideal ve odak noktası.' },
      { index: 6, titleTr: '6. Yakın Gelecek', descriptionTr: 'Önümüzdeki haftalarda belirecek ilk dönüm noktası.' },
      { index: 7, titleTr: '7. Kendi Tutumunuz', descriptionTr: 'Duruma yaklaşımınız ve duruşunuz.' },
      { index: 8, titleTr: '8. Dış Çevre', descriptionTr: 'Çevrenizdeki insanların etkisi ve koşulları.' },
      { index: 9, titleTr: '9. Umutlar ve Korkular', descriptionTr: 'İçinizde taşıdığınız en büyük beklenti veya kaygı.' },
      { index: 10, titleTr: '10. Nihai Sonuç', descriptionTr: 'Yolculuğun sonunda varılacak somut netice.' },
    ],
  },
];

// COMPLETE 78 RIDER-WAITE TAROT CARDS (22 Major + 14 Wands + 14 Cups + 14 Swords + 14 Pentacles)
export const TAROT_DECK: TarotCard[] = [
  // ==================== MAJOR ARCANA (0 - 21) ====================
  {
    id: 'major_0', name: 'The Fool', nameTr: 'Deli (Joker)', number: 0, arcana: 'Major', suit: 'None',
    element: 'Hava', astrology: 'Uranüs',
    uprightKeywords: ['Yeni Başlangıç', 'Masumiyet', 'Özgürlük', 'Kozmik Güven'],
    reversedKeywords: ['Dikkatsizlik', 'Risk Körlüğü', 'Kararsızlık'],
    uprightMeaning: 'Hayatınızda yepyeni ve heyecan verici bir sayfa açılıyor. İçinizdeki saf meraka güvenerek cesur bir adım atma zamanı.',
    reversedMeaning: 'Gereksiz tehlikelere atılıyor veya hazırlıksız adımlar atıyor olabilirsiniz. Spontanlık ile pervasızlık arasındaki farkı gözetin.',
    advice: 'Korkularınızı bir kenara bırakın ve bilinmeyene güvenle adım atın.',
    symbolism: 'Uçurumun kenarındaki genç, yeni başlangıçların saf potansiyelini; beyaz köpek ise koruyucu içgüdüyü simgeler.'
  },
  {
    id: 'major_1', name: 'The Magician', nameTr: 'Büyücü', number: 1, arcana: 'Major', suit: 'None',
    element: 'Hava', astrology: 'Merkür',
    uprightKeywords: ['Tezahür Gücü', 'Yaratıcılık', 'Beceriklilik', 'İrade'],
    reversedKeywords: ['Manipülasyon', 'İllüzyon', 'Dağınık Enerji'],
    uprightMeaning: 'İstediğiniz her şeyi gerçeğe dönüştürmek için gereken tüm araçlar elinizde. İradenizi niyetinizle birleştirin.',
    reversedMeaning: 'Yeteneklerinizi harekete geçirmekten kaçınıyor ya da enerjinizi yanlış hedeflere dağıtıyor olabilirsiniz.',
    advice: 'Gücünüzün farkına varın; elinizdeki imkanları akıllıca birleştirip eyleme geçin.',
    symbolism: 'Masanın üzerindeki asa, kupa, kılıç ve tılsım dört elementi; sonsuzluk işareti sınırsız zihinsel kudreti temsil eder.'
  },
  {
    id: 'major_2', name: 'The High Priestess', nameTr: 'Başrahibe (Azize)', number: 2, arcana: 'Major', suit: 'None',
    element: 'Su', astrology: 'Ay',
    uprightKeywords: ['Sezgi', 'Bilinçaltı', 'Gizem', 'İçsel Bilgelik'],
    reversedKeywords: ['Sezgiyi Bastırma', 'Açığa Çıkan Sırlar', 'Yüzeysellik'],
    uprightMeaning: 'Cevaplar dışarıda değil, kendi ruhunuzun derinliklerinde gizli. Sessizliğe çekilin, rüyalarınızı ve sezgilerinizi dinleyin.',
    reversedMeaning: 'İç sesinizi görmezden gelip yalnızca somut kanıtlara takılıyor olabilirsiniz.',
    advice: 'Acele etmeyin; perde arkasındaki gerçeklerin kendiliğinden açığa çıkmasını bekleyin.',
    symbolism: 'B ve J sütunları ışık ile karanlığın dengesini, nar motifli perde kutsal bilgeliği simgeler.'
  },
  {
    id: 'major_3', name: 'The Empress', nameTr: 'İmparatoriçe', number: 3, arcana: 'Major', suit: 'None',
    element: 'Toprak', astrology: 'Venüs',
    uprightKeywords: ['Bereket', 'Doğurganlık', 'Şefkat', 'Bolluk'],
    reversedKeywords: ['Yaratıcı Tıkanıklık', 'Aşırı Vericilik', 'Tükenmişlik'],
    uprightMeaning: 'Hayatınızda sevgi, yaratım ve maddi-manevi bereket çiçek açıyor. Doğayla temas kurun ve üretken enerjinizi besleyin.',
    reversedMeaning: 'Kendinizi ihmal edip sürekli başkalarına veriyorsunuz. Kendi iç bahçenizi sulamayı unutmayın.',
    advice: 'Bolluğa layık olduğunuzu hissedin; sanatla ve sizi iyileştiren şeylerle çevrelenin.',
    symbolism: 'Buğday tarlaları ve Venüs simgesi doğanın tükenmez bereketini temsil eder.'
  },
  {
    id: 'major_4', name: 'The Emperor', nameTr: 'İmparator', number: 4, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Koç',
    uprightKeywords: ['Otorite', 'Yapı', 'Disiplin', 'Liderlik'],
    reversedKeywords: ['Katılık', 'Kontrol Saplantısı', 'Otorite Çatışması'],
    uprightMeaning: 'Hayatınızı sağlam temellere oturtma, sınırlarınızı çizme ve liderliği elinize alma vakti. Strateji sizi zirveye taşır.',
    reversedMeaning: 'Aşırı katı kurallarla hem kendinizi hem çevrenizi zorluyor olabilirsiniz.',
    advice: 'Düzeni sağlayın, hedeflerinize sadık kalın ancak adaleti ve esnekliği koruyun.',
    symbolism: 'Taş taht ve koç başları sarsılmaz gücü, tecrübeyi ve kararlı iradeyi simgeler.'
  },
  {
    id: 'major_5', name: 'The Hierophant', nameTr: 'Aziz (Başrahip)', number: 5, arcana: 'Major', suit: 'None',
    element: 'Toprak', astrology: 'Boğa',
    uprightKeywords: ['Gelenek', 'Rehberlik', 'Öğretmenlik', 'Etik'],
    reversedKeywords: ['Dogmatizm', 'Tabuları Yıkma', 'İsyan'],
    uprightMeaning: 'Köklü bilgiye, deneyimli bir rehbere veya manevi bir geleneğe başvurma zamanı. Ahlaki ilkelerle ilerleyin.',
    reversedMeaning: 'Size dayatılan eski kalıpları kırma ve kendi özgün yolunuzu çizme arzusu yükseliyor.',
    advice: 'Bilgeliği saygıyla dinleyin ve tecrübenin sunduğu rehberliği değerlendirin.',
    symbolism: 'Üç katlı taç ve anahtarlar ilahi, zihinsel ve dünyevi bilgi katmanlarını açmayı simgeler.'
  },
  {
    id: 'major_6', name: 'The Lovers', nameTr: 'Aşıklar', number: 6, arcana: 'Major', suit: 'None',
    element: 'Hava', astrology: 'İkizler',
    uprightKeywords: ['Aşk', 'Uyum', 'Değer Seçimi', 'Ruh Bağı'],
    reversedKeywords: ['Uyumsuzluk', 'Kararsızlık', 'Değer Çatışması'],
    uprightMeaning: 'Derin bir kalp bağı, ruhsal birliktelik ve hayati bir seçim. Kalbinizin gerçek arzusu ile değerlerinizi hizalayın.',
    reversedMeaning: 'İlişkide iletişim kopukluğu veya kalp ile akıl arasında sıkışıp kalma hissi.',
    advice: 'Seçiminizi dış baskılara göre değil, kalbinizin dürüstlüğüne göre yapın.',
    symbolism: 'Başmelek Rafael üzerlerine kutsama yayarken, iki figür zıt kutupların birliğini simgeler.'
  },
  {
    id: 'major_7', name: 'The Chariot', nameTr: 'Savaş Arabası', number: 7, arcana: 'Major', suit: 'None',
    element: 'Su', astrology: 'Yengeç',
    uprightKeywords: ['Zafer', 'İrade Gücü', 'Odaklanma', 'Kararlılık'],
    reversedKeywords: ['Yön Kaybı', 'Saldırganlık', 'Kontrol Eksikliği'],
    uprightMeaning: 'Zıt güçleri tek bir hedefe kanalize ederek net bir zafer kazanıyorsunuz. Odağınızı koruduğunuz sürece engel tanımazsınız.',
    reversedMeaning: 'Enerjinizi dağıtıyor veya sabırsızlıkla gereksiz çatışmalara giriyorsunuz.',
    advice: 'Tereddüt etmeyin; çelişkili duygularınızı iradeyle hizalayıp ileri atılın.',
    symbolism: 'Siyah ve beyaz sfenksler zıt dürtülerin bilinçli iradeyle yönetilmesini temsil eder.'
  },
  {
    id: 'major_8', name: 'Strength', nameTr: 'Güç', number: 8, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Aslan',
    uprightKeywords: ['İçsel Güç', 'Şefkat', 'Cesaret', 'Sabır'],
    reversedKeywords: ['Özgüven Kaybı', 'Ham Öfke', 'İçsel Çekince'],
    uprightMeaning: 'Gerçek güç kaba kuvvetle değil, şefkat ve sarsılmaz sabırla kazanılır. İçinizdeki aslanı nezaketle yönetiyorsunuz.',
    reversedMeaning: 'Kendinize inanmakta zorlanıyor veya kontrolsüz tepkilere yenik düşüyorsunuz.',
    advice: 'Zorluklara sertlikle değil, dingin ve özgüvenli bir duruşla karşılık verin.',
    symbolism: 'Aslanın ağzını nazikçe tutan figür, ruhun dürtüler üzerindeki zarif hakimiyetini gösterir.'
  },
  {
    id: 'major_9', name: 'The Hermit', nameTr: 'Ermiş', number: 9, arcana: 'Major', suit: 'None',
    element: 'Toprak', astrology: 'Başak',
    uprightKeywords: ['İçsel Arayış', 'Bilgelik', 'Tefekkür', 'Aydınlanma'],
    reversedKeywords: ['İzolasyon', 'Yalnızlık Korkusu', 'Kaçış'],
    uprightMeaning: 'Dünyanın gürültüsünden uzaklaşma ve kendi fenerinizin ışığında hakikati arama vakti.',
    reversedMeaning: 'Gereksiz yere insanlardan uzaklaşıyor veya yalnızlık duygusuna hapsoluyorsunuz.',
    advice: 'Sessizlikte kalın ve kendi içsel rehberinizin sizi aydınlatmasına izin verin.',
    symbolism: 'Eldeki fener hakikat ışığını, dağın zirvesi ulaşılan yüksek bilinci simgeler.'
  },
  {
    id: 'major_10', name: 'Wheel of Fortune', nameTr: 'Kader Çarkı', number: 10, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Jüpiter',
    uprightKeywords: ['Kader', 'Şans', 'Dönüm Noktası', 'Döngüler'],
    reversedKeywords: ['Direnç', 'Beklenmedik Gecikme', 'Tekrar Eden Döngü'],
    uprightMeaning: 'Kaderin çarkı lehinize dönüyor. Beklenmedik olumlu değişimler ve yeni bir döngü başlıyor.',
    reversedMeaning: 'Planlar geçici olarak yavaşlayabilir; çarkın dönüşüne sabırla uyumlanın.',
    advice: 'Değişime direnmeyin; açılan yeni kapılardan güvenle geçin.',
    symbolism: 'Çarkın üzerindeki figürler iniş ve çıkışları, köşelerdeki varlıklar evrensel düzeni temsil eder.'
  },
  {
    id: 'major_11', name: 'Justice', nameTr: 'Adalet', number: 11, arcana: 'Major', suit: 'None',
    element: 'Hava', astrology: 'Terazi',
    uprightKeywords: ['Hakikat', 'Adalet', 'Karma', 'Dürüstlük'],
    reversedKeywords: ['Önyargı', 'Sorumluluktan Kaçma', 'Dengesizlik'],
    uprightMeaning: 'Ektiğinizi biçeceğiniz, adaletin ve netliğin tecelli edeceği bir evredesiniz. Dürüstlük ödüllendirilecek.',
    reversedMeaning: 'Kendinize veya başkalarına karşı tamamen şeffaf davranmıyor olabilirsiniz.',
    advice: 'Kararlarınızda tarafsız olun; mantık ile vicdanı aynı terazide tartın.',
    symbolism: 'Kılıç keskin ayrım gücünü, terazi mutlak kozmik dengeyi simgeler.'
  },
  {
    id: 'major_12', name: 'The Hanged Man', nameTr: 'Asılan Adam', number: 12, arcana: 'Major', suit: 'None',
    element: 'Su', astrology: 'Neptün',
    uprightKeywords: ['Yeni Perspektif', 'Teslimiyet', 'Duraklama', 'Aydınlanma'],
    reversedKeywords: ['İnatçılık', 'Boşa Çırpınış', 'Kurban Psikolojisi'],
    uprightMeaning: 'Eski yöntemler işlemiyor. Durumu tersyüz edip farklı bir açıdan görme zamanı. Bazen beklemek en bilge eylemdir.',
    reversedMeaning: 'Değişime direniyor ve çırpındıkça düğümü daha da sıkıyorsunuz.',
    advice: 'Zorlamayı bırakın ve olayın size göstermek istediği yeni bakış açısını fark edin.',
    symbolism: 'Baş aşağı asılı figürün başındaki hale, teslimiyetten doğan aydınlanmayı simgeler.'
  },
  {
    id: 'major_13', name: 'Death', nameTr: 'Ölüm (Büyük Dönüşüm)', number: 13, arcana: 'Major', suit: 'None',
    element: 'Su', astrology: 'Akrep',
    uprightKeywords: ['Dönüşüm', 'Kapanış', 'Yeniden Doğuş', 'Arınma'],
    reversedKeywords: ['Değişime Direnç', 'Eskiyi Bırakamama', 'Erteleme'],
    uprightMeaning: 'Miadını doldurmuş bir dönemin bitişi ve küllerden doğuş. Bir kapı kapanmadan yenisi açılamaz.',
    reversedMeaning: 'Artık size hizmet etmeyen bir ilişkiye, işe ya da alışkanlığa tutunuyorsunuz.',
    advice: 'Bırakmanız gerekeni sevgiyle uğurlayın; bu son yeni bir başlangıcın kapısıdır.',
    symbolism: 'Ufukta doğan altın güneş, her sonun ardındaki taze başlangıcı müjdeler.'
  },
  {
    id: 'major_14', name: 'Temperance', nameTr: 'Denge (İtidal)', number: 14, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Yay',
    uprightKeywords: ['Denge', 'Uyum', 'Sabır', 'Şifa'],
    reversedKeywords: ['Aşırılık', 'Sabırsızlık', 'Dengesizlik'],
    uprightMeaning: 'Zıtlıkları bir araya getirip hayatınızda kalıcı bir harmoni yaratıyorsunuz. Ölçülülük ve sabır şifa getirir.',
    reversedMeaning: 'Uçlarda yaşıyor veya içsel dengenizi kaybediyorsunuz.',
    advice: 'Acele etmeyin; farklı alanları sabırla harmanlayıp orta yolu bulun.',
    symbolism: 'İki kupa arasında su akıtan melek, ruhsal ve maddi akışın dengesini simgeler.'
  },
  {
    id: 'major_15', name: 'The Devil', nameTr: 'Şeytan (Gölge Benlik)', number: 15, arcana: 'Major', suit: 'None',
    element: 'Toprak', astrology: 'Oğlak',
    uprightKeywords: ['Bağımlılık', 'Maddi İllüzyon', 'Gölge Yüz', 'Tutsaklık'],
    reversedKeywords: ['Zincirleri Kırma', 'Özgürleşme', 'Farkındalık'],
    uprightMeaning: 'Sizi bağlayan zincirler aslında gevşek; kendi yarattığınız korku ve alışkanlıkların esiri olmuş olabilirsiniz.',
    reversedMeaning: 'Gözünüz açılıyor! Sizi sınırlayan bağımlılıklardan ve toksik kalıplardan özgürleşiyorsunuz.',
    advice: 'Gölgenizle yüzleşin; korktuğunuz şeyi tanıdığınızda üzerinizdeki gücü biter.',
    symbolism: 'Gevşek zincirler tutsaklığın zihinsel bir yanılsama olduğunu fısıldar.'
  },
  {
    id: 'major_16', name: 'The Tower', nameTr: 'Yıkılan Kule', number: 16, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Mars',
    uprightKeywords: ['Ani Uyanış', 'Yanılsamanın Sonu', 'Radikal Değişim'],
    reversedKeywords: ['Krizi Erteleme', 'Değişim Korkusu', 'Bastırılmış Gerçek'],
    uprightMeaning: 'Sahte temeller üzerine kurulan yapı ani bir gerçekle yıkılıyor. Bu yıkım sizi hakikate uyandıran özgürlüktür.',
    reversedMeaning: 'Yıkılması gereken bir düzeni zorla ayakta tutmaya çalışıyorsunuz.',
    advice: 'Enkaza üzülmeyin; artık sağlam ve dürüst temeller üzerinde yeniden inşa edebilirsiniz.',
    symbolism: 'Yıldırım, sahte kibir ve yanılsamaların hakikat karşısındaki çöküşünü simgeler.'
  },
  {
    id: 'major_17', name: 'The Star', nameTr: 'Yıldız', number: 17, arcana: 'Major', suit: 'None',
    element: 'Hava', astrology: 'Kova',
    uprightKeywords: ['Umut', 'İlham', 'Huzur', 'Şifa'],
    reversedKeywords: ['Umutsuzluk', 'İnanç Kaybı', 'İçsel Yorgunluk'],
    uprightMeaning: 'Fırtına dindi; gökyüzündeki umut yıldızı yolunuzu aydınlatıyor. Kalbiniz şifalanıyor ve yenileniyor.',
    reversedMeaning: 'Karanlığa odaklanıp yukarıdaki ışığı gözden kaçırıyorsunuz.',
    advice: 'Umudunuzu tazeleyin ve evrenin sunduğu şifa akışına kalbinizi açın.',
    symbolism: 'Suyu hem toprağa hem göle döken figür, bilinç ve bilinçaltının cömert şifasını anlatır.'
  },
  {
    id: 'major_18', name: 'The Moon', nameTr: 'Ay', number: 18, arcana: 'Major', suit: 'None',
    element: 'Su', astrology: 'Balık',
    uprightKeywords: ['İllüzyon', 'Rüyalar', 'Bilinçaltı', 'Derin Sezgi'],
    reversedKeywords: ['Sırların Çözülmesi', 'Aydınlığa Çıkış', 'Korkudan Arınma'],
    uprightMeaning: 'Gece vaktindesiniz; her şey göründüğü gibi olmayabilir. Rüyalarınız ve sezgileriniz karanlıkta size yol gösterir.',
    reversedMeaning: 'Yanılsamalar dağılıyor, belirsizliğin ardındaki çıplak gerçeği görmeye başlıyorsunuz.',
    advice: 'Korkuyla acele kararlar vermeyin; sis dağılana kadar gözlemleyin.',
    symbolism: 'Sudan çıkan ıstakoz bilinçaltının derinliklerinden yükselen kadim duyguları simgeler.'
  },
  {
    id: 'major_19', name: 'The Sun', nameTr: 'Güneş', number: 19, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Güneş',
    uprightKeywords: ['Neşe', 'Zafer', 'Canlılık', 'Aydınlık'],
    reversedKeywords: ['Geçici Gölgelenme', 'Aşırı İyimserlik', 'Yorgunluk'],
    uprightMeaning: 'Destenin en bereketli kartı! Başarı, sıcaklık, tam canlılık ve neşe sizinle. Karanlık tamamen dağıldı.',
    reversedMeaning: 'Güneş hala parlıyor ancak geçici bir bulut ardında kalmış gibi hissedebilirsiniz.',
    advice: 'Işığınızı gururla yayın ve hayatın getirdiği güzellikleri coşkuyla kucaklayın.',
    symbolism: 'Beyaz at üzerindeki çocuk masum zaferi, ayçiçekleri doğanın güneşle dansını simgeler.'
  },
  {
    id: 'major_20', name: 'Judgement', nameTr: 'Mahkeme (Uyanış)', number: 20, arcana: 'Major', suit: 'None',
    element: 'Ateş', astrology: 'Plüton',
    uprightKeywords: ['Kozmik Çağrı', 'Uyanış', 'Bağışlama', 'Yeniden Doğuş'],
    reversedKeywords: ['Kendini Suçlama', 'Geçmişe Takılma', 'Çağrıyı Duymama'],
    uprightMeaning: 'Geçmişin yüklerini geride bırakıp gerçek yaşam amacınıza uyanma zamanı. İçsel bir çağrı sizi yukarı davet ediyor.',
    reversedMeaning: 'Geçmiş hatalarınız için kendinizi yargılamayı bırakmalısınız.',
    advice: 'İçinizdeki kutsal çağrıyı duyun ve eski benliğinizi sevgiyle affederek ayağa kalkın.',
    symbolism: 'Yükselen figürler bilincin uyanışını ve karmik özgürleşmeyi temsil eder.'
  },
  {
    id: 'major_21', name: 'The World', nameTr: 'Dünya', number: 21, arcana: 'Major', suit: 'None',
    element: 'Toprak', astrology: 'Satürn',
    uprightKeywords: ['Tamamlanma', 'Bütünlük', 'Zafer', 'Kozmik Uyum'],
    reversedKeywords: ['Yarım Kalan İşler', 'Gecikme', 'Kapanış Yapamama'],
    uprightMeaning: 'Büyük bir döngü başarıyla tamamlandı. Kendinizle ve dünyayla tam bir bütünlük içindesiniz.',
    reversedMeaning: 'Büyük bir hedefin eşiğindesiniz ancak son adımı atmakta tereddüt ediyorsunuz.',
    advice: 'Bütünlüğünüzü kutlayın; bir kapıyı onurla kapatıp yeni bir evreye geçiyorsunuz.',
    symbolism: 'Defne çelengi içindeki dans eden figür kozmik yolculuğun kusursuz tamamlanışını gösterir.'
  },

  // ==================== MINOR ARCANA: WANDS / ASALAR (14 CARDS) ====================
  {
    id: 'wands_1', name: 'Ace of Wands', nameTr: 'Asa Ası', number: 1, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Koç / Aslan / Yay',
    uprightKeywords: ['İlham Kıvılcımı', 'Tutku', 'Yeni Girişim', 'Yaratıcı Güç'],
    reversedKeywords: ['Ertelenen İstek', 'Tıkanıklık', 'Kararsızlık'],
    uprightMeaning: 'İçinizde yanan parlak bir yaratıcı ateş var. Yeni bir projeye veya tutkulu bir başlangıca cesaretle adım atın.',
    reversedMeaning: 'İlhamınız var ancak harekete geçecek kıvılcımı henüz yakalamamışsınız.',
    advice: 'Kıvılcımı ateşe dönüştürün; tereddüt etmeden başlayın.',
    symbolism: 'Buluttan uzanan el, taze yeşermiş asayla evrensel yaratım enerjisini sunar.'
  },
  {
    id: 'wands_2', name: 'Two of Wands', nameTr: 'Asa İkilisi', number: 2, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Mars Koçta',
    uprightKeywords: ['Vizyon', 'Gelecek Planı', 'Genişleme', 'Keşif'],
    reversedKeywords: ['Bilinmezlik Korkusu', 'Kötü Planlama', 'Dar Ufuk'],
    uprightMeaning: 'Mevcut başarınız güvende; şimdi daha büyük ufuklara yelken açma ve strateji kurma vakti.',
    reversedMeaning: 'Konfor alanından çıkmaktan çekiniyorsunuz.',
    advice: 'Cesur olun ve vizyonunuzu sınırların ötesine taşıyın.',
    symbolism: 'Kalenin surlarından küreyi tutan figür geleceğin küresel planlarını simgeler.'
  },
  {
    id: 'wands_3', name: 'Three of Wands', nameTr: 'Asa Üçlüsü', number: 3, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Güneş Koçta',
    uprightKeywords: ['İlerleme', 'Beklenen Fırsatlar', 'Ticaret', 'Genişleme'],
    reversedKeywords: ['Gecikmeler', 'Beklentilerin Aksama Hali'],
    uprightMeaning: 'Gönderdiğiniz niyet ve emekler limana kazançla dönüyor. Ufukta yeni iş birlikleri beliriyor.',
    reversedMeaning: 'Sonuçlar biraz gecikebilir; rotanızdan şaşmadan sabredin.',
    advice: 'Hazırlıklarınızı tamamlayın; fırsatlar ufukta göründü.',
    symbolism: 'Denize bakan figür uzaklardan dönen bereketli gemileri izler.'
  },
  {
    id: 'wands_4', name: 'Four of Wands', nameTr: 'Asa Dörtlüsü', number: 4, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Venüs Koçta',
    uprightKeywords: ['Kutlama', 'Yuva Huzuru', 'Uyum', 'Karşılama'],
    reversedKeywords: ['Geçici Gerginlik', 'Yarım Kalan Kutlama'],
    uprightMeaning: 'Büyük bir sevinç, yuva saadeti ve sevdiklerinizle kutlama zamanı. Güvenli bir limana vardınız.',
    reversedMeaning: 'Ev veya yakın çevrede ufak sürtüşmeler neşeyi gölgeleyebilir.',
    advice: 'Başarılarınızı kutlamayı ihmal etmeyin; bu huzuru yaşayın.',
    symbolism: 'Çiçeklerle süslü dört asa kutsal bayramı ve istikrarı temsil eder.'
  },
  {
    id: 'wands_5', name: 'Five of Wands', nameTr: 'Asa Beşlisi', number: 5, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Satürn Aslanda',
    uprightKeywords: ['Rekabet', 'Fikir Çatışması', 'Dinamik Mücadele'],
    reversedKeywords: ['Çatışmadan Kaçış', 'Uzlaşma Zemini'],
    uprightMeaning: 'Herkesin kendi fikrini savunduğu hareketli bir rekabet ortamı. Sakinliğinizi koruyup yapıcı çözüme odaklanın.',
    reversedMeaning: 'Yıpratıcı tartışmalar son buluyor veya ortak noktada buluşuluyor.',
    advice: 'Enerjinizi ego savaşlarına değil, ortak hedefe kanalize edin.',
    symbolism: 'Yarışan beş genç gelişimin getirdiği sağlıklı rekabeti gösterir.'
  },
  {
    id: 'wands_6', name: 'Six of Wands', nameTr: 'Asa Altılısı', number: 6, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Jüpiter Aslanda',
    uprightKeywords: ['Zafer', 'Takdir Toplama', 'Özgüven', 'Liderlik'],
    reversedKeywords: ['Kibir', 'Geciken Ödül', 'Gözden Düşme'],
    uprightMeaning: 'Mücadeleniz taçlandı! Başarınız ve liderliğiniz toplum önünde alkışlanıyor.',
    reversedMeaning: 'Övgülerin etkisine kapılıp mütevazılığı kaybetmeyin.',
    advice: 'Başarınızı onurlandırın ancak öğrenme yolculuğunun sürdüğünü unutmayın.',
    symbolism: 'Defne çelenkli asasıyla ilerleyen süvari zaferi simgeler.'
  },
  {
    id: 'wands_7', name: 'Seven of Wands', nameTr: 'Asa Yedilisi', number: 7, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Mars Aslanda',
    uprightKeywords: ['Mevziyi Koruma', 'Cesaret', 'Direnç', 'Kararlılık'],
    reversedKeywords: ['Teslim Olma', 'Tükenmişlik', 'Baskı'],
    uprightMeaning: 'Yüksek bir konumdasınız ve rakipleriniz sizi sınıyor. İnançlarınızı ve sınırlarınızı cesaretle savunun.',
    reversedMeaning: 'Sürekli savunmada kalmaktan yorulmuş olabilirsiniz; savaşlarınızı seçin.',
    advice: 'Haklı olduğunuz konuda geri adım atmayın.',
    symbolism: 'Tepede durarak aşağıdakileri savuşturan figür azimli direnişi simgeler.'
  },
  {
    id: 'wands_8', name: 'Eight of Wands', nameTr: 'Asa Sekizlisi', number: 8, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Merkür Yayda',
    uprightKeywords: ['Hızlı Gelişmeler', 'Haberler', 'Seyahat', 'Akış'],
    reversedKeywords: ['Gecikmeler', 'Acelecilik', 'Yanlış İletişim'],
    uprightMeaning: 'Olaylar baş döndürücü hızla ilerliyor! Beklediğiniz haberler ve seyahat fırsatları kapıda.',
    reversedMeaning: 'Sabırsızlıkla aceleci davranmak yanlış anlaşılmalara yol açabilir.',
    advice: 'Akışın hızına uyum sağlayın ve fırsatları zamanında yakalayın.',
    symbolism: 'Gökyüzünden süzülen sekiz asa engelsiz enerji akışını temsil eder.'
  },
  {
    id: 'wands_9', name: 'Nine of Wands', nameTr: 'Asa Dokuzlusu', number: 9, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Ay Yayda',
    uprightKeywords: ['Dayanıklılık', 'Son Savunma', 'Azim', 'Tecrübe'],
    reversedKeywords: ['Aşırı Şüphecilik', 'Yorgunluk', 'Pes Etme'],
    uprightMeaning: 'Yoruldunuz ama vazgeçmediniz. Zafere giden son virajdasınız; içsel dayanıklılığınız sizi ayakta tutuyor.',
    reversedMeaning: 'Sürekli tetikte bekleyerek kendinizi gereksiz strese sokuyorsunuz.',
    advice: 'Biraz daha sabredin; sınavın sonuna geldiniz.',
    symbolism: 'Asasına yaslanan nöbetçi bitmeyen kararlılığı anlatır.'
  },
  {
    id: 'wands_10', name: 'Ten of Wands', nameTr: 'Asa Onlusu', number: 10, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Satürn Yayda',
    uprightKeywords: ['Ağır Yük', 'Aşırı Sorumluluk', 'Son Düzlük'],
    reversedKeywords: ['Yükü Devretme', 'Rahatlama', 'Gereksiz Fedakarlık'],
    uprightMeaning: 'Tek başınıza çok fazla sorumluluk üstlendiniz. Hedef yakın, ancak yüklerin bir kısmını paylaşmalısınız.',
    reversedMeaning: 'Taşıyamayacağınız yüklerin altında ezilmemek için hayır demeyi öğrenin.',
    advice: 'Her şeyi tek başınıza sırtlanmayın; görev dağılımı yapın.',
    symbolism: 'On ağır asayı şehre taşıyan figür aşırı sorumluluğu temsil eder.'
  },
  {
    id: 'wands_page', name: 'Page of Wands', nameTr: 'Asa Prensi', number: 11, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Toprak / Ateş Sentezi',
    uprightKeywords: ['Heyecanlı Haber', 'Merak', 'Keşif Ruhu', 'Coşku'],
    reversedKeywords: ['Kararsızlık', 'Başlayıp Bırakma', 'Sabırsızlık'],
    uprightMeaning: 'Yeni bir yaratıcı fikir, ilham verici bir haber veya macera arzusu doğuyor. Hevesle öğrenmeye açıksınız.',
    reversedMeaning: 'Bir hevesle başlayıp yarıda bırakma eğilimine dikkat edin.',
    advice: 'İçinizdeki kaşif ruhu serbest bırakın ve yeni fikri deneyin.',
    symbolism: 'Asasını hayranlıkla inceleyen genç, keşfedilmeyi bekleyen ateşi simgeler.'
  },
  {
    id: 'wands_knight', name: 'Knight of Wands', nameTr: 'Asa Şövalyesi', number: 12, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Ateşin Ateşi',
    uprightKeywords: ['Atılganlık', 'Macera', 'Tutkulu Eylem', 'Cesaret'],
    reversedKeywords: ['Dürtüsellik', 'Öfke', 'Plansız Hareket'],
    uprightMeaning: 'Hızlı hareket, cesur girişimler ve durdurulamaz bir tutku! Hedefe doğru dörtnala ilerliyorsunuz.',
    reversedMeaning: 'Sonucunu düşünmeden atılan adımlar yarım kalabilir.',
    advice: 'Cesaretinizi koruyun ancak yönünüzü ve stratejinizi netleştirin.',
    symbolism: 'Şahlanmış at üzerindeki şövalye saf ateş enerjisini ve hareketi simgeler.'
  },
  {
    id: 'wands_queen', name: 'Queen of Wands', nameTr: 'Asa Kraliçesi', number: 13, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Ateşin Suyu',
    uprightKeywords: ['Karizma', 'Özgüven', 'Sıcaklık', 'Çekicilik'],
    reversedKeywords: ['Kıskançlık', 'Baskınlık', 'İçe Kapanma'],
    uprightMeaning: 'Işığınızla çevrenizi ısıtıyor, özgüveniniz ve yaratıcı enerjinizle doğal bir çekim alanı yaratıyorsunuz.',
    reversedMeaning: 'Kendinizden şüphe ettiğinizde kontrolcü davranma riskiniz artar.',
    advice: 'Kendi değerinize inanın ve özgün ışığınızı saklamayın.',
    symbolism: 'Ayçiçeği ve kara kedi hem neşeyi hem bağımsız sezgiyi simgeler.'
  },
  {
    id: 'wands_king', name: 'King of Wands', nameTr: 'Asa Kralı', number: 14, arcana: 'Minor', suit: 'Wands',
    element: 'Ateş', astrology: 'Ateşin Havası',
    uprightKeywords: ['Büyük Vizyon', 'Karizmatik Liderlik', 'Girişimcilik'],
    reversedKeywords: ['Sabırsız Otorite', 'Kibir', 'Katı Beklentiler'],
    uprightMeaning: 'Büyük resmi gören, ilham veren ve vizyonunu gerçeğe dönüştüren olgun bir liderlik enerjisi.',
    reversedMeaning: 'Başkalarının hızına sabırsızlanıp kırıcı olabilirsiniz.',
    advice: 'Liderliği üstlenin, büyük düşünün ve ekibinize ilham verin.',
    symbolism: 'Tahtındaki ateş semenderleri dönüşen ve olgunlaşan yaratıcı gücü temsil eder.'
  },

  // ==================== MINOR ARCANA: CUPS / KUPALAR (14 CARDS) ====================
  {
    id: 'cups_1', name: 'Ace of Cups', nameTr: 'Kupa Ası', number: 1, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Yengeç / Akrep / Balık',
    uprightKeywords: ['Koşulsuz Sevgi', 'Duygusal Taşma', 'Ruhsal Uyanış', 'Yeni Aşk'],
    reversedKeywords: ['Duygusal Kuruluk', 'İçine Kapanma', 'Bastırılan Hisler'],
    uprightMeaning: 'Kadehiniz saf sevgi, şefkat ve yaratıcı ilhamla taşıyor. Kalbinizi yeni bir aşka veya derin bir huzura açın.',
    reversedMeaning: 'Duygularınızı bastırıyor ve incinme korkusuyla kalbinizi kapatıyorsunuz.',
    advice: 'Sevgiyi korkusuzca kabul edin ve kalpten paylaşın.',
    symbolism: 'Nilüfer gölüne taşan kupa, ilahi lütuf ve saf duygu bolluğunu anlatır.'
  },
  {
    id: 'cups_2', name: 'Two of Cups', nameTr: 'Kupa İkilisi', number: 2, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Venüs Yengeçte',
    uprightKeywords: ['Ruhsal Çift', 'Karşılıklı Aşk', 'Uyumlu Ortaklık'],
    reversedKeywords: ['Kopukluk', 'Eşitsiz İlişki', 'Yanlış Anlaşılma'],
    uprightMeaning: 'İki ruhun birbirini tanıması ve eşit bir sevgiyle birleşmesi. Hem aşkta hem ortaklıkta derin bir uyum.',
    reversedMeaning: 'İlişkide denge bozulmuş olabilir; karşılıklı beklentileri konuşun.',
    advice: 'Kalpten kalbe dürüstçe iletişim kurun.',
    symbolism: 'Kadehlerini tokuşturan iki figür eşitliği ve kalp birliğini simgeler.'
  },
  {
    id: 'cups_3', name: 'Three of Cups', nameTr: 'Kupa Üçlüsü', number: 3, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Merkür Yengeçte',
    uprightKeywords: ['Dostluk', 'Kutlama', 'Dayanışma', 'Birlikte Neşe'],
    reversedKeywords: ['Dedikodu', 'Dışlanma Hissi', 'Aşırı Eğlence'],
    uprightMeaning: 'Yakın dostlarla paylaşılan neşe, dayanışma ve kutlama anları. Sizi destekleyen bir çevre içindesiniz.',
    reversedMeaning: 'Sosyal çevrede yüzeysellik veya dedikodu huzur kaçırabilir.',
    advice: 'Dostlukların kıymetini bilin ve sevinci paylaşın.',
    symbolism: 'Kadehlerini kaldıran üç figür kardeşlik ve ortak mutluluğu simgeler.'
  },
  {
    id: 'cups_4', name: 'Four of Cups', nameTr: 'Kupa Dörtlüsü', number: 4, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Ay Yengeçte',
    uprightKeywords: ['İlgisizlik', 'Bıkkınlık', 'Fırsatı Görmemek', 'İçe Dönüş'],
    reversedKeywords: ['Uyanış', 'Yeni Heves', 'Hayata Katılma'],
    uprightMeaning: 'Elinizdekilere bakıp tatminsizlik hissedebilir, bu yüzden evrenin uzattığı yeni fırsatı gözden kaçırabilirsiniz.',
    reversedMeaning: 'Durgunluk dağılıyor; hayata ve fırsatlara yeniden ilgi duyuyorsunuz.',
    advice: 'Alışkanlık perdesini aralayın ve önünüze sunulan yeni kupayı fark edin.',
    symbolism: 'Ağaç altında kollarını bağlamış genç, buluttan uzanan dördüncü kupaya bakmamaktadır.'
  },
  {
    id: 'cups_5', name: 'Five of Cups', nameTr: 'Kupa Beşlisi', number: 5, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Mars Akrepte',
    uprightKeywords: ['Kayıp ve Yas', 'Pişmanlık', 'Geçmişe Odaklanma'],
    reversedKeywords: ['Kabullenme', 'Yaraları Sarma', 'İleriye Bakış'],
    uprightMeaning: 'Dökülen üç kupaya odaklanıp üzülüyorsunuz; ancak arkanızda hala ayakta duran iki dolu kupa var.',
    reversedMeaning: 'Acı geride kalıyor; olanı kabullenip yeni yola devam etme gücü buluyorsunuz.',
    advice: 'Geçmişin yasını bırakın ve elinizde kalan değerlere dönün.',
    symbolism: 'Siyah pelerinli figür dökülen kupalara bakarken, köprü ve sağlam iki kupa umudu temsil eder.'
  },
  {
    id: 'cups_6', name: 'Six of Cups', nameTr: 'Kupa Altılısı', number: 6, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Güneş Akrepte',
    uprightKeywords: ['Nostalji', 'Çocukluk Anıları', 'Masumiyet', 'Eski Dost'],
    reversedKeywords: ['Geçmişte Yaşamak', 'Büyümeye Direnç'],
    uprightMeaning: 'Eski bir dosttan haber alabilir, geçmişten gelen sıcak bir anı veya saf bir iyilikle kalbiniz ısınabilir.',
    reversedMeaning: 'Anılar güzel olsa da bugünün gerçekliğinden kopmamalısınız.',
    advice: 'Geçmişin güzel derslerini yanınıza alın ama bugünü yaşamayı unutmayın.',
    symbolism: 'Çiçek dolu kupa uzatan çocuk, saf ve karşılıksız sevgiyi simgeler.'
  },
  {
    id: 'cups_7', name: 'Seven of Cups', nameTr: 'Kupa Yedilisi', number: 7, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Venüs Akrepte',
    uprightKeywords: ['Çoklu Seçenekler', 'Hayal Gücü', 'İllüzyon', 'Kararsızlık'],
    reversedKeywords: ['Netlik', 'Karar Verme', 'Gerçeğe Dönüş'],
    uprightMeaning: 'Önünüzde pek çok çekici seçenek veya hayal duruyor. Hangisinin gerçek, hangisinin serap olduğunu ayırt etmelisiniz.',
    reversedMeaning: 'Kafa karışıklığı bitiyor; tek ve somut bir hedefe odaklanıyorsunuz.',
    advice: 'Hayaller arasında kaybolmayın; somut adımlar atabileceğiniz bir seçim yapın.',
    symbolism: 'Bulutlar üzerindeki yedi kupa arzuları, yanılsamaları ve olasılıkları gösterir.'
  },
  {
    id: 'cups_8', name: 'Eight of Cups', nameTr: 'Kupa Sekizlisi', number: 8, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Satürn Balıkta',
    uprightKeywords: ['Geride Bırakma', 'Ruhsal Arayış', 'Derinlik İsteği'],
    reversedKeywords: ['Korkudan Kıpırdayamama', 'Geri Dönüş', 'Tereddüt'],
    uprightMeaning: 'Görünürde her şey tamam olsa da ruhunuz daha derin bir anlam arıyor. Sizi tatmin etmeyen durumu arkada bırakıp yola çıkıyorsunuz.',
    reversedMeaning: 'Ayrılmanız gereken yerden korku nedeniyle ayrılamıyorsunuz.',
    advice: 'Ruhunuzun çağrısını dinleyin ve büyüyeceğiniz yüksekliğe yürüyün.',
    symbolism: 'Sekiz kupayı geride bırakıp ay ışığında dağa tırmanan yolcu ruhsal arayışı simgeler.'
  },
  {
    id: 'cups_9', name: 'Nine of Cups', nameTr: 'Kupa Dokuzlusu', number: 9, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Jüpiter Balıkta',
    uprightKeywords: ['Dileklerin Kabulü', 'Tatmin', 'Keyif', 'Bolluk'],
    reversedKeywords: ['Yüzeysel Haz', 'Aşırılık', 'İçsel Boşluk'],
    uprightMeaning: 'Tarotun "Dilek Kartı"! Kalbinizden geçen arzunun gerçekleştiği, duygusal ve maddi tatmin duyduğunuz bir dönem.',
    reversedMeaning: 'Dışsal konfor olsa da içsel anlam eksikliğini fark edebilirsiniz.',
    advice: 'Şükran duyun ve elde ettiğiniz mutluluğun tadını çıkarın.',
    symbolism: 'Dokuz altın kupanın önünde gülümseyen figür kişisel tatmini temsil eder.'
  },
  {
    id: 'cups_10', name: 'Ten of Cups', nameTr: 'Kupa Onlusu', number: 10, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Mars Balıkta',
    uprightKeywords: ['Aile Saadet', 'Tam Uyum', 'Kalıcı Mutluluk', 'Huzur'],
    reversedKeywords: ['Aile İçi Huzursuzluk', 'Değer Çatışması'],
    uprightMeaning: 'Duygusal bütünlük, yuva huzuru ve sevdiklerinizle paylaşılan kalıcı mutluluk. Gökkuşağı hayatınıza doğuyor.',
    reversedMeaning: 'Beklentilerle gerçekler arasında geçici ailevi uyumsuzluklar yaşanabilir.',
    advice: 'Sevdiklerinizle bağlarınızı onurlandırın ve huzurun değerini bilin.',
    symbolism: 'Gökkuşağı altındaki aile sahnesi duygusal tamamlanmayı simgeler.'
  },
  {
    id: 'cups_page', name: 'Page of Cups', nameTr: 'Kupa Prensi', number: 11, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Toprak / Su Sentezi',
    uprightKeywords: ['Tatlı Haber', 'Yaratıcı İlham', 'Romantik Mesaj', 'Sezgi'],
    reversedKeywords: ['Duygusal Alınganlık', 'Hayalcilik', 'Kaçış'],
    uprightMeaning: 'Kalbinizi gülümsetecek nazik bir mesaj, romantik bir teklif veya sanatsal bir ilham kapıda.',
    reversedMeaning: 'Aşırı alınganlık veya gerçeklerden hayallere kaçma eğilimi olabilir.',
    advice: 'Kalbinizi yumuşatın ve sezgisel ilhamlarınıza şans verin.',
    symbolism: 'Kupasından çıkan balığa bakan genç, beklenmedik yaratıcı sezgiyi simgeler.'
  },
  {
    id: 'cups_knight', name: 'Knight of Cups', nameTr: 'Kupa Şövalyesi', number: 12, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Suyun Ateşi',
    uprightKeywords: ['Romantik Teklif', 'Şövalyelik', 'İdealizm', 'Sanat'],
    reversedKeywords: ['Tutarsızlık', 'Abartılı Vaatler', 'Duygusal Dalgalanma'],
    uprightMeaning: 'Kalbinin sesini takip eden zarif bir enerji: aşk teklifi, sanatsal bir davet veya gönülden gelen bir uzlaşma.',
    reversedMeaning: 'Süslü sözlerin arkasında somut eylem olup olmadığını kontrol edin.',
    advice: 'Duygularınızı zarafetle ifade edin ancak ayaklarınızı yere basın.',
    symbolism: 'Beyaz atıyla dereyi geçen şövalye duygusal cesareti ve ideali temsil eder.'
  },
  {
    id: 'cups_queen', name: 'Queen of Cups', nameTr: 'Kupa Kraliçesi', number: 13, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Suyun Suyu',
    uprightKeywords: ['Derin Empati', 'Şefkat', 'Sezgisel Bilgelik', 'Şifa'],
    reversedKeywords: ['Duygusal Tükeniş', 'Başkalarının Yükünü Taşıma'],
    uprightMeaning: 'Güçlü sezgileriniz ve şefkatli kalbinizle hem kendinize hem çevrenize şifa oluyorsunuz.',
    reversedMeaning: 'Başkalarının duygularını fazla üstlenip kendi sınırlarınızı kaybedebilirsiniz.',
    advice: 'İç sesinize güvenin ve duygusal sınırlarınızı sevgiyle koruyun.',
    symbolism: 'Deniz kenarındaki tahtı ve kapalı kadehi derin sezgisel dünyayı simgeler.'
  },
  {
    id: 'cups_king', name: 'King of Cups', nameTr: 'Kupa Kralı', number: 14, arcana: 'Minor', suit: 'Cups',
    element: 'Su', astrology: 'Suyun Havası',
    uprightKeywords: ['Duygusal Olgunluk', 'Diplomasi', 'Sükunet', 'Bilgelik'],
    reversedKeywords: ['Duygu Bastırma', 'Manipülatif Sükunet', 'İçsel Fırtına'],
    uprightMeaning: 'Dalgalı denizlerin ortasında bile sükunetini koruyan olgun bir duygusal liderlik ve bilgelik.',
    reversedMeaning: 'Hislerinizi aşırı bastırmak içsel gerilimi artırabilir.',
    advice: 'Hem şefkatli hem de sarsılmaz bir dinginlikle durumu yönetin.',
    symbolism: 'Dalgalar üzerinde yüzen taht, fırtınada bile korunan içsel dengeyi gösterir.'
  },

  // ==================== MINOR ARCANA: SWORDS / KILIÇLAR (14 CARDS) ====================
  {
    id: 'swords_1', name: 'Ace of Swords', nameTr: 'Kılıç Ası', number: 1, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'İkizler / Terazi / Kova',
    uprightKeywords: ['Zihinsel Berraklık', 'Hakikat', 'Keskin Zeka', 'Karar'],
    reversedKeywords: ['Kafa Karışıklığı', 'Kırıcı Sözler', 'Belirsizlik'],
    uprightMeaning: 'Sisi delen bir kılıç gibi hakikat ortaya çıkıyor. Zihniniz berrak; önemli bir karar vermek için en keskin dönem.',
    reversedMeaning: 'Öfkeyle söylenen sözler veya dağınık düşünceler netliği gölgeleyebilir.',
    advice: 'Gerçeği netleştirin ve kararınızı berrak bir zihinle ifade edin.',
    symbolism: 'Taç takmış kılıç zihinsel zaferi ve gerçeğin keskin gücünü simgeler.'
  },
  {
    id: 'swords_2', name: 'Two of Swords', nameTr: 'Kılıç İkilisi', number: 2, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Ay Terazide',
    uprightKeywords: ['Karar Kavşağı', 'Çıkmaz', 'Görmezden Gelme', 'Denge Arayışı'],
    reversedKeywords: ['Gözbağının Açılması', 'Kararsızlığın Bitmesi'],
    uprightMeaning: 'İki seçenek arasında sıkışıp kalmış ve gözlerinizi gerçeğe kapatmış olabilirsiniz. Duygularla mantığı uzlaştırın.',
    reversedMeaning: 'Artık gerçeği görmekten kaçamıyorsunuz; karar anı geldi.',
    advice: 'Gözbağını çıkarın ve verileri sakince değerlendirerek seçim yapın.',
    symbolism: 'Gözleri bağlı kadın ve çapraz kılıçlar ertelenen kararı simgeler.'
  },
  {
    id: 'swords_3', name: 'Three of Swords', nameTr: 'Kılıç Üçlüsü', number: 3, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Satürn Terazide',
    uprightKeywords: ['Kalp Kırıklığı', 'Keder', 'Ağır Gerçek', 'Arınma'],
    reversedKeywords: ['İyileşme', 'Bağışlama', 'Acının Hafiflemesi'],
    uprightMeaning: 'Acı bir gerçekle yüzleşme veya duygusal kırılma. Bu yağmur kalbinizi yanılsamalardan arındırmak için yağıyor.',
    reversedMeaning: 'Yaralar kabuk bağlıyor; affetmeyi seçerek özgürleşiyorsunuz.',
    advice: 'Acıyı bastırmayın, hissedin ve geçmesine izin verin.',
    symbolism: 'Fırtınalı gökte üç kılıçla delinmiş kalp derin duygusal arınmayı temsil eder.'
  },
  {
    id: 'swords_4', name: 'Four of Swords', nameTr: 'Kılıç Dörtlüsü', number: 4, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Jüpiter Terazide',
    uprightKeywords: ['Dinlenme', 'Zihinsel Mola', 'İyileşme', 'Meditasyon'],
    reversedKeywords: ['Tükenmişlik', 'Dinlenmeyi Reddetme', 'Toparlanma'],
    uprightMeaning: 'Savaş yorgunu zihninizi dinlendirme zamanı. Geri çekilin, uyuyun ve enerjinizi yeniden toplayın.',
    reversedMeaning: 'Mola vermezseniz tükenmişlik kapınızı çalabilir.',
    advice: 'Kendinize sessiz bir dinlenme alanı tanıyın.',
    symbolism: 'Vitray pencere altında dinlenen şövalye zihinsel yenilenmeyi simgeler.'
  },
  {
    id: 'swords_5', name: 'Five of Swords', nameTr: 'Kılıç Beşlisi', number: 5, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Venüs Kovada',
    uprightKeywords: ['Boş Zafer', 'Çatışma', 'Ego Savaşı', 'Gerilim'],
    reversedKeywords: ['Barış Arayışı', 'Tartışmayı Bırakma', 'Ders Çıkarma'],
    uprightMeaning: 'Bir tartışmayı kazanmış olsanız bile ilişkide güven kaybı yaşanabilir. Her savaşı kazanmak zorunda değilsiniz.',
    reversedMeaning: 'Ego çatışmasını geride bırakıp uzlaşmaya yöneliyorsunuz.',
    advice: 'Haklı olmaktansa huzurlu ve yapıcı olmayı seçin.',
    symbolism: 'Toplanan kılıçlar ve uzaklaşan figürler bedeli ağır zaferi anlatır.'
  },
  {
    id: 'swords_6', name: 'Six of Swords', nameTr: 'Kılıç Altılısı', number: 6, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Merkür Kovada',
    uprightKeywords: ['Sakin Sulara Geçiş', 'İyileşme Yolculuğu', 'Uzaklaşma'],
    reversedKeywords: ['Geçmişin Çekimi', 'Yolculuğu Erteleme'],
    uprightMeaning: 'Fırtınalı bir dönemi geride bırakıp daha sakin ve güvenli kıyılara doğru ilerliyorsunuz.',
    reversedMeaning: 'Değişim zor gelse de eski limana dönmek çözüm değildir.',
    advice: 'Zihinsel yüklerinizi bırakıp sakin sulara doğru ilerleyin.',
    symbolism: 'Kıyıya ilerleyen sandal zorluklardan huzura geçişi simgeler.'
  },
  {
    id: 'swords_7', name: 'Seven of Swords', nameTr: 'Kılıç Yedilisi', number: 7, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Ay Kovada',
    uprightKeywords: ['Strateji', 'Gizlilik', 'Kurnazlık', 'Dikkat'],
    reversedKeywords: ['Gerçeğin Ortaya Çıkması', 'İtiraf', 'Dürüstlük'],
    uprightMeaning: 'Doğrudan yüzleşmek yerine stratejik hareket etme veya çevrenizdeki gizli niyetlere karşı dikkatli olma zamanı.',
    reversedMeaning: 'Saklanan bir gerçek gün yüzüne çıkıyor; açık oynamak en iyisidir.',
    advice: 'Hem kendi niyetinizde dürüst olun hem de detayları gözden kaçırmayın.',
    symbolism: 'Kamptan sessizce kılıç taşıyan figür gizli stratejiyi temsil eder.'
  },
  {
    id: 'swords_8', name: 'Eight of Swords', nameTr: 'Kılıç Sekizlisi', number: 8, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Jüpiter İkizlerde',
    uprightKeywords: ['Zihinsel Kısıtlanma', 'Korku Kalıpları', 'Çaresizlik Hissi'],
    reversedKeywords: ['Özgürleşme', 'Bakış Açısının Değişmesi', 'Çözüm'],
    uprightMeaning: 'Kendinizi çaresiz hissedebilirsiniz ancak etrafınızdaki kılıçlar sizi tamamen kapatmıyor. Kısıtlamaların çoğu zihinseldir.',
    reversedMeaning: 'Korkularınızın üzerine giderek kendi zihinsel hapishanenizden çıkıyorsunuz.',
    advice: 'Çözüm elinizin altında; korkunun gözbağını çıkarın.',
    symbolism: 'Gevşek bağlanmış figür ve çamurlu zemin zihinsel engelleri gösterir.'
  },
  {
    id: 'swords_9', name: 'Nine of Swords', nameTr: 'Kılıç Dokuzlusu', number: 9, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Mars İkizlerde',
    uprightKeywords: ['Kaygı', 'Uykusuzluk', 'Zihinsel Evham', 'Endişe'],
    reversedKeywords: ['Rahatlama', 'Kaygıların Dağılması', 'Destek Alma'],
    uprightMeaning: 'Gece zihninizde büyüttüğünüz endişeler gerçeğin çok ötesinde olabilir. Kaygılarınızı paylaşın.',
    reversedMeaning: 'Kabusların ve ağır endişelerin etkisi azalıyor; sabah ışığı doğuyor.',
    advice: 'Felaket senaryolarını durdurun ve gerçeklerle korkuları ayırın.',
    symbolism: 'Karanlıkta başını ellerine almış figür zihinsel kaygıyı temsil eder.'
  },
  {
    id: 'swords_10', name: 'Ten of Swords', nameTr: 'Kılıç Onlusu', number: 10, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Güneş İkizlerde',
    uprightKeywords: ['Kesin Bitiş', 'Dip Nokta', 'Kurtuluş', 'Yeni Şafak'],
    reversedKeywords: ['Toparlanma', 'Krizden Çıkış', 'Yenilenme'],
    uprightMeaning: 'Zorlu bir süreç kesin olarak sona eriyor. Bundan daha dibe gidilemez; ufukta şafak sökmeye başladı bile.',
    reversedMeaning: 'Ağır bir dönemin ardından hızla ayağa kalkıyor ve iyileşiyorsunuz.',
    advice: 'Biten döngüyü kapatın ve doğan yeni güne yüzünüzü dönün.',
    symbolism: 'Siyah göğün ardındaki altın şafak, kesin sonun ardından gelen umudu gösterir.'
  },
  {
    id: 'swords_page', name: 'Page of Swords', nameTr: 'Kılıç Prensi', number: 11, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Toprak / Hava Sentezi',
    uprightKeywords: ['Keskin Merak', 'Analiz', 'Hızlı Zihin', 'Gözlem'],
    reversedKeywords: ['Aceleci Yargı', 'Dedikodu', 'Dağınık Dikkat'],
    uprightMeaning: 'Yeni fikirler, keskin gözlem gücü ve öğrenme iştahı. Araştırmak ve sorular sormak için ideal zaman.',
    reversedMeaning: 'Bilgiyi tam doğrulamadan sert yorumlar yapmaktan kaçının.',
    advice: 'Merakınızı yapıcı bir araştırmaya dönüştürün.',
    symbolism: 'Rüzgarlı tepede kılıcını tutan genç, uyanık ve çevik zihni simgeler.'
  },
  {
    id: 'swords_knight', name: 'Knight of Swords', nameTr: 'Kılıç Şövalyesi', number: 12, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Havanın Ateşi',
    uprightKeywords: ['Hızlı Karar', 'Doğrudan İletişim', 'Keskin Odak'],
    reversedKeywords: ['Kırıcı Acelecilik', 'Sabırsızlık', 'Düşünmeden Konuşma'],
    uprightMeaning: 'Zihinsel kararlılık ve hızla hedefe yönelme! Fikirlerinizi büyük bir netlik ve cesaretle savunuyorsunuz.',
    reversedMeaning: 'Hız uğruna karşınızdakilerin duygularını ezmemeye özen gösterin.',
    advice: 'Kararlılığınızı koruyun ancak iletişime nezaket katın.',
    symbolism: 'Fırtına içinde ileri atılan şövalye hızlı zihinsel eylemi simgeler.'
  },
  {
    id: 'swords_queen', name: 'Queen of Swords', nameTr: 'Kılıç Kraliçesi', number: 13, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Havanın Suyu',
    uprightKeywords: ['Bağımsızlık', 'Berrak Sınırlar', 'Objektif Bilgelik', 'Dürüstlük'],
    reversedKeywords: ['Soğukluk', 'Katı Eleştiri', 'İncinmişlikten Doğan Mesafe'],
    uprightMeaning: 'Duygusallığa kapılmadan gerçeği gören, net sınırlar çizen ve tecrübesiyle bilgeleşmiş bir duruş.',
    reversedMeaning: 'Geçmiş kırgınlıklar yüzünden kalbinize kalın duvarlar örmüş olabilirsiniz.',
    advice: 'Dürüst ve net olun ancak merhameti tamamen dışlamayın.',
    symbolism: 'Gökyüzüne uzanan kılıç berrak gerçeği ve bağımsız zihni temsil eder.'
  },
  {
    id: 'swords_king', name: 'King of Swords', nameTr: 'Kılıç Kralı', number: 14, arcana: 'Minor', suit: 'Swords',
    element: 'Hava', astrology: 'Havanın Havası',
    uprightKeywords: ['Entelektüel Otorite', 'Adalet', 'Stratejik Zeka', 'Etik'],
    reversedKeywords: ['Manipülasyon', 'Katı Mantık', 'Soğuk Otorite'],
    uprightMeaning: 'Yüksek analitik zeka, tarafsız yargı ve stratejik bilgelik. Karmaşık konuları mantıkla çözüyorsunuz.',
    reversedMeaning: 'Zekanızı başkalarını baskılamak için kullanmamaya dikkat edin.',
    advice: 'Verilere dayanın, adil olun ve uzun vadeli strateji kurun.',
    symbolism: 'Tahtta dik tutulan kılıç tarafsız adalet ve zihinsel ustalığı simgeler.'
  },

  // ==================== MINOR ARCANA: PENTACLES / TILSIMLAR (14 CARDS) ====================
  {
    id: 'pentacles_1', name: 'Ace of Pentacles', nameTr: 'Tılsım Ası', number: 1, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Boğa / Başak / Oğlak',
    uprightKeywords: ['Maddi Fırsat', 'Bolluk Tohumu', 'Sağlam Temel', 'Yeni Gelir'],
    reversedKeywords: ['Kaçan Fırsat', 'Plansız Harcama', 'Maddi Endişe'],
    uprightMeaning: 'Elinize somut bir zenginlik, iş veya yatırım fırsatı bırakılıyor. Sağlam temelli bir başlangıç kapıda.',
    reversedMeaning: 'Somut bir fırsatı değerlendirmekte geç kalıyor veya bütçeyi zorluyor olabilirsiniz.',
    advice: 'Bu bereket tohumunu özenle ekin ve sabırla büyütün.',
    symbolism: 'Bahçeye açılan kemer altındaki altın tılsım dünyevi refahı simgeler.'
  },
  {
    id: 'pentacles_2', name: 'Two of Pentacles', nameTr: 'Tılsım İkilisi', number: 2, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Jüpiter Oğlakta',
    uprightKeywords: ['Esneklik', 'Çoklu Görev', 'Bütçe Dengesi', 'Uyum'],
    reversedKeywords: ['Dengesizlik', 'Yetişememe Hissi', 'Dağınıklık'],
    uprightMeaning: 'Birden fazla sorumluluğu veya finansal kalemi ustalıkla dengede tutuyorsunuz. Esnek kalmak anahtarınızdır.',
    reversedMeaning: 'Aynı anda çok fazla şeye yetişmeye çalışmak sizi yoruyor.',
    advice: 'Önceliklerinizi belirleyin ve ritminizi sadeleştirin.',
    symbolism: 'Sonsuzluk döngüsü içinde iki tılsımı çeviren figür uyumlu dengeyi simgeler.'
  },
  {
    id: 'pentacles_3', name: 'Three of Pentacles', nameTr: 'Tılsım Üçlüsü', number: 3, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Mars Oğlakta',
    uprightKeywords: ['Ustalık', 'Ekip Çalışması', 'Kalite', 'Takdir'],
    reversedKeywords: ['Ekip Uyumsuzluğu', 'Özensizlik', 'Motivasyon Kaybı'],
    uprightMeaning: 'İş birliği, uzmanlık ve titiz emeğin sonucunda saygın bir eser ve takdir ortaya çıkıyor.',
    reversedMeaning: 'Ekip içi iletişim eksikliği işin kalitesini düşürebilir.',
    advice: 'Farklı uzmanlıklara değer verin ve ustalığınızı özenle sergileyin.',
    symbolism: 'Katedral kemerini işleyen usta ve mimarlar kolektif zanaatı temsil eder.'
  },
  {
    id: 'pentacles_4', name: 'Four of Pentacles', nameTr: 'Tılsım Dörtlüsü', number: 4, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Güneş Oğlakta',
    uprightKeywords: ['Birikim', 'Güvenlik Arayışı', 'Sıkı Tutunma', 'Kontrol'],
    reversedKeywords: ['Cömertlik', 'Kıtlık Korkusunu Bırakma', 'Harcama'],
    uprightMeaning: 'Maddi güvenliği korumak adına tutumlu davranıyorsunuz; ancak aşırı sıkı tutunmak yeni akışı da engelleyebilir.',
    reversedMeaning: 'Kıtlık korkusunu geride bırakıp daha rahat paylaşmaya başlıyorsunuz.',
    advice: 'Tasarruf ile sağlıklı akış arasında denge kurun.',
    symbolism: 'Altın paralarına sıkıca sarılan figür güvence arzusunu gösterir.'
  },
  {
    id: 'pentacles_5', name: 'Five of Pentacles', nameTr: 'Tılsım Beşlisi', number: 5, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Merkür Boğada',
    uprightKeywords: ['Geçici Darlık', 'Yalnızlık Hissi', 'Yardımı Görmeme'],
    reversedKeywords: ['Toparlanma', 'Çıkış Yolu', 'Destek Bulma'],
    uprightMeaning: 'Maddi veya sağlık açısından zorlayıcı bir kış mevsimi gibi hissedebilirsiniz; oysa hemen yanınızda sıcak bir sığınak ve destek var.',
    reversedMeaning: 'Dar boğaz geride kalıyor; koşullar yavaş yavaş iyileşiyor.',
    advice: 'Gururu bir kenara bırakın ve yardım istemekten çekinmeyin.',
    symbolism: 'Kar altındaki yolcuların hemen üzerindeki ışıklı vitray, fark edilmeyen desteği simgeler.'
  },
  {
    id: 'pentacles_6', name: 'Six of Pentacles', nameTr: 'Tılsım Altılısı', number: 6, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Ay Boğada',
    uprightKeywords: ['Cömertlik', 'Almak ve Vermek', 'Adil Paylaşım', 'Destek'],
    reversedKeywords: ['Çıkarcı Yardım', 'Eşitsizlik', 'Borç Yükü'],
    uprightMeaning: 'Kaynakların adil dolaşımı: ya cömertçe destek oluyor ya da ihtiyacınız olan desteği zamanında alıyorsunuz.',
    reversedMeaning: 'Karşılıksız gibi görünen bir destek gizli bir beklenti taşıyabilir.',
    advice: 'Almak ve vermek arasındaki sağlıklı dengeyi koruyun.',
    symbolism: 'Elindeki teraziyle yardım dağıtan figür adil bereket dolaşımını gösterir.'
  },
  {
    id: 'pentacles_7', name: 'Seven of Pentacles', nameTr: 'Tılsım Yedilisi', number: 7, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Satürn Boğada',
    uprightKeywords: ['Sabırlı Bekleyiş', 'Hasat Değerlendirmesi', 'Uzun Vade'],
    reversedKeywords: ['Sabırsızlık', 'Verimsiz Yatırım', 'Şüphe'],
    uprightMeaning: 'Ektiğiniz tohumlar olgunlaşıyor. Şimdiye kadar verdiğiniz emeğin meyvelerini değerlendirip sabırla bekleyin.',
    reversedMeaning: 'Sonuçları çok erken görmek isteyip yanlış hamleler yapabilirsiniz.',
    advice: 'Büyüme zaman alır; emeğinize güvenin ve ince ayar yapın.',
    symbolism: 'Çapasına yaslanıp asmayı izleyen çiftçi sabırlı yatırımı temsil eder.'
  },
  {
    id: 'pentacles_8', name: 'Eight of Pentacles', nameTr: 'Tılsım Sekizlisi', number: 8, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Güneş Başakta',
    uprightKeywords: ['Zanaat', 'Disiplinli Çalışma', 'Uzmanlaşma', 'Detay'],
    reversedKeywords: ['Mükemmeliyetçilik', 'Tekdüzelik', 'Dikkatsizlik'],
    uprightMeaning: 'Adanmışlık ve düzenli çalışma sayesinde zanaatınızda ustalaşıyorsunuz. Küçük detaylar büyük fark yaratacak.',
    reversedMeaning: 'Aşırı tekrar veya özensiz hız veriminizi düşürebilir.',
    advice: 'Öğrenmeye ve işinizi özenle mükemmelleştirmeye devam edin.',
    symbolism: 'Tezgahında tek tek tılsımları işleyen usta disiplinli emeği simgeler.'
  },
  {
    id: 'pentacles_9', name: 'Nine of Pentacles', nameTr: 'Tılsım Dokuzlusu', number: 9, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Venüs Başakta',
    uprightKeywords: ['Finansal Bağımsızlık', 'Zarif Refah', 'Öz-Yeterlilik'],
    reversedKeywords: ['Aşırı Harcama', 'Sahte Gösteriş', 'Bağımlılık'],
    uprightMeaning: 'Kendi emeğinizle kurduğunuz konforlu, özgür ve zarif bir yaşam. Meyvelerin tadını gururla çıkarın.',
    reversedMeaning: 'Gerçek değer yerine dış görünüşe fazla yatırım yapıyor olabilirsiniz.',
    advice: 'Bağımsızlığınızı onurlandırın ve emeğinizin ödülünü yaşayın.',
    symbolism: 'Bereketli bağda şahinle duran kadın özgürlüğü ve rafine refahı simgeler.'
  },
  {
    id: 'pentacles_10', name: 'Ten of Pentacles', nameTr: 'Tılsım Onlusu', number: 10, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Merkür Başakta',
    uprightKeywords: ['Kalıcı Zenginlik', 'Aile Mirası', 'Kökler', 'İstikrar'],
    reversedKeywords: ['Miras Tartışması', 'Finansal Güvensizlik', 'Gelenek Baskısı'],
    uprightMeaning: 'Nesiller boyu sürecek kalıcı maddi güvence, aile huzuru ve sağlam kökler. Emeğiniz zirvede taçlanıyor.',
    reversedMeaning: 'Aile içi maddi konularda net ve adil kurallar koymak gerekebilir.',
    advice: 'Köklerinize sahip çıkın ve uzun vadeli kalıcı yapılar kurun.',
    symbolism: 'Kalenin kapısında üç kuşak aile sarsılmaz bereketi simgeler.'
  },
  {
    id: 'pentacles_page', name: 'Page of Pentacles', nameTr: 'Tılsım Prensi', number: 11, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Toprak / Toprak Sentezi',
    uprightKeywords: ['Yeni Eğitim', 'Somut Plan', 'Burs / İş Fırsatı', 'Öğrenme'],
    reversedKeywords: ['Erteleme', 'Odak Dağınıklığı', 'Pratik Eksikliği'],
    uprightMeaning: 'Somut bir beceri kazanma, yeni bir eğitim, iş teklifi veya finansal planlama için heyecan verici bir başlangıç.',
    reversedMeaning: 'Güzel planları kağıt üzerinde bırakıp uygulamaya geçemiyor olabilirsiniz.',
    advice: 'Adım adım ilerleyin ve pratik bilgiye yatırım yapın.',
    symbolism: 'Elindeki altın tılsımı dikkatle inceleyen genç, somut öğrenme arzusunu simgeler.'
  },
  {
    id: 'pentacles_knight', name: 'Knight of Pentacles', nameTr: 'Tılsım Şövalyesi', number: 12, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Toprağın Ateşi',
    uprightKeywords: ['Güvenilirlik', 'Sabırlı İlerleme', 'Sorumluluk', 'İstikrar'],
    reversedKeywords: ['İnatçı Durağanlık', 'Sıkıntı', 'Aşırı Temkin'],
    uprightMeaning: 'Yavaş ama şaşmaz adımlarla hedefe varan sarsılmaz bir istikrar. Verdiğiniz sözler güven verir.',
    reversedMeaning: 'Aşırı rutin ve değişim korkusu yaratıcılığı köreltebilir.',
    advice: 'Sabırla ve planlı şekilde yolunuza devam edin; sonuç kesindir.',
    symbolism: 'Ağırbaşlı kara at üzerindeki şövalye kalıcı emeği ve sadakati simgeler.'
  },
  {
    id: 'pentacles_queen', name: 'Queen of Pentacles', nameTr: 'Tılsım Kraliçesi', number: 13, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Toprağın Suyu',
    uprightKeywords: ['Pratik Şefkat', 'Yuva Bereketi', 'Sağduyu', 'Bolluk'],
    reversedKeywords: ['İhmal Edilen Öz-Bakım', 'Maddi Kaygı', 'Aşırı İş Yükü'],
    uprightMeaning: 'Hem maddi işleri ustalıkla yöneten hem de çevresine sıcak, besleyici bir yuva kuran bilge pratiklik.',
    reversedMeaning: 'Herkese yetişirken kendi bedensel ve ruhsal bakımınızı unutmayın.',
    advice: 'Kendinizi ve sevdiklerinizi somut özenle besleyin.',
    symbolism: 'Doğanın ortasında tılsımı tutan kraliçe bereketli koruyuculuğu simgeler.'
  },
  {
    id: 'pentacles_king', name: 'King of Pentacles', nameTr: 'Tılsım Kralı', number: 14, arcana: 'Minor', suit: 'Pentacles',
    element: 'Toprak', astrology: 'Toprağın Havası',
    uprightKeywords: ['Kalıcı Başarı', 'Finansal Ustalık', 'Cömert Güç', 'İstikrar'],
    reversedKeywords: ['Maddeci Katılık', 'İnatçılık', 'Risk Korkusu'],
    uprightMeaning: 'Sıfırdan inşa edilmiş sarsılmaz maddi güç, güven veren liderlik ve cömert bir bereket zirvesi.',
    reversedMeaning: 'Sadece maddi ölçütlere odaklanmak hayatın inceliklerini gölgeleyebilir.',
    advice: 'Sağlam stratejinizle hem kendiniz hem çevreniz için kalıcı değer üretin.',
    symbolism: 'Asma yapraklı tahtta oturan kral dünyevi başarının zirvesini temsil eder.'
  },
];

export function shuffleDeck<T>(array: T[]): T[] {
  return cryptoShuffle(array);
}

export function drawSpread(spreadId: string): DrawnCardState[] {
  const spread = TAROT_SPREADS.find((s) => s.id === spreadId) || TAROT_SPREADS[0];
  const shuffled = shuffleDeck(TAROT_DECK);
  const count = spread.cardCount;

  const drawn: DrawnCardState[] = [];
  for (let i = 0; i < count; i++) {
    const card = shuffled[i % shuffled.length];
    const isReversed = cryptoRandomBool(0.32);
    const position = spread.positions[i] || {
      index: i + 1,
      titleTr: `Kart ${i + 1}`,
      descriptionTr: 'Açılım pozisyonu',
    };

    drawn.push({
      card,
      isReversed,
      position,
      isFlipped: false,
    });
  }

  return drawn;
}

export function getFullDeck(): TarotCard[] {
  return TAROT_DECK;
}

export function performSpread(spreadId: string): TarotReadingResult {
  const spread = TAROT_SPREADS.find((s) => s.id === spreadId) || TAROT_SPREADS[0];
  const drawnCards = drawSpread(spreadId);
  return { spread, drawnCards };
}

export function synthesizeAstroTarot(
  card: TarotCard,
  isReversed: boolean,
  userSunSign?: string,
  userMoonSign?: string,
  userAscSign?: string
): string {
  const orientation = isReversed ? 'Ters' : 'Düz';
  let text = `${card.nameTr} (${orientation}) kartı ${card.element} elementi ve ${card.astrology} arketipi üzerinden çalışır. `;

  if (userSunSign || userMoonSign) {
    text += `Haritanızdaki ${userSunSign ? `Güneş (${userSunSign})` : ''}${userSunSign && userMoonSign ? ' ve ' : ''}${userMoonSign ? `Ay (${userMoonSign})` : ''}${userAscSign ? ` · Yükselen (${userAscSign})` : ''} ekseniyle birleştiğinde, `;
    if (card.element === 'Ateş') {
      text += 'iradenizi ve cesur eylem gücünüzü doğrudan tetikler. ';
    } else if (card.element === 'Su') {
      text += 'duygusal sezgilerinizi ve bilinçaltı farkındalığınızı derinleştirir. ';
    } else if (card.element === 'Hava') {
      text += 'zihinsel berraklık, stratejik karar ve açık iletişim gerektirir. ';
    } else {
      text += 'somut planlama, sabırlı emek ve maddi istikrar adımlarını öne çıkarır. ';
    }
  }

  text += `Rehber Tavsiye: ${card.advice}`;
  return text;
}
