import { ENNEAGRAM_KEY, accountKey, enneagramProfileKey } from './accountStorage';
import { BirthInput, WesternChartResult } from '../types';

export interface EnneagramTypeInfo {
  type: number; // 1..9
  titleTr: string;
  coreFear: string;
  coreDesire: string;
  blindSpot: string;
  stressArrow: number;
  stressBehavior: string;
  growthArrow: number;
  growthBehavior: string;
  pastTrap: string;
  futureRule: string;
}

export const ENNEAGRAM_TYPES: Record<number, EnneagramTypeInfo> = {
  1: {
    type: 1,
    titleTr: 'Düzenleyici (Mükemmeliyetçi)',
    coreFear: 'Yanlış yapmak, kusurlu veya yetersiz görülmek',
    coreDesire: 'Doğru, temiz ve dürüst bir düzen kurmak',
    blindSpot: 'İçindeki öfkeyi bastırıp çevrene soğuk eleştiri olarak yansıtırsın.',
    stressArrow: 4,
    stressBehavior: 'Sıkışınca kendini anlaşılmamış hissedip küser ve içe kapanırsın.',
    growthArrow: 7,
    growthBehavior: 'Rahatladığında esner, hayatın tadını çıkarmayı öğrenirsin.',
    pastTrap: 'Geçmişte hataları affetmediğin için ya kendini ya karşındakini gereğinden fazla yordun.',
    futureRule: 'Önündeki süreçte her şeyi tek başına düzeltmeye çalışma; kusurlu da olsa ilerle.',
  },
  2: {
    type: 2,
    titleTr: 'Destekleyici (Verici)',
    coreFear: 'Sevilmemek, istenmemek, yalnız kalmak',
    coreDesire: 'Sevilmek ve vazgeçilmez olmak',
    blindSpot: 'Karşılık beklemeden verdiğini sanırsın ama görülmediğinde içten içe kırılıp öfkelenirsin.',
    stressArrow: 8,
    stressBehavior: 'Sıkışınca birden sertleşir, hesap sorar ve kontrolü ele alırsın.',
    growthArrow: 4,
    growthBehavior: 'Olgunlaşınca önce kendi gerçek ihtiyacını söylemeye başlarsın.',
    pastTrap: 'Geçmişte başkalarını kurtarırken kendi sınırını ve enerjini harcadın.',
    futureRule: 'İstenmeden yardım etme; önce kendi önceliğini koru.',
  },
  3: {
    type: 3,
    titleTr: 'Başarı Odaklı (İcraatçı)',
    coreFear: 'Değersiz ve başarısız görünmek',
    coreDesire: 'Takdir edilmek, öne çıkmak, kazanmak',
    blindSpot: 'Hedefe koşarken kendi gerçek duygularını susturup sadece sonuca bakarsın.',
    stressArrow: 9,
    stressBehavior: 'Tükendiğinde birden hissizleşip erteleme ve boş verme haline düşersin.',
    growthArrow: 6,
    growthBehavior: 'Olgunlaşınca yarışmayı bırakıp gerçekten güvendiğin insanlara açılırsın.',
    pastTrap: 'Geçmişte sırf iyi görünmek uğruna sana yaramayan işlere veya ilişkilere tutundun.',
    futureRule: 'Alışkanlık veya gösteriş için değil, gerçekten değer verdiğin hedef için yürü.',
  },
  4: {
    type: 4,
    titleTr: 'Özgün (Derin Hisseden)',
    coreFear: 'Sıradan olmak, anlaşılmamak, kimliksiz kalmak',
    coreDesire: 'Anlam bulmak ve eşsiz olmak',
    blindSpot: 'Eksik olana odaklanıp elindeki sağlam fırsatları küçümsersin.',
    stressArrow: 2,
    stressBehavior: 'Sıkışınca ilgi görmek için kendini fazla feda edip bağımlılaşırsın.',
    growthArrow: 1,
    growthBehavior: 'Olgunlaşınca duygu fırtınasını bırakıp düzenli ve somut üretime geçersin.',
    pastTrap: 'Geçmişte uzak ve zor olana çekildiğin için huzurlu seçenekleri kaçırdın.',
    futureRule: 'Duygu dalgasını bekleme; disiplinli rutine oturduğun an önün açılır.',
  },
  5: {
    type: 5,
    titleTr: 'Gözlemci (Araştırmacı)',
    coreFear: 'Yetersiz kalmak, kaynaklarının tükenmesi, boğulmak',
    coreDesire: 'Bilgiyle güvende ve bağımsız olmak',
    blindSpot: 'Fazla hazırlık yapıp harekete geçmeyi geciktirirsin.',
    stressArrow: 7,
    stressBehavior: 'Sıkışınca zihnin dağılır, yüzeysel meşguliyetlere kaçarsın.',
    growthArrow: 8,
    growthBehavior: 'Olgunlaşınca fikrini saklamaz, cesaretle liderlik edersin.',
    pastTrap: 'Geçmişte duygularla yüzleşmek yerine kendini geri çekip soğuttun.',
    futureRule: 'Daha fazla bilgi toplamayı bırak; elindeki bilgiyle somut adım at.',
  },
  6: {
    type: 6,
    titleTr: 'Sorgulayıcı (Güven Arayan)',
    coreFear: 'Desteksiz kalmak, kandırılmak, savunmasız düşmek',
    coreDesire: 'Sağlam güven, sadakat ve netlik',
    blindSpot: 'En kötü senaryoyu kurup kendi kendine korku üretirsin.',
    stressArrow: 3,
    stressBehavior: 'Sıkışınca aşırı hırslanıp kendini kanıtlama yarışına girersin.',
    growthArrow: 9,
    growthBehavior: 'Olgunlaşınca zihnin susar, sakin güvene ve akışa geçersin.',
    pastTrap: 'Geçmişte kararsız kaldığın anlarda başkalarının onayı yüzünden geç kaldın.',
    futureRule: 'Her ihtimali garantiye alamazsın; küçük riski alıp kendi muhakemene güven.',
  },
  7: {
    type: 7,
    titleTr: 'Maceracı (Özgürlük Arayan)',
    coreFear: 'Sıkışmak, acı çekmek, mahrum kalmak',
    coreDesire: 'Mutlu, özgür ve seçenekli kalmak',
    blindSpot: 'Zor konuşma veya acı duygu gelince hemen konu değiştirip kaçarsın.',
    stressArrow: 1,
    stressBehavior: 'Sıkışınca birden katılaşır, öfkeli ve eleştirel olursun.',
    growthArrow: 5,
    growthBehavior: 'Olgunlaşınca dağılmayı bırakıp tek konuda derinleşirsin.',
    pastTrap: 'Geçmişte çok fazla seçeneğe atladığın için yarım kalan işlerin bedelini ödedin.',
    futureRule: 'Yeni fikir açmadan önce elindeki tek önemli işi bitir.',
  },
  8: {
    type: 8,
    titleTr: 'Meydan Okuyan (Kontrolcü)',
    coreFear: 'Zayıf düşmek, kontrolü kaybetmek, yönetilmek',
    coreDesire: 'Kendi kaderini elinde tutmak ve sevdiklerini korumak',
    blindSpot: 'Zayıflık göstermek istemediğin için en yakındaki insanları bile korkutursun.',
    stressArrow: 5,
    stressBehavior: 'Sıkışınca tamamen susar, perde arkasına çekilip hesap yaparsın.',
    growthArrow: 2,
    growthBehavior: 'Olgunlaşınca kalkanlarını indirip samimi şefkat gösterirsin.',
    pastTrap: 'Geçmişte öfkeyle veya aşırı sert duruşla tamir edilebilecek bağları kestin.',
    futureRule: 'Her çatışma savaş değildir; bazen susup yumuşamak seni daha güçlü kılar.',
  },
  9: {
    type: 9,
    titleTr: 'Barışçıl (Uyum Arayan)',
    coreFear: 'Çatışma, kopuş ve huzurun bozulması',
    coreDesire: 'İç huzur ve sorunsuz denge',
    blindSpot: 'Kendi isteğini erteleyip başkalarının gündemine göre yaşarsın.',
    stressArrow: 6,
    stressBehavior: 'Sıkışınca gereksiz kaygı ve kararsızlığa gömülürsün.',
    growthArrow: 3,
    growthBehavior: 'Olgunlaşınca net hedef koyar, harekete geçip görünür olursun.',
    pastTrap: 'Geçmişte kavga çıkmasın diye sustuğun konular birikip büyük kopuş yaptı.',
    futureRule: 'Rahat bozulacak olsa da bugün "ben bunu istemiyorum" demeyi seç.',
  },
};

