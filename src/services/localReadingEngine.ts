import type {
  AstrologicalChapterFact,
  DrawnCardState,
  FortuneDossier,
  OracleMessage,
  OracleTimeHorizon,
} from '../types';
import type { SynastryNarrativeReport } from './fortuneNarrativeEngine';

interface LocalReadingRequest {
  mode: 'welcome' | 'chat' | 'tarot' | 'love';
  focusHorizon?: OracleTimeHorizon;
  cards?: DrawnCardState[];
  synastry?: SynastryNarrativeReport | null;
  /** Labels already used in this conversation, so chapters rotate instead of repeating. */
  usedLabels?: string[];
}

type LocalReading = Pick<
  OracleMessage,
  'text' | 'horizon' | 'activeFocus' | 'suggestedReplies' | 'drawnCards'
>;

const FOLLOW_UPS = ['Geçmişimden ne biliyorsun?', 'Aşkta beni ne bekliyor?', 'İş ve parada ne var?'];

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

/**
 * Reading assembled on the device from the calculated chart. Shown, clearly labelled,
 * when the AI service cannot answer, so the main screen never ends in a bare error.
 */
export function buildLocalReading(
  dossier: FortuneDossier,
  request: LocalReadingRequest
): LocalReading | null {
  const { mode, focusHorizon, cards, synastry, usedLabels = [] } = request;

  if (mode === 'tarot' && cards && cards.length > 0) {
    return {
      text: cards
        .map(
          (c) =>
            `${c.position.titleTr}: ${c.card.nameTr} (${c.isReversed ? 'Ters' : 'Düz'}). ${
              c.isReversed ? c.card.reversedMeaning : c.card.uprightMeaning
            }`
        )
        .join('\n\n'),
      horizon: 'tarot',
      drawnCards: cards,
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
        houseNumbers: [karma.southNodeHouse, karma.northNodeHouse, karma.saturnHouse],
        planetIds: ['ketu', 'saturn', 'rahu'],
        aspectLabel: 'Karmik Sınav',
      },
      suggestedReplies: FOLLOW_UPS,
    };
  }

  const chapters = chaptersFor(dossier, focusHorizon);
  const chapter = chapters.find((c) => !usedLabels.includes(c.title)) || chapters[0];
  if (!chapter) return null;
  const opening = mode === 'welcome' ? [dossier.coreAuraSummary] : [];
  return {
    text: [...opening, chapter.story, chapter.advice].filter(Boolean).join('\n\n'),
    horizon: chapter.horizon,
    activeFocus: { aspectLabel: chapter.title },
    suggestedReplies: FOLLOW_UPS,
  };
}
