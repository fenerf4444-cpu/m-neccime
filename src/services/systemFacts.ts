import type { BirthInput, FortuneDossier } from '../types';
import { HD_CENTER_NAMES_TR } from './humanDesignEngine';
import { SCHOOL_IDS, type SchoolId, readSchools } from './schools/schoolReadings';

/**
 * The results of the systems outside astrology, for the AI. They are only sent when a question
 * names the system, so ordinary readings stay about the chart.
 */

const ALL = /(^|\s)(altı|on|6|10|bütün|tüm) sistem/;

const FACTS: { words: RegExp; describe: (d: FortuneDossier) => string }[] = [
  {
    words: /human design/,
    describe: ({ humanDesign: hd, isTimeApproximate }) =>
      isTimeApproximate
        ? '- Human Design: doğum saati bilinmediği için hesaplanamadı. Bunu söyle, tahmin yürütme.'
        : `- Human Design: tip ${hd.energyType}, profil ${hd.profile} (${hd.profileTitle}), otorite ${hd.innerAuthorityTr}. Strateji: ${hd.strategyTr}. Yanlış yol işareti: ${hd.notSelfThemeTr}. Tanımlı merkezler: ${
            hd.definedCenters.map((c) => HD_CENTER_NAMES_TR[c]).join(', ') || 'yok'
          }. Kanallar: ${hd.activeChannels.map((c) => `${c.gates.join('-')} ${c.nameTr}`).join(', ') || 'yok'}.`,
  },
  {
    words: /enneagram/,
    describe: ({ enneagram: { type, wing, info, source } }) =>
      `- Enneagram: Tip ${type} ${info.titleTr}, kanat ${wing}${
        source === 'test' ? ' (kişinin test sonucu)' : ' (burçlardan tahmin; kesin olmadığını söyle ve testi öner)'
      }. Korkusu: ${info.coreFear}. İsteği: ${info.coreDesire}. Streste Tip ${info.stressArrow}, gelişimde Tip ${info.growthArrow} yönüne gider.`,
  },
  {
    words: /ebced/,
    describe: ({ ebced: e }) =>
      e.letters.length === 0
        ? '- Ebced: kişi adını yazmadığı için hesaplanamadı. Bunu söyle, tahmin yürütme.'
        : `- Ebced: isim toplamı ${e.kebirTotal} (yalnız öz ad, soyadı katılmaz), 12’lik kalan ${e.sagirMod12} (${e.signTr}, ${e.rulerTr}), kök sayı ${e.rootMod9}, baskın unsur ${e.dominantElement}.`,
  },
  {
    words: /numeroloji|sayılarım|soyad|isim say|ismim(?!in ebced)|ismin(?!in ebced)/,
    describe: ({ numerology: { numbers: n, name, missingNumbers, activeChallengeStory } }) =>
      `- Numeroloji: yaşam yolu ${n.lifePath}, ${describeNameForAi(name, n, missingNumbers)}, kişisel yıl ${n.personalYear}, ay ${n.personalMonth}, gün ${n.personalDay}. Dönemin sınavı: ${activeChallengeStory}`,
  },
];

/** The person may use the name of the tradition or of one of its parts. */
const SCHOOL_WORDS: Record<SchoolId, RegExp> = {
  vedic: /(^|\s)(hint |vedik|vedic|nakşatra|nakshatra|sade sati|daşa|dasha)/,
  chinese: /(^|\s)(çin |bazi|dört sütun)/,
  maya: /(^|\s)(maya |mayalar|tzolk)/,
  nucum: /müneccim geleneğ|firdari|menzil|eşref saat|gezegen saat/,
};

/** The name numbers with what they rest on, so the AI neither guesses the surname nor reduces 11, 22 and 33. */
function describeNameForAi(
  name: FortuneDossier['numerology']['name'],
  n: FortuneDossier['numerology']['numbers'],
  missing: number[]
): string {
  if (!name) return 'isim sayıları yok (kişi adını yazmadı, tahmin yürütme)';
  return [
    `isim ${n.expression}`,
    n.soulUrge && `iç istek ${n.soulUrge}`,
    n.personality && `görünüş ${n.personality}`,
    name.isSplitKnown && `öz ad ${name.given.number}`,
    name.isSplitKnown && name.surname && `soyadı ${name.surname.number}`,
    name.current && `bugünkü soyadıyla isim ${name.current.number} (ana sayılar doğumdaki soyadından)`,
    !name.surname && 'soyadı yazılmadı, isim sayıları yalnız öz addan',
    missing.length > 0 && `isimde olmayan sayılar ${missing.join(' ve ')}`,
    '11, 22 ve 33 ana sayıdır, tek haneye indirme',
  ]
    .filter(Boolean)
    .join(', ');
}

export function describeSystemsForAi(dossier: FortuneDossier, question: string, input: BirthInput): string {
  const text = question.toLocaleLowerCase('tr-TR').replace(/desıgn/g, 'design');
  const asked = FACTS.filter((f) => ALL.test(text) || f.words.test(text));
  const schools = SCHOOL_IDS.filter((id) => ALL.test(text) || SCHOOL_WORDS[id].test(text));
  if (asked.length === 0 && schools.length === 0) return '';
  const readings = schools.length > 0 ? readSchools(input, dossier) : null;
  return `SORULAN SİSTEMLERİN HESAPLANMIŞ SONUCU (kişi bunları ekranında görüyor; ilk paragrafta sonucu adıyla an ve cevabı ona dayandır, haritayı ikinci sırada kullan):\n${[
    ...asked.map((f) => f.describe(dossier)),
    ...schools.map((id) => `- ${readings![id].ai}`),
  ].join('\n')}`;
}

/** A cast answers with a point of view. The coins must not sign a contract for anyone. */
export const describeCastForAi = (promptSummary: string): string =>
  `${promptSummary}\nBu atış bir bakış açısı verir, karar vermez. "Kabul et", "imzala", "başlat" gibi kesin emir verme; heksagramın bu soruya hangi açıdan baktığını, lehte ve aleyhte neyi gösterdiğini ve kişinin karardan önce neyi netleştirmesi gerektiğini söyle.`;
