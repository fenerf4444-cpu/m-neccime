import {
  BirthInput,
  SynastryResult,
  SynastryAspect,
  AshtakootaKoota,
  PlanetPosition,
} from '../types';
import { generateWesternChart, ZODIAC_SIGNS } from './astronomyEngine';

// Vedic classical Rasi & Nakshatra lookup tables for authentic Ashtakoota (36 Gunas)

const RASI_VARNA: Record<number, { label: string; rank: number }> = {
  // 0:Aries..11:Pisces — Brahmin (4): Cancer, Scorpio, Pisces; Kshatriya (3): Aries, Leo, Sag; Vaishya (2): Taurus, Virgo, Cap; Shudra (1): Gemini, Libra, Aqua
  0: { label: 'Kshatriya', rank: 3 },
  1: { label: 'Vaishya', rank: 2 },
  2: { label: 'Shudra', rank: 1 },
  3: { label: 'Brahmin', rank: 4 },
  4: { label: 'Kshatriya', rank: 3 },
  5: { label: 'Vaishya', rank: 2 },
  6: { label: 'Shudra', rank: 1 },
  7: { label: 'Brahmin', rank: 4 },
  8: { label: 'Kshatriya', rank: 3 },
  9: { label: 'Vaishya', rank: 2 },
  10: { label: 'Shudra', rank: 1 },
  11: { label: 'Brahmin', rank: 4 },
};

const RASI_VASHYA: string[] = [
  'Chatushpada', // 0 Aries
  'Chatushpada', // 1 Taurus
  'Dwipada',     // 2 Gemini
  'Jalachara',   // 3 Cancer
  'Vanachara',   // 4 Leo
  'Dwipada',     // 5 Virgo
  'Dwipada',     // 6 Libra
  'Keeta',       // 7 Scorpio
  'Chatushpada', // 8 Sagittarius (human/quadruped hybrid)
  'Jalachara',   // 9 Capricorn
  'Dwipada',     // 10 Aquarius
  'Jalachara',   // 11 Pisces
];

// 27 Nakshatras (1-indexed -> array 0..26): Yoni Animal, Gana, Nadi
const NAKSHATRA_YONI: string[] = [
  'At (Ashva)', 'Fil (Gaja)', 'Koç (Mesha)', 'Yılan (Sarpa)', 'Yılan (Sarpa)',
  'Köpek (Shwana)', 'Kedi (Marjara)', 'Koç (Mesha)', 'Kedi (Marjara)', 'Fare (Mushaka)',
  'Fare (Mushaka)', 'İnek (Gau)', 'Manda (Mahisha)', 'Kaplan (Vyaghra)', 'Manda (Mahisha)',
  'Kaplan (Vyaghra)', 'Geyik (Mriga)', 'Geyik (Mriga)', 'Köpek (Shwana)', 'Maymun (Vanara)',
  'Firavun Faresi (Nakula)', 'Maymun (Vanara)', 'Aslan (Simha)', 'At (Ashva)', 'Aslan (Simha)',
  'İnek (Gau)', 'Fil (Gaja)',
];

const NAKSHATRA_GANA: ('Deva' | 'Manushya' | 'Rakshasa')[] = [
  'Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva',
  'Manushya', 'Deva', 'Deva', 'Rakshasa', 'Rakshasa',
  'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Deva',
  'Rakshasa', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya',
  'Manushya', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya',
  'Manushya', 'Deva',
];

const NAKSHATRA_NADI: ('Adi (Vata)' | 'Madhya (Pitta)' | 'Antya (Kapha)')[] = [
  'Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)', 'Antya (Kapha)', 'Madhya (Pitta)',
  'Adi (Vata)', 'Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)', 'Antya (Kapha)',
  'Madhya (Pitta)', 'Adi (Vata)', 'Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)',
  'Antya (Kapha)', 'Madhya (Pitta)', 'Adi (Vata)', 'Adi (Vata)', 'Madhya (Pitta)',
  'Antya (Kapha)', 'Antya (Kapha)', 'Madhya (Pitta)', 'Adi (Vata)', 'Adi (Vata)',
  'Madhya (Pitta)', 'Antya (Kapha)',
];

const RASI_LORDS: string[] = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];

