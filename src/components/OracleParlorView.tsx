import React, { lazy, Suspense, useState, useRef, useEffect, useMemo } from 'react';
import { useBackToClose } from '../hooks/useBackToClose';
import { ReportAnswer } from './ReportAnswer';
import { motion, AnimatePresence } from 'motion/react';
import {
  BirthInput,
  DrawnCardState,
  FortuneDossier,
  LocationCoordinates,
  OracleActiveFocus,
  OracleMessage,
  OracleMood,
  OracleTimeHorizon,
  SavedBirthProfile,
  TarotCard,
} from '../types';
import { TarotCardVisual } from './TarotCardVisual';
import { ErrorBoundary } from './ErrorBoundary';
import { InteractiveTarotFan } from './InteractiveTarotFan';
import { CosmicBentoWidgets } from './CosmicBentoWidgets';
import type { SubTab as SystemsSubTab } from './SystemsHubView';
import { PRIMARY_WORKSPACE_TABS, WorkspaceTabId } from './BottomNavBar';
import { ASK_AGAIN, LifeQuestion } from '../services/lifeProfileService';
import { AskAboutYou } from './AskAboutYou';
import { TodayView, TodayViewProps } from './TodayView';
import { TAROT_DECK, TAROT_SPREADS } from '../services/tarotEngine';

/** Opens every request for the long version, so its answer does not offer another one. */
const DETAIL = 'Ayrıntılı anlat:';

const FortuneTellerStage = lazy(() =>
  import('./FortuneTellerStage').then((m) => ({ default: m.FortuneTellerStage }))
);
const TimeframesView = lazy(() =>
  import('./TimeframesView').then((m) => ({ default: m.TimeframesView }))
);
const TarotLifeReadingView = lazy(() =>
  import('./TarotLifeReadingView').then((m) => ({ default: m.TarotLifeReadingView }))
);
const MagazineTwinsView = lazy(() =>
  import('./MagazineTwinsView').then((m) => ({ default: m.MagazineTwinsView }))
);
const RemindersView = lazy(() =>
  import('./RemindersView').then((m) => ({ default: m.RemindersView }))
);
const ArchiveView = lazy(() =>
  import('./ArchiveView').then((m) => ({ default: m.ArchiveView }))
);
const AnalysisView = lazy(() =>
  import('./analysis/AnalysisView').then((m) => ({ default: m.AnalysisView }))
);
const AnalysisLink = lazy(() =>
  import('./analysis/AnalysisLink').then((m) => ({ default: m.AnalysisLink }))
);
const DreamView = lazy(() => import('./DreamView').then((m) => ({ default: m.DreamView })));
/** Which page is open inside the two tabs that have pages of their own. */
export interface SubViews {
  analysis: 'overview' | AnalysisModuleId;
  systems: SystemsSubTab;
}

