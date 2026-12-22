import { BirthInput, PlanetId } from '../types';
import {
  calculateJulianDay,
  calculatePlanetaryPositions,
  calculateSunLongitude,
  normalizeDegrees,
} from './astronomyEngine';
import { getBirthUtcOffset } from './timezoneService';

// Exact Rave Mandala 64-gate wheel order starting at 302°00'00" tropical (2° Aquarius = Gate 41)
const HD_WHEEL_GATES: number[] = [
  41, 19, 13, 49, 30, 55, 37, 63,
  22, 36, 25, 17, 21, 51, 42, 3,
  27, 24, 2, 23, 8, 20, 16, 35,
  45, 12, 15, 52, 39, 53, 62, 56,
  31, 33, 7, 4, 29, 59, 40, 64,
  47, 6, 46, 18, 48, 57, 32, 50,
  28, 44, 1, 43, 14, 34, 9, 5,
  26, 11, 10, 58, 38, 54, 61, 60,
];

export type HdCenterId =
  | 'head'
  | 'ajna'
  | 'throat'
  | 'g'
  | 'heart'
  | 'sacral'
  | 'spleen'
  | 'solar'
  | 'root';

export const HD_CENTER_NAMES_TR: Record<HdCenterId, string> = {
  head: 'Taç (İlham)',
  ajna: 'Ajna (Zihin)',
  throat: 'Boğaz (İfade)',
  g: 'G Merkezi (Kimlik)',
  heart: 'Kalp / İrade',
  sacral: 'Sakral (Yaşam Enerjisi)',
  spleen: 'Dalak (Sezgi)',
  solar: 'Duygusal Merkez',
  root: 'Kök (Stres / İtiş)',
};

// All 36 authentic Human Design channels connecting centers
const HD_CHANNELS: { gates: [number, number]; centers: [HdCenterId, HdCenterId]; nameTr: string }[] = [
  { gates: [64, 47], centers: ['head', 'ajna'], nameTr: 'Soyutlama' },
  { gates: [61, 24], centers: ['head', 'ajna'], nameTr: 'Farkındalık' },
  { gates: [63, 4], centers: ['head', 'ajna'], nameTr: 'Mantık' },
  { gates: [17, 62], centers: ['ajna', 'throat'], nameTr: 'Kabul' },
  { gates: [43, 23], centers: ['ajna', 'throat'], nameTr: 'Yapılandırma' },
  { gates: [11, 56], centers: ['ajna', 'throat'], nameTr: 'Merak' },
  { gates: [16, 48], centers: ['throat', 'spleen'], nameTr: 'Dalga Boyu' },
  { gates: [20, 57], centers: ['throat', 'spleen'], nameTr: 'Beyin Dalgası' },
  { gates: [20, 34], centers: ['throat', 'sacral'], nameTr: 'Karizma' },
  { gates: [20, 10], centers: ['throat', 'g'], nameTr: 'Uyanış' },
  { gates: [31, 7], centers: ['throat', 'g'], nameTr: 'Liderlik (Alfa)' },
  { gates: [8, 1], centers: ['throat', 'g'], nameTr: 'İlham' },
  { gates: [33, 13], centers: ['throat', 'g'], nameTr: 'Tanıklık' },
  { gates: [45, 21], centers: ['throat', 'heart'], nameTr: 'Para Hattı' },
  { gates: [12, 22], centers: ['throat', 'solar'], nameTr: 'Açıklık' },
  { gates: [35, 36], centers: ['throat', 'solar'], nameTr: 'Geçicilik / Deneyim' },
  { gates: [10, 57], centers: ['g', 'spleen'], nameTr: 'Mükemmel Biçim' },
  { gates: [10, 34], centers: ['g', 'sacral'], nameTr: 'Keşif' },
  { gates: [25, 51], centers: ['g', 'heart'], nameTr: 'İnisiyasyon' },
  { gates: [15, 5], centers: ['g', 'sacral'], nameTr: 'Ritim' },
  { gates: [2, 14], centers: ['g', 'sacral'], nameTr: 'Vuruş / Yön' },
  { gates: [46, 29], centers: ['g', 'sacral'], nameTr: 'Keşif Adanmışlığı' },
  { gates: [57, 34], centers: ['spleen', 'sacral'], nameTr: 'Güç' },
  { gates: [50, 27], centers: ['spleen', 'sacral'], nameTr: 'Koruma' },
  { gates: [44, 26], centers: ['spleen', 'heart'], nameTr: 'Teslim / Satış' },
  { gates: [32, 54], centers: ['spleen', 'root'], nameTr: 'Dönüşüm / Hırs' },
  { gates: [28, 38], centers: ['spleen', 'root'], nameTr: 'Mücadele' },
  { gates: [18, 58], centers: ['spleen', 'root'], nameTr: 'Yargı / Düzeltme' },
  { gates: [37, 40], centers: ['solar', 'heart'], nameTr: 'Topluluk' },
  { gates: [59, 6], centers: ['sacral', 'solar'], nameTr: 'Yakınlık' },
  { gates: [53, 42], centers: ['root', 'sacral'], nameTr: 'Olgunlaşma' },
  { gates: [60, 3], centers: ['root', 'sacral'], nameTr: 'Mutasyon' },
  { gates: [52, 9], centers: ['root', 'sacral'], nameTr: 'Odaklanma' },
  { gates: [19, 49], centers: ['root', 'solar'], nameTr: 'Sentez / Duyarlılık' },
  { gates: [39, 55], centers: ['root', 'solar'], nameTr: 'Duygu Dalgası' },
  { gates: [41, 30], centers: ['root', 'solar'], nameTr: 'Tanıma / Arzu' },
];

