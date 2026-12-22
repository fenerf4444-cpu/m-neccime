import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  BirthInput,
  DrawnCardState,
  FortuneDossier,
  OracleActiveFocus,
  OracleMessage,
  OracleMood,
  OracleTimeHorizon,
  SavedBirthProfile,
} from './types';
import {
  DEFAULT_BIRTH_INPUT,
  loadSavedProfiles,
  saveBirthProfile,
  deleteBirthProfile,
} from './services/profileStorage';
import {
  buildFortuneDossier,
  SynastryNarrativeReport,
} from './services/fortuneNarrativeEngine';
import { buildLocalReading } from './services/localReadingEngine';
import { loadPreferences, savePreferences } from './services/preferencesService';
import { buildDeepSynthesis } from './services/deepSynthesisEngine';
import {
  AiVoicePersonaId,
  speakTurkish,
  stopSpeaking,
} from './services/speechService';
import {
  playOrbChime,
  stopAmbientSoundscape,
  toggleAmbientSoundscape,
} from './services/ambientAudioService';
import {
  PredictionReminder,
  computeDueDateIso,
  createReminderItem,
  getDueReminders,
  loadReminders,
  notifyDuePrediction,
  saveReminders,
} from './services/predictionReminderService';
import {
  ArchiveRecord,
  appendArchiveRecord,
  buildArchiveAiMemory,
  clearArchiveForProfile,
  deleteArchiveRecord,
  loadArchiveForProfile,
  restoreMessagesFromArchive,
} from './services/archiveMemoryService';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { Navbar } from './components/Navbar';
import { BottomNavBar, WorkspaceTabId } from './components/BottomNavBar';
import { FortuneTellerStage } from './components/FortuneTellerStage';
import { BirthRitualForm } from './components/BirthRitualForm';
import { OracleParlorView } from './components/OracleParlorView';

interface OracleApiResponse {
  mood?: OracleMood;
  horizon?: OracleTimeHorizon;
  narration?: string;
  teaserQuestion?: string;
  suggestedReplies?: string[];
  activeFocus?: OracleActiveFocus;
  tarotConfirmationNeeded?: boolean;
  tarotConfirmationReason?: string;
  predictionCue?: string;
  predictionDaysAhead?: number;
  error?: string;
}

interface OracleCallPayload {
  mode: 'welcome' | 'chat' | 'tarot' | 'love';
  userMessage?: string;
  focusHorizon?: OracleTimeHorizon;
  dossierText: string;
  tarotSummary?: string;
  synastrySummary?: string;
  history: { sender: 'oracle' | 'user'; text: string }[];
  coveredTopics: string[];
  attachedCards?: DrawnCardState[];
  birthInputOverride?: BirthInput;
  dossierOverride?: FortuneDossier;
  archiveOverride?: ArchiveRecord[];
}

