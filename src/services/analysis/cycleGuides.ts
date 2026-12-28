/**
 * Longer notes for the long periods of a life. The astrological side follows the common
 * reading of each return and square; the research notes at the end are psychology, not
 * astrology, and always carry their source.
 */

export interface CycleGuide {
  /** How a person may notice it. */
  feel: string;
  good: string;
  avoid: string;
}

const G = (feel: string, good: string, avoid: string): CycleGuide => ({ feel, good, avoid });

const JUPITER = G('İçinde “daha fazlası var” duygusu olabilir. Yeni insan, okul, iş ya da yer aklını çelebilir.', 'Öğrenmek, başvurmak, uzağa bakmak.', 'Her şeye birden evet demek.');
const NODE_RETURN = G('Yollar önüne çıkabilir. Bir karşılaşma sana ne istediğini hatırlatabilir.', 'Alışık olmadığın ama seni büyüten adımı atmak.', 'Yalnız kolay olduğu için eskide kalmak.');
const NODE_HALF = G('Bırakmak istediğin bir alışkanlık geri çağırabilir. İlişkiler sana ayna tutabilir.', 'Geçmişten bir beceriyi yeni hedefinde kullanmak.', 'İki yolu aynı anda sürdürmeye çalışmak.');

const GUIDES: Record<string, CycleGuide> = {
  s1: G('Kurallar, ödevler ve “büyüdün artık” sözleri çoğalmış olabilir.', 'O yaşta neyi tek başına başardığını hatırlamak.', 'O günkü hatayı bugün hâlâ taşımak.'),
  s2: G('Aileyle ya da okulla sınır tartışmaları çıkmış olabilir.', 'Kendi değerini büyüklerin sözünden ayırmak.', 'Her kuralı düşman görmek.'),
  s3: G('Geçim, okul ya da ev kararı omzunda ağır gelebilir.', 'Para, zaman ve uyku düzeni kurmak.', 'Kendini yaşıtlarınla ölçmek.'),
  s4: G('İş, ilişki ya da şehir sana dar gelebilir. “Bunu ben mi seçtim?” diye sorabilirsin.', 'Tutmayanı bırakmak, tutanı sağlamlaştırmak.', 'Yalnız yaşın geldi diye karar vermek.'),
  s5: G('Emeğinin karşılığını tartıyor olabilirsin. Yük en çok burada hissedilir.', 'Görevleri paylaşmak, sağlık kontrolünü ertelememek.', 'Her şeyi tek başına ayakta tutmak.'),
  s6: G('Emeklilik, sağlık ve geriye ne kalacağı aklına gelebilir.', 'Bildiğini birine öğretmek, eşyayı ve işi azaltmak.', 'Eski tempoyu kanıtlamaya çalışmak.'),
  s7: G('Zaman yavaşlar, seçtiklerin netleşir.', 'Hikâyeni anlatmak ya da yazdırmak.', 'Yardım istemekten çekinmek.'),
  p1: G('Kontrol edemediğin bir şey seni yorabilir. Güç dengesi değişebilir.', 'Bir korkunun adını koymak, güvendiğin biriyle konuşmak.', 'İnat uğruna savaşmak.'),
  u1: G('Kuralların dışında bir şey denemek istemiş olabilirsin.', 'Merakını güvenli yoldan denemek.', 'Yalnız karşı çıkmak için karşı çıkmak.'),
  u2: G('Huzursuzluk, ani istekler ve “bu kadar mı?” sorusu gelebilir.', 'Küçük denemeler: bir kurs, bir gezi, yeni bir çevre.', 'Bir gecede her şeyi yıkmak.'),
  u3: G('Roller değişirken sana ait zaman çoğalabilir.', 'Ertelediğin bir merakı ciddiye almak.', 'Başkalarının planına sıkışmak.'),
  u4: G('Kendin olmanın rahatlığı gelebilir.', 'Gülmek, anlatmak, yeni bir şey öğrenmek.', '“Benden geçti” demek.'),
  n1: G('Eski hayaller solabilir, yerine ne geleceği belli olmayabilir.', 'Sanat, dua, doğa ve sessizlik için yer açmak.', 'Belirsizlikten kaçmak için acele imza atmak.'),
  n2: G('Anılar öne çıkabilir, kalp yumuşayabilir.', 'Kırgın olduğun birine bir cümle yazmak.', 'Pişmanlıkta takılıp kalmak.'),
};

export const guideOf = (id: string): CycleGuide =>
  GUIDES[id] ?? (id.endsWith('r') ? NODE_RETURN : id.endsWith('h') ? NODE_HALF : JUPITER);