const PLANET_FRIENDS: Record<string, { friends: string[]; neutral: string[]; enemies: string[] }> = {
  Sun: { friends: ['Moon', 'Mars', 'Jupiter'], neutral: ['Mercury'], enemies: ['Venus', 'Saturn'] },
  Moon: { friends: ['Sun', 'Mercury'], neutral: ['Mars', 'Jupiter', 'Venus', 'Saturn'], enemies: [] },
  Mars: { friends: ['Sun', 'Moon', 'Jupiter'], neutral: ['Venus', 'Saturn'], enemies: ['Mercury'] },
  Mercury: { friends: ['Sun', 'Venus'], neutral: ['Mars', 'Jupiter', 'Saturn'], enemies: ['Moon'] },
  Jupiter: { friends: ['Sun', 'Moon', 'Mars'], neutral: ['Saturn'], enemies: ['Mercury', 'Venus'] },
  Venus: { friends: ['Mercury', 'Saturn'], neutral: ['Mars', 'Jupiter'], enemies: ['Sun', 'Moon'] },
  Saturn: { friends: ['Mercury', 'Venus'], neutral: ['Jupiter'], enemies: ['Sun', 'Moon', 'Mars'] },
};

const YONI_ENEMIES: Record<string, string> = {
  'At (Ashva)': 'Manda (Mahisha)',
  'Manda (Mahisha)': 'At (Ashva)',
  'Fil (Gaja)': 'Aslan (Simha)',
  'Aslan (Simha)': 'Fil (Gaja)',
  'Koç (Mesha)': 'Maymun (Vanara)',
  'Maymun (Vanara)': 'Koç (Mesha)',
  'Yılan (Sarpa)': 'Firavun Faresi (Nakula)',
  'Firavun Faresi (Nakula)': 'Yılan (Sarpa)',
  'Köpek (Shwana)': 'Geyik (Mriga)',
  'Geyik (Mriga)': 'Köpek (Shwana)',
  'Kedi (Marjara)': 'Fare (Mushaka)',
  'Fare (Mushaka)': 'Kedi (Marjara)',
  'İnek (Gau)': 'Kaplan (Vyaghra)',
  'Kaplan (Vyaghra)': 'İnek (Gau)',
};