export const App: React.FC = () => {
  const [savedProfiles, setSavedProfiles] = useState<SavedBirthProfile[]>(() =>
    loadSavedProfiles()
  );
  const [birthInput, setBirthInput] = useState<BirthInput>(
    () => loadSavedProfiles()[0]?.input || DEFAULT_BIRTH_INPUT
  );
  const [isTimeApprox, setIsTimeApprox] = useState<boolean>(() =>
    Boolean(birthInput.timeUnknown)
  );
  const [hasStartedReading, setHasStartedReading] = useState<boolean>(false);
  const [isEditingBirth, setIsEditingBirth] = useState<boolean>(false);

  // App-like Tab History Stack
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('chat');
  const [tabHistory, setTabHistory] = useState<WorkspaceTabId[]>([]);

  const [messages, setMessages] = useState<OracleMessage[]>([]);
  const [oracleMood, setOracleMood] = useState<OracleMood>('smiling');
  const [oracleHorizon, setOracleHorizon] = useState<OracleTimeHorizon>('overview');
  const [activeFocus, setActiveFocus] = useState<OracleActiveFocus | undefined>(undefined);
  const [activeCards, setActiveCards] = useState<DrawnCardState[] | undefined>(undefined);
  const [activeSynastry, setActiveSynastry] = useState<SynastryNarrativeReport | null>(null);
  const [isThinking, setIsThinking] = useState<boolean>(false);

  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(
    () => loadPreferences().voiceEnabled
  );
  const [aiVoice, setAiVoice] = useState<AiVoicePersonaId>(() => loadPreferences().aiVoice);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const [reminders, setReminders] = useState<PredictionReminder[]>(() => loadReminders());
  const [archiveRecords, setArchiveRecords] = useState<ArchiveRecord[]>(() =>
    loadArchiveForProfile(loadSavedProfiles()[0]?.input || DEFAULT_BIRTH_INPUT)
  );
  const [enneagramVersion, setEnneagramVersion] = useState<number>(0);
  const dueNotifiedRef = useRef<boolean>(false);
  const lastPayloadRef = useRef<OracleCallPayload | null>(null);

  const handleSelectTab = useCallback(
    (next: WorkspaceTabId) => {
      if (isEditingBirth) {
        setIsEditingBirth(false);
        if (next !== activeTab) {
          setTabHistory((prev) => [...prev.slice(-10), activeTab]);
          setActiveTab(next);
        }
        return;
      }
      if (next === activeTab) return;
      setTabHistory((prev) => [...prev.slice(-10), activeTab]);
      setActiveTab(next);
    },
    [activeTab, isEditingBirth]
  );

  const handleGoBack = useCallback(() => {
    if (isEditingBirth) {
      setIsEditingBirth(false);
      return;
    }
    setTabHistory((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const previousTab = next.pop()!;
      setActiveTab(previousTab);
      return next;
    });
  }, [isEditingBirth]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopAmbientSoundscape();
    };
  }, []);

  useEffect(() => {
    saveReminders(reminders);
  }, [reminders]);

  useEffect(() => {
    savePreferences({ voiceEnabled, aiVoice });
  }, [voiceEnabled, aiVoice]);

  const dueReminders = useMemo(() => getDueReminders(reminders), [reminders]);

  useEffect(() => {
    if (hasStartedReading && dueReminders.length > 0 && !dueNotifiedRef.current) {
      dueNotifiedRef.current = true;
      notifyDuePrediction(dueReminders[0]);
    }
  }, [hasStartedReading, dueReminders]);

  const dossier: FortuneDossier = useMemo(
    () => buildFortuneDossier(birthInput, isTimeApprox),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [birthInput, isTimeApprox, enneagramVersion]
  );

  const latestContextRef = useRef({
    birthInput,
    dossier,
    archiveRecords,
    activeSynastry,
    messages,
  });
  latestContextRef.current = {
    birthInput,
    dossier,
    archiveRecords,
    activeSynastry,
    messages,
  };

  const handleStopSpeaking = useCallback(() => {
    stopSpeaking();
    setIsSpeaking(false);
    setSpeakingMsgId(null);
  }, []);

  const handleSpeakMessage = useCallback(
    (msgId: string, fullText: string) => {
      setSpeakingMsgId(msgId);
      speakTurkish(fullText, {
        voice: aiVoice,
        onStart: () => setIsSpeaking(true),
        onEnd: () => {
          setIsSpeaking(false);
          setSpeakingMsgId(null);
        },
      });
    },
    [aiVoice]
  );

  const handleToggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) handleStopSpeaking();
      return next;
    });
  };

  const handleToggleAmbient = () => {
    const active = toggleAmbientSoundscape();
    setAmbientEnabled(active);
    if (active) playOrbChime();
  };

  const handleAddReminder = useCallback(
    (params: {
      title: string;
      predictionText: string;
      dueDate: string;
      timeframeLabel: string;
      source: 'oracle' | 'timeframe' | 'custom';
    }) => {
      const item = createReminderItem(params);
      setReminders((prev) => [item, ...prev]);
    },
    []
  );

  const handleResolveReminder = useCallback((id: string, status: 'true' | 'false') => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status, resolvedAt: new Date().toISOString() } : r
      )
    );
  }, []);

  const handleSnoozeReminder = useCallback((id: string, days: number) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, dueDate: computeDueDateIso(days) } : r
      )
    );
  }, []);

  const handleDeleteReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const callOracleServer = useCallback(
    async (payload: OracleCallPayload) => {
      lastPayloadRef.current = payload;
      handleStopSpeaking();
      setIsThinking(true);
      setOracleMood('gazing');
      if (payload.attachedCards && payload.attachedCards.length > 0) {
        setActiveCards(payload.attachedCards);
      }

      const activeBirth = payload.birthInputOverride || latestContextRef.current.birthInput;
      const activeDossier = payload.dossierOverride || latestContextRef.current.dossier;
      const activeArchive = payload.archiveOverride ?? latestContextRef.current.archiveRecords;
      const archiveMemory = buildArchiveAiMemory(activeDossier, activeArchive, activeBirth);
      const expertBlock = buildDeepSynthesis(
        activeBirth,
        activeDossier,
        payload.attachedCards
      ).promptExpertBlock;

      try {
        const res = await fetch('/api/oracle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: payload.mode,
            userMessage: payload.userMessage,
            focusHorizon: payload.focusHorizon,
            dossierText: payload.dossierText,
            expertBlock,
            tarotSummary: payload.tarotSummary,
            synastrySummary: payload.synastrySummary,
            history: payload.history,
            coveredTopics: payload.coveredTopics,
            archiveMemory,
          }),
        });

        const rawText = await res.text();
        let data: OracleApiResponse = {};

        try {
          data = JSON.parse(rawText) as OracleApiResponse;
        } catch {
          if (rawText.trim().startsWith('<')) {
            throw new Error(
              'Sunucu yanıt vermekte gecikti veya geçici bir bağlantı kesintisi oldu. Lütfen Tekrar Dene butonuna bas.'
            );
          }
          throw new Error('Küre yanıtı okunamadı. Lütfen tekrar dene.');
        }

        if (!res.ok || data.error) {
          throw new Error(
            data.error || 'Küreyle bağlantı kurulurken beklenmedik bir sorun çıktı.'
          );
        }

        const nextMood: OracleMood = data.mood || 'mystic';
        const nextHorizon: OracleTimeHorizon =
          data.horizon || payload.focusHorizon || 'overview';

        setOracleMood(nextMood);
        setOracleHorizon(nextHorizon);
        if (data.activeFocus) {
          setActiveFocus(data.activeFocus);
        }

        const msgId = `oracle_${Date.now()}`;
        const oracleMsg: OracleMessage = {
          id: msgId,
          sender: 'oracle',
          text: data.narration || '',
          teaserQuestion: data.teaserQuestion,
          suggestedReplies: data.suggestedReplies,
          horizon: nextHorizon,
          mood: nextMood,
          activeFocus: data.activeFocus,
          tarotConfirmationNeeded: data.tarotConfirmationNeeded,
          tarotConfirmationReason: data.tarotConfirmationReason,
          predictionCue: data.predictionCue,
          predictionDaysAhead: data.predictionDaysAhead,
          drawnCards: payload.attachedCards,
        };

        setMessages((prev) => [...prev.filter((m) => !m.isError), oracleMsg]);

        const updatedArchive = appendArchiveRecord({
          birthInput: activeBirth,
          dossier: activeDossier,
          question: payload.userMessage || 'İlk Harita & Geçmiş Tespiti',
          oracleMsg,
          tarotCards: payload.attachedCards,
        });
        setArchiveRecords(updatedArchive);

        if (voiceEnabled && oracleMsg.text) {
          const spoken = oracleMsg.teaserQuestion
            ? `${oracleMsg.text}. ${oracleMsg.teaserQuestion}`
            : oracleMsg.text;
          handleSpeakMessage(msgId, spoken);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Küreyle iletişim kurulurken bir hata oluştu.';
        setOracleMood('listening');
        const context = latestContextRef.current;
        const local = buildLocalReading(activeDossier, {
          mode: payload.mode,
          focusHorizon: payload.focusHorizon,
          cards: payload.attachedCards,
          synastry: context.activeSynastry,
          usedLabels: context.messages.flatMap((m) => m.activeFocus?.aspectLabel || []),
        });
        if (local) {
          setMessages((prev) => [
            ...prev.filter((m) => !m.isError),
            {
              id: `local_${Date.now()}`,
              sender: 'oracle',
              ...local,
              isLocal: true,
              localNotice: `${message} Bu metin haritandan cihazında derlendi.`,
            },
          ]);
          return;
        }
        setMessages((prev) => [
          ...prev.filter((m) => !m.isError),
          {
            id: `err_${Date.now()}`,
            sender: 'oracle',
            text: message,
            isError: true,
          },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [handleSpeakMessage, handleStopSpeaking, voiceEnabled]
  );

  const handleRetryLast = useCallback(() => {
    if (lastPayloadRef.current && !isThinking) {
      setMessages((prev) => (prev[prev.length - 1]?.isLocal ? prev.slice(0, -1) : prev));
      callOracleServer(lastPayloadRef.current);
    }
  }, [callOracleServer, isThinking]);

  const startWelcomeReading = useCallback(
    (nextDossier: FortuneDossier, nextInput?: BirthInput, nextArchive?: ArchiveRecord[]) => {
      const targetInput = nextInput || latestContextRef.current.birthInput;
      const targetArchive = nextArchive ?? loadArchiveForProfile(targetInput);
      setOracleHorizon('overview');
      setActiveFocus(undefined);
      setActiveCards(undefined);
      setActiveSynastry(null);

      if (targetArchive.length > 0) {
        const restored = restoreMessagesFromArchive(targetArchive, 5);
        setMessages(restored);
        callOracleServer({
          mode: 'chat',
          userMessage:
            'Tekrar geldim; arşivdeki önceki tespitlerimiz ile bugünkü güncel gökyüzü ve numeroloji verilerimi karşılaştır. Değişen ne, yeni yaklaşan ne varsa tekrar etmeden özetle.',
          dossierText: nextDossier.promptDossierText,
          history: restored.map((m) => ({ sender: m.sender, text: m.text })),
          coveredTopics: targetArchive.map((a) => a.topicLabel || a.question).slice(0, 8),
          birthInputOverride: targetInput,
          dossierOverride: nextDossier,
          archiveOverride: targetArchive,
        });
      } else {
        setMessages([]);
        callOracleServer({
          mode: 'welcome',
          dossierText: nextDossier.promptDossierText,
          history: [],
          coveredTopics: [],
          birthInputOverride: targetInput,
          dossierOverride: nextDossier,
          archiveOverride: [],
        });
      }
    },
    [callOracleServer]
  );

  const handleBirthRitualSubmit = (data: BirthInput, approx: boolean) => {
    playOrbChime();
    setBirthInput(data);
    setIsTimeApprox(approx);
    setHasStartedReading(true);
    setIsEditingBirth(false);
    setActiveTab('chat');
    setTabHistory([]);

    const freshDossier = buildFortuneDossier(data, approx);
    const freshArchive = loadArchiveForProfile(data);
    setArchiveRecords(freshArchive);
    startWelcomeReading(freshDossier, data, freshArchive);
  };

  const handlePreviewChange = useCallback(
    (draft: BirthInput, approx: boolean) => {
      if (hasStartedReading && !isEditingBirth) return;
      setBirthInput((prev) =>
        prev.birthDate === draft.birthDate &&
        prev.birthTime === draft.birthTime &&
        prev.location.latitude === draft.location.latitude &&
        prev.location.city === draft.location.city &&
        prev.location.district === draft.location.district &&
        isTimeApprox === approx
          ? prev
          : draft
      );
      setIsTimeApprox(approx);
    },
    [hasStartedReading, isEditingBirth, isTimeApprox]
  );

  const handleSaveProfile = (data: BirthInput) => {
    const updated = saveBirthProfile(data);
    setSavedProfiles(updated);
  };

  const handleDeleteProfile = (id: string) => {
    const updated = deleteBirthProfile(id);
    setSavedProfiles(updated);
  };

  const handleSendPrompt = (
    userText: string,
    focusHorizon?: OracleTimeHorizon,
    tarotCards?: DrawnCardState[],
    synastrySummary?: string
  ) => {
    const userMsg: OracleMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: userText,
    };

    const cleanMessages = messages.filter((m) => !m.isError);
    const nextHistory = [
      ...cleanMessages.filter((m) => !m.isLocal).map((m) => ({
        sender: m.sender,
        text: m.teaserQuestion ? `${m.text}\n${m.teaserQuestion}` : m.text,
      })),
      { sender: 'user' as const, text: userText },
    ];

    const coveredTopics = cleanMessages
      .filter((m) => m.sender === 'oracle' && m.activeFocus?.aspectLabel)
      .map((m) => m.activeFocus!.aspectLabel!)
      .slice(-6);

    setMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
    if (focusHorizon) setOracleHorizon(focusHorizon);

    const tarotSummary =
      tarotCards && tarotCards.length > 0
        ? tarotCards
            .map(
              (c) =>
                `${c.position.titleTr}: ${c.card.nameTr} (${c.isReversed ? 'Ters' : 'Düz'}) — ${
                  c.isReversed ? c.card.reversedMeaning : c.card.uprightMeaning
                }`
            )
            .join('\n')
        : undefined;

    const mode: 'chat' | 'tarot' | 'love' =
      tarotCards && tarotCards.length > 0
        ? 'tarot'
        : synastrySummary
        ? 'love'
        : 'chat';

    callOracleServer({
      mode,
      userMessage: userText,
      focusHorizon,
      dossierText: dossier.promptDossierText,
      tarotSummary,
      synastrySummary,
      history: nextHistory,
      coveredTopics,
      attachedCards: tarotCards,
    });
  };

  const showingWorkspace = hasStartedReading && !isEditingBirth;
  const canGoBack = hasStartedReading && (isEditingBirth || tabHistory.length > 0);

  return (
    <div className="min-h-screen text-[#F4EFE0] flex flex-col relative">
      <StarfieldCanvas />

      {/* Subtle Midnight Emerald, Indigo & Amber Cosmic Glows */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] z-0 bg-[radial-gradient(ellipse_70%_60%_at_20%_0%,rgba(16,185,129,0.14),transparent_65%),radial-gradient(ellipse_65%_55%_at_80%_0%,rgba(99,102,241,0.16),transparent_62%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          ambientEnabled={ambientEnabled}
          onToggleAmbient={handleToggleAmbient}
          showBirthButton={hasStartedReading}
          isEditingBirth={isEditingBirth}
          onOpenBirthModal={() => setIsEditingBirth((prev) => !prev)}
          onOpenReminders={() => handleSelectTab('reminders')}
          dueRemindersCount={dueReminders.length}
          canGoBack={canGoBack}
          onGoBack={handleGoBack}
        />

        <main
          className={`flex-1 max-w-7xl w-full mx-auto ${
            hasStartedReading
              ? 'px-0 sm:px-5 lg:px-8 py-0 sm:py-3 lg:py-4 pb-[54px] lg:pb-8'
              : 'px-3 sm:px-6 lg:px-8 py-3 sm:py-6'
          }`}
        >
          {!showingWorkspace ? (
            <div className="space-y-4 sm:space-y-6 px-3 sm:px-0 py-3 sm:py-0">
              {!hasStartedReading && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pb-2.5 border-b border-[#D4AF37]/16 text-xs text-[#9AA2A5]">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[#F2D680] font-semibold">Bugünkü Gökyüzü</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F4EFE0]">{dossier.liveSky.moonPhaseName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dossier.liveSky.planetaryHourTheme}</span>
                  </div>
                  <span className="hidden sm:inline text-[#8F9699]">
                    6 Sistem · Dinamik Çark · İnteraktif Tarot
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
                <div className="lg:col-span-5 order-2 lg:order-1">
                  <FortuneTellerStage
                    dossier={dossier}
                    mood="smiling"
                    horizon="overview"
                    isThinking={false}
                    isSpeaking={isSpeaking}
                    onAskAboutPlacement={() => {
                      if (!hasStartedReading) {
                        handleBirthRitualSubmit(birthInput, isTimeApprox);
                      } else {
                        handleSelectTab('chat');
                      }
                    }}
                    onTouchOrb={() => {
                      if (!hasStartedReading) {
                        handleBirthRitualSubmit(birthInput, isTimeApprox);
                      } else {
                        handleSelectTab('chat');
                      }
                    }}
                    onStopSpeaking={handleStopSpeaking}
                  />
                </div>

                <div className="lg:col-span-7 order-1 lg:order-2">
                  <BirthRitualForm
                    currentInput={birthInput}
                    previewDossier={dossier}
                    savedProfiles={savedProfiles}
                    aiVoice={aiVoice}
                    onChangeAiVoice={setAiVoice}
                    onPreviewChange={handlePreviewChange}
                    onSubmit={handleBirthRitualSubmit}
                    onSaveProfile={handleSaveProfile}
                    onDeleteProfile={handleDeleteProfile}
                    onClose={() => setIsEditingBirth(false)}
                    isFirstTime={!hasStartedReading}
                  />
                </div>
              </div>
            </div>
          ) : (
            <OracleParlorView
              activeTab={activeTab}
              onChangeTab={handleSelectTab}
              birthInput={birthInput}
              dossier={dossier}
              messages={messages}
              mood={oracleMood}
              horizon={oracleHorizon}
              activeFocus={activeFocus}
              activeCards={activeCards}
              activeSynastry={activeSynastry}
              isThinking={isThinking}
              isSpeaking={isSpeaking}
              speakingMsgId={speakingMsgId}
              reminders={reminders}
              dueReminders={dueReminders}
              archiveRecords={archiveRecords}
              onDeleteArchiveRecord={(id) => setArchiveRecords(deleteArchiveRecord(id, birthInput))}
              onClearArchive={() => setArchiveRecords(clearArchiveForProfile(birthInput))}
              onAddReminder={handleAddReminder}
              onResolveReminder={handleResolveReminder}
              onSnoozeReminder={handleSnoozeReminder}
              onDeleteReminder={handleDeleteReminder}
              onSetSynastry={setActiveSynastry}
              onSendPrompt={handleSendPrompt}
              onSpeakMessage={handleSpeakMessage}
              onStopSpeaking={handleStopSpeaking}
              onResetSession={() => startWelcomeReading(dossier, birthInput, archiveRecords)}
              onRetryLast={handleRetryLast}
              onEnneagramUpdated={() => setEnneagramVersion((v) => v + 1)}
            />
          )}
        </main>

        {/* Persistent Mobile Bottom Navigation Bar — stays visible even inside Settings! */}
        {hasStartedReading && (
          <BottomNavBar
            activeTab={activeTab}
            isEditingBirth={isEditingBirth}
            archiveCount={archiveRecords.length}
            onSelectTab={handleSelectTab}
          />
        )}

        <footer
          className={`border-t border-[#D4AF37]/14 bg-[#050A0E]/80 py-4 mt-6 text-xs text-[#8F9699] ${
            hasStartedReading ? 'hidden lg:block' : 'pb-safe'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
            <span className="font-retro italic text-[#F2D680] font-semibold tracking-wide text-sm">
              Müneccime
            </span>
            <span className="text-[11px]">
              © {new Date().getFullYear()} Müneccime · Kozmik Tarot &amp; Harita Atölyesi
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default App;