const SystemsHubView = lazy(() =>
  import('./SystemsHubView').then((m) => ({ default: m.SystemsHubView }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="glass-panel sm:rounded-2xl p-8 flex items-center justify-center gap-2.5 text-[13px] text-[#F2D680]">
    <Loader2 className="w-4 h-4 animate-spin" />
    <span>Yükleniyor...</span>
  </div>
);
import { cryptoRandomBool, cryptoRandomInt, cryptoShuffle } from '../services/deepSynthesisEngine';
import {
  buildSynastryNarrative,
  SynastryNarrativeReport,
} from '../services/fortuneNarrativeEngine';
import {
  PRESET_LOCATIONS,
  formatCoordinatesShort,
  formatLocationDisplay,
  resolveTypedLocation,
  searchLocations,
} from '../services/locationService';
import {
  playOrbChime,
  playTarotCardChime,
  playAstrolabeTick,
} from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';
import {
  QUESTION_CATEGORIES,
  QUESTION_NOTE,
  QuestionCategoryId,
  buildPersonalizedQuestionDeck,
} from '../services/questionDeckEngine';
import {
  PredictionDomain,
  PredictionReminder,
  computeDueDateIso,
} from '../services/predictionReminderService';
import { ShareCardPayload } from '../services/shareCardGenerator';
import type { DecisionTopic } from '../services/decisionEngine';
import type { AnalysisModuleId } from './analysis/shared';
import { ArchiveRecord } from '../services/archiveMemoryService';
import { NOTABLE_PROFILES, NotableProfileEntry } from '../data/notables';
import collageOracleMuseImg from '../assets/optimized/collage_oracle_muse.webp';
import {
  Send,
  Layers,
  Sparkles,
  Volume2,
  VolumeX,
  Heart,
  RotateCcw,
  X,
  Search,
  Loader2,
  ChevronDown,
  ChevronRight,
  BellRing,
  BellPlus,
  Check,
  HelpCircle,
  LayoutGrid,
  Share2,
} from 'lucide-react';


interface OracleParlorViewProps {
  todayProps: Omit<
    TodayViewProps,
    'dossier' | 'input' | 'reminders' | 'records' | 'onAsk' | 'onOpenChat' | 'onOpenDays' | 'onShare' | 'nextQuestion' | 'onAnswerLife' | 'onSkipLife'
  >;
  /** What to ask the person next, given what they just asked about. */
  nextQuestion: (about?: string) => LifeQuestion | null;
  onAnswerLife: (question: LifeQuestion, answer: string) => void;
  onSkipLife: (question: LifeQuestion) => void;
  activeTab: WorkspaceTabId;
  onChangeTab: (tab: WorkspaceTabId) => void;
  /** The page open inside Analiz and inside Sistem. */
  subViews: SubViews;
  onOpenView: (next: Partial<SubViews>) => void;
  birthInput: BirthInput;
  dossier: FortuneDossier;
  messages: OracleMessage[];
  mood: OracleMood;
  horizon: OracleTimeHorizon;
  activeFocus?: OracleActiveFocus;
  activeCards?: DrawnCardState[];
  activeSynastry?: SynastryNarrativeReport | null;
  isThinking: boolean;
  isSpeaking: boolean;
  speakingMsgId: string | null;
  reminders: PredictionReminder[];
  dueReminders: PredictionReminder[];
  archiveRecords: ArchiveRecord[];
  onDeleteArchiveRecord: (id: string) => void;
  onClearArchive: () => void;
  onAddReminder: (params: {
    title: string;
    predictionText: string;
    dueDate: string;
    timeframeLabel: string;
    source: 'oracle' | 'timeframe' | 'custom';
    domain?: PredictionDomain;
  }) => void;
  onResolveReminder: (
    id: string,
    status: 'true' | 'partial' | 'false',
    feedbackNote?: string
  ) => void;
  onSnoozeReminder: (id: string, days: number) => void;
  onDeleteReminder: (id: string) => void;
  onShareCard?: (payload: ShareCardPayload) => void;
  onSetSynastry: (report: SynastryNarrativeReport | null) => void;
  onSendPrompt: (
    userMessage: string,
    horizon?: OracleTimeHorizon,
    tarotCards?: DrawnCardState[],
    synastrySummary?: string,
    extraFacts?: string
  ) => void;
  onSpeakMessage: (msgId: string, fullText: string) => void;
  onStopSpeaking: () => void;
  onResetSession: () => void;
  onRetryLast: () => void;
  onEnneagramUpdated?: () => void;
  onEditBirth: () => void;
  /** Saved people, offered as the second chart of a relationship analysis. */
  people: SavedBirthProfile[];
  onRememberReading: (question: string, answer: string, basis: string) => void;
  onTellDream: React.ComponentProps<typeof DreamView>['onTell'];
}

const YEAR_DOOR_PLAIN: Record<number, string> = {
  1: 'Bu yıl kendi adını, duruşunu ve tek başına alacağın cesur kararları öne çıkarıyor.',
  2: 'Bu yıl ana konu para biriktirmek, emeğinin karşılığını almak ve maddi değerini büyütmek.',
  3: 'Bu yıl kritik telefonlar, sözleşmeler, kısa yolculuklar ve yakın çevre hareketli.',
  4: 'Bu yıl ev, aile düzeni, taşınma veya yuva kurma meseleleri merkezde.',
  5: 'Bu yıl aşk heyecanı, yeni karşılaşmalar ve yaratıcı üretimler öne çıkıyor.',
  6: 'Bu yıl iş tempon, çalışma düzenin ve beden sağlığına koyacağın sınırlar belirleyici.',
  7: 'Bu yıl ciddi ilişki, evlilik, ortaklık ve karşı tarafla açık yüzleşme yılı.',
  8: 'Bu yıl ortak paralar, borç-alacak dengesi ve köklü dönüşümler çalışıyor.',
  9: 'Bu yıl uzak yollar, resmi/hukuki işler, eğitim ve ufkunu açan adımlar devrede.',
  10: 'Bu yıl iş hayatın, statün, patronlarla dengen ve itibarın parlıyor.',
  11: 'Bu yıl arkadaş çevren, sosyal ağların ve büyük hedeflerindeki destekçiler öne çıkıyor.',
  12: 'Bu yıl perde arkasında dönen işler, gizli rekabetler ve dinlenme ihtiyacı var.',
};

export const OracleParlorView: React.FC<OracleParlorViewProps> = ({
  todayProps,
  nextQuestion,
  onAnswerLife,
  onSkipLife,
  activeTab,
  onChangeTab,
  subViews,
  onOpenView,
  birthInput,
  dossier,
  messages,
  mood,
  horizon,
  activeFocus,
  activeCards,
  activeSynastry,
  isThinking,
  isSpeaking,
  speakingMsgId,
  reminders,
  dueReminders,
  archiveRecords,
  onDeleteArchiveRecord,
  onClearArchive,
  onAddReminder,
  onResolveReminder,
  onSnoozeReminder,
  onDeleteReminder,
  onShareCard,
  onSetSynastry,
  onSendPrompt,
  onSpeakMessage,
  onStopSpeaking,
  onResetSession,
  onRetryLast,
  onEnneagramUpdated,
  onEditBirth,
  people,
  onRememberReading,
  onTellDream,
}) => {
  const [dayTopic, setDayTopic] = useState<DecisionTopic>('sign');
  const openAnalysis = (module: AnalysisModuleId, topic?: DecisionTopic) => {
    hapticTick();
    if (topic) setDayTopic(topic);
    onOpenView({ analysis: module });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const [activeQuestionCat, setActiveQuestionCat] = useState<QuestionCategoryId>('chart_hooks');
  const [inputValue, setInputValue] = useState('');
  const [showCardDrawer, setShowCardDrawer] = useState(false);
  const [showMobileQuestions, setShowMobileQuestions] = useState(false);
  const [showMobileBento, setShowMobileBento] = useState(false);
  const [targetCardCount, setTargetCardCount] = useState<1 | 3>(3);
  const [showLoveDrawer, setShowLoveDrawer] = useState(false);
  const [shuffledDeck, setShuffledDeck] = useState<TarotCard[]>([]);
  const [pickedCards, setPickedCards] = useState<DrawnCardState[]>([]);
  const [inspectedChatCard, setInspectedChatCard] = useState<DrawnCardState | null>(null);
  useBackToClose(inspectedChatCard !== null, () => setInspectedChatCard(null));
  const [savedOracleMsgIds, setSavedOracleMsgIds] = useState<Record<string, boolean>>({});

  const questionDeck = useMemo(
    () => buildPersonalizedQuestionDeck(dossier, archiveRecords),
    [dossier, archiveRecords]
  );

  const visibleQuestions = useMemo(
    () => questionDeck.filter((q) => q.category === activeQuestionCat),
    [activeQuestionCat, questionDeck]
  );

  // Partner Synastry Inputs
  const [partnerName, setPartnerName] = useState('');
  const [partnerDate, setPartnerDate] = useState('');
  const [partnerTime, setPartnerTime] = useState('12:00');
  const [partnerUnknownTime, setPartnerUnknownTime] = useState(true);
  const [partnerLocation, setPartnerLocation] = useState<LocationCoordinates>(PRESET_LOCATIONS[0]);
  const [partnerLocQuery, setPartnerLocQuery] = useState(formatLocationDisplay(PRESET_LOCATIONS[0]));
  const [partnerLocResults, setPartnerLocResults] = useState<LocationCoordinates[]>(PRESET_LOCATIONS);
  const [showPartnerLocDropdown, setShowPartnerLocDropdown] = useState(false);
  const [isSearchingPartnerLoc, setIsSearchingPartnerLoc] = useState(false);
  const [isResolvingPartnerLoc, setIsResolvingPartnerLoc] = useState(false);
  const [partnerLocError, setPartnerLocError] = useState<string | null>(null);

  const partnerDropdownRef = useRef<HTMLDivElement>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isThinking, showCardDrawer, showLoveDrawer, activeTab]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (partnerDropdownRef.current && !partnerDropdownRef.current.contains(e.target as Node)) {
        setShowPartnerLocDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!showPartnerLocDropdown) return;
    const trimmed = partnerLocQuery.trim();
    if (trimmed.length < 2 || trimmed === formatLocationDisplay(partnerLocation)) {
      setPartnerLocResults(PRESET_LOCATIONS);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingPartnerLoc(true);
      const found = await searchLocations(trimmed);
      setPartnerLocResults(found.length > 0 ? found : PRESET_LOCATIONS);
      setIsSearchingPartnerLoc(false);
    }, 320);

    return () => clearTimeout(timer);
  }, [partnerLocQuery, partnerLocation, showPartnerLocDropdown]);

  const drawFanPool = () => cryptoShuffle(TAROT_DECK).slice(0, 7);

  const openInlineTarot = (count: 1 | 3 = 3) => {
    hapticTick();
    playTarotCardChime(0);
    setTargetCardCount(count);
    setShuffledDeck(drawFanPool());
    setPickedCards([]);
    setShowLoveDrawer(false);
    setShowMobileBento(false);
    setShowMobileQuestions(false);
    setShowCardDrawer(true);
  };

  const handleAutoSingleTarotConfirm = () => {
    if (isThinking) return;
    playTarotCardChime(2);
    const randomCard = TAROT_DECK[cryptoRandomInt(TAROT_DECK.length)];
    const spread = TAROT_SPREADS.find((s) => s.id === 'single') || TAROT_SPREADS[0];
    const drawn: DrawnCardState[] = [
      {
        card: randomCard,
        isReversed: cryptoRandomBool(0.32),
        position: spread.positions[0],
        isFlipped: true,
      },
    ];
    setShowCardDrawer(false);
    onSendPrompt(
      'Doğrulama kartını çektim; iyi ya da kötü kesin gerçeği sade dille söyle.',
      'tarot',
      drawn
    );
  };

  const openInlineLove = () => {
    hapticTick();
    playAstrolabeTick('house');
    setShowCardDrawer(false);
    setShowMobileBento(false);
    setShowMobileQuestions(false);
    setShowLoveDrawer((prev) => !prev);
  };

  const handlePickInlineCard = (card: TarotCard) => {
    if (pickedCards.some((c) => c.card.id === card.id) || pickedCards.length >= targetCardCount) {
      return;
    }

    playTarotCardChime(pickedCards.length);
    const spread =
      targetCardCount === 1
        ? TAROT_SPREADS.find((s) => s.id === 'single') || TAROT_SPREADS[0]
        : TAROT_SPREADS.find((s) => s.id === 'past_present_future') || TAROT_SPREADS[2];

    const pos = spread.positions[pickedCards.length] || spread.positions[0];
    const next: DrawnCardState[] = [
      ...pickedCards,
      {
        card,
        isReversed: cryptoRandomBool(0.32),
        position: pos,
        isFlipped: true,
      },
    ];
    setPickedCards(next);

    if (next.length === targetCardCount) {
      setTimeout(() => {
        playOrbChime();
        setShowCardDrawer(false);
        onSendPrompt(
          targetCardCount === 1
            ? 'Tek doğrulama kartını seçtim; haritamla birleştirip kesin gerçeği söyle!'
            : 'Üç Tarot kartı seçtim; gerçek hayatımdaki karşılığını en net şekilde söyle!',
          'tarot',
          next
        );
      }, 950);
    }
  };

  /** Coordinates for the typed partner place, or null when it has no exact match. */
  const resolvePartnerLocation = async (): Promise<LocationCoordinates | null> => {
    const typed = partnerLocQuery.trim();
    if (typed === formatLocationDisplay(partnerLocation)) return partnerLocation;
    const parts = typed.replace(/\s*\([^)]*\)\s*$/, '').split(',').map((p) => p.trim()).filter(Boolean);
    return parts.length > 1
      ? resolveTypedLocation(partnerLocation, parts[1], parts[0])
      : resolveTypedLocation(partnerLocation, parts[0] ?? '');
  };

  const handleLoveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isThinking || isResolvingPartnerLoc) return;
    setPartnerLocError(null);
    setIsResolvingPartnerLoc(true);
    const location = await resolvePartnerLocation();
    setIsResolvingPartnerLoc(false);
    if (!location) {
      setPartnerLocError('Bu yerin konumunu bulamadım. “İlçe, şehir” biçiminde yaz veya listeden seç.');
      return;
    }
    setPartnerLocation(location);
    setPartnerLocQuery(formatLocationDisplay(location));
    setShowPartnerLocDropdown(false);
    playOrbChime();
    const partnerInput: BirthInput = {
      name: partnerName.trim() || 'Aklımdaki Kişi',
      birthDate: partnerDate,
      birthTime: partnerUnknownTime ? '12:00' : partnerTime || '12:00',
      location,
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
      timeUnknown: partnerUnknownTime,
    };
    const report = buildSynastryNarrative(birthInput, partnerInput);
    onSetSynastry(report);
    setShowLoveDrawer(false);
    onChangeTab('chat');
    onSendPrompt(
      `${report.personBName} ile ilişkimiz yürür mü yoksa birbirimizi yıpratır mıyız? Haritalarımızın gerçek uyumunu ve risklerini acımadan söyle.`,
      'love',
      undefined,
      report.promptSummary
    );
  };

  const handleStartNotableSynastry = (notable: NotableProfileEntry) => {
    if (isThinking) return;
    playOrbChime();
    const report = buildSynastryNarrative(birthInput, notable.input);
    onSetSynastry(report);
    onChangeTab('chat');
    onSendPrompt(
      `Haritamı ünlü ${notable.name} ile yan yana koydum. Neden bu kadar benziyoruz veya nerede çatışırız? Kısa ve net yorumla.`,
      'love',
      undefined,
      report.promptSummary
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isThinking) return;
    playOrbChime();
    setInputValue('');
    onSendPrompt(trimmed);
  };

  /** The last answer given under a message, or null when its question was passed over. */
  const [lifeReply, setLifeReply] = useState<{ msgId: string; answer: string | null } | null>(null);

  const lastAsked = messages.filter((m) => m.sender === 'user').at(-1)?.text;
  const wasDetailed = lastAsked?.startsWith(DETAIL) ?? false;

  const renderLifeQuestion = (msg: OracleMessage) => {
    const asked = messages.filter((m) => m.sender === 'user').at(-1)?.text;
    if (lifeReply?.msgId === msg.id) {
      if (lifeReply.answer === null) return null;
      return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4EFE0]/6 p-4" aria-live="polite">
          <p className="text-sm leading-relaxed text-[#EDE7D8]">“{lifeReply.answer}” Not aldım, bundan sonra buna göre okurum.</p>
          {asked && (
            <button
              type="button"
              onClick={() => onSendPrompt(`${lifeReply.answer}. ${ASK_AGAIN} ${asked.split(ASK_AGAIN).at(-1)!.trim()}`)}
              className="min-h-11 px-4 rounded-full bg-[#D4AF37] text-sm font-bold text-[#060A0E] cursor-pointer"
            >
              Buna göre yeniden bak
            </button>
          )}
        </div>
      );
    }
    const question = msg.askPerson ?? nextQuestion(asked);
    if (!question) return null;
    return (
      <div className="rounded-2xl bg-[#F4EFE0]/6 p-4">
        <AskAboutYou
          key={question.id}
          question={question}
          onAnswer={(q, answer) => {
            onAnswerLife(q, answer);
            setLifeReply({ msgId: msg.id, answer });
          }}
          onSkip={(q) => {
            onSkipLife(q);
            setLifeReply({ msgId: msg.id, answer: null });
          }}
        />
      </div>
    );
  };

  const handleQuickReply = (replyText: string) => {
    if (isThinking) return;
    const lower = replyText.toLowerCase();
    if (lower.includes('tek kart') || lower.includes('teyit')) {
      openInlineTarot(1);
      return;
    }
    if (lower.includes('kart çek') || lower.includes('tarot')) {
      openInlineTarot(3);
      return;
    }
    if ((lower.includes('uyum') && lower.includes('bak')) || lower.includes('synastry')) {
      openInlineLove();
      return;
    }
    playOrbChime();
    let nextHorizon: OracleTimeHorizon | undefined;
    if (lower.includes('geçen') || lower.includes('geçmiş')) nextHorizon = 'past';
    else if (lower.includes('bugün') || lower.includes('hafta')) nextHorizon = 'today';
    else if (lower.includes('gelecek') || lower.includes('bu ay') || lower.includes('bu yıl'))
      nextHorizon = 'future';
    else if (lower.includes('sınav') || lower.includes('alışkanlık') || lower.includes('karm'))
      nextHorizon = 'karma';
    else if (lower.includes('aşk') || lower.includes('kalp') || lower.includes('eski'))
      nextHorizon = 'love';
    else if (lower.includes('iş') || lower.includes('kariyer') || lower.includes('para'))
      nextHorizon = 'career';

    onSendPrompt(replyText, nextHorizon);
  };

  const handleSaveOraclePrediction = (msg: OracleMessage) => {
    playOrbChime();
    const cue = msg.predictionCue?.trim() || msg.text.slice(0, 180).trim();
    const days = msg.predictionDaysAhead && msg.predictionDaysAhead > 0 ? msg.predictionDaysAhead : 7;
    onAddReminder({
      title: msg.activeFocus?.aspectLabel
        ? `Fal Notu · ${msg.activeFocus.aspectLabel}`
        : 'Müneccime Tahmini',
      predictionText: cue,
      dueDate: computeDueDateIso(days),
      timeframeLabel: days <= 2 ? 'Bugün / Yarın' : days <= 8 ? 'Bu Hafta' : 'Önümüzdeki Günler',
      source: 'oracle',
    });
    setSavedOracleMsgIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  // The yearly house needs the ascendant; without a birth time the personal year number is used.
  const yearDoorPlain = dossier.isTimeApproximate
    ? dossier.signals.numerology[0].story
    : YEAR_DOOR_PLAIN[dossier.hellenisticProfile.profection.profectedHouse];

  const renderPlainLifeLedger = () => (
    <div className="glass-panel rounded-2xl divide-y divide-[#D4AF37]/12 overflow-hidden">
      <section className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[#F2D680]">
            Bu Yıl Açılan Ana Kapı
          </span>
          <button
            type="button"
            disabled={isThinking}
            onClick={() => {
              playOrbChime();
              onChangeTab('chat');
              onSendPrompt(
                'Bu yıl hayatımda açılan ana kapı benim için gerçek hayatta ne demek? İş, para ve aşkta başıma ne gelir, kısa ve net söyle.',
                'future'
              );
            }}
            className="text-[13px] font-semibold text-[#7FD6CB] hover:text-[#F2D680] flex items-center gap-0.5 cursor-pointer"
          >
            <span>Sor</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[13px] text-[#E5DFD0] leading-relaxed">{yearDoorPlain}</p>
      </section>

      <section className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-retro text-sm font-bold text-[#F4EFE0] truncate">
            {dossier.numerologyArchetype}
          </span>
          <button
            type="button"
            onClick={() => {
              playOrbChime();
              onChangeTab('chat');
              onResetSession();
            }}
            className="text-[13px] text-[#9AA2A5] hover:text-[#F2D680] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Tazele</span>
          </button>
        </div>

        <dl className="grid grid-cols-3 gap-2 py-2 border-y border-[#D4AF37]/12 text-[13px]">
          <div>
            <dt className="text-[#8F9699]">Güneş</dt>
            <dd className="font-semibold text-[#F4EFE0] truncate">{dossier.sunSignTr}</dd>
          </div>
          <div>
            <dt className="text-[#8F9699]">Ay</dt>
            <dd className="font-semibold text-[#F4EFE0] truncate">{dossier.moonSignTr}</dd>
          </div>
          <div>
            <dt className="text-[#8F9699]">Yükselen</dt>
            <dd className="font-semibold text-[#F2D680] truncate">
              {dossier.isTimeApproximate ? 'Belirsiz' : dossier.ascendantSignTr}
            </dd>
          </div>
        </dl>

        <p className="text-[13px] text-[#B9B2A0] leading-relaxed">
          {dossier.shadowWarnings[0] || dossier.numerologySummary}
        </p>

        <div className="text-[13px] text-[#7FD6CB] font-medium flex flex-wrap gap-x-2">
          <span>HD: {dossier.isTimeApproximate ? 'Belirsiz' : dossier.humanDesign.energyType}</span>
          <span>·</span>
          <span>Tip {dossier.enneagram.type}w{dossier.enneagram.wing}</span>
          {dossier.ebced.letters.length > 0 && (
            <>
              <span>·</span>
              <span className="font-mono">Ebced {dossier.ebced.kebirTotal}</span>
            </>
          )}
        </div>
      </section>

      {activeSynastry && (
        <section className="p-4 space-y-2 bg-[#312E81]/18">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[13px] font-semibold text-[#F2D680] block">
                Uyum · {activeSynastry.personAName} &amp; {activeSynastry.personBName}
              </span>
              <h4 className="font-retro text-sm font-bold text-[#F4EFE0]">
                {activeSynastry.headline}
              </h4>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onShareCard && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTick();
                    onShareCard({
                      kind: 'synastry',
                      kicker: `${activeSynastry.personAName} × ${activeSynastry.personBName}`,
                      headline: activeSynastry.headline,
                      body: activeSynastry.chemistrySummary,
                      accentColor: '#F0B088',
                    });
                  }}
                  aria-label="Uyum kartını paylaş"
                  className="text-[#F2D680] hover:text-[#FFF8E3] cursor-pointer p-1"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSetSynastry(null)}
                aria-label="İlişki modundan çık"
                className="text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-[13px] text-[#B9B2A0] leading-relaxed">{activeSynastry.chemistrySummary}</p>
        </section>
      )}
    </div>
  );

  return (
    <div className="space-y-0 sm:space-y-3">
      {/* Desktop Top Navigation Tabs (>= lg) — Exact Requested Order: Fal, Harita, Zaman, Sistem, Ünlü, Arşiv */}
      <nav
        role="tablist"
        aria-label="Çalışma Alanı Sekmeleri"
        className="hidden lg:flex items-center justify-between gap-2 p-1.5 glass-panel rounded-2xl"
      >
        <div className="flex items-center gap-1.5 flex-1 overflow-x-auto no-scrollbar">
          {PRIMARY_WORKSPACE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const badge = tab.id === 'archive' && archiveRecords.length > 0 ? archiveRecords.length : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  hapticTick();
                  playAstrolabeTick('house');
                  onChangeTab(tab.id);
                }}
                className={`h-11 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap border ${
                  isActive
                    ? 'bg-gradient-to-r from-[#D4AF37] to-[#B89226] text-[#060A0E] border-[#F2D680] shadow-[0_0_18px_-4px_rgba(212,175,55,0.6)]'
                    : 'bg-transparent border-transparent text-[#B9B2A0] hover:text-[#F4EFE0] hover:bg-[#D4AF37]/10'
                }`}
              >
                <img
                  src={tab.imgSrc}
                  alt={tab.desktopLabel}
                  referrerPolicy="no-referrer"
                  className={`w-6 h-6 rounded-md object-cover border ${
                    isActive ? 'border-[#060A0E]/45' : 'border-[#D4AF37]/30 opacity-90'
                  }`}
                />
                <span>{tab.desktopLabel}</span>
                {badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[13px] font-bold leading-none ${
                      isActive ? 'bg-[#060A0E] text-[#F2D680]' : 'bg-[#D4AF37]/20 text-[#F2D680]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* TAB 2: Harita (Dynamic Natal Chart + Time-Scrubber + Bottom Sheet) */}
      {activeTab === 'stage' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
            <div className="lg:col-span-7">
              <FortuneTellerStage
                readsPerson
                dossier={dossier}
                mood={mood}
                horizon={horizon}
                activeFocus={activeFocus}
                activeCards={activeCards}
                activeSynastry={activeSynastry}
                isThinking={isThinking}
                isSpeaking={isSpeaking}
                onAskAboutPlacement={(text, h) => {
                  onChangeTab('chat');
                  onSendPrompt(text, h || 'overview');
                }}
                onTouchOrb={() => {
                  onChangeTab('chat');
                  onSendPrompt(
                    'Haritamda henüz konuşmadığımız bir alanı tara; gizli risk veya fırsat neyse kısa ve net söyle.',
                    'overview'
                  );
                }}
                onStopSpeaking={onStopSpeaking}
              />
            </div>
            <div className="lg:col-span-5 space-y-4 px-2.5 sm:px-0 pb-4 lg:pb-0">
              <CosmicBentoWidgets
                onOpenToday={() => onChangeTab('today')}
                dossier={dossier}
                birthDate={birthInput.birthDate}
                onAskDailyCard={(name, meaning) => {
                  onChangeTab('chat');
                  onSendPrompt(`Günün kartım "${name}" (${meaning}) çıktı. Haritamla birleştirip bugünkü net gerçeği 2-3 kısa cümlede söyle.`, 'today');
                }}
                onOpenSynastry={() => {
                  onChangeTab('chat');
                  openInlineLove();
                }}
                onShareCard={onShareCard}
              />
              {renderPlainLifeLedger()}
            </div>
          </div>
        </Suspense>
      )}

      <ErrorBoundary resetKey={activeTab}>
      {activeTab === 'today' && (
        <TodayView
          key={`${birthInput.name}|${birthInput.birthDate}`}
          {...todayProps}
          nextQuestion={nextQuestion}
          onAnswerLife={onAnswerLife}
          onSkipLife={onSkipLife}
          dossier={dossier}
          input={birthInput}
          reminders={reminders}
          records={archiveRecords}
          onAsk={(question) => {
            onChangeTab('chat');
            onSendPrompt(question);
          }}
          onOpenChat={() => onChangeTab('chat')}
          onOpenDays={(topic) => openAnalysis('days', topic)}
          onShare={(payload) => onShareCard?.(payload)}
        />
      )}

      {/* TAB 3: Tarot Life Reading */}
      {activeTab === 'tarot' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <TarotLifeReadingView
            birthInput={birthInput}
            dossier={dossier}
            archiveRecords={archiveRecords}
            reminders={reminders}
            isSpeaking={isSpeaking}
            onSpeakText={onSpeakMessage}
            onStopSpeaking={onStopSpeaking}
            onContinueInChat={(prompt, drawnCards) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'tarot', drawnCards);
            }}
          />
        </Suspense>
      )}

      {/* TAB 4: Zamanlar + Ayna Ayna Söyle Bana */}
      {activeTab === 'timeline' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <TimeframesView
            birthInput={birthInput}
            dossier={dossier}
            archiveRecords={archiveRecords}
            reminders={reminders}
            isThinking={isThinking}
            isSpeaking={isSpeaking}
            onSpeakText={onSpeakMessage}
            onStopSpeaking={onStopSpeaking}
            onShareCard={onShareCard}
            onAddReminder={(params) => onAddReminder(params)}
            onAskOracle={(prompt) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'future');
            }}
          />
        </Suspense>
      )}

      {activeTab === 'analysis' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <AnalysisView
            key={`${birthInput.name}|${birthInput.birthDate}|${birthInput.birthTime}`}
            input={birthInput}
            dossier={dossier}
            people={people}
            view={subViews.analysis}
            onView={(analysis) => onOpenView({ analysis })}
            topic={dayTopic}
            onTopic={setDayTopic}
            actions={{
              isThinking,
              onAsk: (question, facts, askHorizon) => {
                onChangeTab('chat');
                onSendPrompt(question, askHorizon ?? 'overview', undefined, undefined, facts);
              },
              onShare: (payload) => onShareCard?.(payload),
              onRemind: ({ title, text, date }) =>
                onAddReminder({
                  title,
                  predictionText: text,
                  dueDate: computeDueDateIso((date.getTime() - Date.now()) / 86400000),
                  timeframeLabel: 'Yol haritası',
                  source: 'timeframe',
                }),
              onOpenTab: onChangeTab,
              onRemember: onRememberReading,
            }}
          />
        </Suspense>
      )}

      {/* TAB 4: 10 Sistem */}
      {activeTab === 'systems' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <SystemsHubView
            view={subViews.systems}
            onView={(systems) => onOpenView({ systems })}
            birthInput={birthInput}
            dossier={dossier}
            pulse={todayProps.pulse}
            isThinking={isThinking}
            onEnneagramUpdated={() => onEnneagramUpdated?.()}
            onEditBirth={onEditBirth}
            onAskOracle={(prompt, facts) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'overview', undefined, undefined, facts);
            }}
          />
        </Suspense>
      )}

      {/* TAB 5: Ünlü Kader İkizin */}
      {activeTab === 'magazine' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <MagazineTwinsView
            birthInput={birthInput}
            dossier={dossier}
            isThinking={isThinking}
            onStartNotableSynastry={handleStartNotableSynastry}
            onShareCard={onShareCard}
            onAskOracle={(prompt, facts) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'overview', undefined, undefined, facts);
            }}
          />
        </Suspense>
      )}

      {activeTab === 'dreams' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <DreamView
            key={`${birthInput.name}|${birthInput.birthDate}`}
            dossier={dossier}
            records={archiveRecords}
            isThinking={isThinking}
            onTell={onTellDream}
            onDelete={onDeleteArchiveRecord}
            onAsk={(question, facts) => {
              onChangeTab('chat');
              onSendPrompt(question, 'overview', undefined, undefined, facts);
            }}
          />
        </Suspense>
      )}

      {/* TAB 6 (LAST): Arşiv */}
      {activeTab === 'archive' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <ArchiveView
            birthInput={birthInput}
            dossier={dossier}
            records={archiveRecords}
            isThinking={isThinking}
            onDeleteRecord={onDeleteArchiveRecord}
            onClearArchive={onClearArchive}
            onAskOracle={(prompt) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'today');
            }}
            onSavePredictionFromArchive={(rec) => {
              onAddReminder({
                title: rec.topicLabel ? `Arşiv · ${rec.topicLabel}` : 'Arşiv Tahmini',
                predictionText: rec.predictionCue || rec.answer.slice(0, 160),
                dueDate: rec.predictionDueDate || computeDueDateIso(7),
                timeframeLabel: 'Arşivden Aktarım',
                source: 'oracle',
              });
              onChangeTab('reminders');
            }}
          />
        </Suspense>
      )}

      {/* Reminders (accessible from Navbar Bell icon & Timeframes & Archive) */}
      {activeTab === 'reminders' && (
        <Suspense fallback={<TabLoadingFallback />}>
          <RemindersView
            input={birthInput}
            reminders={reminders}
            isThinking={isThinking}
            onAddReminder={(params) => onAddReminder(params)}
            onResolveReminder={onResolveReminder}
            onSnoozeReminder={onSnoozeReminder}
            onDeleteReminder={onDeleteReminder}
            onAskOracle={(prompt) => {
              onChangeTab('chat');
              onSendPrompt(prompt, 'today');
            }}
          />
        </Suspense>
      )}
      {activeTab !== 'chat' && activeTab !== 'analysis' && activeTab !== 'dreams' && (
        <Suspense fallback={null}>
          <AnalysisLink tab={activeTab} input={birthInput} dossier={dossier} onOpen={openAnalysis} />
        </Suspense>
      )}
      </ErrorBoundary>

      {/* TAB 1: Fal Odası (Full-Screen Mobile Chat + Interactive Haptic Tarot Fan + Bento Widgets) */}
      {activeTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Desktop Left Column: Glassmorphism Bento-Grid + Summary */}
          <aside className="hidden lg:block lg:col-span-5 space-y-4 lg:sticky lg:top-16">
            <CosmicBentoWidgets
              onOpenToday={() => onChangeTab('today')}
              dossier={dossier}
              birthDate={birthInput.birthDate}
              onAskDailyCard={(name, meaning) =>
                onSendPrompt(
                  `Günün kartım "${name}" (${meaning}) çıktı. Haritamla birleştirip bugünkü net gerçeği 2-3 kısa cümlede söyle.`,
                  'today'
                )
              }
              onOpenSynastry={openInlineLove}
              onOpenChart={() => onChangeTab('stage')}
              onShareCard={onShareCard}
            />
            {renderPlainLifeLedger()}
            <Suspense fallback={null}>
              <AnalysisLink tab="chat" input={birthInput} dossier={dossier} onOpen={openAnalysis} />
            </Suspense>
          </aside>

          {/* Main Full-Height Dark Glass Chat Salon (NO top identity strip!) */}
          <section className="lg:col-span-7 glass-panel sm:rounded-2xl overflow-hidden flex flex-col h-[calc(100dvh-116px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] sm:h-[calc(100dvh-140px)] lg:h-auto lg:min-h-[700px] lg:max-h-[860px]">
            {/* Compact Single-Row Salon Header */}
            <div className="border-b border-[#D4AF37]/16 bg-[#071016]/75 shrink-0">
              <div className="px-2.5 sm:px-4 h-15 flex items-center justify-between gap-1.5">
                <div className="hidden sm:flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4AF37]/75 shrink-0">
                    <img
                      src={collageOracleMuseImg}
                      alt="Müneccime Zümrüt"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top scale-125"
                    />
                  </div>
                  <span className="font-retro text-sm font-semibold text-[#F4EFE0] truncate">
                    Müneccime
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-1 sm:flex-none [&>button]:flex-1 [&>button]:justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTick();
                      setShowMobileQuestions(false);
                      setShowCardDrawer(false);
                      setShowLoveDrawer(false);
                      setShowMobileBento((p) => !p);
                    }}
                    className={`lg:hidden h-11 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1 border cursor-pointer ${
                      showMobileBento
                        ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                        : 'bg-[#0D171E] text-[#F2D680] border-[#D4AF37]/25'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Özet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticTick();
                      setShowMobileBento(false);
                      setShowCardDrawer(false);
                      setShowLoveDrawer(false);
                      setShowMobileQuestions((prev) => !prev);
                    }}
                    className={`lg:hidden h-11 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1 border cursor-pointer ${
                      showMobileQuestions
                        ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                        : 'bg-[#0D171E] text-[#F4EFE0] border-[#D4AF37]/20'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>Soru</span>
                  </button>

                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={openInlineLove}
                    className={`h-11 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1 border cursor-pointer disabled:opacity-45 ${
                      showLoveDrawer
                        ? 'bg-[#1F8A82] text-[#060A0E] border-[#7FD6CB]'
                        : 'bg-[#0D171E] text-[#F4EFE0] border-[#D4AF37]/20 hover:border-[#2AA39A]/55'
                    }`}
                  >
                    <Heart className="w-4 h-4 text-[#F0B088]" />
                    <span>Uyum</span>
                  </button>

                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => openInlineTarot(3)}
                    className={`h-11 px-3.5 rounded-full text-[13px] font-semibold flex items-center gap-1 border cursor-pointer disabled:opacity-45 ${
                      showCardDrawer
                        ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                        : 'bg-[#0D171E] text-[#F2D680] border-[#D4AF37]/30 hover:bg-[#D4AF37]/15'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                    <span>Tarot</span>
                  </button>
                </div>
              </div>

              {/* Mobile Collapsible Bento-Grid Summary Drawer */}
              {showMobileBento && (
                <div className="lg:hidden px-2.5 pb-2.5 pt-1 border-t border-[#D4AF37]/12">
                  <CosmicBentoWidgets
                    onOpenToday={() => onChangeTab('today')}
                    dossier={dossier}
                    birthDate={birthInput.birthDate}
                    onAskDailyCard={(name, meaning) => {
                      setShowMobileBento(false);
                      onSendPrompt(
                        `Günün kartım "${name}" (${meaning}) çıktı. Haritamla birleştirip bugünkü net gerçeği 2-3 kısa cümlede söyle.`,
                        'today'
                      );
                    }}
                    onOpenSynastry={openInlineLove}
                    onOpenChart={() => {
                      setShowMobileBento(false);
                      onChangeTab('stage');
                    }}
                    onShareCard={onShareCard}
                  />
                  <Suspense fallback={null}>
                    <AnalysisLink tab="chat" input={birthInput} dossier={dossier} onOpen={openAnalysis} />
                  </Suspense>
                </div>
              )}

              {/* Question Categories & Quick Deck */}
              <div
                className={`${
                  showMobileQuestions ? 'block' : 'hidden lg:block'
                } px-2.5 sm:px-4 pb-2.5 pt-1.5 space-y-1.5 border-t border-[#D4AF37]/10`}
              >
                <div
                  role="tablist"
                  aria-label="Soru Kategorileri"
                  className="flex overflow-x-auto no-scrollbar gap-1"
                >
                  {QUESTION_CATEGORIES.map((cat) => {
                    const isActive = activeQuestionCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          hapticTick();
                          setActiveQuestionCat(cat.id);
                        }}
                        className={`h-11 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#D4AF37] text-[#060A0E]'
                            : 'bg-[#0C161D] text-[#9AA2A5] hover:text-[#F4EFE0] border border-[#D4AF37]/14'
                        }`}
                      >
                        {cat.title}
                      </button>
                    );
                  })}
                </div>

                <div className="flex overflow-x-auto no-scrollbar gap-1.5 sm:flex-wrap sm:overflow-visible">
                  {visibleQuestions.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      disabled={isThinking}
                      onClick={() => {
                        playOrbChime();
                        setShowMobileQuestions(false);
                        onSendPrompt(q.label, q.horizon, undefined, undefined, `${QUESTION_NOTE} ${q.prompt}`);
                      }}
                      className={`min-h-11 px-4 rounded-full text-sm font-medium border whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 transition-colors ${
                        q.isPersonalized
                          ? 'bg-[#0F1E1C] text-[#F2D680] border-[#D4AF37]/30 hover:bg-[#D4AF37] hover:text-[#060A0E]'
                          : 'bg-[#0A131A] text-[#B9B2A0] border-[#D4AF37]/14 hover:border-[#D4AF37]/40 hover:text-[#F4EFE0]'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Due Reminder Alert Strip */}
            {dueReminders.length > 0 && (
              <div className="px-3.5 py-2 bg-[#D4AF37]/12 border-b border-[#D4AF37]/25 flex items-center justify-between gap-2 text-[13px] shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <BellRing className="w-3.5 h-3.5 text-[#F2D680] shrink-0" />
                  <span className="text-[#F4EFE0] truncate">
                    Günü gelen <strong>{dueReminders.length}</strong> tahminin var — tuttu mu?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab('reminders')}
                  className="h-11 px-3.5 rounded-full bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Kontrol Et
                </button>
              </div>
            )}

            {/* Consultation Thread */}
            <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-3.5 sm:py-5 space-y-4">
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => {
                  const isLastOracle = msg.sender === 'oracle' && idx === messages.length - 1;
                  const isThisSpeaking = isSpeaking && speakingMsgId === msg.id;
                  const isSaved = Boolean(savedOracleMsgIds[msg.id]);

                  if (msg.sender === 'user') {
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16 }}
                        className="flex justify-end"
                      >
                        <div className="max-w-[85%] bg-gradient-to-br from-[#0F766E]/65 to-[#065F46]/65 text-[#F4EFE0] border border-[#2AA39A]/35 rounded-2xl rounded-tr-sm px-3.5 py-2 text-sm leading-relaxed shadow-md">
                          {msg.text}
                        </div>
                      </motion.div>
                    );
                  }

                  const speechPayload = msg.teaserQuestion
                    ? `${msg.text}. ${msg.teaserQuestion}`
                    : msg.text;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-2.5"
                    >
                      <div
                        className={
                          msg.isError
                            ? 'rounded-2xl p-4 border bg-[#F0B088]/12 border-[#F0B088]/45 text-[#F0B088]'
                            : isLastOracle
                            ? 'glass-card rounded-2xl p-4 sm:p-5 border-[#D4AF37]/42 shadow-[0_14px_38px_-18px_rgba(212,175,55,0.28)]'
                            : 'px-1 py-3 border-b border-[#D4AF37]/12'
                        }
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-[#D4AF37]/14">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-retro text-sm font-semibold text-[#F2D680] whitespace-nowrap">
                              Müneccime
                            </span>
                            {msg.activeFocus?.aspectLabel && (
                              <span className="text-[13px] text-[#9AA2A5] truncate">
                                · {msg.activeFocus.aspectLabel}
                              </span>
                            )}
                          </div>

                          {!msg.isError && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={isSaved}
                                onClick={() => handleSaveOraclePrediction(msg)}
                                className={`h-11 px-3.5 rounded-full text-[13px] font-medium flex items-center gap-1 cursor-pointer ${
                                  isSaved
                                    ? 'text-[#7FD6CB] bg-[#1F8A82]/15'
                                    : 'text-[#9AA2A5] hover:text-[#F2D680] hover:bg-[#D4AF37]/10'
                                }`}
                              >
                                {isSaved ? <Check className="w-3 h-3" /> : <BellPlus className="w-3 h-3" />}
                                <span className="hidden sm:inline">{isSaved ? 'Takipte' : 'Hatırlat'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  isThisSpeaking
                                    ? onStopSpeaking()
                                    : onSpeakMessage(msg.id, speechPayload)
                                }
                                className="h-11 px-3.5 rounded-full text-[13px] font-medium text-[#9AA2A5] hover:text-[#F2D680] hover:bg-[#D4AF37]/10 flex items-center gap-1 cursor-pointer"
                              >
                                {isThisSpeaking ? (
                                  <>
                                    <VolumeX className="w-3 h-3 text-[#F0B088]" />
                                    <span className="text-[#F0B088]">Sustur</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3 h-3" />
                                    <span>Dinle</span>
                                  </>
                                )}
                              </button>
                              {!msg.isLocal && !msg.isStreaming && <ReportAnswer answer={msg.text} />}
                            </div>
                          )}
                        </div>

                        {msg.drawnCards && msg.drawnCards.length > 0 && (
                          <div
                            className={
                              msg.drawnCards.length === 1
                                ? 'flex justify-center mb-4'
                                : 'flex overflow-x-auto no-scrollbar gap-2.5 pb-1 mb-4 sm:grid sm:grid-cols-3'
                            }
                          >
                            {msg.drawnCards.map((dc, cIdx) => (
                              <button
                                key={dc.card.id}
                                type="button"
                                onClick={() => {
                                  playTarotCardChime(cIdx);
                                  setInspectedChatCard(dc);
                                }}
                                className="glass-card p-3 rounded-xl flex flex-col items-center text-center gap-2 cursor-pointer hover:border-[#D4AF37]/60 shrink-0 min-w-[144px] sm:min-w-0"
                              >
                                <span className="text-[13px] font-semibold text-[#F2D680]">
                                  {dc.position.titleTr}
                                </span>
                                <TarotCardVisual
                                  card={dc.card}
                                  isReversed={dc.isReversed}
                                  foilShimmer
                                  size={msg.drawnCards!.length === 1 ? 'lg' : 'sm'}
                                />
                                <span className="font-retro text-[13px] text-[#F4EFE0]">
                                  {dc.card.nameTr}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="space-y-2.5 text-sm sm:text-[15px] text-[#EDE7D8] leading-[1.72] max-w-prose">
                          {msg.text.split('\n\n').map((para, pIdx, arr) => (
                            <p
                              key={pIdx}
                              className={
                                pIdx === 0 && !msg.isError
                                  ? 'first-letter:font-retro first-letter:italic first-letter:text-3xl first-letter:font-bold first-letter:text-[#F2D680] first-letter:float-left first-letter:mr-2 first-letter:leading-[0.88] first-letter:mt-0.5'
                                  : undefined
                              }
                            >
                              {para}
                              {msg.isStreaming && pIdx === arr.length - 1 && (
                                <span
                                  aria-hidden="true"
                                  className="inline-block w-1.5 h-4 bg-[#F2D680] ml-1 align-middle animate-pulse"
                                />
                              )}
                            </p>
                          ))}
                        </div>

                        {msg.basis && !msg.isStreaming && (
                          <details className="mt-3 text-[13px] text-[#9AA2A5]">
                            <summary className="cursor-pointer text-[#F2D680] font-semibold">
                              Bu yorum neye dayanıyor?
                            </summary>
                            <ul className="mt-1.5 space-y-1 list-disc pl-4">
                              {msg.basis.split(' | ').map((line) => (
                                <li key={line}>{line}</li>
                              ))}
                            </ul>
                          </details>
                        )}

                        {msg.isLocal && (
                          <div className="mt-4 flex items-center justify-between gap-3 text-[13px] text-[#9AA2A5]">
                            <span>{msg.localNotice}</span>
                            {isLastOracle && (
                              <button
                                type="button"
                                disabled={isThinking}
                                onClick={onRetryLast}
                                className="h-11 px-3 shrink-0 rounded-lg border border-[#D4AF37]/35 text-[#F2D680] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Tekrar Dene
                              </button>
                            )}
                          </div>
                        )}

                        {msg.teaserQuestion && (
                          <div className="mt-4 border-y border-[#D4AF37]/30 py-2.5 px-2 bg-[#D4AF37]/6">
                            <p className="font-retro text-sm text-[#F2D680] leading-relaxed">
                              “{msg.teaserQuestion}”
                            </p>
                          </div>
                        )}

                        {isLastOracle && msg.tarotConfirmationNeeded && !isThinking && (
                          <div className="mt-3.5 pt-3 border-t border-[#D4AF37]/16 space-y-2">
                            <p className="text-[13px] text-[#F0B088]">
                              {msg.tarotConfirmationReason ||
                                'Haritada iki yönlü sinyal var; kesin karar için tek kart seç.'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => openInlineTarot(1)}
                                className="h-11 px-3.5 rounded-full bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold cursor-pointer"
                              >
                                Yelpazeden Kart Seç
                              </button>
                              <button
                                type="button"
                                onClick={handleAutoSingleTarotConfirm}
                                className="h-11 px-3.5 rounded-lg bg-[#0D1A1C] border border-[#D4AF37]/35 text-[#F4EFE0] text-[13px] font-semibold cursor-pointer"
                              >
                                Küre Çeksin
                              </button>
                            </div>
                          </div>
                        )}

                        {msg.isError && (
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={onRetryLast}
                              disabled={isThinking}
                              className="h-11 px-3.5 rounded-lg bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Tekrar Dene</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {isLastOracle && !msg.isCare && !msg.isStreaming && !msg.isError && !isThinking && renderLifeQuestion(msg)}

                      {isLastOracle && !msg.isCare && !msg.isStreaming && !msg.isError && !isThinking && (
                        <div className="flex flex-wrap gap-2">
                          {!msg.isLocal && !wasDetailed && (
                            <button
                              type="button"
                              onClick={() => {
                                playOrbChime();
                                onSendPrompt(lastAsked ? `${DETAIL} ${lastAsked}` : `${DETAIL} Bu okumayı aç.`);
                              }}
                              className="min-h-11 px-4 rounded-full bg-[#D4AF37] text-sm font-bold text-[#060A0E] flex items-center gap-1.5 cursor-pointer"
                            >
                              Ayrıntılı anlat
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          )}
                          {msg.suggestedReplies?.map((reply) => (
                            <button
                              key={reply}
                              type="button"
                              onClick={() => handleQuickReply(reply)}
                              className="min-h-11 px-4 rounded-full border border-[#D4AF37]/32 bg-[#0B161B]/80 hover:bg-[#D4AF37] hover:text-[#060A0E] text-left text-sm font-semibold text-[#F2D680] flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <span>{reply}</span>
                              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                            </button>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {isThinking && !messages.some((m) => m.isStreaming) && (
                <div className="glass-card rounded-xl px-3.5 py-3 flex items-center gap-2.5 text-[13px] font-medium text-[#F2D680]">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Haritan ve geçmiş konuşmaların okunuyor...</span>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Interactive Curved Haptic Tarot Card Fan */}
            {showCardDrawer && (
              <InteractiveTarotFan
                deck={shuffledDeck}
                pickedCards={pickedCards}
                targetCount={targetCardCount}
                onChangeTargetCount={(count) => {
                  setPickedCards([]);
                  setTargetCardCount(count);
                }}
                onPickCard={handlePickInlineCard}
                onShuffle={() => {
                  setPickedCards([]);
                  setShuffledDeck(drawFanPool());
                }}
                onClose={() => setShowCardDrawer(false)}
              />
            )}

            {/* Inline 2-Person Synastry Drawer */}
            {showLoveDrawer && (
              <form
                onSubmit={handleLoveSubmit}
                className="p-3.5 sm:p-4 border-t border-[#D4AF37]/25 bg-[#081218]/95 space-y-3 shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-retro text-sm sm:text-base font-bold text-[#F4EFE0]">
                    2 Kişi Uyum Testi
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowLoveDrawer(false)}
                    className="text-[13px] font-semibold text-[#9AA2A5] hover:text-[#F2D680] cursor-pointer"
                  >
                    Kapat
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {NOTABLE_PROFILES.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setPartnerName(n.name);
                        setPartnerDate(n.input.birthDate);
                        setPartnerTime(n.input.birthTime);
                        setPartnerUnknownTime(Boolean(n.input.timeUnknown));
                        setPartnerLocation(n.input.location);
                        setPartnerLocError(null);
                        setPartnerLocQuery(formatLocationDisplay(n.input.location));
                      }}
                      className="px-2.5 h-7 rounded-lg border border-[#D4AF37]/22 bg-[#0D1A1F] hover:border-[#2AA39A] text-[13px] text-[#F4EFE0] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {n.name}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Karşı tarafın adı"
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    required
                    className="bg-[#060B10] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
                  />

                  <div className="relative" ref={partnerDropdownRef}>
                    <input
                      type="text"
                      value={partnerLocQuery}
                      onFocus={() => setShowPartnerLocDropdown(true)}
                      onChange={(e) => {
                        setPartnerLocQuery(e.target.value);
                        setPartnerLocError(null);
                        setShowPartnerLocDropdown(true);
                      }}
                      placeholder="İlçe ve şehir (ör. Kadıköy, İstanbul)"
                      className="w-full bg-[#060B10] border border-[#D4AF37]/22 rounded-xl pl-3 pr-9 h-10 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9AA2A5] pointer-events-none">
                      {isSearchingPartnerLoc ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37]" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                    </div>
                    {showPartnerLocDropdown && (
                      <div className="absolute z-30 left-0 right-0 bottom-full mb-1 max-h-40 overflow-y-auto rounded-xl bg-[#0B141A] border border-[#D4AF37]/35 shadow-2xl divide-y divide-[#D4AF37]/10">
                        {partnerLocResults.map((loc, idx) => (
                          <button
                            key={`${loc.city}_${loc.district || ''}_${idx}`}
                            type="button"
                            onClick={() => {
                              setPartnerLocation(loc);
                              setPartnerLocError(null);
                              setPartnerLocQuery(formatLocationDisplay(loc));
                              setShowPartnerLocDropdown(false);
                            }}
                            className="w-full text-left px-3 py-2 text-[13px] text-[#F4EFE0] hover:bg-[#D4AF37]/18 cursor-pointer flex items-center justify-between gap-2"
                          >
                            <span className="truncate">{formatLocationDisplay(loc)}</span>
                            <span className="text-[13px] font-mono text-[#7F878B] shrink-0">
                              {formatCoordinatesShort(loc)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <input
                    type="date"
                    value={partnerDate}
                    onChange={(e) => setPartnerDate(e.target.value)}
                    required
                    className="bg-[#060B10] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37]"
                  />

                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={partnerTime}
                      onChange={(e) => setPartnerTime(e.target.value)}
                      disabled={partnerUnknownTime}
                      required={!partnerUnknownTime}
                      className="flex-1 bg-[#060B10] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] disabled:opacity-40 focus:outline-none focus:border-[#D4AF37]"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[13px] text-[#B9B2A0] whitespace-nowrap cursor-pointer">
                      <input
                        type="checkbox"
                        checked={partnerUnknownTime}
                        onChange={(e) => setPartnerUnknownTime(e.target.checked)}
                        className="accent-[#D4AF37]"
                      />
                      <span>Belirsiz</span>
                    </label>
                  </div>
                </div>

                {partnerLocError && (
                  <p role="alert" className="text-[13px] text-[#F0B088] leading-snug">{partnerLocError}</p>
                )}

                <button
                  type="submit"
                  disabled={isThinking || isResolvingPartnerLoc}
                  className="w-full h-11 rounded-xl bg-[#1F8A82] hover:bg-[#2AA39A] text-[#060A0E] text-[13px] font-bold cursor-pointer"
                >
                  Uyum Analizini Başlat
                </button>
              </form>
            )}

            {/* Slim Dark Glass Composer */}
            <form
              onSubmit={handleSubmit}
              className="px-2.5 sm:px-4 py-2 border-t border-[#D4AF37]/16 bg-[#070E14]/90 shrink-0"
            >
              <div className="flex items-center gap-1.5 bg-[#0B151B] border border-[#D4AF37]/26 focus-within:border-[#F2D680] rounded-xl p-1">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Net sorunu sor... (ör. Bu hafta ne olur?)"
                  disabled={isThinking}
                  className="flex-1 bg-transparent px-2.5 h-9 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isThinking}
                  className="px-3.5 h-11 rounded-lg bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-35 whitespace-nowrap shrink-0"
                >
                  <span>Sor</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Zoomed Tarot Lightbox */}
      {inspectedChatCard && (
        <div
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectedChatCard(null)}
        >
          <div
            className="glass-panel rounded-2xl p-5 max-w-md w-full max-h-[90dvh] overflow-y-auto flex flex-col items-center text-center gap-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between border-b border-[#D4AF37]/20 pb-2">
              <span className="text-[13px] font-semibold text-[#F2D680]">
                {inspectedChatCard.position.titleTr}
              </span>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setInspectedChatCard(null)}
                className="text-[#9AA2A5] hover:text-[#F4EFE0] p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <TarotCardVisual
              card={inspectedChatCard.card}
              isReversed={inspectedChatCard.isReversed}
              foilShimmer
              size="xl"
            />
            <div className="space-y-1.5">
              <h4 className="font-retro text-xl font-bold text-[#F4EFE0]">
                {inspectedChatCard.card.nameTr} ({inspectedChatCard.isReversed ? 'Ters' : 'Düz'})
              </h4>
              <p className="text-[13px] text-[#B9B2A0] leading-relaxed">
                {inspectedChatCard.isReversed
                  ? inspectedChatCard.card.reversedMeaning
                  : inspectedChatCard.card.uprightMeaning}
              </p>
              <p className="text-[13px] font-semibold text-[#7FD6CB] pt-1">
                {inspectedChatCard.card.advice}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