function computeAshtakoota(moonA: PlanetPosition, moonB: PlanetPosition): SynastryResult['ashtakoota'] {
  const rasiA = moonA.siderealSign.index;
  const rasiB = moonB.siderealSign.index;
  const nakA = moonA.nakshatraIndex - 1; // 0..26
  const nakB = moonB.nakshatraIndex - 1;

  // 1. VARNA (1 pt)
  const varnaA = RASI_VARNA[rasiA];
  const varnaB = RASI_VARNA[rasiB];
  const varnaPts = varnaA.rank >= varnaB.rank ? 1 : 0;

  // 2. VASHYA (2 pts)
  const vashyaA = RASI_VASHYA[rasiA];
  const vashyaB = RASI_VASHYA[rasiB];
  let vashyaPts = 1;
  if (vashyaA === vashyaB) vashyaPts = 2;
  else if (
    (vashyaA === 'Dwipada' && vashyaB === 'Chatushpada') ||
    (vashyaB === 'Dwipada' && vashyaA === 'Chatushpada') ||
    (vashyaA === 'Keeta' && vashyaB === 'Vanachara')
  ) {
    vashyaPts = 0.5;
  } else if (vashyaA === 'Jalachara' && vashyaB === 'Vanachara') {
    vashyaPts = 0;
  }

  // 3. TARA (3 pts)
  const countAB = ((nakB - nakA + 27) % 27) % 9;
  const countBA = ((nakA - nakB + 27) % 27) % 9;
  const inauspiciousTara = [2, 4, 6]; // 0-indexed for 3rd Vipat, 5th Pratyak, 7th Naidhana
  const goodAB = !inauspiciousTara.includes(countAB);
  const goodBA = !inauspiciousTara.includes(countBA);
  const taraPts = goodAB && goodBA ? 3 : goodAB || goodBA ? 1.5 : 0;

  // 4. YONI (4 pts)
  const yoniA = NAKSHATRA_YONI[nakA];
  const yoniB = NAKSHATRA_YONI[nakB];
  let yoniPts = 2;
  if (yoniA === yoniB) yoniPts = 4;
  else if (YONI_ENEMIES[yoniA] === yoniB) yoniPts = 0;

  // 5. GRAHA MAITRI (5 pts)
  const lordA = RASI_LORDS[rasiA];
  const lordB = RASI_LORDS[rasiB];
  let maitriPts = 0;
  if (lordA === lordB) {
    maitriPts = 5;
  } else {
    const relA = PLANET_FRIENDS[lordA].friends.includes(lordB)
      ? 1
      : PLANET_FRIENDS[lordA].neutral.includes(lordB)
      ? 0
      : -1;
    const relB = PLANET_FRIENDS[lordB].friends.includes(lordA)
      ? 1
      : PLANET_FRIENDS[lordB].neutral.includes(lordA)
      ? 0
      : -1;
    const sum = relA + relB;
    if (sum === 2) maitriPts = 5;
    else if (sum === 1) maitriPts = 4;
    else if (sum === 0) maitriPts = relA === 0 && relB === 0 ? 3 : 1;
    else if (sum === -1) maitriPts = 0.5;
    else maitriPts = 0;
  }

  // 6. GANA (6 pts)
  const ganaA = NAKSHATRA_GANA[nakA];
  const ganaB = NAKSHATRA_GANA[nakB];
  let ganaPts = 0;
  if (ganaA === ganaB) ganaPts = 6;
  else if (
    (ganaA === 'Deva' && ganaB === 'Manushya') ||
    (ganaA === 'Manushya' && ganaB === 'Deva')
  ) {
    ganaPts = 5;
  } else if (
    (ganaA === 'Manushya' && ganaB === 'Rakshasa') ||
    (ganaA === 'Rakshasa' && ganaB === 'Manushya')
  ) {
    ganaPts = 1;
  } else {
    ganaPts = 0;
  }

  // 7. BHAKOOT (7 pts)
  const rasiDist = ((rasiB - rasiA + 12) % 12) + 1;
  const bhakootDosha = [2, 12, 5, 9, 6, 8].includes(rasiDist);
  // Cancellation if same Rasi lord or friends
  const bhakootCancelled = bhakootDosha && (lordA === lordB || maitriPts >= 4);
  const bhakootPts = !bhakootDosha || bhakootCancelled ? 7 : 0;

  // 8. NADI (8 pts)
  const nadiA = NAKSHATRA_NADI[nakA];
  const nadiB = NAKSHATRA_NADI[nakB];
  const nadiDosha = nadiA === nadiB;
  const nadiPts = nadiDosha ? 0 : 8;

  const kootas: AshtakootaKoota[] = [
    {
      id: 'varna',
      name: 'Varna',
      subtitle: 'Ruhsal Uyum & Ego',
      maxPoints: 1,
      points: varnaPts,
      personAValue: varnaA.label,
      personBValue: varnaB.label,
      description: 'Temel mizaç ve manevi yaklaşım uyumu.',
    },
    {
      id: 'vashya',
      name: 'Vashya',
      subtitle: 'Karşılıklı Çekim',
      maxPoints: 2,
      points: vashyaPts,
      personAValue: vashyaA,
      personBValue: vashyaB,
      description: 'İlişkideki doğal çekim ve etki dengesi.',
    },
    {
      id: 'tara',
      name: 'Tara (Dina)',
      subtitle: 'Kader & Sağlık Akışı',
      maxPoints: 3,
      points: taraPts,
      personAValue: moonA.nakshatraName,
      personBValue: moonB.nakshatraName,
      description: 'Doğum yıldızlarının (Nakshatra) birbirine göre bereket döngüsü.',
    },
    {
      id: 'yoni',
      name: 'Yoni',
      subtitle: 'Fiziksel & İçgüdüsel Uyum',
      maxPoints: 4,
      points: yoniPts,
      personAValue: yoniA,
      personBValue: yoniB,
      description: 'Yakınlık, tutku ve bedensel ritim uyumu.',
    },
    {
      id: 'maitri',
      name: 'Graha Maitri',
      subtitle: 'Zihinsel & Dostluk Bağı',
      maxPoints: 5,
      points: maitriPts,
      personAValue: `${moonA.siderealSign.nameTr} (${lordA})`,
      personBValue: `${moonB.siderealSign.nameTr} (${lordB})`,
      description: 'Ay burcu yöneticileri arasındaki psikolojik anlayış.',
    },
    {
      id: 'gana',
      name: 'Gana',
      subtitle: 'Mizaç & Karakter',
      maxPoints: 6,
      points: ganaPts,
      personAValue: ganaA,
      personBValue: ganaB,
      description: 'Günlük yaşam alışkanlıkları ve tepki hızı.',
    },
    {
      id: 'bhakoot',
      name: 'Bhakoot',
      subtitle: 'Duygusal & Finansal Refah',
      maxPoints: 7,
      points: bhakootPts,
      personAValue: moonA.siderealSign.nameTr,
      personBValue: moonB.siderealSign.nameTr,
      description: `Ay burçları arası ${rasiDist}/${14 - rasiDist} aksı${bhakootCancelled ? ' (Yönetici dostluğuyla iptal)' : ''}.`,
    },
    {
      id: 'nadi',
      name: 'Nadi',
      subtitle: 'Yaşam Enerjisi & Soy',
      maxPoints: 8,
      points: nadiPts,
      personAValue: nadiA,
      personBValue: nadiB,
      description: 'Prana (yaşam gücü) ve genetik/enerjik tamamlayıcılık.',
    },
  ];

  const totalPoints = kootas.reduce((acc, k) => acc + k.points, 0);
  let verdict = 'Orta Seviye Uyum · Bilinçli Çaba Gerektirir';
  if (totalPoints >= 28) verdict = 'Olağanüstü Harmoni (Uttama)';
  else if (totalPoints >= 22) verdict = 'Çok Güçlü ve Destekleyici Bağ';
  else if (totalPoints >= 18) verdict = 'Dengeli ve Uyumlu (Madhyama)';

  return {
    kootas,
    totalPoints,
    maxPoints: 36,
    verdict,
    nadiDoshaPresent: nadiDosha,
    bhakootDoshaPresent: bhakootDosha && !bhakootCancelled,
  };
}

