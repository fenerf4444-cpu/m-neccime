import React, { useMemo, useRef, useState } from 'react';
import { useBackToClose } from '../hooks/useBackToClose';
import { ReportAnswer } from './ReportAnswer';
import { buildReadingFocus } from '../services/readingBriefEngine';
import { crisisNote } from '../services/decisionEngine';
import { buildLocalTarotReading } from '../services/localQuestionEngine';
import { motion, AnimatePresence } from 'motion/react';
import { BirthInput, DrawnCardState, FortuneDossier, TarotCard, TarotSpreadConfig } from '../types';
import { TAROT_DECK, TAROT_SPREADS } from '../services/tarotEngine';
import {
  buildDeepSynthesis,
  cryptoRandomBool,
  cryptoShuffle,
} from '../services/deepSynthesisEngine';
import { ArchiveRecord } from '../services/archiveMemoryService';
import { buildPersonAiMemory } from '../services/lifeProfileService';
import { PredictionReminder, buildAccuracyAiCalibration } from '../services/predictionReminderService';
import { fetchSseStream } from '../services/streamingClient';
import { TarotCardVisual } from './TarotCardVisual';
import {
  hapticFlip,
  hapticSelect,
  hapticShuffle,
  hapticTick,
} from '../services/hapticService';
import { playOrbChime, playTarotCardChime } from '../services/ambientAudioService';
import iconTarotImg from '../assets/optimized/nav_icon_tarot.webp';
import {
  Shuffle,
  Sparkles,
  Loader2,
  Volume2,
  VolumeX,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  X,
  Compass,
} from 'lucide-react';

interface TarotLifeReadingResult {
  headline: string;
  overallVerdict: string;
  cardReadings: {
    positionTitle: string;
    cardNameTr: string;
    meaningForUser: string;
    actionCue: string;
  }[];
  natalBridge: string;
  futureTrajectory: string;
  concreteActions: string[];
  warning: string;
}

const LIFE_FULL_SPREAD: TarotSpreadConfig = {
  id: 'life_full_7',
  nameTr: 'Tam Hayat Okuması (7 Kart)',
  cardCount: 7,
  descriptionTr: 'Kimlik, aşk, iş, para, gölge yan, büyük dönüşüm ve yakın gelecek eksenlerinde bütünlüklü hayat okuması.',
  positions: [
    { index: 1, titleTr: 'Kimlik & Şu An', descriptionTr: 'Şu an hayatını yöneten gerçek duruş.' },
    { index: 2, titleTr: 'Aşk & Bağ', descriptionTr: 'İlişki ve kalp alanındaki net enerji.' },
    { index: 3, titleTr: 'İş & Kariyer', descriptionTr: 'Mesleki yön, rekabet ve fırsat.' },
    { index: 4, titleTr: 'Para & Güvenlik', descriptionTr: 'Kazanç, kayıp riski ve maddi akış.' },
    { index: 5, titleTr: 'Gölge & Kör Nokta', descriptionTr: 'Kendine söylemediğin asıl engel.' },
    { index: 6, titleTr: 'Dönüşüm Eşiği', descriptionTr: 'Değişmek zorunda olan kalıp.' },
    { index: 7, titleTr: 'Gelecek Yönü', descriptionTr: 'Mevcut hızda varacağın sonuç.' },
  ],
};

const AVAILABLE_SPREADS: TarotSpreadConfig[] = [
  LIFE_FULL_SPREAD,
  TAROT_SPREADS.find((s) => s.id === 'past_present_future')!,
  TAROT_SPREADS.find((s) => s.id === 'love_relationship')!,
  TAROT_SPREADS.find((s) => s.id === 'career_wealth')!,
  TAROT_SPREADS.find((s) => s.id === 'single')!,
].filter(Boolean);

interface TarotLifeReadingViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  archiveRecords: ArchiveRecord[];
  reminders?: PredictionReminder[];
  isSpeaking: boolean;
  onSpeakText: (msgId: string, text: string) => void;
  onStopSpeaking: () => void;
  onContinueInChat: (prompt: string, drawnCards: DrawnCardState[]) => void;
}