const PROFILE_MEANINGS_TR: Record<string, { title: string; bluntSummary: string }> = {
  '1/3': { title: 'Araştırmacı / Deneyimci', bluntSummary: 'Temeli sağlam atmadan adım atma; deneyip yanılmadan gerçeği öğrenemezsin.' },
  '1/4': { title: 'Araştırmacı / Fırsatçı', bluntSummary: 'Bilgiyi derinleştir, fırsatlarını yabancılardan değil tanıdık çevrenden al.' },
  '2/4': { title: 'Münzevi / Fırsatçı', bluntSummary: 'Yalnız kalmadan şarj olamazsın; doğru kapılar güvendiğin insanlardan gelir.' },
  '2/5': { title: 'Münzevi / Kurtarıcı', bluntSummary: 'İnsanlar senden mucize bekler; çağrılmadığın kavgaya girersen yıpranırsın.' },
  '3/5': { title: 'Deneyimci / Kurtarıcı', bluntSummary: 'Hata yapmaktan korkma; yaşadığın her aksilik başkalarına satacağın net tecrübedir.' },
  '3/6': { title: 'Deneyimci / Rol Model', bluntSummary: 'Otuzuna kadar savrulmaların normal; sonra dışarıdan izleyip olgunlaşırsın.' },
  '4/6': { title: 'Fırsatçı / Rol Model', bluntSummary: 'İşini ve aşkını çevrenden kur; zamanla insanların örnek aldığı sade bir dengeye geçersin.' },
  '4/1': { title: 'Fırsatçı / Araştırmacı', bluntSummary: 'İnanmadığın şeye girme; sabit çizgini koruduğunda çevren seni taşır.' },
  '5/1': { title: 'Kurtarıcı / Araştırmacı', bluntSummary: 'Pratik çözüm üretmeden sahneye çıkma; boş beklentileri hemen kes.' },
  '5/2': { title: 'Kurtarıcı / Münzevi', bluntSummary: 'Herkesin derdine koşarsan tükenirsin; yalnızlık süreni savun.' },
  '6/2': { title: 'Rol Model / Münzevi', bluntSummary: 'Gençlikte denersin, ortada geri çekilirsin; olgunlukta duruşun yeter.' },
  '6/3': { title: 'Rol Model / Deneyimci', bluntSummary: 'Hayatın sürekli kırılıp yeniden kurularak sadeleşir; düz çizgi bekleme.' },
};

const HD_TYPE_META: Record<
  'Manifestör' | 'Jeneratör' | 'Manifesting Jeneratör' | 'Projektör' | 'Reflektör',
  {
    strategyTr: string;
    notSelfTr: string;
    signatureTr: string;
    bluntRule: string;
    pastPattern: string;
    futureAdvice: string;
  }