/** Eight seasons of about three and a half years each, from one progressed new moon to the next. */
export const SEASONS: { name: string; moon: string; plain: string; advice: string }[] = [
  { name: 'Tohum', moon: 'yeni ay evresi', plain: 'Yeni bir bölüm açıldı. Yön henüz tam belli olmayabilir.', advice: 'İçinden geleni dene. Açıklama yapmak zorunda değilsin.' },
  { name: 'Filiz', moon: 'hilal evresi', plain: 'İsteğin netleşiyor. Eski alışkanlıklar seni geri çekebilir.', advice: 'Her hafta küçük bir adım at.' },
  { name: 'Dal', moon: 'ilk dördün evresi', plain: 'Karar ve emek zamanı. Engeller seni yapıcı olmaya zorlayabilir.', advice: 'Seç ve arkasında dur.' },
  { name: 'Tomurcuk', moon: 'dolunaya büyüyen evre', plain: 'İnce ayar dönemi. Eksikleri görmek kolaylaşır.', advice: 'Düzelt, öğren, ama kusursuzu bekleme.' },
  { name: 'Çiçek', moon: 'dolunay evresi', plain: 'Yıllardır büyüttüğün şey görünür olabilir.', advice: 'Sonucu kabul et ve göster.' },
  { name: 'Meyve', moon: 'dolunaydan sonraki evre', plain: 'Öğrendiğini paylaşma dönemi.', advice: 'Öğret, yaz, anlat.' },
  { name: 'Hasat', moon: 'son dördün evresi', plain: 'Bazı uğraşlar artık sana uymayabilir.', advice: 'Tutmayanı bırak. Yerini hemen doldurma.' },
  { name: 'Dinlenme', moon: 'eski ay evresi', plain: 'Bir bölüm kapanıyor. Yalnız kalma isteğin artabilir.', advice: 'Yarım işleri bitir. Büyük başlangıcı bir sonraki mevsime bırak.' },
];

export interface ResearchNote {
  text: string;
  source: string;
  url: string;
}

const RESEARCH: { ages: (age: number) => boolean; note: ResearchNote }[] = [
  {
    ages: (a) => a >= 12 && a < 18,
    note: { text: 'Kimlik bu yaşlarda kurulmaya başlar ama çoğu insanda yetişkinliğe kadar tamamlanmaz. Anne, baba ve arkadaşlarla yakın bağ bu işi kolaylaştırır.', source: 'Branje ve ark., 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9298910/' },
  },
  {
    ages: (a) => a >= 18 && a < 30,
    note: { text: 'Araştırmacılar 18–29 yaşı ayrı bir dönem sayıyor: kimlik arayışı, değişen iş ve ev, “arada kalma” duygusu ve umut bir arada. Kararsızlık bu yaşta olağan.', source: 'Amerikan Psikoloji Derneği, 2026', url: 'https://www.apa.org/monitor/2026/06/emerging-adulthood-housing-labor-market-climate' },
  },
  {
    ages: (a) => a >= 28 && a < 40,
    note: { text: 'Levinson, 28–33 arasını “otuz yaş geçişi”, 33–40 arasını “yerleşme” diye adlandırdı. Çalışması 40 erkekle yapıldı, bu yüzden herkese uymaz.', source: 'Yetişkin gelişimi ders kitabı, Lumen', url: 'https://courses.lumenlearning.com/suny-hvcc-lifespandevelopment5/chapter/theories-of-adult-psychosocial-development/' },
  },
  {
    ages: (a) => a >= 40 && a < 60,
    note: { text: 'Orta yaş krizi sanıldığı kadar yaygın değil: insanların yaklaşık yüzde 10–20’si yaşıyor. Bu yaşlar kazançta, karar vermede ve özgüvende zirve de olabilir.', source: 'Infurna, Gerstorf ve Lachman, 2020', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7347230/' },
  },
  {
    ages: (a) => a >= 60,
    note: { text: 'Yaş ilerledikçe olumsuz duygular daha az bildiriliyor. İnsanlar az ama yakın ilişkileri seçiyor.', source: 'Carstensen, 2021', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8599276' },
  },
  {
    ages: (a) => a >= 60,
    note: { text: 'Hayat hikâyesini anlatmak, 2.353 yaşlı yetişkinle yapılan deneylerde yaşam doyumunu artırdı. Çalışmaların sonuçları birbirinden epey farklı.', source: 'Zhong, Chen ve Chen, 2023', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10603902/' },
  },
  {
    ages: (a) => a >= 29 && a % 10 === 9,
    note: { text: 'Sonu 9 ile biten yaşlarda insanlar hayatın anlamını biraz daha çok sorguluyor. Etki gerçek ama küçük.', source: 'Alter ve Hershfield, PNAS, 2014', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4260584' },
  },
];

/** What published research says about people of this age. */
export const researchFor = (age: number): ResearchNote[] => RESEARCH.filter((r) => r.ages(Math.floor(age))).map((r) => r.note);