const HOUSE_SHORT_DOMAIN: Record<number, string> = {
  1: 'Kimlik ve Dış Duruş Alanı',
  2: 'Para, Güvenlik ve Özdeğer Alanı',
  3: 'İletişim ve Yakın Çevre Alanı',
  4: 'Yuva, Kökler ve Aile Alanı',
  5: 'Aşk, Tutku ve Flört Alanı',
  6: 'Günlük Sorumluluk ve İş Alanı',
  7: 'Evlilik ve Birebir Ortaklık Alanı',
  8: 'Kriz, Tutku, Paylaşım ve Sırlar Alanı',
  9: 'Uzaklar, İnanç ve Ufuk Alanı',
  10: 'Kariyer, Statü ve Toplum Alanı',
  11: 'Dostluk ve Gelecek Hedefleri Alanı',
  12: 'Bilinçaltı, Karma ve Gizli Yükler Alanı',
};

function getHouseLongitudeIndex(deg: number, cusps: { tropicalLongitude: number }[]): number {
  for (let i = 0; i < 12; i++) {
    const cur = cusps[i].tropicalLongitude;
    const next = cusps[(i + 1) % 12].tropicalLongitude;
    if (next > cur) {
      if (deg >= cur && deg < next) return i + 1;
    } else {
      if (deg >= cur || deg < next) return i + 1;
    }
  }
  return 1;
}

