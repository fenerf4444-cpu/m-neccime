import React, { useState, useMemo } from 'react';
import { buildReadingFocus } from '../services/readingBriefEngine';
import { crisisNote } from '../services/decisionEngine';
import { buildLocalMirror } from '../services/localQuestionEngine';
import { motion } from 'motion/react';
import { BirthInput, FortuneDossier } from '../types';
import {
  buildTimeframeForecasts,
  TimeframeForecast,
  TimeframeForecastId,
} from '../services/timeframeForecastEngine';
import { getMonthCycle } from '../services/analysis/monthCycles';
import { MonthCycleCard, MonthPicker } from './MonthCycle';
import { buildDeepSynthesis } from '../services/deepSynthesisEngine';
import { ArchiveRecord } from '../services/archiveMemoryService';
import { buildPersonAiMemory } from '../services/lifeProfileService';
import {
  PredictionDomain,
  PredictionReminder,
  buildAccuracyAiCalibration,
  computeDueDateIso,
} from '../services/predictionReminderService';
import { fetchSseStream } from '../services/streamingClient';
import { ShareCardPayload } from '../services/shareCardGenerator';
import { playAstrolabeTick, playOrbChime } from '../services/ambientAudioService';
import { hapticSelect, hapticTick } from '../services/hapticService';
import iconTimelineImg from '../assets/optimized/nav_icon_timeline.webp';
import {
  BellPlus,
  Sparkles,
  Check,
  ChevronRight,
  Loader2,
  Volume2,
  VolumeX,
  AlertTriangle,
  Compass,
  ShieldAlert,
  ArrowUpRight,
  Share2,
} from 'lucide-react';

interface MirrorReadingResult {
  mirrorStance: string;
  bluntTruth: string;
  futureMoves: string[];
  beneficialAdvice: string[];
  redLine: string;
  closingLine: string;
}

const MIRROR_FOCUS_OPTIONS = [
  { id: 'genel', label: 'Genel Duruş', promptValue: 'genel hayat, karakter duruşu ve önümüzdeki dönem' },
  { id: 'blindspot', label: 'Kör Noktam', promptValue: 'en büyük kör nokta, kendi kendini sabote etme ve bastırılan gerçek' },
  { id: 'future', label: 'Gelecek Hamlem', promptValue: 'önümüzdeki 7-30-90 günde yapacağı şeyler ve kaçınılmaz dönemeçler' },
  { id: 'love', label: 'Aşk & Bağ', promptValue: 'ilişkilerdeki gerçek tutumu, bağlanma hatası ve gelecekteki aşk dinamiği' },
  { id: 'career', label: 'İş & Para', promptValue: 'kariyer hamlesi, para kaybı/kazanç penceresi ve stratejik duruş' },
];

interface TimeframesViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  archiveRecords?: ArchiveRecord[];
  reminders?: PredictionReminder[];
  isThinking: boolean;
  isSpeaking?: boolean;
  onSpeakText?: (msgId: string, text: string) => void;
  onStopSpeaking?: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
  onAddReminder: (params: {
    title: string;
    predictionText: string;
    dueDate: string;
    timeframeLabel: string;
    source: 'timeframe' | 'oracle';
    domain?: PredictionDomain;
  }) => void;
  onAskOracle: (prompt: string) => void;
}

