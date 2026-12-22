// Classical Abjad-i Kebir (Hisab al-Jumal) Engine for Turkish & Arabic names/words

interface AbjadCharInfo {
  arabic: string;
  arabicName: string;
  value: number;
  element: 'Ateş' | 'Toprak' | 'Hava' | 'Su';
}

// Turkish/Latin transliteration mapped to classical Arabic Abjad-i Kebir values
// Note: Letters are classified into classical 4-element scheme (Unusr-ı Erbaa)
const LATIN_TO_ABJAD: Record<string, AbjadCharInfo> = {
  a: { arabic: 'ا', arabicName: 'Elif', value: 1, element: 'Ateş' },
  â: { arabic: 'ا', arabicName: 'Elif', value: 1, element: 'Ateş' },
  e: { arabic: 'ه', arabicName: 'He', value: 5, element: 'Ateş' },
  b: { arabic: 'ب', arabicName: 'Be', value: 2, element: 'Toprak' },
  p: { arabic: 'ب', arabicName: 'Pe/Be', value: 2, element: 'Toprak' },
  c: { arabic: 'ج', arabicName: 'Cim', value: 3, element: 'Hava' },
  ç: { arabic: 'چ', arabicName: 'Çim/Cim', value: 3, element: 'Hava' },
  d: { arabic: 'د', arabicName: 'Dal', value: 4, element: 'Su' },
  f: { arabic: 'ف', arabicName: 'Fe', value: 80, element: 'Hava' },
  g: { arabic: 'غ', arabicName: 'Gayın', value: 1000, element: 'Toprak' },
  ğ: { arabic: 'غ', arabicName: 'Gayın', value: 1000, element: 'Toprak' },
  h: { arabic: 'ح', arabicName: 'Ha', value: 8, element: 'Su' },
  ı: { arabic: 'ي', arabicName: 'Ye', value: 10, element: 'Toprak' },
  i: { arabic: 'ي', arabicName: 'Ye', value: 10, element: 'Toprak' },
  î: { arabic: 'ي', arabicName: 'Ye', value: 10, element: 'Toprak' },
  j: { arabic: 'ج', arabicName: 'Je/Cim', value: 3, element: 'Hava' },
  k: { arabic: 'ك', arabicName: 'Kef', value: 20, element: 'Hava' },
  l: { arabic: 'ل', arabicName: 'Lam', value: 30, element: 'Su' },
  m: { arabic: 'م', arabicName: 'Mim', value: 40, element: 'Ateş' },
  n: { arabic: 'ن', arabicName: 'Nun', value: 50, element: 'Toprak' },
  o: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  ö: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  u: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  ü: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  û: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  r: { arabic: 'ر', arabicName: 'Ra', value: 200, element: 'Toprak' },
  s: { arabic: 'س', arabicName: 'Sin', value: 60, element: 'Hava' },
  ş: { arabic: 'ش', arabicName: 'Şın', value: 300, element: 'Ateş' },
  t: { arabic: 'ت', arabicName: 'Te', value: 400, element: 'Toprak' },
  v: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  w: { arabic: 'و', arabicName: 'Vav', value: 6, element: 'Toprak' },
  y: { arabic: 'ي', arabicName: 'Ye', value: 10, element: 'Toprak' },
  z: { arabic: 'ز', arabicName: 'Ze', value: 7, element: 'Hava' },
  q: { arabic: 'ق', arabicName: 'Kaf', value: 100, element: 'Hava' },
  x: { arabic: 'خ', arabicName: 'Hı', value: 600, element: 'Su' },
};

