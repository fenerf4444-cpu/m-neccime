import type {
  AstrologicalChapterFact,
  BirthInput,
  DrawnCardState,
  FortuneDossier,
  OracleMessage,
  OracleTimeHorizon,
} from '../types';
import type { SynastryNarrativeReport } from './fortuneNarrativeEngine';
import { analyzeTarotResonance } from './deepSynthesisEngine';
import { answerQuestion } from './localQuestionEngine';
import type { PersonalSignal } from './personalSignalEngine';

interface LocalReadingRequest {
  mode: 'welcome' | 'chat' | 'tarot' | 'love';
  focusHorizon?: OracleTimeHorizon;
  /** What the person typed; without a focus it decides what the reading is about. */
  question?: string;
  birthInput?: BirthInput;
  cards?: DrawnCardState[];
  synastry?: SynastryNarrativeReport | null;
  /** Labels already used in this conversation, so chapters rotate instead of repeating. */
  usedLabels?: string[];
}

type LocalReading = Pick<
  OracleMessage,
  'text' | 'horizon' | 'activeFocus' | 'suggestedReplies' | 'drawnCards' | 'basis'
>;

const FOLLOW_UPS = ['Bu hafta beni ne bekliyor?', 'Aşkta neye dikkat etmeliyim?', 'İş için ne zaman adım atmalıyım?'];

function chaptersFor(dossier: FortuneDossier, horizon?: OracleTimeHorizon): AstrologicalChapterFact[] {
  switch (horizon) {
    case 'past':
      return dossier.pastYearThemes;
    case 'today':
      return dossier.todayThemes;
    case 'future':
      return dossier.futureThemes;
    case 'love':
      return dossier.loveThemes;
    case 'career':
      return dossier.careerThemes;
    default:
      return [...dossier.todayThemes, ...dossier.pastYearThemes, ...dossier.futureThemes];
  }
}

/** First reading: the strongest signal, one from another part of the timeline, then the year number. */
function buildWelcome(dossier: FortuneDossier): LocalReading {
  const { lead, past, current, upcoming, natal, numerology } = dossier.signals;
  const groups = lead.horizon === 'past' ? [upcoming, current, natal] : [past, upcoming, natal];
  const second = groups.flat().find((s) => s.window?.natalId !== lead.window?.natalId);
  const parts = [lead, second, numerology[0]].filter((s): s is PersonalSignal => Boolean(s));
  return {
    text: [...new Set([...parts.map((s) => s.story), lead.advice])].filter(Boolean).join('\n\n'),
    horizon: 'overview',
    activeFocus: {
      aspectLabel: lead.title,
      planetIds: lead.planetIds,
      houseNumbers: lead.houseNumbers,
    },
    basis: parts.map((s) => s.basis).join(' | '),
    suggestedReplies: FOLLOW_UPS,
  };
}

/**
 * Reading assembled on the device from the calculated chart. Shown, clearly labelled,
 * when the AI service cannot answer, so the main screen never ends in a bare error.
 */
export function buildLocalReading(
  dossier: FortuneDossier,
  request: LocalReadingRequest
): LocalReading | null {
  const { mode, focusHorizon, question, birthInput, cards, synastry, usedLabels = [] } = request;

  if (mode === 'tarot' && cards && cards.length > 0) {
    const analysis = analyzeTarotResonance(cards, dossier);
    const texts = cards.map((c, i) => {
      const link = analysis.cards[i];
      const meaning = c.isReversed ? c.card.reversedMeaning : c.card.uprightMeaning;
      const area = link.matchedHouseDomain
        ? ` Bu kart haritanda ${link.matchedAstroTarget} ile eşleşiyor; konusu ${link.matchedHouseDomain.toLocaleLowerCase('tr-TR')}.`
        : ` Bu kart haritanda ${link.matchedAstroTarget} ile eşleşiyor.`;
      const number = link.numericHarmonicMatch
        ? ' Sayısı da numeroloji döngündeki sayılardan biriyle aynı, bu yüzden ağırlığı artıyor.'
        : '';
      return `${c.position.titleTr}: ${c.card.nameTr} (${c.isReversed ? 'Ters' : 'Düz'}). ${meaning}${area}${number}`;
    });
    return {
      text: [...texts, dossier.signals.lead.story].join('\n\n'),
      horizon: 'tarot',
      drawnCards: cards,
      basis: [
        ...cards.map((c, i) => `${c.card.nameTr} ↔ ${analysis.cards[i].matchedAstroTarget}`),
        dossier.signals.lead.basis,
      ].join(' | '),
      suggestedReplies: FOLLOW_UPS,
    };
  }

  if (mode === 'love' && synastry) {
    return {
      text: [synastry.chemistrySummary, synastry.watchOuts[0], synastry.fateMessage]
        .filter(Boolean)
        .join('\n\n'),
      horizon: 'love',
      activeFocus: { aspectLabel: synastry.headline },
      suggestedReplies: FOLLOW_UPS,
    };
  }

  if (focusHorizon === 'karma') {
    const karma = dossier.karmicProfile;
    return {
      text: [karma.pastLifeDebtNarrative, karma.mainLifeExamNarrative].join('\n\n'),
      horizon: 'karma',
      activeFocus: {
        houseNumbers: dossier.isTimeApproximate
          ? []
          : [karma.southNodeHouse, karma.northNodeHouse, karma.saturnHouse],
        planetIds: ['ketu', 'saturn', 'rahu'],
        aspectLabel: 'Karmik Sınav',
      },
      basis: `Güney Ay Düğümü ${karma.southNodeSignTr} | Satürn ${karma.saturnSignTr}`,
      suggestedReplies: FOLLOW_UPS,
    };
  }

  if (mode === 'welcome') return buildWelcome(dossier);

  const chapters = chaptersFor(dossier, focusHorizon);
  const unused = chapters.find((c) => !usedLabels.includes(c.title));
  if (question && (!focusHorizon || !unused)) {
    const answer = answerQuestion(dossier, question, usedLabels, birthInput);
    if (answer) {
      return {
        text: answer.text,
        horizon: focusHorizon ?? 'overview',
        activeFocus: {
          aspectLabel: answer.title,
          planetIds: answer.planetIds,
          houseNumbers: answer.houseNumbers,
        },
        basis: answer.basis,
        suggestedReplies: FOLLOW_UPS,
      };
    }
  }

  const chapter = unused || chapters[0];
  if (!chapter) return null;
  return {
    text: [chapter.story, chapter.advice].filter(Boolean).join('\n\n'),
    horizon: chapter.horizon,
    activeFocus: { aspectLabel: chapter.title },
    basis: chapter.astrologicalBasis,
    suggestedReplies: FOLLOW_UPS,
  };
}
