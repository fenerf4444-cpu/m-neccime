// Authentic 64-Hexagram I Ching Engine using classical 3-coin (6 tosses) casting
import { cryptoRandomBool } from './deepSynthesisEngine';

export interface IChingHexagram {
  number: number; // King Wen 1..64
  nameTr: string;
  symbol: string;
  bluntVerdict: string;
  actionRule: string;
  watchOut: string;
}

// Lookup key is 6-bit string bottom-to-top where 1 = Yang (solid), 0 = Yin (broken)
const HEXAGRAMS: Record<string, IChingHexagram> = {
  '111111': { number: 1, nameTr: 'Yaratıcı Güç', symbol: '䷀', bluntVerdict: 'Önün açık, inisiyatif sende.', actionRule: 'Bekleme, hemen başlat.', watchOut: 'Kibre kapılıp dinlemeyi kesme.' },
  '000000': { number: 2, nameTr: 'Alıcı Toprak', symbol: '䷁', bluntVerdict: 'Zorlama dönemi değil, karşılık bekle.', actionRule: 'Liderlik değil uyum ve takip seç.', watchOut: 'İnatla öne fırlarsan engellenirsin.' },
  '100010': { number: 3, nameTr: 'Başlangıç Zorluğu', symbol: '䷂', bluntVerdict: 'İlk adım karışık ve ağır akıyor.', actionRule: 'Tek başına yüklenme, sağlam destek al.', watchOut: 'Acele sonuç beklersen erken bırakırsın.' },
  '010001': { number: 4, nameTr: 'Tecrübesizlik', symbol: '䷃', bluntVerdict: 'Hala bilmediğin kritik bir parça var.', actionRule: 'Hüküm verme, sor ve öğren.', watchOut: 'Aynı hatayı ikinci kez sorma/yapma.' },
  '111010': { number: 5, nameTr: 'Bekleyiş', symbol: '䷄', bluntVerdict: 'Zamanı gelmedi; zorlarsan bozulur.', actionRule: 'Hazırlığını tamamla ve bekle.', watchOut: 'Sabırsızlık elindeki fırsatı yakar.' },
  '010111': { number: 6, nameTr: 'Çatışma', symbol: '䷅', bluntVerdict: 'İnatlaşma büyürse iki taraf da kaybeder.', actionRule: 'Uzlaşma veya tarafsız hakem seç.', watchOut: 'Haklı olsan da kavgayı uzatma.' },
  '010000': { number: 7, nameTr: 'Disiplin / Ordu', symbol: '䷆', bluntVerdict: 'Duyguyla değil net planla yönet.', actionRule: 'Kuralları ve sınırları yazıya dök.', watchOut: 'Dağınık hareket edersen kayıp verirsin.' },
  '000010': { number: 8, nameTr: 'Birlik', symbol: '䷇', bluntVerdict: 'Doğru ittifak kurarsan güçlenirsin.', actionRule: 'Güvenilir kişiyi seç, geç kalma.', watchOut: 'Kararsızlık doğru ortağı kaçırır.' },
  '111011': { number: 9, nameTr: 'Küçük Fren', symbol: '䷈', bluntVerdict: 'Büyük hamleye değil küçük düzeltmeye izin var.', actionRule: 'Ayrıntıları topla, büyük sıçramayı ertele.', watchOut: 'Sabırsız çıkışın duvara çarpar.' },
  '110111': { number: 10, nameTr: 'İnce Adım', symbol: '䷉', bluntVerdict: 'Hassas bir dengedesin; tek yanlış söz yakar.', actionRule: 'Nezaketle ama dik durarak ilerle.', watchOut: 'Güçlü tarafı gereksiz yere kışkırtma.' },
  '111000': { number: 11, nameTr: 'Akış ve Bereket', symbol: '䷊', bluntVerdict: 'Şartlar lehine; işler kolay açılır.', actionRule: 'Bu pencereyi verimli değerlendir.', watchOut: 'Rahatlığa yaslanıp düzeni gevşetme.' },
  '000111': { number: 12, nameTr: 'Tıkanma', symbol: '䷋', bluntVerdict: 'İletişim kilitli, şimdi anlaşma çıkmaz.', actionRule: 'Geri çekil, kendini tüketme.', watchOut: 'Kapalı kapıyı yumruklama.' },
  '101111': { number: 13, nameTr: 'Ortak Hedef', symbol: '䷌', bluntVerdict: 'Ben değil biz dersen sonuç alırsın.', actionRule: 'Açık iletişim kur, gizli plan yapma.', watchOut: 'Küçük gruplaşmalar güveni bozar.' },
  '111101': { number: 14, nameTr: 'Büyük Kazanç', symbol: '䷍', bluntVerdict: 'Elindeki kaynak ve şans yüksek.', actionRule: 'Sade ve adil dağıt.', watchOut: 'Aşırı harcama veya gösteriş.' },
  '001000': { number: 15, nameTr: 'Alçakgönüllülük', symbol: '䷎', bluntVerdict: 'Sessiz çalışan bu turda kazanır.', actionRule: 'Abartıyı kıs, işinle konuş.', watchOut: 'Haklıyken bile böbürlenme.' },
  '000100': { number: 16, nameTr: 'Heves / İvme', symbol: '䷏', bluntVerdict: 'Hareket enerjisi yüksek, destek gelir.', actionRule: 'Hazırlıklı olarak sahneye çık.', watchOut: 'Kuru hayalle planı karıştırma.' },
  '100110': { number: 17, nameTr: 'Takip', symbol: '䷐', bluntVerdict: 'İnadı bırak, akışa uy.', actionRule: 'Zamanlamayı şartlardan oku.', watchOut: 'Eski karara körü körüne tutunma.' },
  '011001': { number: 18, nameTr: 'Onarım', symbol: '䷑', bluntVerdict: 'Geçmişten kalan bozuk bir iş var.', actionRule: 'Üstünü örtme, kökten düzelt.', watchOut: 'Erteledikçe maliyet büyür.' },
  '110000': { number: 19, nameTr: 'Yaklaşım', symbol: '䷒', bluntVerdict: 'İyi bir fırsat yaklaşıyor.', actionRule: 'Ciddi hazırlan, cömert ama uyanık ol.', watchOut: 'Sürekli süreceğini sanıp gevşeme.' },
  '000011': { number: 20, nameTr: 'Gözlem', symbol: '䷓', bluntVerdict: 'Harekete geçmeden önce dışarıdan izle.', actionRule: 'Sessizce gerçek niyeti gör.', watchOut: 'Erken tepki tüm oyunu bozar.' },
  '100101': { number: 21, nameTr: 'Keskin Karar', symbol: '䷔', bluntVerdict: 'Arada kalan pürüz sert kararla çözülür.', actionRule: 'Net konuş, belirsizliği kes.', watchOut: 'Öfkeyle değil adaletle karar ver.' },
  '101001': { number: 22, nameTr: 'Görünüş', symbol: '䷕', bluntVerdict: 'Vitrin iyi ama özü kontrol et.', actionRule: 'Küçük dokunuşlarla iyileştir.', watchOut: 'Büyük sözleri sadece süsle örtme.' },
  '000001': { number: 23, nameTr: 'Dağılma / Kopuş', symbol: '䷖', bluntVerdict: 'Çürüyen yapı artık tutmaz.', actionRule: 'Direnme, enerjini koruyup ayrıl.', watchOut: 'Düşen şeyi zorla ayakta tutma.' },
  '100000': { number: 24, nameTr: 'Dönüş', symbol: '䷗', bluntVerdict: 'Karanlık dönüyor, yeni döngü başlıyor.', actionRule: 'Acele etmeden küçük başla.', watchOut: 'Eski çevrenle aynı döngüye dönme.' },
  '100111': { number: 25, nameTr: 'Saf Gerçeklik', symbol: '䷘', bluntVerdict: 'Hesap yapmadan dürüst davran.', actionRule: 'Sade ve net kal.', watchOut: 'Kurnaz plan ters teper.' },
  '111001': { number: 26, nameTr: 'Birikim / Sabır', symbol: '䷙', bluntVerdict: 'Gücün var ama biraz daha tut.', actionRule: 'Disiplinle biriktir ve bekle.', watchOut: 'Erken tüketme.' },
  '100001': { number: 27, nameTr: 'Beslenme', symbol: '䷚', bluntVerdict: 'Sözüne ve kime güvendiğine dikkat.', actionRule: 'Seni besleyen işi/kişiyi seç.', watchOut: 'Boş vaatlerle kendini oyalama.' },
  '011110': { number: 28, nameTr: 'Aşırı Yük', symbol: '䷛', bluntVerdict: 'Kiriş eğildi; yük sınırda.', actionRule: 'Acil karar al, yükü boşalt.', watchOut: 'Biraz daha dayanırım dersen kırılır.' },
  '010010': { number: 29, nameTr: 'Derin Risk', symbol: '䷜', bluntVerdict: 'Zor ve kaygan zemin.', actionRule: 'Dürüstlük ve soğukkanlılıkla geç.', watchOut: 'Panikle yön değiştirme.' },
  '101101': { number: 30, nameTr: 'Netlik / Ateş', symbol: '䷝', bluntVerdict: 'Gerçek ortaya çıkıyor.', actionRule: 'Doğru kaynağa yaslan, net ol.', watchOut: 'Anlık öfkeyle yakıp yıkma.' },
  '001110': { number: 31, nameTr: 'Çekim', symbol: '䷞', bluntVerdict: 'Karşılıklı çekim ve etki güçlü.', actionRule: 'Açık ve samimi yaklaş.', watchOut: 'Oyun oynarsan soğur.' },
  '011100': { number: 32, nameTr: 'Süreklilik', symbol: '䷟', bluntVerdict: 'İstikrar bu işin tek anahtarı.', actionRule: 'Ritmini bozma, devam et.', watchOut: 'Sıkılıp yarıda bırakma.' },
  '001111': { number: 33, nameTr: 'Geri Çekilme', symbol: '䷠', bluntVerdict: 'Şimdi savaş zamanı değil.', actionRule: 'Zamanında geri çekil, güç kazan.', watchOut: 'Gurur yapıp gereksiz kaybetme.' },
  '111100': { number: 34, nameTr: 'Büyük Güç', symbol: '䷡', bluntVerdict: 'Gücün fazla ama kontrol şart.', actionRule: 'Ölçülü kullan.', watchOut: 'Sertlik karşında duvar örer.' },
  '000101': { number: 35, nameTr: 'İlerleme', symbol: '䷢', bluntVerdict: 'Görünürlük ve yükseliş açık.', actionRule: 'Yeteneğini net göster.', watchOut: 'Aynı anda her şeyi isteme.' },
  '101000': { number: 36, nameTr: 'Işığı Sakla', symbol: '䷣', bluntVerdict: 'Ortam senin lehine değil.', actionRule: 'Planını gizli tut, sakin kal.', watchOut: 'Açık hedef olma.' },
  '101011': { number: 37, nameTr: 'Ev ve Çekirdek', symbol: '䷤', bluntVerdict: 'Dışarıdan önce iç düzeni toparla.', actionRule: 'Sınır ve görev dağılımını netleştir.', watchOut: 'Dağınık sözler huzuru bozar.' },
  '110101': { number: 38, nameTr: 'Farklılık', symbol: '䷥', bluntVerdict: 'Bakışlar zıt; tam uyum bekleme.', actionRule: 'Küçük ortak noktada kal.', watchOut: 'Büyük uzlaşma dayatma.' },
  '001010': { number: 39, nameTr: 'Engel', symbol: '䷦', bluntVerdict: 'Düz yol kapalı; zorlama.', actionRule: 'Yön değiştir veya destek al.', watchOut: 'Kafanı duvara vurma.' },
  '010100': { number: 40, nameTr: 'Çözülme', symbol: '䷧', bluntVerdict: 'Gerilim dağılıyor, düğüm çözülüyor.', actionRule: 'Gereksiz hesabı kapat ve ilerle.', watchOut: 'Eski kırgınlığı yeniden açma.' },
  '110001': { number: 41, nameTr: 'Azalma / Feragat', symbol: '䷨', bluntVerdict: 'Bir fazlalığı bırakman şart.', actionRule: 'Sadeleş, özüne odaklan.', watchOut: 'Boş gurur için kaynak tüketme.' },
  '100011': { number: 42, nameTr: 'Artış', symbol: '䷩', bluntVerdict: 'Şans ve kazanç artışı devrede.', actionRule: 'Cesur ama dürüst adım at.', watchOut: 'Gelen fırsatı erteleme.' },
  '111110': { number: 43, nameTr: 'Kesin Ayrım', symbol: '䷪', bluntVerdict: 'Artık karar saklanamaz.', actionRule: 'Gerçeği açıkça söyle ve bitir.', watchOut: 'Sertlikte aşırıya kaçıp olay çıkarma.' },
  '011111': { number: 44, nameTr: 'Ani Karşılaşma', symbol: '䷫', bluntVerdict: 'Güçlü ama dengesiz bir etki/kişi.', actionRule: 'Mesafeyi koru, hemen bağlanma.', watchOut: 'İlk çekime aldanıp söz verme.' },
  '000110': { number: 45, nameTr: 'Toplanma', symbol: '䷬', bluntVerdict: 'İnsanlar ve kaynak bir araya geliyor.', actionRule: 'Hazırlıklı ve düzenli ol.', watchOut: 'Plansız kalabalığa güvenme.' },
  '011000': { number: 46, nameTr: 'Yükseliş', symbol: '䷭', bluntVerdict: 'Yavaş ama emin adımlarla yukarı.', actionRule: 'Adım adım ilerle, güvenilir danışman bul.', watchOut: 'Basamak atlamaya çalışma.' },
  '010110': { number: 47, nameTr: 'Sıkışma', symbol: '䷮', bluntVerdict: 'Dış destek zayıf, sabır sınanıyor.', actionRule: 'Az konuş, iç direncini koru.', watchOut: 'Boş şikayetlerle güç kaybetme.' },
  '011010': { number: 48, nameTr: 'Kuyu / Kaynak', symbol: '䷯', bluntVerdict: 'Asıl değer derinlerde duruyor.', actionRule: 'Kaynağı temizle, yüzeye aldanma.', watchOut: 'Hazırlık bitmeden yarım bırakma.' },
  '101110': { number: 49, nameTr: 'Değişim / Devrim', symbol: '䷰', bluntVerdict: 'Eski düzen artık bitiyor.', actionRule: 'Zamanı geldiğinde kökten yenile.', watchOut: 'Hazır olmadan erken patlama.' },
  '011101': { number: 50, nameTr: 'Kazan / Olgunlaşma', symbol: '䷱', bluntVerdict: 'Yeni yapı ve kalıcı değer doğuyor.', actionRule: 'Doğru insanlarla temeli kur.', watchOut: 'Ayrıntıda ciddiyetsiz davranma.' },
  '100100': { number: 51, nameTr: 'Şok / Sarsıntı', symbol: '䷲', bluntVerdict: 'Ani bir gelişme dengeni sarsar.', actionRule: 'İlk şokta donma, soğukkanlı kal.', watchOut: 'Panikle köprüleri yakma.' },
  '001001': { number: 52, nameTr: 'Durgunluk / Dağ', symbol: '䷳', bluntVerdict: 'Şu an hareket değil durma vakti.', actionRule: 'Zihnini sustur, bekle.', watchOut: 'Gereksiz müdahale etme.' },
  '001011': { number: 53, nameTr: 'Kademeli Gelişim', symbol: '䷴', bluntVerdict: 'Kalıcı sonuç ağır ama sağlam gelir.', actionRule: 'Sabırla aşama aşama git.', watchOut: 'Hızlandırılmış yola sapma.' },
  '110100': { number: 54, nameTr: 'Eksik Pozisyon', symbol: '䷵', bluntVerdict: 'İlk söz sende değil.', actionRule: 'Sınırını bil, fazla beklenti kurma.', watchOut: 'Duygusal aceleyle hata yapma.' },
  '101100': { number: 55, nameTr: 'Zirve / Bolluk', symbol: '䷶', bluntVerdict: 'Kısa ama güçlü bir zirve dönemi.', actionRule: 'Kararlı ol, şimdi değerlendir.', watchOut: 'Aynı hızın hep süreceğini sanma.' },
  '001101': { number: 56, nameTr: 'Yolcu', symbol: '䷷', bluntVerdict: 'Geçici bir yerdesin; kök salma.', actionRule: 'Esnek kal, dikkat çekme.', watchOut: 'Geçici yerde büyük kavgaya girme.' },
  '011011': { number: 57, nameTr: 'Yumuşak Nüfuz', symbol: '䷸', bluntVerdict: 'Sert değil sessiz ve tutarlı baskı.', actionRule: 'Sakin ama net tekrar et.', watchOut: 'Aşırı kararsızlık.' },
  '110110': { number: 58, nameTr: 'Açık Diyalog', symbol: '䷹', bluntVerdict: 'Konuşarak çözme şansı yüksek.', actionRule: 'İçten ama sınır çizerek paylaş.', watchOut: 'Hoş görünmek için taviz verme.' },
  '010011': { number: 59, nameTr: 'Dağıtma / Ferahlama', symbol: '䷺', bluntVerdict: 'Sertlik ve düğüm dağılıyor.', actionRule: 'Kişisel kini bırak, ortak paydaya gel.', watchOut: 'Dar alanda takılı kalma.' },
  '110010': { number: 60, nameTr: 'Sınır', symbol: '䷻', bluntVerdict: 'Ölçü ve bütçe koyma zamanı.', actionRule: 'Gerçekçi limit belirle.', watchOut: 'Ne aşırı gevşek ne aşırı katı ol.' },
  '110011': { number: 61, nameTr: 'İç Gerçek', symbol: '䷼', bluntVerdict: 'Kalbin aslında ne olduğunu biliyor.', actionRule: 'Yüzeydeki söze değil öze güven.', watchOut: 'Kendini kandırmaya devam etme.' },
  '001100': { number: 62, nameTr: 'Küçük Ayrıntı', symbol: '䷽', bluntVerdict: 'Büyük risk alma; küçük ayrıntı belirler.', actionRule: 'Aşağıdan al, özenli davran.', watchOut: 'Abartılı iddiadan uzak dur.' },
  '101010': { number: 63, nameTr: 'Tamamlandı', symbol: '䷾', bluntVerdict: 'Döngü bitti, başardın ama bitiş riski var.', actionRule: 'Koruma moduna geç, ayrıntıyı kaçırma.', watchOut: 'Bitti sanıp rehavete kapılma.' },
  '010101': { number: 64, nameTr: 'Henüz Bitmedi', symbol: '䷿', bluntVerdict: 'Sona çok yakın ama köprü hâlâ geçilmedi.', actionRule: 'Son adımda iki kat dikkatli ol.', watchOut: 'Erken kutlama yapma.' },
};