export const TimeframesView: React.FC<TimeframesViewProps> = ({
  birthInput,
  dossier,
  archiveRecords = [],
  reminders = [],
  isThinking,
  isSpeaking = false,
  onSpeakText,
  onStopSpeaking,
  onShareCard,
  onAddReminder,
  onAskOracle,
}) => {
  const forecasts = useMemo(
    () => buildTimeframeForecasts(birthInput, dossier),
    [birthInput, dossier]
  );

  const deepSynthesis = useMemo(
    () => buildDeepSynthesis(birthInput, dossier),
    [birthInput, dossier]
  );

  const [selectedId, setSelectedId] = useState<TimeframeForecastId>('today');
  const [monthOffset, setMonthOffset] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  // Ayna Ayna Söyle Bana state
  const [mirrorFocusId, setMirrorFocusId] = useState<string>('genel');
  const [mirrorQuestion, setMirrorQuestion] = useState<string>('');
  const [mirrorLoading, setMirrorLoading] = useState<boolean>(false);
  const [mirrorError, setMirrorError] = useState<string | null>(null);
  const [mirrorResult, setMirrorResult] = useState<MirrorReadingResult | null>(null);
  const [mirrorStreamText, setMirrorStreamText] = useState<string>('');
  const [mirrorSaved, setMirrorSaved] = useState<boolean>(false);

  const activeForecast: TimeframeForecast =
    forecasts.find((f) => f.id === selectedId) || forecasts[0];

  const handleTrackForecast = (f: TimeframeForecast) => {
    hapticTick();
    playOrbChime();
    onAddReminder({
      title: `${f.label} Tahmini · ${f.headline}`,
      predictionText: f.trackablePrediction,
      dueDate: computeDueDateIso(f.suggestedDaysAhead),
      timeframeLabel: f.label,
      source: 'timeframe',
    });
    setSavedIds((prev) => ({ ...prev, [f.id]: true }));
  };

  const handleInvokeMirror = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (mirrorLoading) return;
    const crisis = crisisNote(mirrorQuestion);
    if (crisis) {
      setMirrorResult(null);
      setMirrorError(crisis);
      return;
    }
    hapticSelect();
    playOrbChime();
    setMirrorLoading(true);
    setMirrorError(null);
    setMirrorResult(null);
    setMirrorStreamText('');
    setMirrorSaved(false);

    const chosenFocus =
      MIRROR_FOCUS_OPTIONS.find((o) => o.id === mirrorFocusId)?.promptValue ||
      MIRROR_FOCUS_OPTIONS[0].promptValue;

    try {
      const archiveMemory = buildPersonAiMemory(dossier, archiveRecords, birthInput);
      const accuracyCalibration = buildAccuracyAiCalibration(reminders);
      let streamFailed: string | null = null;

      await fetchSseStream<Partial<MirrorReadingResult>>(
        '/api/mirror-stream',
        {
          focus: chosenFocus,
          customQuestion: mirrorQuestion.trim() || undefined,
          dossierText: dossier.promptDossierText,
          expertBlock: buildReadingFocus(dossier, birthInput, `${mirrorQuestion} ${chosenFocus}`),
          archiveMemory,
          accuracyCalibration,
        },
        {
          onDelta: (_chunk, accumulated) => {
            setMirrorStreamText(accumulated);
          },
          onDone: (fullText, meta) => {
            const cleanFull = fullText.trim();
            if (!cleanFull && !meta.bluntTruth) {
              streamFailed = 'Aynadan boş yanıt geldi. Tekrar dene.';
              return;
            }
            setMirrorStreamText('');
            setMirrorResult({
              mirrorStance:
                (typeof meta.mirrorStance === 'string' && meta.mirrorStance.trim()) ||
                cleanFull.split(/[.!?]/)[0]?.trim() ||
                '',
              bluntTruth:
                (typeof meta.bluntTruth === 'string' && meta.bluntTruth.trim()) ||
                cleanFull,
              futureMoves: Array.isArray(meta.futureMoves) ? meta.futureMoves.slice(0, 4) : [],
              beneficialAdvice: Array.isArray(meta.beneficialAdvice)
                ? meta.beneficialAdvice.slice(0, 5)
                : [],
              redLine: (typeof meta.redLine === 'string' && meta.redLine.trim()) || '',
              closingLine: (typeof meta.closingLine === 'string' && meta.closingLine.trim()) || '',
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
      setMirrorStreamText('');
      setMirrorError(
        `${err instanceof Error ? err.message : 'Ayna bağlantısında sorun oluştu.'} Aşağıdaki sonuç haritandan cihazında derlendi.`
      );
      setMirrorResult(buildLocalMirror(dossier, `${mirrorQuestion} ${chosenFocus}`));
    } finally {
      setMirrorLoading(false);
    }
  };

  const handleSaveMirrorReminder = () => {
    if (!mirrorResult || mirrorSaved) return;
    hapticTick();
    playOrbChime();
    onAddReminder({
      title: 'Ayna Ayna · Gelecek Sözü',
      predictionText: `${mirrorResult.bluntTruth} ${mirrorResult.futureMoves[0] || ''}`.trim(),
      dueDate: computeDueDateIso(14),
      timeframeLabel: '14 Günlük Ayna Kontrolü',
      source: 'oracle',
    });
    setMirrorSaved(true);
  };

  const handleSpeakMirror = () => {
    if (!mirrorResult || !onSpeakText) return;
    if (isSpeaking && onStopSpeaking) {
      onStopSpeaking();
      return;
    }
    const text = [
      mirrorResult.mirrorStance,
      mirrorResult.bluntTruth,
      ...mirrorResult.futureMoves,
      ...mirrorResult.beneficialAdvice,
      mirrorResult.redLine,
      mirrorResult.closingLine,
    ]
      .filter(Boolean)
      .join('. ');
    onSpeakText('mirror_reading', text);
  };

  return (
    <div className="space-y-4">
      {/* ==================== AYNA AYNA SÖYLE BANA (LIVE AI MIRROR) ==================== */}
      <section className="glass-panel sm:rounded-2xl overflow-hidden border-[#D4AF37]/42 relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_65%_85%_at_50%_0%,rgba(212,175,55,0.18),rgba(16,185,129,0.08)_45%,transparent_80%)]"
        />

        <div className="relative p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full border-2 border-[#D4AF37]/80 bg-gradient-to-b from-[#0E2422] to-[#060C10] flex items-center justify-center shrink-0 shadow-[0_0_24px_-4px_rgba(212,175,55,0.65)]">
                <div className="w-6 h-7 rounded-[50%_50%_48%_48%/60%_60%_40%_40%] border border-[#F2D680] bg-[radial-gradient(circle_at_35%_25%,rgba(242,214,128,0.45),rgba(6,15,15,0.9)_70%)]" />
              </div>
              <div className="min-w-0">
                <h2 className="font-retro text-lg sm:text-2xl font-bold text-[#F2D680] leading-tight">
                  “Ayna ayna, söyle bana...”
                </h2>
                <p className="text-[13px] sm:text-xs text-[#B9B2A0]">
                  Güzellemesiz duruş, yüzüne vurulan gerçekler, gelecek hamlelerin ve sana iyi gelecek öneriler.
                </p>
              </div>
            </div>

            <div className="text-[13px] font-semibold text-[#7FD6CB] shrink-0">
              {deepSynthesis.temporalPulls.today.netMomentum > 0 ? 'Bugün işin kolay' : deepSynthesis.temporalPulls.today.netMomentum < 0 ? 'Bugün yavaş git' : 'Bugün sakin bir gün'}
            </div>
          </div>

          {/* Focus Selector */}
          <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
            {MIRROR_FOCUS_OPTIONS.map((opt) => {
              const active = mirrorFocusId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    hapticTick();
                    setMirrorFocusId(opt.id);
                  }}
                  className={`h-11 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#060A0E] border-[#F2D680]'
                      : 'bg-[#071117] text-[#B9B2A0] border-[#D4AF37]/18 hover:text-[#F4EFE0]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleInvokeMirror} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={mirrorQuestion}
              onChange={(e) => setMirrorQuestion(e.target.value)}
              placeholder="İstersen tek bir şey sor... (ör. Şu an neyi yanlış yapıyorum?)"
              className="w-full sm:flex-1 h-11 shrink-0 sm:shrink px-3.5 rounded-xl bg-[#050A0E]/90 border border-[#D4AF37]/25 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={mirrorLoading}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B89226] hover:from-[#F2D680] hover:to-[#D4AF37] text-[#060A0E] text-[13px] sm:text-sm font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-[0_0_24px_-6px_rgba(212,175,55,0.65)] disabled:opacity-60"
            >
              {mirrorLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Ayna Okuyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Ayna Ayna Söyle Bana</span>
                </>
              )}
            </button>
          </form>

          {mirrorError && (
            <div className="p-3 rounded-xl border border-[#F0B088]/45 bg-[#F0B088]/12 text-[13px] text-[#F0B088]">
              {mirrorError}
            </div>
          )}

          {mirrorLoading && mirrorStreamText && (
            <div className="glass-card p-4 rounded-xl border-[#D4AF37]/38 bg-gradient-to-br from-[#D4AF37]/10 to-transparent space-y-1.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[#F2D680]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Ayna canlı konuşuyor...</span>
              </div>
              <p className="text-sm text-[#EDE7D8] leading-relaxed whitespace-pre-wrap">
                {mirrorStreamText}
                <span className="inline-block w-1.5 h-4 bg-[#F2D680] ml-1 align-middle animate-pulse" />
              </p>
            </div>
          )}

          {mirrorResult && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="pt-2 space-y-3.5 border-t border-[#D4AF37]/20"
            >
              {/* Action row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-semibold uppercase tracking-wider text-[#F2D680]">
                  Kısaca
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onShareCard && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTick();
                        onShareCard({
                          kind: 'mirror',
                          kicker: 'Ayna Ayna, Söyle Bana...',
                          headline: 'Hakikat Yüzleşmesi',
                          body: mirrorResult.bluntTruth || mirrorResult.mirrorStance,
                          footerNote: mirrorResult.redLine || mirrorResult.closingLine,
                          accentColor: '#F2D680',
                        });
                      }}
                      className="h-11 px-3.5 rounded-full text-[13px] font-semibold bg-[#D4AF37]/16 border border-[#D4AF37]/42 text-[#F2D680] hover:bg-[#D4AF37] hover:text-[#060A0E] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Paylaş</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveMirrorReminder}
                    disabled={mirrorSaved}
                    className={`h-11 px-3 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer border ${
                      mirrorSaved
                        ? 'bg-[#1F8A82]/20 border-[#2AA39A]/40 text-[#7FD6CB]'
                        : 'bg-[#0A151B] border-[#D4AF37]/28 text-[#F2D680] hover:bg-[#D4AF37]/12'
                    }`}
                  >
                    {mirrorSaved ? <Check className="w-3.5 h-3.5" /> : <BellPlus className="w-3.5 h-3.5" />}
                    <span>{mirrorSaved ? 'Takipte' : '14 Gün Sonra Hatırlat'}</span>
                  </button>
                  {onSpeakText && (
                    <button
                      type="button"
                      onClick={handleSpeakMirror}
                      className="h-11 px-3 rounded-lg text-[13px] font-semibold bg-[#0A151B] border border-[#D4AF37]/28 text-[#F4EFE0] hover:text-[#F2D680] flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-[#F0B088]" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>{isSpeaking ? 'Sustur' : 'Dinle'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Mirror Stance */}
              <div className="glass-card p-4 rounded-xl border-[#D4AF37]/38 bg-gradient-to-br from-[#D4AF37]/10 to-transparent">
                <span className="text-[13px] font-semibold text-[#F2D680] block mb-1">
                  Aynanın Sana Duruşu
                </span>
                <p className="font-retro text-base sm:text-lg text-[#F4EFE0] leading-relaxed">
                  “{mirrorResult.mirrorStance}”
                </p>
              </div>

              {/* Blunt Truth */}
              <div className="glass-card p-4 rounded-xl border-[#F0B088]/40 bg-[#F0B088]/8 space-y-1">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#F0B088]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Bunu fark et</span>
                </div>
                <p className="text-sm text-[#F4EFE0] leading-relaxed">
                  {mirrorResult.bluntTruth}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Future Moves */}
                <div className="glass-card p-4 rounded-xl border-[#6366F1]/32 bg-[#6366F1]/6 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#A5B4FC]">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Gelecekte Yapacağın Şeyler</span>
                  </div>
                  <ul className="space-y-2 text-[13px] sm:text-sm text-[#EDE7D8]">
                    {mirrorResult.futureMoves.map((mv, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#A5B4FC] shrink-0 mt-1" />
                        <span>{mv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Beneficial Quality Advice */}
                <div className="glass-card p-4 rounded-xl border-[#2AA39A]/35 bg-[#1F8A82]/8 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#7FD6CB]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sana İyi Gelecek Kaliteli Öneriler</span>
                  </div>
                  <ul className="space-y-2 text-[13px] sm:text-sm text-[#EDE7D8]">
                    {mirrorResult.beneficialAdvice.map((adv, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="w-4 h-4 rounded-full bg-[#1F8A82]/25 text-[#7FD6CB] text-[13px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Red Line */}
              <div className="glass-card px-4 py-3 rounded-xl border-[#F59E0B]/40 bg-[#F59E0B]/10 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[13px] font-semibold text-[#FBBF24] block">
                    Kırmızı Çizgi · Hemen Durdur
                  </span>
                  <p className="text-[13px] sm:text-sm text-[#F4EFE0] leading-relaxed">
                    {mirrorResult.redLine}
                  </p>
                </div>
              </div>

              {mirrorResult.closingLine && (
                <p className="text-center font-retro text-sm sm:text-base text-[#F2D680] pt-1">
                  — {mirrorResult.closingLine}
                </p>
              )}
            </motion.div>
          )}
        </div>
      </section>

      {/* ==================== MONTH BY MONTH ==================== */}
      <section className="glass-panel sm:rounded-2xl overflow-hidden px-3 sm:px-4 py-5 space-y-5">
        <div className="px-1 space-y-1">
          <h2 className="font-retro text-[22px] font-semibold text-[#F4EFE0] leading-tight">Ay ay döngün</h2>
          <p className="text-[15px] text-[#B9B2A0]">Bir ay seç. O ay haritanda ne döndüğünü gör.</p>
        </div>
        <MonthPicker value={monthOffset} onChange={setMonthOffset} />
        <div className="px-1">
          <MonthCycleCard month={getMonthCycle(dossier, monthOffset)} dossier={dossier} isThinking={isThinking} onAsk={onAskOracle} />
        </div>
      </section>

      {/* ==================== TIMEFRAME FORECASTS ==================== */}
      <div className="glass-panel sm:rounded-2xl overflow-hidden">
        <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src={iconTimelineImg}
              alt="Zamanlar"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg border border-[#D4AF37]/50 object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-retro text-base sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
                Seni Neler Bekliyor?
              </h2>
              <p className="text-[13px] text-[#9AA2A5] truncate">
                Gerçek gezegen hareketlerine göre günlük, haftalık, aylık ve yıllık net tahminler
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Zaman Dilimleri"
            className="grid grid-cols-4 gap-1 p-1 bg-[#060C12] border border-[#D4AF37]/18 rounded-xl"
          >
            {forecasts.map((f) => {
              const isSelected = f.id === activeForecast.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    hapticTick();
                    playAstrolabeTick('house');
                    setSelectedId(f.id);
                  }}
                  className={`h-11 px-3.5 rounded-full text-[13px] font-semibold truncate transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#D4AF37] text-[#060A0E]'
                      : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 sm:p-6 space-y-5">
          <div className="space-y-2 pb-4 border-b border-[#D4AF37]/12">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold">
              <span className="text-[#F2D680]">{activeForecast.dateRangeLabel}</span>
              <span aria-hidden="true" className="text-[#5C666B]">·</span>
              <span className="text-[#7FD6CB] capitalize">{activeForecast.energyTone} Dönem</span>
            </div>
            <h3 className="font-retro text-lg sm:text-xl font-bold text-[#F4EFE0]">
              {activeForecast.headline}
            </h3>
            <p className="text-sm sm:text-[15px] text-[#E5DFD0] leading-[1.72] pt-1">
              {activeForecast.everydayMeaning}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="glass-card p-4 rounded-xl border-[#2AA39A]/28 space-y-1.5">
              <span className="text-[13px] font-semibold text-[#7FD6CB] block">
                Önünün Açıldığı Yer
              </span>
              <p className="text-[13px] sm:text-sm text-[#E5DFD0] leading-relaxed">
                {activeForecast.opportunity}
              </p>
            </div>

            <div className="glass-card p-4 rounded-xl border-[#F0B088]/30 space-y-1.5">
              <span className="text-[13px] font-semibold text-[#F0B088] block">
                Dikkat Etmen Gereken Tuzak
              </span>
              <p className="text-[13px] sm:text-sm text-[#E5DFD0] leading-relaxed">
                {activeForecast.watchOut}
              </p>
            </div>
          </div>

          <div className="glass-card p-4 rounded-xl border-[#D4AF37]/38 space-y-3 bg-gradient-to-br from-[#D4AF37]/10 to-transparent">
            <div className="space-y-1">
              <span className="text-[13px] font-semibold text-[#F2D680] block">
                Bunu takip et
              </span>
              <p className="text-sm font-medium text-[#F4EFE0] leading-relaxed">
                “{activeForecast.trackablePrediction}”
              </p>
              <p className="text-[13px] text-[#9AA2A5]">{activeForecast.luckyWindow}</p>
              <details className="text-[13px] text-[#9AA2A5]">
                <summary className="cursor-pointer text-[#F2D680] font-semibold">
                  Bu tahmin neye dayanıyor?
                </summary>
                <ul className="mt-1.5 space-y-1 list-disc pl-4">
                  {activeForecast.basis.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </details>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => handleTrackForecast(activeForecast)}
                disabled={Boolean(savedIds[activeForecast.id])}
                className={`h-11 px-4 rounded-xl text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  savedIds[activeForecast.id]
                    ? 'bg-[#1F8A82] text-[#060A0E]'
                    : 'bg-[#0C171E] border border-[#D4AF37]/35 text-[#F2D680] hover:bg-[#D4AF37]/15'
                }`}
              >
                {savedIds[activeForecast.id] ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Hatırlatıcıya Eklendi</span>
                  </>
                ) : (
                  <>
                    <BellPlus className="w-4 h-4" />
                    <span>Takibe Al &amp; Hatırlat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isThinking}
                onClick={() => {
                  playOrbChime();
                  onAskOracle(activeForecast.askPrompt);
                }}
                className="h-11 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <Sparkles className="w-4 h-4" />
                <span>Müneccime’ye Sor</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-[13px] font-semibold text-[#9AA2A5] block">
              Önündeki tarihler
            </span>
            <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
              {forecasts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    hapticTick();
                    playAstrolabeTick('house');
                    setSelectedId(item.id);
                  }}
                  className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer ${
                    item.id === activeForecast.id ? 'bg-[#D4AF37]/14' : 'hover:bg-[#D4AF37]/6'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block text-[13px] font-semibold text-[#F2D680]">{item.label}</span>
                    <span className="block text-[15px] leading-snug font-semibold text-[#F4EFE0]">{item.headline}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D4AF37] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