/**
 * Twelve questions of three answers each. The nine types meet in threes so that every pair of types
 * is compared exactly once and every type is on offer four times. The threes are the known groups
 * whose members look alike from outside: centres, social stances, ways out of conflict and ways of
 * relating. Each question therefore asks for the motive, not the behaviour.
 */
export interface EnneagramQuestion {
  id: string;
  question: string;
  options: { type: number; label: string }[];
}

export const ENNEAGRAM_QUESTIONS: EnneagramQuestion[] = [
  { id: 'heart', question: 'İnsanlar seni nasıl hatırlasın istersin?', options: [
    { type: 3, label: 'Yaptığı işi başaran biri' }, { type: 2, label: 'Zor günde yanımda olan biri' }, { type: 4, label: 'Kimseye benzemeyen biri' },
  ] },
  { id: 'assertive', question: 'Bir şeyi çok istediğinde nasıl gidersin?', options: [
    { type: 8, label: 'Doğrudan ister, önümdeki engeli iterim' }, { type: 7, label: 'Heyecanla dalarım, yolda yenisini de bulurum' }, { type: 3, label: 'Hedef koyar, sonucu görene kadar çalışırım' },
  ] },
  { id: 'frustration', question: 'İçinden en sık hangisi geçer?', options: [
    { type: 4, label: 'Bende bir şey eksik' }, { type: 1, label: 'Bu daha doğru yapılabilirdi' }, { type: 7, label: 'Başka bir yerde daha güzeli var' },
  ] },
  { id: 'head', question: 'Önün belirsizse ilk ne yaparsın?', options: [
    { type: 6, label: 'Ters gidebilecekleri düşünür, önlem alırım' }, { type: 5, label: 'Geri çekilir, konuyu iyice öğrenirim' }, { type: 7, label: 'Yeni seçenekler bulur, önüme bakarım' },
  ] },
  { id: 'positive', question: 'Ortamda tatsızlık çıkınca?', options: [
    { type: 9, label: 'Büyütmem, kendiliğinden yatışsın isterim' }, { type: 7, label: 'Havayı değiştirir, iyi yanını gösteririm' }, { type: 2, label: 'Kim üzüldüyse onun yanına giderim' },
  ] },
  { id: 'dutiful', question: 'Kendinden en çok ne beklersin?', options: [
    { type: 1, label: 'Doğru olanı yapmayı' }, { type: 6, label: 'Güvenilir olmayı, sözümü tutmayı' }, { type: 2, label: 'Sevdiklerime yetişmeyi' },
  ] },
  { id: 'rejection', question: 'Yardıma ihtiyacın olduğunda?', options: [
    { type: 5, label: 'İhtiyacımı azaltır, kendim çözerim' }, { type: 8, label: 'Zayıf görünmem, yükü sırtlanırım' }, { type: 2, label: 'Söylemem, onun yerine başkasına koşarım' },
  ] },
  { id: 'body', question: 'Öfkelendiğinde ne olur?', options: [
    { type: 1, label: 'Belli etmemeye çalışırım, içim gerilir' }, { type: 9, label: 'Kızdığımı çoğu zaman sonradan anlarım' }, { type: 8, label: 'Hemen söylerim, sonra geçer' },
  ] },
  { id: 'reactive', question: 'Güvendiğin biri seni hayal kırıklığına uğratınca?', options: [
    { type: 4, label: 'Derinden kırılır, beni anlamasını beklerim' }, { type: 8, label: 'Yüzüne söyler, açık bir cevap isterim' }, { type: 6, label: 'Ona bir daha güvenebilir miyim, onu tartarım' },
  ] },
  { id: 'withdrawn', question: 'Yalnız kaldığında içinde ne olur?', options: [
    { type: 9, label: 'Kafam boşalır, rahatlarım' }, { type: 4, label: 'Duygularımın içine dalarım' }, { type: 5, label: 'Düşünür, okur, güç toplarım' },
  ] },
  { id: 'competency', question: 'İşler sarpa sarınca duygunu bir yana koyarsın. Neden?', options: [
    { type: 3, label: 'İş yetişsin diye' }, { type: 5, label: 'Uzaktan bakıp net göreyim diye' }, { type: 1, label: 'Doğru yoldan sapmayayım diye' },
  ] },
  { id: 'attachment', question: 'Ne zaman “her şey yolunda” dersin?', options: [
    { type: 6, label: 'Güvendiğim insanlar arkamdayken' }, { type: 3, label: 'Emeğim görüldüğünde' }, { type: 9, label: 'Çevremde herkes anlaştığında' },
  ] },
];