export interface IChingReading {
  question: string;
  tosses: number[]; // bottom to top: 6,7,8,9
  primary: IChingHexagram;
  future: IChingHexagram | null;
  changingLineNumbers: number[]; // 1..6
  focus: IChingFocus;
  /** The hexagram whose words are the answer. */
  answer: IChingHexagram;
  promptSummary: string;
}

/** One coin: 2 for the inscribed side (yazı), 3 for the other (tura). */
export type Coin = 2 | 3;
export type Throw = [Coin, Coin, Coin];

export const throwCoins = (): Throw => [0, 1, 2].map(() => (cryptoRandomBool(0.5) ? 2 : 3)) as Throw;

/** What each sum draws. */
export const LINE_OF_SUM: Record<number, { name: string; changes: boolean }> = {
  6: { name: 'değişen kesik çizgi', changes: true },
  7: { name: 'düz çizgi', changes: false },
  8: { name: 'kesik çizgi', changes: false },
  9: { name: 'değişen düz çizgi', changes: true },
};

/** The six places of a hexagram from the bottom, after Wilhelm. */
export const LINE_PLACES: { name: string; text: string }[] = [
  { name: 'Başlangıç', text: 'Konunun en başı. Henüz kimse görmüyor; temeli şimdi düzeltmek kolay.' },
  { name: 'Yakın çevre', text: 'Sana yakın olanlar ve onlarla ilişkin. Cevap günlük davranışında.' },
  { name: 'Geçiş', text: 'İçeriden dışarıya geçtiğin yer. Hırs ve acele en çok burada yanıltır.' },
  { name: 'Karar eşiği', text: 'Söz sahibi olana çok yakınsın. Seçimini ölçülü yap.' },
  { name: 'Yönetim', text: 'Asıl söz burada. Sorumluluğu alırsan sonucu sen belirlersin.' },
  { name: 'Son', text: 'Konu sonuna geldi. Geri çekilip bakmak, yeni bir hamleden iyidir.' },
];

