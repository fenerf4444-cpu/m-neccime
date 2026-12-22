import { FortuneDossier, OracleTimeHorizon } from '../types';
import type { ArchiveRecord } from './archiveMemoryService';

export type QuestionCategoryId =
  | 'chart_hooks'
  | 'systems'
  | 'numerology'
  | 'shadow'
  | 'timing'
  | 'love_karma'
  | 'wealth';

export interface CuratedQuestionItem {
  id: string;
  category: QuestionCategoryId;
  label: string;
  prompt: string;
  horizon: OracleTimeHorizon;
  isPersonalized?: boolean;
}

export interface QuestionCategoryMeta {
  id: QuestionCategoryId;
  title: string;
}

export const QUESTION_CATEGORIES: QuestionCategoryMeta[] = [
  { id: 'chart_hooks', title: 'Sana Özel' },
  { id: 'systems', title: 'HD · Mizaç · Ebced' },
  { id: 'numerology', title: 'İsim & Sayı' },
  { id: 'shadow', title: 'Geçmiş' },
  { id: 'timing', title: 'Gelecek' },
  { id: 'love_karma', title: 'Aşk' },
  { id: 'wealth', title: 'Para & İş' },
];

function normalizeText(str: string): string {
  return str
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isAlreadyAsked(item: CuratedQuestionItem, archivedNormalized: string[]): boolean {
  if (archivedNormalized.length === 0) return false;
  const normPrompt = normalizeText(item.prompt);
  const normLabel = normalizeText(item.label);
  return archivedNormalized.some(
    (q) =>
      q === normPrompt ||
      q === normLabel ||
      (normPrompt.length > 20 && q.includes(normPrompt.slice(0, 32))) ||
      (normLabel.length > 14 && q.includes(normLabel))
  );
}

/**
 * Generates real, zero-jargon magnetic questions backed by Western, Stellium & Full Numerology,
 * automatically filtering out questions already answered in the persistent archive.
 */
export function buildPersonalizedQuestionDeck(
  dossier: FortuneDossier,
  archiveRecords: ArchiveRecord[] = []
): CuratedQuestionItem[] {
  const dynamicHooks: CuratedQuestionItem[] = [];
  const { hellenisticProfile, stellium, westernChart, karmicProfile, houseStrengths, numerology } = dossier;

  // 1. Top Pattern
  // Houses, stars on angles, midpoints and the progressed Moon all need a birth time.
  const timeKnown = !dossier.isTimeApproximate;
  const topPattern = timeKnown ? hellenisticProfile.patterns[0] : undefined;
  if (topPattern) {
    dynamicHooks.push({
      id: `pat_${topPattern.type}`,
      category: 'chart_hooks',
      label: 'Hayatımda tekrar eden düğüm ne?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Haritamdaki "${topPattern.label}" (${topPattern.planetsTr.join(', ')}) kalıbı geçmişimden bugüne hangi olayı sürekli tekrarlatıyor? Astroloji terimi kullanmadan, sadece gerçek hayatımdan örnek vererek açıkla.`,
    });
  }

  // 2. Fixed Star Contact
  const topStar = timeKnown && hellenisticProfile.fixedStarContacts[0];
  if (topStar) {
    dynamicHooks.push({
      id: `star_${topStar.starName}`,
      category: 'chart_hooks',
      label: 'Büyük şansım ve büyük riskim ne?',
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Haritamda ${topStar.planetTr} ile kavuşan ${topStar.starName} (${topStar.nature}) etkisinin gerçek hayatımda beni nasıl yükselteceğini ve nerede yakacağını günlük dille anlat.`,
    });
  }

  // 3. Midpoint Collision
  const topMidpoint = timeKnown && stellium.midpointHits[0];
  if (topMidpoint) {
    dynamicHooks.push({
      id: `mid_${topMidpoint.midpointPairKey}`,
      category: 'chart_hooks',
      label: 'İnsanlardan sakladığım kırılmam?',
      horizon: topMidpoint.midpointPairKey.includes('venus') || topMidpoint.midpointPairKey.includes('sun_moon') ? 'love' : 'overview',
      isPersonalized: true,
      prompt: `Haritamda ${topMidpoint.midpointPairTr} noktamı ${topMidpoint.hitAspectTr} ile tetikleyen ${topMidpoint.hitPlanetTr} hayatımda ve geçmişimde hangi gizli kırılmayı yaşatmış olabilir? Hiç astroloji terimi saymadan direkt söyle.`,
    });
  }

  // 4. Secondary Progression Moon Phase
  if (timeKnown) {
    dynamicHooks.push({
      id: 'prog_moon_hook',
      category: 'chart_hooks',
      label: 'Bu ara içimde değişen şey ne?',
      horizon: 'future',
      isPersonalized: true,
      prompt: `İkincil progresyon saatim "${stellium.progressions.progressedMoonPhase}" evresinde ve Progresif Ay ${stellium.progressions.progressedMoonSignTr} burcunda ilerliyor. Şu an hayatımda hangi sayfa kapanıyor ve önümüzdeki haftalarda ne değişecek? Sade günlük Türkçe ile söyle.`,
    });
  }

  // 5. Weak / Retrograde Planet Hook
  const weakOrRetro =
    westernChart.planets.find(
      (p) =>
        !['rahu', 'ketu', 'chiron'].includes(p.id) &&
        (p.dignity === 'Düşüş' || p.dignity === 'Zararlı')
    ) ||
    westernChart.planets.find(
      (p) => !['rahu', 'ketu', 'chiron', 'uranus', 'neptune', 'pluto'].includes(p.id) && p.isRetrograde
    );

  if (weakOrRetro) {
    dynamicHooks.push({
      id: `weak_${weakOrRetro.id}`,
      category: 'chart_hooks',
      label: 'Karar alırken nerede yanılıyorum?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Doğum haritamdaki ${weakOrRetro.tropicalSign.nameTr} ${weakOrRetro.nameTr} (${weakOrRetro.isRetrograde ? 'geri harekette' : weakOrRetro.dignity}) yerleşimi beni gerçek hayatta hangi kararda körleştirip pişman ediyor?`,
    });
  }

  // 6. Fragile House Hook
  const fragile = timeKnown && houseStrengths.find((h) => h.band === 'Kırılgan');
  if (fragile) {
    dynamicHooks.push({
      id: `fragile_h_${fragile.house}`,
      category: 'chart_hooks',
      label: `${fragile.domainTitle.replace(' Alanı', '')} neden zor akıyor?`,
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Haritamda en kırılgan çıkan "${fragile.domainTitle}" alanında neden çok emek verip karşılığını geç alıyorum? Geçmişte bunun yüzünden ne yaşadım ve bundan sonra nasıl düzelir?`,
    });
  }

  // 7. Past Year Proof
  dynamicHooks.push({
    id: 'past_proof_hook',
    category: 'chart_hooks',
    label: 'Geçmişimden ne biliyorsun?',
    horizon: 'past',
    isPersonalized: true,
    prompt: `Doğum haritama, son 12 aydaki transit tarihlerine${
      timeKnown
        ? ` ve ${karmicProfile.southNodeHouseTitle} / ${karmicProfile.saturnHouseTitle} sınavlarıma`
        : ''
    } bakarak geçmişte öne çıkan 2 dönemi tarihiyle söyle. Sonra da yakın gelecekten net tarihli tahmin ver.`,
  });

  // 6 SYSTEMS: HUMAN DESIGN, ENNEAGRAM & EBCED
  const systemQuestions: CuratedQuestionItem[] = [
    {
      id: 'hd_decision_rule',
      category: 'systems',
      label: 'Nasıl karar alırsam yanılmam?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Human Design (${dossier.humanDesign.energyType} ${dossier.humanDesign.profile}, Otorite: ${dossier.humanDesign.innerAuthorityTr}) ve doğum haritama göre bugüne kadar kararlarımda nerede hata yaptım? Kısa, net kurallarla söyle.`,
    },
    {
      id: 'ennea_core_fear',
      category: 'systems',
      label: 'Beni gizlice yöneten korkum ne?',
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Enneagram mizaç yapım (Tip ${dossier.enneagram.type}w${dossier.enneagram.wing}) ve haritamın sert açılarıyla birleştir: temel korkum yüzünden geçmişte neyi kaybettim, bugün neyi bozuyorum? Felsefe yapmadan kısa söyle.`,
    },
    {
      id: 'ebced_name_truth',
      category: 'systems',
      label: 'İsmimin Ebced enerjisi ne diyor?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Adımın Ebced hesabı (${dossier.ebced.kebirTotal}, baskın unsur ${dossier.ebced.dominantElement}, burç ${dossier.ebced.signTr}) ile doğum haritam çakışıyor mu yoksa beni ikiye mi bölüyor? Kısa ve net söyle.`,
    },
    {
      id: 'systems_cross_check',
      category: 'systems',
      label: '6 sistemin ortak uyarısı ne?',
      horizon: 'future',
      isPersonalized: true,
      prompt: 'Batı Astrolojisi, Numeroloji, Human Design, Enneagram ve Ebced verilerimin HEPSİNİN aynı anda işaret ettiği tek büyük risk ve tek büyük fırsatı 3 kısa cümlede söyle.',
    },
  ];

  // DEEP NUMEROLOGY CATEGORY
  const numerologyQuestions: CuratedQuestionItem[] = [
    {
      id: 'num_name_blindspot',
      category: 'numerology',
      label: 'İsmimdeki eksik harf şifrem ne?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Tam adımı Pisagor numerolojisiyle analiz et: ${
        numerology.missingTraits[0]
          ? `ismimdeki eksik titreşim (${numerology.missingTraits[0]})`
          : 'ismimdeki harf dengesi'
      } benim aşkta ve parada hangi kör noktamı yaratıyor?`,
    },
    {
      id: 'num_pinnacle_exam',
      category: 'numerology',
      label: 'Şu anki hayat evrem ne istiyor?',
      horizon: 'future',
      isPersonalized: true,
      prompt: `Numeroloji zirve ve sınav dönemlerime bak (${numerology.activePinnacleStory} | ${numerology.activeChallengeStory}): bu yaş evremde neyi yanlış yaparsam bedel öderim, neyi yaparsam zirveye çıkarım?`,
    },
    {
      id: 'num_outer_vs_inner',
      category: 'numerology',
      label: 'Dışarıya nasıl görünüyorum, içim ne istiyor?',
      horizon: 'overview',
      prompt: 'İsmimdeki sesli ve sessiz harflere göre insanların beni dışarıdan nasıl gördüğüyle kalbimin aslında ne arzuladığı arasındaki çelişkiyi yüzüme söyle.',
    },
    {
      id: 'num_karmic_debt',
      category: 'numerology',
      label: numerology.karmicDebts.length > 0 ? 'İsmim & tarihimdeki karmik borç ne?' : 'Olgunluk çağım beni nereye taşır?',
      horizon: 'karma',
      isPersonalized: true,
      prompt:
        numerology.karmicDebts.length > 0
          ? `Numerolojimde çıkan karmik borç (${numerology.karmicDebts[0]}) hayatımda beni nereden sınıyor ve bu kilidi nasıl kırarım?`
          : `Doğum günüm ve olgunluk çizgime (${numerology.maturityStory}) göre ilerleyen yıllarda hayatım hangi yöne evrilecek?`,
    },
    {
      id: 'num_today_month',
      category: 'numerology',
      label: 'Bugünkü & bu ayki sayı enerjim ne?',
      horizon: 'today',
      prompt: `Bugünkü kişisel numeroloji günüm (${numerology.personalDayTag}) ve bu ayki temam (${numerology.personalMonthTag}) bana bugün neye dikkat etmemi ve neyi yapmamamı söylüyor?`,
    },
  ];

  // CURATED DEEP QUESTIONS
  const staticQuestions: CuratedQuestionItem[] = [
    // SHADOW & PAST
    {
      id: 'sh_self_lie',
      category: 'shadow',
      label: 'Kendimi hangi konuda kandırıyorum?',
      horizon: 'overview',
      prompt: 'Haritamdaki zor açılara ve isim analizime bak: kendime söylediğim en büyük yalan ve göz göre göre yaptığım hata ne? Sade günlük dille yüzüme söyle.',
    },
    {
      id: 'sh_dark_side',
      category: 'shadow',
      label: 'İnsanlar benden neden çekiniyor?',
      horizon: 'overview',
      prompt: 'İnsanların arkamdan benim için söylediği gerçek şey ne? Bende onları uzaklaştıran veya ürküten yan hangisi?',
    },
    {
      id: 'sh_sabotage',
      category: 'shadow',
      label: 'Tam olacakken neden bozuluyor?',
      horizon: 'overview',
      prompt: 'Tam yükselme veya mutlu olma eşiğindeyken kendi ayağıma nasıl çelme takıyorum? Bu alışkanlık geçmişte neyi kaybettirdi?',
    },
    {
      id: 'sh_enemies',
      category: 'shadow',
      label: 'Çevremde ikiyüzlü biri var mı?',
      horizon: 'today',
      prompt: 'Şu ara yüzüme gülüp arkamdan konuşan ya da ayağımı kaydırmak isteyen biri görünüyor mu? Hangi çevreden dikkat etmeliyim?',
    },
    {
      id: 'sh_childhood_scar',
      category: 'shadow',
      label: 'Çocukluktan kalan hangi korku yönetiyor?',
      horizon: 'past',
      prompt: 'Aile evim ve geçmiş izlerime bakarak bugün yetişkin halimde verdiğim kararları hala gizlice yöneten eski korkumu söyle.',
    },

    // TIMING
    {
      id: 'tm_this_week',
      category: 'timing',
      label: 'Bu hafta başıma ne gelecek?',
      horizon: 'today',
      prompt: `Bugün ve önümüzdeki 7 gün içinde ${
        timeKnown ? `(${hellenisticProfile.profection.profectedHouseTitle} döngümle birlikte) ` : ''
      }aşk, para veya iş tarafında beni bekleyen en somut gelişme ve tehlike ne?`,
    },
    {
      id: 'tm_this_month',
      category: 'timing',
      label: 'Bu ay bitmeden ne değişir?',
      horizon: 'future',
      prompt: 'Bu ay bitmeden önümüzdeki 30 gün içinde netleşecek olan konu ne? İyi veya kötü tarih aralığı vererek söyle.',
    },
    {
      id: 'tm_this_year',
      category: 'timing',
      label: 'Bu yılın büyük olayı ne?',
      horizon: 'future',
      prompt: 'Önümüzdeki 1 yıl boyunca hayatımda en büyük kırılma ve en büyük şans kapısı hangi alanda açılacak? Hiç süslemeden söyle.',
    },
    {
      id: 'tm_past_root',
      category: 'timing',
      label: 'Geçen yıl beni ne o kadar yordu?',
      horizon: 'past',
      prompt: 'Geçen yıl yaşadığım sarsıntının veya yorgunluğun asıl sebebi neydi? O dönemden kalan etki tamamen bitti mi yoksa hala sürüyor mu?',
    },
    {
      id: 'tm_compare_archive',
      category: 'timing',
      label: 'Önceki konuşmamızdan beri ne değişti?',
      horizon: 'today',
      prompt: 'Önceki okumalarımızdaki tespitlerle bugünkü güncel gökyüzü ve numeroloji günümü karşılaştır: değişen ne, yaklaşan ne?',
    },

    // LOVE & KARMA
    {
      id: 'lk_repeat_mistake',
      category: 'love_karma',
      label: 'Neden hep yanlış kişiye çekiliyorum?',
      horizon: 'love',
      prompt: 'Aşk hayatımda neden hep benzer hatalı tiplere çekiliyorum? Geçmiş ilişkilerimde aynı duvara çarpma sebebim ne?',
    },
    {
      id: 'lk_marriage_truth',
      category: 'love_karma',
      label: 'İlişkimde sonumuz hayır mı ayrılık mı?',
      horizon: 'love',
      prompt: 'Uzun vadeli ilişki ve evlilik şansıma dürüstçe bak: kalıcı huzur mu görünüyor yoksa güvensizlik ve kopuş riski mi ağır basıyor?',
    },
    {
      id: 'lk_ex_or_new',
      category: 'love_karma',
      label: 'Eskiden biri döner mi, yeni biri mi?',
      horizon: 'love',
      prompt: 'Kalbimde yer etmiş eski bir bağ tamamen kapandı mı yoksa kapıyı çalma ihtimali var mı? Yeni bir aşk ne zaman görünüyor?',
    },
    {
      id: 'lk_life_exam',
      category: 'love_karma',
      label: 'Hayatta en ağır sınavım ne zaman biter?',
      horizon: 'karma',
      prompt: `Hayatımda (${timeKnown ? karmicProfile.saturnHouseTitle : `${karmicProfile.saturnSignTr} Satürn’üm`} ve geçmişten getirdiğim alışkanlıklar yüzünden) beni sürekli aynı yerden sınayan ağır yük ne zaman hafifleyecek?`,
    },
    {
      id: 'lk_jealousy_control',
      category: 'love_karma',
      label: 'Sevdiğim insanı ne yaparak boğuyorum?',
      horizon: 'love',
      prompt: 'İlişkide iyi niyetle yaptığımı sandığım ama aslında karşı tarafı benden soğutan gizli davranışım ne?',
    },

    // WEALTH & POWER
    {
      id: 'wl_money_leak',
      category: 'wealth',
      label: 'Param neden elimde kalmıyor?',
      horizon: 'career',
      prompt: 'Para ve kazanç durumuma dürüstçe bak: bende para neden kaçıyor veya gecikiyor, cebimi doldurmak için neyi kesmem lazım?',
    },
    {
      id: 'wl_own_business',
      category: 'wealth',
      label: 'Kendi işim mi, maaşlı düzen mi?',
      horizon: 'career',
      prompt: 'Kendi işimi kursam mı kazanırım yoksa bir kurumun altında/ortaklıkta mı güvendeyim? Haritamın gerçek cevabı ne?',
    },
    {
      id: 'wl_status_weapon',
      category: 'wealth',
      label: 'Beni zengin edecek gerçek yeteneğim ne?',
      horizon: 'career',
      prompt: 'İnsanların önüne geçip ciddi para ve itibar kazanacağım asıl alan hangisi? Şu an yanlış alanda oyalanıyorsam açıkça söyle.',
    },
    {
      id: 'wl_change_job',
      category: 'wealth',
      label: 'İş veya şehir değiştirsem pişman olur muyum?',
      horizon: 'future',
      prompt: 'Şu dönemdeki gökyüzü ve kişisel döngüm radikal bir iş, ev veya şehir değişikliğine izin veriyor mu yoksa beni pişman mı eder?',
    },
    {
      id: 'wl_hidden_ally',
      category: 'wealth',
      label: 'Kariyerimde kimden destek, kimden zarar gelir?',
      horizon: 'career',
      prompt: 'İş ve para çevremde bana gerçekten fayda getirecek insan tipiyle arkamdan iş çevirebilecek insan tipini ayır.',
    },
  ];

  const allItems = [
    ...dynamicHooks,
    ...systemQuestions.filter((q) => timeKnown || q.id !== 'hd_decision_rule'),
    ...numerologyQuestions,
    ...staticQuestions,
  ];
  const archivedNormalized = archiveRecords.map((r) => normalizeText(r.question));

  const freshItems = allItems.filter((item) => !isAlreadyAsked(item, archivedNormalized));

  // Ensure every category still has at least 1 item if user exhausted all presets in that category
  const coveredCats = new Set(freshItems.map((i) => i.category));
  for (const cat of QUESTION_CATEGORIES) {
    if (!coveredCats.has(cat.id)) {
      const fallback = allItems.find((i) => i.category === cat.id);
      if (fallback) {
        freshItems.push({
          ...fallback,
          id: `${fallback.id}_revisit`,
          label: `Güncel veriyle tekrar bak: ${fallback.label}`,
          prompt: `Önceki kayıttan bu yana bugünkü güncel gökyüzü ve numeroloji verimle şu soruyu yeniden karşılaştır: ${fallback.prompt}`,
        });
      }
    }
  }

  return freshItems;
}