/** What a person picked: the answer closest to them and the one furthest from them, as type numbers. */
export type EnneagramAnswers = Record<string, { most: number; least?: number }>;

export interface EnneagramResult {
  type: number;
  wing: number;
  /** Points of types 1 to 9, from -4 to 4. Missing in results saved before this test. */
  scores?: number[];
  /** Types from closest to furthest, ties already settled. Saved together with the points. */
  ranking?: number[];
}

const neighbours = (type: number): [number, number] => [type === 1 ? 9 : type - 1, type === 9 ? 1 : type + 1];

/** Points of types 1 to 9: one for each time it was closest, one off for each time it was furthest. */
export function scoreEnneagram(answers: EnneagramAnswers): number[] {
  const scores = Array<number>(9).fill(0);
  for (const { most, least } of Object.values(answers)) {
    scores[most - 1] += 1;
    if (least) scores[least - 1] -= 1;
  }
  return scores;
}

/** Types by points. Equal ones are told apart by how often they were the closest answer. */
export function rankEnneagram(answers: EnneagramAnswers): number[] {
  const scores = scoreEnneagram(answers);
  const picked = (type: number) => Object.values(answers).filter((a) => a.most === type).length;
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => scores[b - 1] - scores[a - 1] || picked(b) - picked(a) || a - b);
}