export interface IChingFocus {
  /** Which hexagram has the last word. */
  lead: 'primary' | 'both' | 'future';
  /** The line to look at, 1 to 6. */
  line: number | null;
  text: string;
}

/** Zhu Xi's rule: the number of changing lines decides what to read. */
export function readFocus(changing: number[]): IChingFocus {
  const still = [1, 2, 3, 4, 5, 6].filter((n) => !changing.includes(n));
  switch (changing.length) {
    case 0:
      return { lead: 'primary', line: null, text: 'Hiçbir çizgi değişmiyor. Cevabın tamamı bu heksagramda.' };
    case 1:
      return { lead: 'primary', line: changing[0], text: 'Tek çizgi değişiyor. Asıl söz ilk heksagramda, dikkatin o çizgide olsun.' };
    case 2:
      return { lead: 'primary', line: changing[1], text: 'İki çizgi değişiyor. Asıl söz ilk heksagramda, iki çizgiden üstteki ağır basar.' };
    case 3:
      return {
        lead: 'both', line: null,
        text: changing[0] === 1
          ? 'Üç çizgi değişiyor. İki heksagram birlikte okunur, ağırlık bugünkü durumda.'
          : 'Üç çizgi değişiyor. İki heksagram birlikte okunur, ağırlık gidilen yönde.',
      };
    case 4:
      return { lead: 'future', line: still[0], text: 'Dört çizgi değişiyor. Durum hızla dönüyor, asıl söz ikinci heksagramda. Yerinde kalan iki çizgiden alttaki ağır basar.' };
    case 5:
      return { lead: 'future', line: still[0], text: 'Beş çizgi değişiyor. Asıl söz ikinci heksagramda, dikkatin yerinde kalan tek çizgide olsun.' };
    default:
      return { lead: 'future', line: null, text: 'Altı çizginin hepsi değişiyor. Asıl söz ikinci heksagramda.' };
  }
}

