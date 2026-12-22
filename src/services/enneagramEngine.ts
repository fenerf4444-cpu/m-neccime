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

export interface EnneagramQuickQuestion {
  id: string;
  text: string;
  scores: Record<number, number>; // type -> weight
}

export const ENNEAGRAM_QUICK_QUESTIONS: EnneagramQuickQuestion[] = [
  {
    id: 'q1',
    text: 'Zorlandığımda ilk yaptığım şey nedir?',
    scores: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
  },
];

// Clean 6-question forced-choice self-observation test (short, fast on mobile!)
export interface EnneagramQuizStep {
  id: string;
  question: string;
  options: { label: string; types: number[] }[];
}

export const ENNEAGRAM_QUIZ_STEPS: EnneagramQuizStep[] = [
  {
    id: 'fear',
    question: 'Seni içten içe en çok hangisi gerer?',
    options: [
      { label: 'Yanlış yapmak veya eleştirilmek', types: [1, 3] },
      { label: 'Kandırılmak veya desteksiz kalmak', types: [6, 8] },
      { label: 'Değersiz ve sevgisiz kalmak', types: [2, 4] },
      { label: 'Sıkışmak veya huzurumun bozulması', types: [7, 9, 5] },
    ],
  },
  {
    id: 'conflict',
    question: 'Birisi seni haksız yere zorladığında tepkin?',
    options: [
      { label: 'Anında karşılık veririm, geri adım atmam', types: [8, 1] },
      { label: 'Susar ve mesafemi koyarım', types: [5, 9, 4] },
      { label: 'Konuyu soğutmaya veya alttan almaya çalışırım', types: [2, 9, 7] },
      { label: 'İçimde kurarım, kimin haklı olduğunu araştırırım', types: [6, 3] },
    ],
  },
  {
    id: 'drive',
    question: 'Bir işe girerken seni asıl ne iter?',
    options: [
      { label: 'Sonucu görmek, kazanmak ve öne çıkmak', types: [3, 8] },
      { label: 'Güvende ve sağlam zeminde olmak', types: [6, 1, 5] },
      { label: 'İnsanlara dokunmak veya anlam katmak', types: [2, 4] },
      { label: 'Özgür kalmak ve keyif almak', types: [7, 9] },
    ],
  },
  {
    id: 'blindspot',
    question: 'Yakınların sende en sık neyi eleştirir?',
    options: [
      { label: 'Fazla sert, inatçı veya kontrolcü olmamı', types: [1, 8] },
      { label: 'Fazla alıngan, kırılgan veya verici olmamı', types: [2, 4] },
      { label: 'Fazla kuşkucu veya kararsız olmamı', types: [6, 5] },
      { label: 'Konuyu geçiştirip ertelememi veya acele etmemi', types: [7, 9, 3] },
    ],
  },
  {
    id: 'energy',
    question: 'Enerjin düştüğünde neye sığınırsın?',
    options: [
      { label: 'Tek başıma kalıp sessizliğe çekilmeye', types: [5, 4, 9] },
      { label: 'Yeni plan yapıp ortam değiştirmeye', types: [7, 3] },
      { label: 'Her şeyi düzene sokup kontrol etmeye', types: [1, 8, 6] },
      { label: 'Sevdiğim biriyle konuşup destek aramaya', types: [2, 6] },
    ],
  },
  {
    id: 'decision',
    question: 'Büyük karar anında en çok neye güvenirsin?',
    options: [
      { label: 'Net mantığa ve doğruluğa', types: [1, 5] },
      { label: 'Kendi içgüdüme ve cesaretime', types: [8, 7] },
      { label: 'Sezgilerime ve duygusal hislerime', types: [4, 2] },
      { label: 'Risk hesabına ve güvendiğim kişilere', types: [6, 3, 9] },
    ],
  },
];

export interface EnneagramDossier {
  type: number;
  wing: number;
  source: 'test' | 'chart_estimate';
  info: EnneagramTypeInfo;
  promptSummary: string;
}

const STORAGE_KEY = 'muneccime_enneagram_v1';

function getProfileKey(input: BirthInput): string {
  return `${(input.name || 'misafir').trim().toLocaleLowerCase('tr-TR')}|${input.birthDate || ''}`;
}

export function loadSavedEnneagram(input: BirthInput): { type: number; wing: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { type: number; wing: number }>;
    return map[getProfileKey(input)] || null;
  } catch {
    return null;
  }
}

export function saveEnneagram(input: BirthInput, type: number, wing: number): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, { type: number; wing: number }>) : {};
    map[getProfileKey(input)] = { type, wing };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function scoreEnneagramQuiz(answers: Record<string, number>): { type: number; wing: number } {
  const tallies: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const step of ENNEAGRAM_QUIZ_STEPS) {
    const chosenIdx = answers[step.id];
    if (typeof chosenIdx === 'number' && step.options[chosenIdx]) {
      for (const t of step.options[chosenIdx].types) {
        tallies[t] += 1;
      }
    }
  }
  const ranked = Object.entries(tallies)
    .map(([t, s]) => ({ type: Number(t), score: s }))
    .sort((a, b) => b.score - a.score);
  const top = ranked[0]?.type || 6;
  const left = top === 1 ? 9 : top - 1;
  const right = top === 9 ? 1 : top + 1;
  const wing = (tallies[left] || 0) >= (tallies[right] || 0) ? left : right;
  return { type: top, wing };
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
  const left = top === 1 ? 9 : top - 1;
  const right = top === 9 ? 1 : top + 1;
  const wing = scores[left] >= scores[right] ? left : right;
  return { type: top, wing };
}

export function buildEnneagramDossier(
  input: BirthInput,
  chart: WesternChartResult
): EnneagramDossier {
  const saved = loadSavedEnneagram(input);
  const chosen = saved || estimateEnneagramFromChart(chart);
  const info = ENNEAGRAM_TYPES[chosen.type] || ENNEAGRAM_TYPES[6];
  const source: EnneagramDossier['source'] = saved ? 'test' : 'chart_estimate';

  const promptSummary = `ENNEAGRAM MİZAÇ PROFİLİ (${source === 'test' ? 'Öz-gözlem testiyle doğrulandı' : 'Doğum haritası ön tahmini'}):
- Tip ${info.type}w${chosen.wing} (${info.titleTr})
- Temel Korku: ${info.coreFear}
- Temel Arzu: ${info.coreDesire}
- Kör Nokta: ${info.blindSpot}
- Stres Tepkisi (Tip ${info.stressArrow}): ${info.stressBehavior}
- Gelişim Yolu (Tip ${info.growthArrow}): ${info.growthBehavior}
- Geçmiş Hata: ${info.pastTrap} | Net Kural: ${info.futureRule}`;

  return {
    type: info.type,
    wing: chosen.wing,
    source,
    info,
    promptSummary,
  };
}