export const TarotLifeReadingView: React.FC<TarotLifeReadingViewProps> = ({
  birthInput,
  dossier,
  archiveRecords,
  reminders = [],
  isSpeaking,
  onSpeakText,
  onStopSpeaking,
  onContinueInChat,
}) => {
  const [selectedSpreadId, setSelectedSpreadId] = useState<string>('past_present_future');
  const [question, setQuestion] = useState<string>('');
  const [deckPool, setDeckPool] = useState<TarotCard[]>(() =>
    cryptoShuffle(TAROT_DECK).slice(0, 9)
  );
  const [pickedCards, setPickedCards] = useState<DrawnCardState[]>([]);
  const [isShuffling, setIsShuffling] = useState<boolean>(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [readingResult, setReadingResult] = useState<TarotLifeReadingResult | null>(null);
  const [streamVerdict, setStreamVerdict] = useState<string>('');
  const [inspectedCard, setInspectedCard] = useState<DrawnCardState | null>(null);
  useBackToClose(inspectedCard !== null, () => setInspectedCard(null));

  const fanRef = useRef<HTMLDivElement | null>(null);
  const lastHapticRef = useRef<number | null>(null);

  const activeSpread =
    AVAILABLE_SPREADS.find((s) => s.id === selectedSpreadId) || AVAILABLE_SPREADS[0];

  const poolSize = activeSpread.cardCount >= 7 ? 10 : 8;

  const synthesis = useMemo(
    () => buildDeepSynthesis(birthInput, dossier, pickedCards.length > 0 ? pickedCards : undefined),
    [birthInput, dossier, pickedCards]
  );

  const handleSelectSpread = (spreadId: string) => {
    hapticTick();
    playTarotCardChime(0);
    setSelectedSpreadId(spreadId);
    const nextSpread = AVAILABLE_SPREADS.find((s) => s.id === spreadId) || AVAILABLE_SPREADS[0];
    setDeckPool(cryptoShuffle(TAROT_DECK).slice(0, nextSpread.cardCount >= 7 ? 10 : 8));
    setPickedCards([]);
    setReadingResult(null);
    setAiError(null);
  };

  const handleShuffleDeck = () => {
    setIsShuffling(true);
    hapticShuffle();
    playTarotCardChime(2);
    setHoveredIdx(null);
    lastHapticRef.current = null;
    setPickedCards([]);
    setReadingResult(null);
    setAiError(null);
    setDeckPool(cryptoShuffle(TAROT_DECK).slice(0, poolSize));
    setTimeout(() => setIsShuffling(false), 380);
  };

  const runAiLifeReading = async (drawn: DrawnCardState[]) => {
    const crisis = crisisNote(question);
    if (crisis) {
      setReadingResult(null);
      setAiError(crisis);
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setReadingResult(null);
    setStreamVerdict('');

    const tarotSummary = drawn
      .map(
        (dc) =>
          `${dc.position.titleTr}: ${dc.card.nameTr} (${dc.isReversed ? 'Ters' : 'Düz'}) — ${
            dc.isReversed ? dc.card.reversedMeaning : dc.card.uprightMeaning
          }`
      )
      .join('\n');

    try {
      const archiveMemory = buildPersonAiMemory(dossier, archiveRecords, birthInput);
      const accuracyCalibration = buildAccuracyAiCalibration(reminders);
      let streamFailed: string | null = null;

      await fetchSseStream<Partial<TarotLifeReadingResult>>(
        '/api/tarot-life-stream',
        {
          question: question.trim() || undefined,
          spreadName: activeSpread.nameTr,
          dossierText: dossier.promptDossierText,
          expertBlock: buildReadingFocus(dossier, birthInput, question, drawn),
          tarotSummary,
          archiveMemory,
          accuracyCalibration,
        },
        {
          onDelta: (_chunk, accumulated) => {
            setStreamVerdict(accumulated);
          },
          onDone: (fullText, meta) => {
            const cleanFull = fullText.trim();
            setStreamVerdict('');
            setReadingResult({
              headline:
                (typeof meta.headline === 'string' && meta.headline.trim()) ||
                `${activeSpread.nameTr.split('(')[0].trim()} Okuması`,
              overallVerdict:
                (typeof meta.overallVerdict === 'string' && meta.overallVerdict.trim()) ||
                cleanFull,
              cardReadings: Array.isArray(meta.cardReadings) ? meta.cardReadings : [],
              natalBridge: (typeof meta.natalBridge === 'string' && meta.natalBridge.trim()) || '',
              futureTrajectory:
                (typeof meta.futureTrajectory === 'string' && meta.futureTrajectory.trim()) || '',
              concreteActions: Array.isArray(meta.concreteActions)
                ? meta.concreteActions.slice(0, 4)
                : [],
              warning: (typeof meta.warning === 'string' && meta.warning.trim()) || '',
            });
          },
          onError: (msg) => {
            streamFailed = msg;
          },
        }
      );

      if (streamFailed) {
        throw new Error(streamFailed);
      }
    } catch (err: unknown) {
      setStreamVerdict('');
      setAiError(
        `${err instanceof Error ? err.message : 'Tarot yorum motorunda sorun çıktı.'} Aşağıdaki okuma haritandan cihazında derlendi.`
      );
      setReadingResult(
        buildLocalTarotReading(dossier, drawn, activeSpread.nameTr.split('(')[0].trim(), question)
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handlePickCard = (card: TarotCard) => {
    if (
      pickedCards.some((p) => p.card.id === card.id) ||
      pickedCards.length >= activeSpread.cardCount
    ) {
      return;
    }

    hapticSelect();
    playTarotCardChime(pickedCards.length);
    setTimeout(() => hapticFlip(), 180);

    const pos = activeSpread.positions[pickedCards.length] || {
      index: pickedCards.length + 1,
      titleTr: `Kart ${pickedCards.length + 1}`,
      descriptionTr: 'Hayat konumu',
    };

    const nextDrawn: DrawnCardState[] = [
      ...pickedCards,
      {
        card,
        isReversed: cryptoRandomBool(0.32),
        position: pos,
        isFlipped: true,
      },
    ];
    setPickedCards(nextDrawn);

    if (nextDrawn.length === activeSpread.cardCount) {
      playOrbChime();
      runAiLifeReading(nextDrawn);
    }
  };

  const handleQuickFullDraw = () => {
    if (aiLoading) return;
    hapticShuffle();
    playOrbChime();
    const shuffled = cryptoShuffle(TAROT_DECK).slice(0, activeSpread.cardCount);
    const drawn: DrawnCardState[] = shuffled.map((card, i) => ({
      card,
      isReversed: cryptoRandomBool(0.32),
      position: activeSpread.positions[i],
      isFlipped: true,
    }));
    setPickedCards(drawn);
    setReadingResult(null);
    runAiLifeReading(drawn);
  };

  const handlePointerScrub = (clientX: number) => {
    const el = fanRef.current;
    if (!el || deckPool.length === 0) return;
    const rect = el.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.min(deckPool.length - 1, Math.max(0, Math.round(rel * (deckPool.length - 1))));
    if (idx !== lastHapticRef.current) {
      lastHapticRef.current = idx;
      setHoveredIdx(idx);
      hapticTick();
      playTarotCardChime(idx);
    }
  };

  const handleSpeakReading = () => {
    if (!readingResult) return;
    if (isSpeaking) {
      onStopSpeaking();
      return;
    }
    const text = [
      readingResult.headline,
      readingResult.overallVerdict,
      readingResult.natalBridge,
      readingResult.futureTrajectory,
      readingResult.warning,
    ]
      .filter(Boolean)
      .join('. ');
    onSpeakText('tarot_life_reading', text);
  };

  const isComplete = pickedCards.length === activeSpread.cardCount;
  const mid = (deckPool.length - 1) / 2;

  return (
    <div className="space-y-4">
      {/* Header & Spread Selector */}
      <div className="glass-panel sm:rounded-2xl overflow-hidden">
        <div className="px-3.5 sm:px-5 py-3.5 border-b border-[#D4AF37]/18 bg-[#071016]/75 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={iconTarotImg}
                alt="Tarot"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg border border-[#D4AF37]/55 object-cover shrink-0 shadow-[0_0_16px_-4px_rgba(212,175,55,0.5)]"
              />
              <div className="min-w-0">
                <h2 className="font-retro text-lg sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
                  Tarot ile Hayat Okuması
                </h2>
                <p className="text-[13px] leading-snug text-[#B9B2A0]">
                  Çekilen kartlar natal haritan, evlerin ve numerolojinle çapraz hesaplanır
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShuffleDeck}
              className="h-11 px-3 rounded-lg bg-[#0D1E1C] border border-[#2AA39A]/35 text-[#7FD6CB] hover:bg-[#1F8A82]/20 text-[13px] font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Karıştır</span>
            </button>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
            {AVAILABLE_SPREADS.map((sp) => {
              const isActive = sp.id === activeSpread.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => handleSelectSpread(sp.id)}
                  className={`h-11 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    isActive
                      ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                      : 'bg-[#081219] text-[#B9B2A0] border-[#D4AF37]/16 hover:text-[#F4EFE0]'
                  }`}
                >
                  {sp.nameTr.split('(')[0].trim()} ({sp.cardCount})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Niyetin veya odak sorun (ör. Bu yıl aşk ve iş hayatım nasıl şekillenir?)"
              className="w-full sm:flex-1 h-11 sm:h-10 shrink-0 sm:shrink px-3.5 rounded-xl bg-[#050A0E]/90 border border-[#D4AF37]/24 text-[13px] sm:text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
            />
            {!isComplete && (
              <button
                type="button"
                onClick={handleQuickFullDraw}
                disabled={aiLoading}
                className="h-11 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Kartları Hızlı Aç</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Curved Fan Deck (visible until all cards are picked) */}
        {!isComplete && (
          <div className="relative px-2 sm:px-6 pt-4 pb-5 bg-gradient-to-b from-[#071614]/85 via-[#071016]/90 to-[#05090D] select-none overflow-hidden">
            <div className="text-center mb-2">
              <p className="text-[13px] font-semibold text-[#F2D680]">
                {pickedCards.length}/{activeSpread.cardCount} · Sıradaki pozisyon:{' '}
                <span className="text-[#F4EFE0]">
                  {activeSpread.positions[pickedCards.length]?.titleTr}
                </span>
              </p>
              <p className="text-[13px] text-[#9AA2A5]">
                Parmağınla kartların üzerinde kaydır, altın parıltılı kartı seç.
              </p>
            </div>

            <div
              ref={fanRef}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'mouse') {
                  handlePointerScrub(e.clientX);
                }
              }}
              onTouchMove={(e) => {
                if (e.touches[0]) handlePointerScrub(e.touches[0].clientX);
              }}
              onPointerLeave={() => {
                setHoveredIdx(null);
                lastHapticRef.current = null;
              }}
              className="relative h-[220px] sm:h-[260px] w-full flex items-end justify-center overflow-visible touch-pan-y pt-4"
            >
              {deckPool.map((card, idx) => {
                const picked = pickedCards.find((p) => p.card.id === card.id);
                const isFocused = hoveredIdx === idx || Boolean(picked);
                const offset = idx - mid;
                const spreadAngle = offset * (deckPool.length <= 8 ? 6.2 : 5);
                const step = typeof window !== 'undefined' && window.innerWidth < 430 ? 30 : 48;
                const xPx = offset * step;
                const arcDrop = offset * offset * 3.8;
                const liftY = isShuffling ? 20 : picked ? -36 : isFocused ? -28 : 0;
                const scale = isShuffling ? 0.9 : picked ? 1.15 : isFocused ? 1.1 : 0.96;

                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    disabled={Boolean(picked)}
                    onClick={() => handlePickCard(card)}
                    initial={false}
                    animate={{
                      x: xPx,
                      y: arcDrop + liftY,
                      rotate: isShuffling ? 0 : spreadAngle,
                      scale,
                    }}
                    transition={{ type: 'spring', stiffness: 310, damping: 24 }}
                    style={{ zIndex: picked ? 40 : isFocused ? 30 : 10 + idx }}
                    className="absolute bottom-3 origin-bottom cursor-pointer focus:outline-none perspective"
                  >
                    <div
                      className={`relative w-[98px] sm:w-[126px] aspect-[2/3.3] transition-transform duration-500 transform-style-3d ${
                        picked ? 'rotate-y-180' : ''
                      }`}
                    >
                      <div
                        className={`absolute inset-0 backface-hidden rounded-xl ${
                          isFocused
                            ? 'shadow-[0_0_28px_rgba(212,175,55,0.72)]'
                            : 'shadow-[0_12px_24px_rgba(0,0,0,0.82)]'
                        }`}
                      >
                        <TarotCardVisual faceDown size="sm" className="!w-full !h-full" />
                      </div>
                      <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl shadow-[0_0_34px_rgba(212,175,55,0.75)]">
                        <TarotCardVisual
                          card={picked?.card || card}
                          isReversed={picked?.isReversed}
                          foilShimmer={Boolean(picked)}
                          size="sm"
                          className="!w-full !h-full"
                        />
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {/* Drawn Cards Large Showcase */}
        {pickedCards.length > 0 && (
          <div className="p-3.5 sm:p-6 border-t border-[#D4AF37]/16 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#F2D680]">
                Açılan Kartlar · İncelemek için karta dokun
              </span>
              {isComplete && (
                <button
                  type="button"
                  onClick={handleShuffleDeck}
                  className="h-11 px-3 rounded-lg bg-[#0C171E] border border-[#D4AF37]/30 text-[#F2D680] text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Yeni Açılım</span>
                </button>
              )}
            </div>

            <div
              className={
                pickedCards.length === 1
                  ? 'flex justify-center'
                  : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 justify-items-center'
              }
            >
              {pickedCards.map((dc, idx) => {
                const link = synthesis.tarotAnalysis?.cards[idx];
                return (
                  <motion.button
                    key={dc.card.id}
                    type="button"
                    initial={{ opacity: 0, scale: 0.92, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    onClick={() => {
                      playTarotCardChime(idx);
                      setInspectedCard(dc);
                    }}
                    className="glass-card p-3 rounded-2xl border-[#D4AF37]/32 hover:border-[#F2D680] flex flex-col items-center text-center gap-2 cursor-pointer w-full max-w-[210px]"
                  >
                    <span className="text-[13px] font-bold uppercase tracking-wide text-[#F2D680] truncate max-w-full">
                      {dc.position.titleTr}
                    </span>
                    <TarotCardVisual
                      card={dc.card}
                      isReversed={dc.isReversed}
                      foilShimmer
                      size={pickedCards.length === 1 ? 'xl' : 'md'}
                      className={pickedCards.length === 1 ? '' : '!w-full max-w-[162px]'}
                    />
                    <div className="space-y-0.5 w-full">
                      <span className="font-retro text-sm font-bold text-[#F4EFE0] block truncate">
                        {dc.card.nameTr}
                      </span>
                      <span
                        className={`text-[13px] font-semibold block ${
                          dc.isReversed ? 'text-[#F0B088]' : 'text-[#7FD6CB]'
                        }`}
                      >
                        {dc.isReversed ? 'Ters · İç Direnç' : 'Düz · Açık Akış'}
                        {link ? ` · %${link.resonanceScore}` : ''}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Algorithmic Cross-Check Strip */}
            {synthesis.tarotAnalysis && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <div className="glass-card p-3 rounded-xl border-[#D4AF37]/25">
                  <span className="text-[13px] text-[#9AA2A5] block">Harita Rezonansı</span>
                  <span className="font-mono text-lg font-bold text-[#F2D680]">
                    %{synthesis.tarotAnalysis.averageResonance}
                  </span>
                </div>
                <div className="glass-card p-3 rounded-xl border-[#F0B088]/28">
                  <span className="text-[13px] text-[#9AA2A5] block">Gerilim Endeksi</span>
                  <span className="font-mono text-lg font-bold text-[#F0B088]">
                    %{synthesis.tarotAnalysis.tensionIndex}
                  </span>
                </div>
                <div className="glass-card p-3 rounded-xl border-[#2AA39A]/25">
                  <span className="text-[13px] text-[#9AA2A5] block">Büyük Arkana</span>
                  <span className="font-mono text-lg font-bold text-[#7FD6CB]">
                    {synthesis.tarotAnalysis.majorArcanaCount}/{pickedCards.length}
                  </span>
                </div>
                <div className="glass-card p-3 rounded-xl border-[#6366F1]/28">
                  <span className="text-[13px] text-[#9AA2A5] block">Baskın Seri</span>
                  <span className="text-[13px] font-bold text-[#C7D2FE] block truncate mt-1">
                    {synthesis.tarotAnalysis.dominantSuitLabel}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Reading Result Panel */}
      {aiLoading && (
        <div className="glass-panel sm:rounded-2xl p-5 sm:p-6 space-y-2.5 border-[#D4AF37]/38">
          <div className="flex items-center gap-2.5 text-[#F2D680]">
            <Loader2 className="w-5 h-5 animate-spin shrink-0" />
            <span className="font-retro text-sm sm:text-base text-[#F4EFE0]">
              {streamVerdict
                ? 'Kartlar canlı okunuyor...'
                : 'Kartların natal evlerin, numerolojin ve haftalık gökyüzü çekiminle çapraz okunuyor...'}
            </span>
          </div>
          {streamVerdict && (
            <p className="text-sm text-[#EDE7D8] leading-[1.72] whitespace-pre-wrap pt-1">
              {streamVerdict}
              <span className="inline-block w-1.5 h-4 bg-[#F2D680] ml-1 align-middle animate-pulse" />
            </p>
          )}
        </div>
      )}

      {aiError && (
        <div className="glass-panel sm:rounded-2xl p-4 border-[#F0B088]/45 bg-[#F0B088]/12 text-sm text-[#F0B088] flex items-center justify-between gap-3">
          <span>{aiError}</span>
          <button
            type="button"
            onClick={() => runAiLifeReading(pickedCards)}
            className="h-11 px-3.5 rounded-full bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold shrink-0 cursor-pointer"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {readingResult && !aiLoading && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel sm:rounded-2xl p-4 sm:p-6 space-y-5 border-[#D4AF37]/40"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#D4AF37]/18">
            <div>
              <span className="text-[13px] font-semibold text-[#F2D680] uppercase tracking-wider">
                Uzman Tarot × Harita Hayat Okuması
              </span>
              <h3 className="font-retro text-xl sm:text-2xl font-bold text-[#F4EFE0] mt-0.5">
                {readingResult.headline}
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSpeakReading}
                className="h-11 px-3 rounded-lg bg-[#0A151B] border border-[#D4AF37]/28 text-[13px] font-semibold text-[#F4EFE0] flex items-center gap-1.5 cursor-pointer"
              >
                {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-[#F0B088]" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isSpeaking ? 'Sustur' : 'Dinle'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onContinueInChat(
                    `Az önce yaptığımız "${activeSpread.nameTr}" Tarot hayat okumasındaki "${readingResult.headline}" sonucunu bir adım daha derinleştir. Önümüzdeki ilk kırılma anını net söyle.`,
                    pickedCards
                  )
                }
                className="h-11 px-3.5 rounded-full bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>Müneccime’ye Sor</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <ReportAnswer answer={[readingResult.headline, readingResult.overallVerdict].join('\n')} />
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-[#EDE7D8] leading-[1.75]">
            {readingResult.overallVerdict}
          </p>

          {/* Per-card deep interpretation */}
          {readingResult.cardReadings.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {readingResult.cardReadings.map((cr, i) => (
                <div key={i} className="glass-card p-3.5 rounded-xl border-[#D4AF37]/20 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-bold text-[#F2D680]">{cr.positionTitle}</span>
                    <span className="font-retro text-[#F4EFE0]">{cr.cardNameTr}</span>
                  </div>
                  <p className="text-[13px] sm:text-sm text-[#DCD6C6] leading-relaxed">
                    {cr.meaningForUser}
                  </p>
                  <p className="text-[13px] font-semibold text-[#7FD6CB] pt-0.5">
                    → {cr.actionCue}
                  </p>
                </div>
              ))}
            </div>
          )}

          {(readingResult.natalBridge || readingResult.futureTrajectory) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {readingResult.natalBridge && (
                <div className="glass-card p-4 rounded-xl border-[#6366F1]/32 space-y-1">
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#A5B4FC]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Harita &amp; Numeroloji Köprüsü</span>
                  </div>
                  <p className="text-[13px] sm:text-sm text-[#EDE7D8] leading-relaxed">
                    {readingResult.natalBridge}
                  </p>
                </div>
              )}

              {readingResult.futureTrajectory && (
                <div className="glass-card p-4 rounded-xl border-[#D4AF37]/32 space-y-1">
                  <span className="text-[13px] font-semibold text-[#F2D680] block">
                    Önündeki Gidişat
                  </span>
                  <p className="text-[13px] sm:text-sm text-[#EDE7D8] leading-relaxed">
                    {readingResult.futureTrajectory}
                  </p>
                </div>
              )}
            </div>
          )}

          {readingResult.concreteActions.length > 0 && (
            <div className="glass-card p-4 rounded-xl border-[#2AA39A]/35 space-y-2">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#7FD6CB]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Uygulanacak Somut Öneriler</span>
              </div>
              <ul className="space-y-1.5 text-[13px] sm:text-sm text-[#EDE7D8]">
                {readingResult.concreteActions.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-[#7FD6CB] font-bold">{idx + 1}.</span>
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {readingResult.warning && (
            <div className="glass-card p-3.5 rounded-xl border-[#F0B088]/42 bg-[#F0B088]/10 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F0B088] shrink-0 mt-0.5" />
              <div>
                <span className="text-[13px] font-semibold text-[#F0B088] block">
                  Dikkat / Net Tuzak
                </span>
                <p className="text-[13px] sm:text-sm text-[#F4EFE0]">{readingResult.warning}</p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Large Magnified Card Inspection Modal */}
      <AnimatePresence>
        {inspectedCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedCard(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-2xl max-w-md w-full p-5 space-y-4 border-[#D4AF37]/50 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[13px] font-semibold text-[#F2D680] block">
                    {inspectedCard.position.titleTr}
                  </span>
                  <h4 className="font-retro text-xl font-bold text-[#F4EFE0]">
                    {inspectedCard.card.nameTr} ({inspectedCard.isReversed ? 'Ters' : 'Düz'})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedCard(null)}
                  className="w-8 h-8 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 flex items-center justify-center text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center">
                <TarotCardVisual
                  card={inspectedCard.card}
                  isReversed={inspectedCard.isReversed}
                  foilShimmer
                  size="xl"
                />
              </div>

              <div className="space-y-2 text-[13px] sm:text-sm text-[#EDE7D8] leading-relaxed">
                <p>
                  {inspectedCard.isReversed
                    ? inspectedCard.card.reversedMeaning
                    : inspectedCard.card.uprightMeaning}
                </p>
                <p className="text-[#9AA2A5] text-[13px]">{inspectedCard.card.symbolism}</p>
                <div className="flex flex-wrap gap-2 pt-1 text-[13px] text-[#7FD6CB]">
                  <span>Element: {inspectedCard.card.element}</span>
                  <span>·</span>
                  <span>Astroloji: {inspectedCard.card.astrology}</span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
