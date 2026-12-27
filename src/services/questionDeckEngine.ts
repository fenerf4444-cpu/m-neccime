import { FortuneDossier, OracleTimeHorizon } from '../types';
import type { ArchiveRecord } from './archiveMemoryService';

/** Opens the full wording of a ready question; the person only sees its label. */
export const QUESTION_NOTE = 'SORUNUN AÇIKLAMASI:';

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
  { id: 'systems', title: 'Kişiliğin' },
  { id: 'numerology', title: 'İsim & Sayı' },
  { id: 'shadow', title: 'Kör noktan' },
  { id: 'timing', title: 'Zamanlama' },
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
      label: 'Hayatımda hep ne tekrar ediyor?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Haritamdaki "${topPattern.label}" (${topPattern.planetsTr.join(', ')}) kalıbı günlük hayatta hangi davranışımı tekrarlatıyor? Bu döngüyü ne kırar?`,
    });
  }

  // 2. Fixed Star Contact
  const topStar = timeKnown && hellenisticProfile.fixedStarContacts[0];
  if (topStar) {
    dynamicHooks.push({
      id: `star_${topStar.starName}`,
      category: 'chart_hooks',
      label: 'Beni öne çıkaran gücüm ne?',
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Haritamda ${topStar.planetTr} ile kavuşan ${topStar.starName} (${topStar.nature}) hangi gücümü öne çıkarıyor? Bu güç ne zaman bana karşı çalışır?`,
    });
  }

  // 3. Midpoint Collision
  const topMidpoint = timeKnown && stellium.midpointHits[0];
  if (topMidpoint) {
    dynamicHooks.push({
      id: `mid_${topMidpoint.midpointPairKey}`,
      category: 'chart_hooks',
      label: 'Kimseye göstermediğim yanım ne?',
      horizon: topMidpoint.midpointPairKey.includes('venus') || topMidpoint.midpointPairKey.includes('sun_moon') ? 'love' : 'overview',
      isPersonalized: true,
      prompt: `${topMidpoint.midpointPairTr} noktasına ${topMidpoint.hitAspectTr} yapan ${topMidpoint.hitPlanetTr} hangi hassas yanımı anlatıyor? Bunu hangi davranışımla saklıyorum?`,
    });
  }

  // 4. Secondary Progression Moon Phase
  if (timeKnown) {
    dynamicHooks.push({
      id: 'prog_moon_hook',
      category: 'chart_hooks',
      label: 'Şu an hangi sayfa kapanıyor?',
      horizon: 'future',
      isPersonalized: true,
      prompt: `İlerletilmiş Ay evrem "${stellium.progressions.progressedMoonPhase}", burcu ${stellium.progressions.progressedMoonSignTr}. Hayatımda hangi konu kapanıyor, yerine ne açılıyor?`,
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
      label: 'Hangi kararda kendimi yanıltıyorum?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `${weakOrRetro.tropicalSign.nameTr} burcundaki ${weakOrRetro.nameTr} (${weakOrRetro.isRetrograde ? 'geri harekette' : weakOrRetro.dignity}) hangi tür kararda beni yanıltıyor? Bunu nasıl fark ederim?`,
    });
  }

  // 6. Fragile House Hook
  const fragile = timeKnown && houseStrengths.find((h) => h.band === 'Kırılgan');
  if (fragile) {
    dynamicHooks.push({
      id: `fragile_h_${fragile.house}`,
      category: 'chart_hooks',
      label: `${fragile.domainTitle.replace(' Alanı', '')}: neden zorlanıyorum?`,
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Haritamda en çok emek isteyen konu "${fragile.domainTitle}". Neden burada zorlanıyorum ve işi ne kolaylaştırır?`,
    });
  }

  // 7. Past Year Proof
  dynamicHooks.push({
    id: 'past_proof_hook',
    category: 'chart_hooks',
    label: 'Geçen yılım nasıldı, bil bakalım',
    horizon: 'past',
    isPersonalized: true,
    prompt: `Son 12 ayda haritama dokunan en güçlü 2 dönemi tarihiyle söyle${
      timeKnown ? ` (${karmicProfile.southNodeHouseTitle} ve ${karmicProfile.saturnHouseTitle} konularını da hesaba kat)` : ''
    }. Her birinde ne yaşamış olabileceğimi tek cümleyle yaz. Sonra önümdeki ilk önemli tarihi ver.`,
  });

  // 6 SYSTEMS: HUMAN DESIGN, ENNEAGRAM & EBCED
  const systemQuestions: CuratedQuestionItem[] = [
    {
      id: 'hd_decision_rule',
      category: 'systems',
      label: 'Doğru kararı nasıl veririm?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `Human Design tipim ${dossier.humanDesign.energyType} ${dossier.humanDesign.profile}, karar yolum ${dossier.humanDesign.innerAuthorityTr}. Bana uyan tek karar kuralını ve en sık yaptığım karar hatasını söyle.`,
    },
    {
      id: 'ennea_core_fear',
      category: 'systems',
      label: 'Beni gizlice ne yönetiyor?',
      horizon: 'karma',
      isPersonalized: true,
      prompt: `Enneagram tipim ${dossier.enneagram.type}w${dossier.enneagram.wing}. Temel korkum haritamdaki hangi özellikle birleşiyor? Günlük hayatta hangi davranışımda ortaya çıkıyor?`,
    },
    {
      id: 'ebced_name_truth',
      category: 'systems',
      label: 'İsmim bana uyuyor mu?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: dossier.ebced.letters.length === 0
        ? 'İsmim haritamla nerede uyuşuyor, nerede çelişiyor?'
        : `Adımın ebced sayısı ${dossier.ebced.kebirTotal}, unsuru ${dossier.ebced.dominantElement}, burcu ${dossier.ebced.signTr}. İsmim haritamla nerede uyuşuyor, nerede çelişiyor?`,
    },
    {
      id: 'systems_cross_check',
      category: 'systems',
      label: 'Altı sistem hangi konuda birleşiyor?',
      horizon: 'future',
      isPersonalized: true,
      prompt: 'Batı astrolojisi, numeroloji, Human Design, Enneagram ve ebced verilerimin birlikte gösterdiği tek güçlü yanı ve tek riski söyle.',
    },
  ];

  // DEEP NUMEROLOGY CATEGORY
  const numerologyQuestions: CuratedQuestionItem[] = [
    {
      id: 'num_name_blindspot',
      category: 'numerology',
      label: 'İsmimde hangi sayı eksik?',
      horizon: 'overview',
      isPersonalized: true,
      prompt: `${
        numerology.missingTraits[0]
          ? `İsmimde eksik olan sayı ${numerology.missingNumbers[0]}: ${numerology.missingTraits[0]}`
          : numerology.isNameWhole
            ? 'İsmimde eksik sayı yok; harf dengeme bak.'
            : 'Adım ve soyadım tam yazılı değil, bu yüzden eksik sayım henüz belli değil. Elindeki harflere göre konuş, eksik sayı söyleme.'
      } Bu, ilişkide ve parada bana nasıl yansıyor? Nasıl dengelerim?`,
    },
    {
      id: 'num_pinnacle_exam',
      category: 'numerology',
      label: 'Bu yaşım benden ne istiyor?',
      horizon: 'future',
      isPersonalized: true,
      prompt: `Numeroloji dönemim: ${numerology.activePinnacleStory} | ${numerology.activeChallengeStory}. Bu yaşta en çok neye emek vermeliyim, neyi bırakmalıyım?`,
    },
    {
      id: 'num_outer_vs_inner',
      category: 'numerology',
      label: 'İnsanlar beni nasıl görüyor?',
      horizon: 'overview',
      prompt: 'İsmimin sesli ve sessiz harflerinden çıkan sayılara göre dışarıdan nasıl görünüyorum, içimde ne istiyorum? İkisi nerede çelişiyor?',
    },
    {
      id: 'num_karmic_debt',
      category: 'numerology',
      label: numerology.karmicDebts.length > 0 ? 'Hangi dersi tekrar tekrar alıyorum?' : 'İleride nasıl biri olacağım?',
      horizon: 'karma',
      isPersonalized: true,
      prompt:
        numerology.karmicDebts.length > 0
          ? `Numerolojimde çıkan karmik borç (${numerology.karmicDebts[0]}) beni hangi konuda sınıyor? Bu dersi ne kolaylaştırır?`
          : `Doğum günüm${numerology.maturityStory && ` ve olgunluk çizgime (${numerology.maturityStory})`} göre ilerleyen yıllarda hangi yanım öne çıkabilir?`,
    },
    {
      id: 'num_today_month',
      category: 'numerology',
      label: 'Bugünün sayısı bana ne diyor?',
      horizon: 'today',
      prompt: `Bugünkü kişisel günüm ${numerology.personalDayTag}, bu ayım ${numerology.personalMonthTag}. Bugün neyi yapmam, neyi ertelemem iyi olur?`,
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
      prompt: 'Haritama ve ismime göre kendime en sık söylediğim bahane ne? Gerçek ne?',
    },
    {
      id: 'sh_dark_side',
      category: 'shadow',
      label: 'İlk bakışta neden yanlış anlaşılıyorum?',
      horizon: 'overview',
      prompt: 'Hangi huyum insanlarda yanlış izlenim bırakıyor olabilir? Bunu nasıl düzeltirim?',
    },
    {
      id: 'sh_sabotage',
      category: 'shadow',
      label: 'Tam olacakken neden bozuyorum?',
      horizon: 'overview',
      prompt: 'İşler yoluna girerken kendi ayağıma nasıl çelme takıyorum? Bunu durduracak tek alışkanlık ne?',
    },
    {
      id: 'sh_enemies',
      category: 'shadow',
      label: 'Kime güvenirken dikkat etmeliyim?',
      horizon: 'today',
      prompt: 'Haritama göre güven konusunda nerede yanılıyorum? Hangi davranış benim için uyarı işareti olmalı? Belirli bir kişiyi suçlama.',
    },
    {
      id: 'sh_childhood_scar',
      category: 'shadow',
      label: 'Çocukluktan bana ne kaldı?',
      horizon: 'past',
      prompt: 'Haritamdaki aile ve geçmiş göstergelerine göre çocukluktan taşıdığım hangi alışkanlık bugünkü kararlarımı etkiliyor olabilir?',
    },

    // TIMING
    {
      id: 'tm_this_week',
      category: 'timing',
      label: 'Bu hafta beni ne bekliyor?',
      horizon: 'today',
      prompt: `Önümüzdeki 7 günde en güzel gün ve en dikkatli olmam gereken gün hangisi?${
        timeKnown ? ` Bu yaş dönemim: ${hellenisticProfile.profection.profectedHouseTitle}.` : ''
      } Her birinde ne gündeme gelebilir?`,
    },
    {
      id: 'tm_this_month',
      category: 'timing',
      label: 'Bu ay hangi gün önemli?',
      horizon: 'future',
      prompt: 'Önümüzdeki 30 gün içinde haritama dokunan en önemli tarih hangisi? O gün ne gündeme gelebilir, nasıl hazırlanırım?',
    },
    {
      id: 'tm_this_year',
      category: 'timing',
      label: 'Bu yılın dönüm noktası ne zaman?',
      horizon: 'future',
      prompt: 'Önümüzdeki 12 ayda en büyük fırsat ve en çok dikkat isteyen dönem hangileri? İkisini de tarihiyle söyle.',
    },
    {
      id: 'tm_past_root',
      category: 'timing',
      label: 'Geçen yıl beni ne yordu?',
      horizon: 'past',
      prompt: 'Son 12 ayda beni en çok zorlamış olabilecek etki neydi? Bitti mi, sürüyor mu?',
    },
    {
      id: 'tm_compare_archive',
      category: 'timing',
      label: 'Son konuşmamızdan beri ne değişti?',
      horizon: 'today',
      prompt: 'Önceki okumalarımla bugünü karşılaştır. Hangi etki bitti, hangisi yaklaşıyor?',
    },

    // LOVE & KARMA
    {
      id: 'lk_repeat_mistake',
      category: 'love_karma',
      label: 'Aşkta neden hep aynı tipi seçiyorum?',
      horizon: 'love',
      prompt: 'Haritama göre bana çekici gelen insan tipi ne? Bu seçim beni nerede yoruyor, bana gerçekten iyi gelen tip kim?',
    },
    {
      id: 'lk_marriage_truth',
      category: 'love_karma',
      label: 'İlişkimi ne ayakta tutar?',
      horizon: 'love',
      prompt: 'Haritama göre uzun ilişkide en güçlü yanım ve en zayıf yanım ne? İlişkim olup olmadığını bilmiyorsan ikisine de uygun yaz.',
    },
    {
      id: 'lk_ex_or_new',
      category: 'love_karma',
      label: 'Aşkta eski defter mi, yeni sayfa mı?',
      horizon: 'love',
      prompt: 'Aşkta geçmişe mi takılıyorum, yeniye mi hazırım? Haritama göre aşkın öne çıktığı en yakın dönem ne zaman?',
    },
    {
      id: 'lk_life_exam',
      category: 'love_karma',
      label: 'En ağır yüküm ne zaman hafifler?',
      horizon: 'karma',
      prompt: `${timeKnown ? karmicProfile.saturnHouseTitle : `${karmicProfile.saturnSignTr} Satürn’üm`} beni hangi konuda sınıyor? Bu yük ne zaman hafifleyebilir, onu ne kolaylaştırır?`,
    },
    {
      id: 'lk_jealousy_control',
      category: 'love_karma',
      label: 'Sevgimi nasıl daha iyi gösteririm?',
      horizon: 'love',
      prompt: 'İyi niyetle yapıp karşımdakini yorduğum davranış ne olabilir? Yerine ne koyabilirim?',
    },

    // WEALTH & POWER
    {
      id: 'wl_money_leak',
      category: 'wealth',
      label: 'Param neden elimde durmuyor?',
      horizon: 'career',
      prompt: 'Haritama göre para konusundaki en zayıf alışkanlığım ne? Bu hafta değiştirebileceğim tek şey ne?',
    },
    {
      id: 'wl_own_business',
      category: 'wealth',
      label: 'Kendi işimi kurmalı mıyım?',
      horizon: 'career',
      prompt: 'Haritam kendi işimi kurmaya mı, düzenli bir işte ilerlemeye mi daha yatkın? Nedenini söyle.',
    },
    {
      id: 'wl_status_weapon',
      category: 'wealth',
      label: 'İş hayatımda en güçlü yeteneğim ne?',
      horizon: 'career',
      prompt: 'İşte en çok fark yaratan yeteneğim ne? Onu bu ay nerede gösterebilirim?',
    },
    {
      id: 'wl_change_job',
      category: 'wealth',
      label: 'İş değiştirmek için doğru zaman mı?',
      horizon: 'future',
      prompt: 'Şu anki etkiler iş, ev ya da şehir değişikliğini destekliyor mu? Destekleyen en yakın dönem ne zaman?',
    },
    {
      id: 'wl_hidden_ally',
      category: 'wealth',
      label: 'İş hayatımda bana kim iyi gelir?',
      horizon: 'career',
      prompt: 'İşte hangi insan tipiyle güçlenirim, hangisiyle yorulurum? Belirli bir kişiyi suçlama.',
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
          label: `Yeniden sor: ${fallback.label}`,
          prompt: `Önceki kayıttan bu yana bugünkü güncel gökyüzü ve numeroloji verimle şu soruyu yeniden karşılaştır: ${fallback.prompt}`,
        });
      }
    }
  }

  return freshItems;
}