function buildDetailedSynastryAspectText(
  nameA: string,
  pA: PlanetPosition,
  nameB: string,
  pB: PlanetPosition,
  aspectType: string,
  nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr'
): { interpretation: string; isKarmic: boolean } {
  const pairIds = [pA.id, pB.id];
  const touchesKetu = pairIds.includes('ketu');
  const touchesRahu = pairIds.includes('rahu');
  const touchesSaturn = pairIds.includes('saturn');
  const touchesPluto = pairIds.includes('pluto');
  const touchesMars = pairIds.includes('mars');
  const touchesVenus = pairIds.includes('venus');
  const touchesMoon = pairIds.includes('moon');

  if (touchesKetu) {
    const other = pA.id === 'ketu' ? pB : pA;
    if (nature === 'Zorlayıcı') {
      return {
        isKarmic: true,
        interpretation: `AĞIR KARMİK BORÇ (${pA.nameTr} – ${pB.nameTr}): Birbirinizi eski bir alışkanlıkla mıknatıs gibi çekseniz de ${other.nameTr} tarafı zamanla tükenme, boğulma ve geçmişten taşınan kapanmamış hesapları tekrar yaşama riski taşır.`,
      };
    }
    return {
      isKarmic: true,
      interpretation: `GEÇMİŞ YAŞAM AŞİNALIĞI (${pA.nameTr} – ${pB.nameTr}): Sanki yıllardır tanışıyormuş hissi verir; fakat dikkat edilmezse eski konfor alanına yapışıp birbirinizi büyütmek yerine yerinizde sayabilirsiniz.`,
    };
  }

  if (touchesRahu) {
    return {
      isKarmic: true,
      interpretation:
        nature === 'Zorlayıcı'
          ? `KADERSEL ÇEKİM VE SARSINTI (${pA.nameTr} – ${pB.nameTr}): Baş döndürücü bir merak ve kopamama hali yaratır ama alıştığınız düzeni zorlayıp belirsizlik ve kıskançlık krizleri doğurabilir.`
          : `GELİŞTİRİCİ KADER BAĞI (${pA.nameTr} – ${pB.nameTr}): Birbirinizin geleceğe açılan kapısını tetikleyen nadir bir kader buluşması.`,
    };
  }

  if (touchesSaturn) {
    if (nature === 'Zorlayıcı') {
      return {
        isKarmic: true,
        interpretation: `KARMİK SATÜRN SINAVI (${pA.nameTr} – ${pB.nameTr}): İlişkiye ciddiyet verse de sert duvarlar, eleştiri, duygusal soğuma, gecikme veya bir tarafın diğerine ağır yük/otorite baskısı kurması tehlikesi vardır.`,
      };
    }
    if (aspectType === 'Kavuşum') {
      return {
        isKarmic: true,
        interpretation: `MÜHÜRLÜ KARMİK SORUMLULUK (${pA.nameTr} – ${pB.nameTr}): Kolay kopmayan, birbirine görev ve ödev duygusu yükleyen ciddi bir bağ; sevgi azalsa bile sorumluluk duygusu iki kişiyi masada tutar.`,
      };
    }
    return {
      isKarmic: true,
      interpretation: `KALICI SADAKAT DİREĞİ (${pA.nameTr} – ${pB.nameTr}): Fırtınalarda ilişkiyi ayakta tutan olgunluk, sabır ve uzun ömürlü güven verir.`,
    };
  }

  if (touchesPluto && nature === 'Zorlayıcı') {
    return {
      isKarmic: false,
      interpretation: `GÜÇ SAVAŞI VE TAKINTI (${pA.nameTr} – ${pB.nameTr}): Yoğun tutku ve kontrol mücadelesi üretir; şeffaf olunmazsa manipülasyon, kıskançlık veya yakıcı kopuşlar tetiklenebilir.`,
    };
  }

  if (touchesMars && (touchesVenus || touchesMoon) && nature === 'Zorlayıcı') {
    return {
      isKarmic: false,
      interpretation: `SERT KIVILCIM VE TARTIŞMA (${pA.nameTr} – ${pB.nameTr}): İlk anda yüksek fiziksel çekim verir ama gündelik hayatta sabırsızlık, kırıcı sözler ve gurur çatışmalarına çok açıktır.`,
    };
  }

  if (nature === 'Uyumlu') {
    return {
      isKarmic: false,
      interpretation: `${nameA} tarafındaki ${pA.nameTr} ile ${nameB} tarafındaki ${pB.nameTr} birbirini zorlamadan anlar; duygusal akış, anlayış ve doğal destek üretir.`,
    };
  }
  if (nature === 'Zorlayıcı') {
    return {
      isKarmic: false,
      interpretation: `${pA.nameTr} ile ${pB.nameTr} birbirinin kör noktasına basıyor; uzlaşma sağlanmazsa aynı konuda sürekli sürtüşme çıkar.`,
    };
  }
  return {
    isKarmic: false,
    interpretation: `${pA.nameTr} ve ${pB.nameTr} tek noktada birleşerek yoğun bir ayna etkisi oluşturur; olumlu yönü kadar gölgesini de büyütür.`,
  };
}