/** Reads six throws, the first one at the bottom. */
export function readCast(question: string, throws: Throw[]): IChingReading {
  const tosses = throws.map((coins) => coins[0] + coins[1] + coins[2]);

  const primaryBits = tosses.map((v) => (v === 7 || v === 9 ? '1' : '0')).join('');
  const futureBits = tosses
    .map((v) => {
      if (v === 6) return '1';
      if (v === 9) return '0';
      return v === 7 ? '1' : '0';
    })
    .join('');

  const changingLineNumbers = tosses
    .map((v, idx) => (v === 6 || v === 9 ? idx + 1 : -1))
    .filter((n) => n > 0);

  const primary = HEXAGRAMS[primaryBits] || HEXAGRAMS['111111'];
  const future = changingLineNumbers.length > 0 ? HEXAGRAMS[futureBits] || null : null;

  const focus = readFocus(changingLineNumbers);
  // With three changing lines both are read; the first hexagram weighs more only when the bottom line changes.
  const answer = future && (focus.lead === 'future' || (focus.lead === 'both' && changingLineNumbers[0] !== 1)) ? future : primary;
  const cleanQ = question.trim() || 'Şu anki durumum';
  const promptSummary = `I CHING OKUMASI (GERÇEK 3 PARA / 6 ÇİZGİ DÖKÜMÜ):
- Odaklanılan Soru: "${cleanQ}"
- Şimdiki Heksagram: #${primary.number} ${primary.nameTr} (${primary.symbol}) — ${primary.bluntVerdict} | Kural: ${primary.actionRule} | Risk: ${primary.watchOut}
${
  future
    ? `- Değişen Çizgiler: ${changingLineNumbers.join(', ')} -> Dönüşen Gelecek Heksagram: #${future.number} ${future.nameTr} (${future.symbol}) — ${future.bluntVerdict} | Yapılacak: ${future.actionRule}`
    : '- Değişen Çizgi Yok: Durum şimdilik sabit, kısa vadede yön değiştirmez.'
}
- Okuma kuralı (Zhu Xi): ${focus.text}${focus.line ? ` Odak ${focus.line}. çizgi, ${LINE_PLACES[focus.line - 1].name}: ${LINE_PLACES[focus.line - 1].text}` : ''}`;

  return {
    question: cleanQ,
    tosses,
    primary,
    future,
    changingLineNumbers,
    focus,
    answer,
    promptSummary,
  };
}