> = {
  Manifestör: {
    strategyTr: 'Harekete geçmeden önce ilgili kişileri bilgilendir',
    notSelfTr: 'Öfke',
    signatureTr: 'Huzur',
    bluntRule: 'İzin isteme ama haber vermeden de yapma; haber vermezsen herkes önüne duvar örer.',
    pastPattern: 'Geçmişte ne zaman kimseye söylemeden pat diye yola çıktıysan sert direnç ve kırgınlık yaşadın.',
    futureAdvice: 'Önündeki kararlarda ilk adımı sen at; sadece etkilenecek kişilere önceden tek cümleyle haber ver.',
  },
  Jeneratör: {
    strategyTr: 'Hayatın önüne getirdiği somut seçeneğe yanıt ver',
    notSelfTr: 'Hayal kırıklığı',
    signatureTr: 'Tatmin',
    bluntRule: 'Sıfırdan kafadan proje uydurup zorlama; önüne gelene için "evet" mi "hayır" mı diyor ona bak.',
    pastPattern: 'Geçmişte sırf mantıklı diye istemediğin işlere "evet" dediğin için enerjin söndü.',
    futureAdvice: 'Önümüzdeki dönemde seni heyecanlandırmayan teklifleri hemen reddet; enerjin doğru işte katlanır.',
  },
  'Manifesting Jeneratör': {
    strategyTr: 'İçgüdünle yanıt ver, sonra bilgilendirip hızlan',
    notSelfTr: 'Hayal kırıklığı ve Öfke',
    signatureTr: 'Tatmin ve Huzur',
    bluntRule: 'Tek işe sıkışmak zorunda değilsin; adım atlamadan önce karşındakine bilgi ver.',
    pastPattern: 'Geçmişte sıkıldığın halde bırakamayıp sürdürdüğün her düzen seni gereksiz yere yordu.',
    futureAdvice: 'Birden fazla alanı paralel yürüt ama son dakika yön değiştirince çevrene haber vermeyi unutma.',
  },
  Projektör: {
    strategyTr: 'Davet ve fark edilmeyi bekle',
    notSelfTr: 'Acılık / Kırgınlık',
    signatureTr: 'Başarı',
    bluntRule: 'İstenmeden akıl verme, ağır işte başkaları gibi yarışma; seni gören kapıya gir.',
    pastPattern: 'Geçmişte ne zaman istenmeden fedakarlık yapıp kendini kanıtlamaya çalıştıysan kıymetin bilinmedi.',
    futureAdvice: 'Enerjini korumak için mola ver; önündeki süreçte senin fikrini özellikle soran teklifleri seç.',
  },
  Reflektör: {
    strategyTr: 'Büyük karar için tam bir Ay döngüsü (28 gün) bekle',
    notSelfTr: 'Hayal kırıklığı',
    signatureTr: 'Şaşkınlık / Hayret',
    bluntRule: 'İçinde bulunduğun ortamın enerjisini ayna gibi yansıtırsın; yanlış yerde kalamazsın.',
    pastPattern: 'Geçmişte acele karar verdiğinde veya seni boğan ortamda kaldığında kendi ayarını kaybettin.',
    futureAdvice: 'Büyük kararları en az birkaç hafta beklet; önce içinde rahat nefes alabildiğin çevreyi seç.',
  },
};

export interface HdGateActivation {
  planetTr: string;
  gate: number;
  line: number;
}

export interface HumanDesignDossier {
  energyType: 'Manifestör' | 'Jeneratör' | 'Manifesting Jeneratör' | 'Projektör' | 'Reflektör';
  profile: string;
  profileTitle: string;
  profileSummary: string;
  strategyTr: string;
  innerAuthorityTr: string;
  authorityRuleTr: string;
  notSelfThemeTr: string;
  signatureTr: string;
  incarnationCrossTr: string;
  definedCenters: HdCenterId[];
  undefinedCenters: HdCenterId[];
  activeChannels: { gates: [number, number]; nameTr: string }[];
  personalityGates: HdGateActivation[];
  designGates: HdGateActivation[];
  designDateIso: string;
  bluntRule: string;
  pastPattern: string;
  futureAdvice: string;
  promptSummary: string;
}

function longitudeToGateLine(lon: number): { gate: number; line: number } {
  const offset = normalizeDegrees(lon - 302.0); // Gate 41 starts at 2° Aquarius (302°)
  const gateSpan = 360 / 64; // 5.625°
  const gateIdx = Math.floor(offset / gateSpan) % 64;
  const withinGate = offset - gateIdx * gateSpan;
  const line = Math.min(6, Math.max(1, Math.floor(withinGate / (gateSpan / 6)) + 1));
  return { gate: HD_WHEEL_GATES[gateIdx], line };
}