/** The person chooses among the closest types; the wing is the neighbour with more points. */
export function finishEnneagram(answers: EnneagramAnswers, type: number): EnneagramResult {
  const scores = scoreEnneagram(answers);
  const ranking = rankEnneagram(answers);
  const wing = neighbours(type).sort((a, b) => ranking.indexOf(a) - ranking.indexOf(b))[0];
  return { type, wing, scores, ranking };
}

export interface EnneagramDossier {
  type: number;
  wing: number;
  source: 'test' | 'chart_estimate';
  scores?: number[];
  ranking?: number[];
  info: EnneagramTypeInfo;
}

export function loadSavedEnneagram(input: BirthInput): EnneagramResult | null {
  try {
    const raw = localStorage.getItem(accountKey(ENNEAGRAM_KEY));
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, EnneagramResult>;
    return map[enneagramProfileKey(input)] || null;
  } catch {
    return null;
  }
}

export function saveEnneagram(input: BirthInput, type: number, wing: number, scores?: number[], ranking?: number[]): void {
  try {
    const raw = localStorage.getItem(accountKey(ENNEAGRAM_KEY));
    const map = raw ? (JSON.parse(raw) as Record<string, EnneagramResult>) : {};
    map[enneagramProfileKey(input)] = { type, wing, scores, ranking };
    localStorage.setItem(accountKey(ENNEAGRAM_KEY), JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function estimateEnneagramFromChart(chart: WesternChartResult): { type: number; wing: number } {
  const sunSign = chart.planets.find((p) => p.id === 'sun')?.tropicalSign.id;
  const moonSign = chart.planets.find((p) => p.id === 'moon')?.tropicalSign.id;
  const ascSign = chart.ascendant.sign.id;

  const scores: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  const addSignBias = (sign: string | undefined, weight: number) => {
    switch (sign) {
      case 'virgo': scores[1] += weight; scores[6] += weight * 0.5; break;
      case 'cancer': scores[2] += weight; scores[4] += weight * 0.4; break;
      case 'leo': scores[3] += weight; scores[8] += weight * 0.5; break;
      case 'capricorn': scores[3] += weight * 0.8; scores[1] += weight * 0.7; break;
      case 'pisces': scores[9] += weight * 0.8; scores[4] += weight * 0.7; break;
      case 'scorpio': scores[8] += weight; scores[4] += weight * 0.5; break;
      case 'aquarius': scores[5] += weight; scores[7] += weight * 0.4; break;
      case 'gemini': scores[7] += weight * 0.9; scores[3] += weight * 0.4; break;
      case 'sagittarius': scores[7] += weight; scores[1] += weight * 0.3; break;
      case 'aries': scores[8] += weight; scores[7] += weight * 0.4; break;
      case 'taurus': scores[9] += weight; scores[6] += weight * 0.4; break;
      case 'libra': scores[9] += weight * 0.8; scores[2] += weight * 0.5; break;
      default: break;
    }
  };
  addSignBias(sunSign, 3);
  addSignBias(moonSign, 2);
  addSignBias(ascSign, 2);

  const ranked = Object.entries(scores)
    .map(([t, s]) => ({ type: Number(t), score: s }))
    .sort((a, b) => b.score - a.score);
  const top = ranked[0]?.type || 1;
  const [left, right] = neighbours(top);
  const wing = scores[left] >= scores[right] ? left : right;
  return { type: top, wing };
}

export function buildEnneagramDossier(
  input: BirthInput,
  chart: WesternChartResult
): EnneagramDossier {
  const saved = loadSavedEnneagram(input);
  const chosen: EnneagramResult = saved || estimateEnneagramFromChart(chart);
  const info = ENNEAGRAM_TYPES[chosen.type] || ENNEAGRAM_TYPES[6];
  const source: EnneagramDossier['source'] = saved ? 'test' : 'chart_estimate';

  return {
    type: info.type,
    wing: chosen.wing,
    source,
    scores: chosen.scores,
    ranking: chosen.ranking,
    info,
  };
}