const MOD12_SIGN_MEANINGS: { signTr: string; planetTr: string; energy: string }[] = [
  { signTr: 'Koç', planetTr: 'Merih (Mars)', energy: 'Hızlı çıkış, cesaret, sabırsız kırılmalar ve öncülük.' },
  { signTr: 'Boğa', planetTr: 'Zühre (Venüs)', energy: 'Kalıcı kazanç, güven ihtiyacı ve inatçı bağlılık.' },
  { signTr: 'İkizler', planetTr: 'Utarid (Merkür)', energy: 'İkili yollar, haber trafiği ve zihinsel değişkenlik.' },
  { signTr: 'Yengeç', planetTr: 'Kamer (Ay)', energy: 'Ev, aile yükü, sezgisellik ve duygusal gelgit.' },
  { signTr: 'Aslan', planetTr: 'Şems (Güneş)', energy: 'Görünürlük, gurur, liderlik ve sözünü geçirme.' },
  { signTr: 'Başak', planetTr: 'Utarid (Merkür)', energy: 'Ayrıntıcılık, eleştiri ve emekle yükselme.' },
  { signTr: 'Terazi', planetTr: 'Zühre (Venüs)', energy: 'Ortaklık, kararsızlık ve karşı tarafla denge sınavı.' },
  { signTr: 'Akrep', planetTr: 'Merih (Mars)', energy: 'Kriz yönetimi, gizli işler, şüphe ve güçlü dönüşüm.' },
  { signTr: 'Yay', planetTr: 'Müşteri (Jüpiter)', energy: 'Uzak yollar, büyüme fırsatı ve abartılı beklenti riski.' },
  { signTr: 'Oğlak', planetTr: 'Zühal (Satürn)', energy: 'Ağır sorumluluk, geç ama kalıcı statü ve disiplin.' },
  { signTr: 'Kova', planetTr: 'Zühal (Satürn)', energy: 'Bağımsızlık, ani yön değişiklikleri ve çevre sınavı.' },
  { signTr: 'Balık', planetTr: 'Müşteri (Jüpiter)', energy: 'Sezgi, fedakarlık, sisli vaatlere kanma riski.' },
];

const ROOT9_MEANINGS: Record<number, string> = {
  1: 'Tek başına karar alma ve başlangıç enerjisi; başkasına yaslanınca tıkanır.',
  2: 'İkili ilişkiler ve ortaklık enerjisi; denge bozulursa gereksiz alınganlık verir.',
  3: 'İfade, hareket ve haber enerjisi; dağınık kalırsan emeğin bölünür.',
  4: 'Düzen, yapı ve ağır emek enerjisi; kestirme yola gidersen bozulur.',
  5: 'Değişim, yolculuk ve sürpriz enerjisi; tekdüzelikte bunalırsın.',
  6: 'Sorumluluk, aile ve para-mülk dengesi; başkasının yükünü taşıma tuzağı.',
  7: 'Sorgulama, sezgi ve gizli gerçeği görme enerjisi; şüphe fazlası yorar.',
  8: 'Güç, ticaret ve büyük hesaplaşma enerjisi; sabırsızlık kayıp getirir.',
  9: 'Bitiş, olgunluk ve geniş etki enerjisi; eski defteri kapatmadan yenisi açılmaz.',
};

const ELEMENT_VERDICTS: Record<'Ateş' | 'Toprak' | 'Hava' | 'Su', string> = {
  Ateş: 'İsminde hareket ve öfke/cesaret hızlı yanıyor; aceleci sözlerle fırsat yakma riskine dikkat.',
  Toprak: 'İsminde sabır, birikim ve inat ağır basıyor; değişime geç uyanırsan zaman kaybedersin.',
  Hava: 'İsminde zihin, söz ve sosyal bağ baskın; kararsızlık ve söylentiden uzak dur.',
  Su: 'İsminde sezgi ve kırılganlık derin; duygusal kararlarda yanlış kişiye güvenme.',
};

export interface EbcedLetterStep {
  latin: string;
  arabic: string;
  arabicName: string;
  value: number;
  element: 'Ateş' | 'Toprak' | 'Hava' | 'Su';
}