function findDesignJulianDay(birthJd: number, birthSunLon: number): number {
  const targetSun = normalizeDegrees(birthSunLon - 88.0);
  // Start bracketing 92 days to 84 days prior to birth
  let low = birthJd - 92;
  let high = birthJd - 84;

  const angleDiff = (a: number, b: number) => {
    let d = normalizeDegrees(a) - normalizeDegrees(b);
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return d;
  };

  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    const sunMid = calculateSunLongitude(mid);
    const diff = angleDiff(sunMid, targetSun);
    if (Math.abs(diff) < 0.0005) return mid;
    if (diff < 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function jdToIsoDate(jd: number): string {
  const z = Math.floor(jd + 0.5);
  const a = Math.floor((z - 1867216.25) / 36524.25);
  const aa = z + 1 + a - Math.floor(a / 4);
  const b = aa + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);
  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isMotorConnectedToThroat(
  activeChannels: { centers: [HdCenterId, HdCenterId] }[]
): boolean {
  const motors: HdCenterId[] = ['sacral', 'heart', 'solar', 'root'];
  const adj = new Map<HdCenterId, HdCenterId[]>();
  for (const ch of activeChannels) {
    const [a, b] = ch.centers;
    adj.set(a, [...(adj.get(a) || []), b]);
    adj.set(b, [...(adj.get(b) || []), a]);
  }
  for (const motor of motors) {
    const visited = new Set<HdCenterId>([motor]);
    const queue: HdCenterId[] = [motor];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur === 'throat') return true;
      for (const nxt of adj.get(cur) || []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
  }
  return false;
}

const PLANET_LABELS: { id: PlanetId | 'earth'; labelTr: string }[] = [
  { id: 'sun', labelTr: 'Güneş' },
  { id: 'earth', labelTr: 'Dünya' },
  { id: 'moon', labelTr: 'Ay' },
  { id: 'rahu', labelTr: 'Kuzey Düğüm' },
  { id: 'ketu', labelTr: 'Güney Düğüm' },
  { id: 'mercury', labelTr: 'Merkür' },
  { id: 'venus', labelTr: 'Venüs' },
  { id: 'mars', labelTr: 'Mars' },
  { id: 'jupiter', labelTr: 'Jüpiter' },
  { id: 'saturn', labelTr: 'Satürn' },
  { id: 'uranus', labelTr: 'Uranüs' },
  { id: 'neptune', labelTr: 'Neptün' },
  { id: 'pluto', labelTr: 'Plüton' },
];

export function buildHumanDesignDossier(input: BirthInput): HumanDesignDossier {
  const [y, m, d] = (input.birthDate || '1995-05-15').split('-').map(Number);
  const [hh, mm] = (input.birthTime || '12:00').split(':').map(Number);
  const utcHours = (hh || 0) - getBirthUtcOffset(input) + (mm || 0) / 60;
  const birthJd = calculateJulianDay(y || 1995, m || 5, d || 15, utcHours, 0, 0);

  const pPos = calculatePlanetaryPositions(birthJd, 24);
  const birthSunLon = pPos.get('sun')!.tropical;
  const designJd = findDesignJulianDay(birthJd, birthSunLon);
  const dPos = calculatePlanetaryPositions(designJd, 24);

  const extractGates = (posMap: ReturnType<typeof calculatePlanetaryPositions>): HdGateActivation[] =>
    PLANET_LABELS.map(({ id, labelTr }) => {
      const lon =
        id === 'earth'
          ? normalizeDegrees(posMap.get('sun')!.tropical + 180)
          : posMap.get(id)!.tropical;
      const gl = longitudeToGateLine(lon);
      return { planetTr: labelTr, gate: gl.gate, line: gl.line };
    });

  const personalityGates = extractGates(pPos);
  const designGates = extractGates(dPos);

  const activeGateSet = new Set<number>([
    ...personalityGates.map((g) => g.gate),
    ...designGates.map((g) => g.gate),
  ]);

  const activeChannelDefs = HD_CHANNELS.filter(
    (ch) => activeGateSet.has(ch.gates[0]) && activeGateSet.has(ch.gates[1])
  );

  const definedCenterSet = new Set<HdCenterId>();
  activeChannelDefs.forEach((ch) => {
    definedCenterSet.add(ch.centers[0]);
    definedCenterSet.add(ch.centers[1]);
  });

  const allCenters: HdCenterId[] = ['head', 'ajna', 'throat', 'g', 'heart', 'sacral', 'spleen', 'solar', 'root'];
  const definedCenters = allCenters.filter((c) => definedCenterSet.has(c));
  const undefinedCenters = allCenters.filter((c) => !definedCenterSet.has(c));

  const sacralDefined = definedCenterSet.has('sacral');
  const motorToThroat = isMotorConnectedToThroat(activeChannelDefs);

  let energyType: HumanDesignDossier['energyType'];
  if (definedCenters.length === 0) {
    energyType = 'Reflektör';
  } else if (sacralDefined && motorToThroat) {
    energyType = 'Manifesting Jeneratör';
  } else if (sacralDefined) {
    energyType = 'Jeneratör';
  } else if (motorToThroat) {
    energyType = 'Manifestör';
  } else {
    energyType = 'Projektör';
  }

  let innerAuthorityTr = 'Ay Döngüsü (Bekle)';
  let authorityRuleTr = 'Önemli kararlarda acele etme; tam bir ay geçmesini bekle.';
  if (definedCenterSet.has('solar')) {
    innerAuthorityTr = 'Duygusal Otorite';
    authorityRuleTr = 'Anlık heyecanla veya öfkeyle asla karar verme; en az 24–72 saat uyuyup netleş.';
  } else if (definedCenterSet.has('sacral')) {
    innerAuthorityTr = 'Sakral Otorite';
    authorityRuleTr = 'Mantıkla açıklama; ilk saniyedeki içgüdüsel "evet" veya "hayır" tepkine güven.';
  } else if (definedCenterSet.has('spleen')) {
    innerAuthorityTr = 'Sezgisel (Dalak) Otorite';
    authorityRuleTr = 'İçindeki ilk sessiz uyarı sadece bir kere gelir; korkuyla değil o anlık hisle karar ver.';
  } else if (definedCenterSet.has('heart')) {
    innerAuthorityTr = 'Kalp / İrade Otoritesi';
    authorityRuleTr = 'Kendine şu soruyu sor: "Bunu gerçekten istiyor muyum?" İstemiyorsan söz verme.';
  } else if (definedCenterSet.has('g')) {
    innerAuthorityTr = 'Kendi Kimlik (Öz-Yansıtmalı) Otorite';
    authorityRuleTr = 'Seçeneklerini güvendiğin biriyle sesli konuş; kendi ağzından çıkan cevabı dinle.';
  } else if (definedCenters.length > 0) {
    innerAuthorityTr = 'Zihinsel / Çevresel Otorite';
    authorityRuleTr = 'Kararı kafanda değil doğru yerde ve seni anlayan insanlarla konuşarak netleştir.';
  }

  const pSun = personalityGates[0];
  const pEarth = personalityGates[1];
  const dSun = designGates[0];
  const dEarth = designGates[1];
  const profileKey = `${pSun.line}/${dSun.line}`;
  const profileMeta = PROFILE_MEANINGS_TR[profileKey] || PROFILE_MEANINGS_TR['1/3'];
  const typeMeta = HD_TYPE_META[energyType];

  const incarnationCrossTr = `Kapı ${pSun.gate}/${pEarth.gate} | ${dSun.gate}/${dEarth.gate}`;
  const activeChannels = activeChannelDefs.map((c) => ({ gates: c.gates, nameTr: c.nameTr }));

  const promptSummary = `HUMAN DESIGN (GERÇEK 88° TASARIM + KİŞİLİK HESABI):
- Enerji Tipi: ${energyType} | Profil: ${profileKey} (${profileMeta.title})
- Strateji: ${typeMeta.strategyTr}
- Karar Mekanizması (Otorite): ${innerAuthorityTr} -> ${authorityRuleTr}
- Yanlış Yola Girdiğin Alarm (Not-Self): ${typeMeta.notSelfTr} | Doğru Yoldaki His: ${typeMeta.signatureTr}
- Tanımlı Merkezler: ${definedCenters.map((c) => HD_CENTER_NAMES_TR[c]).join(', ') || 'Hiçbiri (Tam Reflektör)'}
- Aktif Kanallar: ${activeChannels.map((c) => `${c.gates[0]}-${c.gates[1]} ${c.nameTr}`).join(', ') || 'Yok'}
- Net Kural: ${typeMeta.bluntRule}
- Geçmiş Hata Kalıbı: ${typeMeta.pastPattern}
- Gelecek Tavsiyesi: ${typeMeta.futureAdvice}`;

  return {
    energyType,
    profile: profileKey,
    profileTitle: profileMeta.title,
    profileSummary: profileMeta.bluntSummary,
    strategyTr: typeMeta.strategyTr,
    innerAuthorityTr,
    authorityRuleTr,
    notSelfThemeTr: typeMeta.notSelfTr,
    signatureTr: typeMeta.signatureTr,
    incarnationCrossTr,
    definedCenters,
    undefinedCenters,
    activeChannels,
    personalityGates,
    designGates,
    designDateIso: jdToIsoDate(designJd),
    bluntRule: typeMeta.bluntRule,
    pastPattern: typeMeta.pastPattern,
    futureAdvice: typeMeta.futureAdvice,
    promptSummary,
  };
}