export function computeSynastryResult(personA: BirthInput, personB: BirthInput): SynastryResult {
  const chartA = generateWesternChart(personA);
  const chartB = generateWesternChart(personB);

  const aspectDefs: {
    angle: number;
    orb: number;
    nameTr: string;
    symbol: string;
    nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
    color: string;
  }[] = [
    { angle: 0, orb: 5.5, nameTr: 'Kavuşum', symbol: '☌', nature: 'Nötr', color: '#D4A359' },
    { angle: 60, orb: 4.0, nameTr: 'Sekstil', symbol: '⚹', nature: 'Uyumlu', color: '#34D399' },
    { angle: 90, orb: 5.0, nameTr: 'Kare', symbol: '□', nature: 'Zorlayıcı', color: '#F87171' },
    { angle: 120, orb: 5.5, nameTr: 'Üçgen', symbol: '△', nature: 'Uyumlu', color: '#38BDF8' },
    { angle: 180, orb: 5.5, nameTr: 'Karşıt', symbol: '☍', nature: 'Zorlayıcı', color: '#FB923C' },
  ];

  const coreIds = [
    'sun',
    'moon',
    'mercury',
    'venus',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
    'pluto',
    'rahu',
    'ketu',
  ];
  const planetsA = chartA.planets.filter((p) => coreIds.includes(p.id));
  const planetsB = chartB.planets.filter((p) => coreIds.includes(p.id));

  const crossAspects: SynastryAspect[] = [];

  for (const pA of planetsA) {
    for (const pB of planetsB) {
      let diff = Math.abs(pA.tropicalLongitude - pB.tropicalLongitude);
      if (diff > 180) diff = 360 - diff;

      for (const def of aspectDefs) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb) {
          const detail = buildDetailedSynastryAspectText(
            personA.name,
            pA,
            personB.name,
            pB,
            def.nameTr,
            def.nature
          );

          crossAspects.push({
            personAPlanet: pA,
            personBPlanet: pB,
            aspectNameTr: def.nameTr,
            aspectSymbol: def.symbol,
            angle: def.angle,
            orb,
            nature: def.nature,
            color: def.color,
            interpretation: detail.interpretation,
            isKarmic: detail.isKarmic,
          });
          break;
        }
      }
    }
  }

  crossAspects.sort((a, b) => {
    if ((b.isKarmic ? 1 : 0) !== (a.isKarmic ? 1 : 0)) {
      return (b.isKarmic ? 1 : 0) - (a.isKarmic ? 1 : 0);
    }
    return a.orb - b.orb;
  });

  // Real Cross-House Overlays (Key planets in each other's houses)
  const overlayIds = ['sun', 'moon', 'venus', 'mars', 'saturn', 'ketu', 'rahu'];
  const crossOverlays: SynastryResult['crossOverlays'] = [];

  planetsB
    .filter((p) => overlayIds.includes(p.id))
    .forEach((pB) => {
      const targetHouse = getHouseLongitudeIndex(pB.tropicalLongitude, chartA.houses);
      if ([1, 4, 5, 7, 8, 12].includes(targetHouse)) {
        const dom = HOUSE_SHORT_DOMAIN[targetHouse];
        let meaning = `${personB.name} haritasındaki ${pB.nameTr}, ${personA.name} için ${dom} içine düşüyor.`;
        if (targetHouse === 7 || targetHouse === 5) {
          meaning = `${personB.name} kişisinin ${pB.nameTr} enerjisi, doğrudan ${personA.name} kişisinin kalp/evlilik eksenini (${dom}) uyandırıyor.`;
        } else if (targetHouse === 8 || targetHouse === 12) {
          meaning = `${personB.name} kişisinin ${pB.nameTr} noktası, ${personA.name} için ${dom} alanına dokunuyor: derin çekim kadar gizli korku, kıskançlık veya fedakarlık yükü getirebilir.`;
        }
        crossOverlays.push({
          owner: 'B_in_A',
          planet: pB,
          targetHouse,
          domainTitle: dom,
          meaning,
        });
      }
    });

  planetsA
    .filter((p) => overlayIds.includes(p.id))
    .forEach((pA) => {
      const targetHouse = getHouseLongitudeIndex(pA.tropicalLongitude, chartB.houses);
      if ([1, 5, 7, 8, 12].includes(targetHouse)) {
        const dom = HOUSE_SHORT_DOMAIN[targetHouse];
        crossOverlays.push({
          owner: 'A_in_B',
          planet: pA,
          targetHouse,
          domainTitle: dom,
          meaning: `${personA.name} haritasındaki ${pA.nameTr}, ${personB.name} haritasının ${dom} bölgesini tetikliyor.`,
        });
      }
    });

  const karmicBonds = crossAspects
    .filter((a) => a.isKarmic)
    .slice(0, 5)
    .map((a) => a.interpretation);

  const challengingPatterns = crossAspects
    .filter((a) => a.nature === 'Zorlayıcı')
    .slice(0, 5)
    .map((a) => a.interpretation);

  const supportivePatterns = crossAspects
    .filter((a) => a.nature === 'Uyumlu')
    .slice(0, 5)
    .map((a) => a.interpretation);

  const moonA = chartA.planets.find((p) => p.id === 'moon')!;
  const moonB = chartB.planets.find((p) => p.id === 'moon')!;
  const ashtakoota = computeAshtakoota(moonA, moonB);

  return {
    personAName: personA.name,
    personBName: personB.name,
    personAChart: chartA,
    personBChart: chartB,
    crossAspects,
    crossOverlays: crossOverlays.slice(0, 8),
    karmicBonds,
    challengingPatterns,
    supportivePatterns,
    ashtakoota,
  };
}