export interface EbcedResult {
  text: string;
  kebirTotal: number;
  sagirMod12: number; // 1..12
  rootMod9: number; // 1..9
  signTr: string;
  rulerTr: string;
  signEnergy: string;
  rootMeaning: string;
  dominantElement: 'Ateş' | 'Toprak' | 'Hava' | 'Su';
  elementCounts: Record<'Ateş' | 'Toprak' | 'Hava' | 'Su', number>;
  elementVerdict: string;
  letters: EbcedLetterStep[];
  pastHint: string;
  presentHint: string;
  futureHint: string;
  promptSummary: string;
}

export function calculateEbced(rawText: string): EbcedResult {
  const cleaned = rawText.trim() || 'Misafir';
  const letters: EbcedLetterStep[] = [];
  const elementCounts: Record<'Ateş' | 'Toprak' | 'Hava' | 'Su', number> = {
    Ateş: 0,
    Toprak: 0,
    Hava: 0,
    Su: 0,
  };

  let kebirTotal = 0;

  for (const ch of cleaned.toLocaleLowerCase('tr-TR')) {
    const mapped = LATIN_TO_ABJAD[ch];
    if (!mapped) continue;
    kebirTotal += mapped.value;
    elementCounts[mapped.element] += 1;
    letters.push({
      latin: ch.toLocaleUpperCase('tr-TR'),
      arabic: mapped.arabic,
      arabicName: mapped.arabicName,
      value: mapped.value,
      element: mapped.element,
    });
  }

  if (kebirTotal === 0) kebirTotal = 1;

  const mod12 = kebirTotal % 12;
  const sagirMod12 = mod12 === 0 ? 12 : mod12;
  const mod9 = kebirTotal % 9;
  const rootMod9 = mod9 === 0 ? 9 : mod9;

  const signMeta = MOD12_SIGN_MEANINGS[sagirMod12 - 1];
  const dominantElement = (
    Object.entries(elementCounts) as ['Ateş' | 'Toprak' | 'Hava' | 'Su', number][]
  ).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Ateş';

  const rootMeaning = ROOT9_MEANINGS[rootMod9];
  const elementVerdict = ELEMENT_VERDICTS[dominantElement];

  const pastHint =
    sagirMod12 % 2 === 0
      ? 'İsmin geçmişte seni hep sabır ve bekleme üzerinden sınadı.'
      : 'İsmin geçmişte seni ani kopuşlar ve hızlı kararlar üzerinden sınadı.';
  const presentHint = `Şu an isminin ağırlığı ${signMeta.energy.toLocaleLowerCase('tr-TR')}`;
  const futureHint = `İsmin geleceğe doğru ${
    dominantElement === 'Ateş' || dominantElement === 'Hava'
      ? 'hızlı bir konuşma veya ani bir hamleyle yön değiştirmeni istiyor.'
      : 'sabırlı ama kararlı bir düzen kurmanı istiyor.'
  }`;

  const promptSummary = `EBCED HESABI (KLASİK EBCED-İ KEBİR):
- İncelenen Ad/Kelime: "${cleaned}" -> Kebir Toplam: ${kebirTotal} | Sağir (Mod 12): ${sagirMod12} (${signMeta.signTr} / ${signMeta.planetTr}) | Kök Titreşim (Mod 9): ${rootMod9}
- Baskın Unsur: ${dominantElement} (${elementVerdict})
- Burç Enerjisi: ${signMeta.energy}
- Kök Yorum: ${rootMeaning}
- Zaman İzi: ${pastHint} ${futureHint}`;

  return {
    text: cleaned,
    kebirTotal,
    sagirMod12,
    rootMod9,
    signTr: signMeta.signTr,
    rulerTr: signMeta.planetTr,
    signEnergy: signMeta.energy,
    rootMeaning,
    dominantElement,
    elementCounts,
    elementVerdict,
    letters,
    pastHint,
    presentHint,
    futureHint,
    promptSummary,
  };
}
