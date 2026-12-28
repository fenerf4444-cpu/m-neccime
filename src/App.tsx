import React, { useState, useMemo, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import type { User } from 'firebase/auth';
import {
  BirthInput,
  DrawnCardState,
  FortuneDossier,
  OracleActiveFocus,
  OracleMessage,
  OracleMood,
  OracleTimeHorizon,
  ProfileRelationTag,
  SavedBirthProfile,
} from './types';
import {
  EMPTY_BIRTH_INPUT,
  buildCurrentSkyInput,
  hasBirthData,
  loadSavedProfiles,
  replaceSavedProfiles,
  renameBirthProfile,
  saveBirthProfile,
  deleteBirthProfile,
} from './services/profileStorage';
import {
  buildFortuneDossier,
  SynastryNarrativeReport,
} from './services/fortuneNarrativeEngine';
import { adoptStrayAnswers, moveRecordsToCompletedName, moveRecordsToCorrectedName } from './services/nameChangeService';
import type { NameInput } from './services/nameService';
import { buildLocalReading } from './services/localReadingEngine';
import { loadPreferences, savePreferences } from './services/preferencesService';
import { buildReadingFocus } from './services/readingBriefEngine';
import { QUESTION_NOTE } from './services/questionDeckEngine';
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
  PredictionDomain,
  PredictionReminder,
  buildAccuracyAiCalibration,
  computeDueDateIso,
  createReminderItem,
  getDueReminders,
  loadReminders,
  dueDatesOf,
  saveReminders,
} from './services/predictionReminderService';
import {
  ArchiveLiveSnapshot,
  ArchiveRecord,
  DREAM_LABEL,
  DAY_CARD_LABEL,
  DAY_READING_LABEL,
  FIRST_READING_LABEL,
  appendArchiveRecord,
  forgetToldFact,
  keepToldFacts,
  buildProfileKey,
  clearArchiveForProfile,
  deleteArchiveRecord,
  loadAllLocalArchiveRecords,
  loadArchiveForProfile,
  mergeArchiveRecordsFromCloud,
  restoreMessagesFromArchive,
} from './services/archiveMemoryService';
import type { DreamNight } from './services/dreamService';
import { findChartSurprises } from './services/chartSurpriseEngine';
import { DailyCard, drawDailyCard, getDailyCard } from './services/dailyCardService';
import { buildDailyPulse } from './services/dailyPulseEngine';
import {
  CardReading,
  DayReading,
  getSavedReading,
  joinDayReading,
  loadCardReading,
  explainDecision,
  loadDayReading,
  pickSurpriseIndex,
} from './services/dayReadingService';
import { fetchSseStream } from './services/streamingClient';
import {
  GuestRecordCounts,
  declineGuestRecords,
  eraseAccountFromDevice,
  getActiveAccount,
  getPendingGuestRecords,
  moveGuestRecordsToAccount,
  setActiveAccount,
} from './services/accountStorage';
import { ShareCardPayload } from './services/shareCardGenerator';
import {
  createCloudArchiveRecord,
  createCloudReminder,
  deleteCloudAccount,
  deleteCloudArchiveRecord,
  deleteCloudProfile,
  deleteCloudReminder,
  ensureUserAccountDoc,
  loadUserCloudBundle,
  resolveCloudReminder,
  snoozeCloudReminder,
  signInWithGoogle,
  signOutOfCloud,
  upsertCloudProfile,
  warmUpCloud,
  watchAccount,
} from './services/cloudClient';
import { refreshDailyNotes, turnOffDailyNotes } from './services/dailyNotes';
import { deleteAllInvites, forgetOpenInvite, parseInviteUrl, takeOpenInvite, type InviteLink } from './services/inviteService';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import { DELETE_ACCOUNT_QUERY } from './config/site';
import { closeTopLayer, useBackToClose } from './hooks/useBackToClose';
import { OPEN_URL_EVENT, connectNativeApp } from './services/platform';
import { connectBrowserBack, setTabSteps } from './services/backSteps';
import { buildDailyOpening, recentOpenings, rememberOpening } from './services/dailyOpening';
import type { SubViews } from './components/OracleParlorView';
import { SkyBackdrop } from './components/SkyBackdrop';
import { Navbar } from './components/Navbar';
import { BottomNavBar, WorkspaceTabId } from './components/BottomNavBar';
import { ChartReveal } from './components/ChartReveal';
import {
  answerLifeQuestion,
  buildPersonAiMemory,
  clearLifeProfile,
  forgetLifeFact,
  listKnownFacts,
  loadLifeProfile,
  nextLifeQuestion,
  readAiQuestion,
  skipLifeQuestion,
  type LifeProfile,
} from './services/lifeProfileService';
import { crisisNote, type DecisionResult } from './services/decisionEngine';
import {
  loadPredictionLog,
  logPredictions,
  markPrediction,
  type LoggedPrediction,
} from './services/predictionLogService';
import { accentForChart } from './components/TodayView';
import { ShareCardModal } from './components/ShareCardModal';
import { OfflineIndicator } from './components/OfflineIndicator';

// Someone who has already given their birth data goes straight to their day.
const opensDirectly = hasBirthData(loadSavedProfiles()[0]?.input || EMPTY_BIRTH_INPUT);
const importForm = () => import('./components/BirthRitualForm');
const importParlor = () => import('./components/OracleParlorView');
// Asked for now, so it arrives together with the app and not after it.
void (opensDirectly ? importParlor() : importForm()).catch(() => undefined);

const BirthRitualForm = lazy(() => importForm().then((m) => ({ default: m.BirthRitualForm })));
const NameSheet = lazy(() => import('./components/NameSheet').then((m) => ({ default: m.NameSheet })));
const PrivacySheet = lazy(() => import('./components/PrivacySheet').then((m) => ({ default: m.PrivacySheet })));
const InviteView = lazy(() => import('./components/InviteView').then((m) => ({ default: m.InviteView })));
const FortuneTellerStage = lazy(() =>
  import('./components/FortuneTellerStage').then((m) => ({ default: m.FortuneTellerStage }))
);
const OracleParlorView = lazy(() =>
  importParlor().then((m) => ({ default: m.OracleParlorView }))
);

interface OracleApiResponse {
  mood?: OracleMood;
  horizon?: OracleTimeHorizon;
  narration?: string;
  teaserQuestion?: string;
  suggestedReplies?: string[];
  activeFocus?: OracleActiveFocus;
  basisIds?: string[];
  learnedFacts?: string[];
  askPerson?: unknown;
  tarotConfirmationNeeded?: boolean;
  tarotConfirmationReason?: string;
  predictionCue?: string;
  predictionDaysAhead?: number;
  error?: string;
}

/** Turns the signal ids the AI cites into the calculated data; unknown ids are ignored. */
function describeBasis(dossier: FortuneDossier, ids: unknown): string | undefined {
  if (!Array.isArray(ids)) return undefined;
  const cited = dossier.signals.all.filter((s) => ids.includes(s.id));
  return cited.map((s) => s.basis).join(' | ') || undefined;
}

interface OracleCallPayload {
  mode: 'welcome' | 'chat' | 'tarot' | 'love';
  userMessage?: string;
  focusHorizon?: OracleTimeHorizon;
  dossierText: string;
  tarotSummary?: string;
  synastrySummary?: string;
  /** Results the question is about that are not in the chart, such as a cast hexagram. */
  extraFacts?: string;
  history: { sender: 'oracle' | 'user'; text: string }[];
  coveredTopics: string[];
  attachedCards?: DrawnCardState[];
  birthInputOverride?: BirthInput;
  dossierOverride?: FortuneDossier;
  archiveOverride?: ArchiveRecord[];
}

/** What was on screen before a step, so the back button can return to it. */
interface NavStep {
  tab: WorkspaceTabId;
  subViews: SubViews;
}
const FIRST_PAGES: SubViews = { analysis: 'overview', systems: 'overview' };

export const App: React.FC = () => {
  const [savedProfiles, setSavedProfiles] = useState<SavedBirthProfile[]>(() =>
    loadSavedProfiles()
  );
  const [birthInput, setBirthInput] = useState<BirthInput>(
    () => loadSavedProfiles()[0]?.input || EMPTY_BIRTH_INPUT
  );
  const [isTimeApprox, setIsTimeApprox] = useState<boolean>(() =>
    Boolean(birthInput.timeUnknown)
  );
  const [hasStartedReading, setHasStartedReading] = useState<boolean>(opensDirectly);
  const [isEditingBirth, setIsEditingBirth] = useState<boolean>(false);
  /** The chart whose name is being corrected. */
  const [fixingName, setFixingName] = useState<BirthInput | null>(null);

  // App-like Tab History Stack
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('today');
  const [subViews, setSubViews] = useState<SubViews>(FIRST_PAGES);
  const [tabHistory, setTabHistory] = useState<NavStep[]>([]);

  const [messages, setMessages] = useState<OracleMessage[]>([]);
  const [oracleMood, setOracleMood] = useState<OracleMood>('smiling');
  const [oracleHorizon, setOracleHorizon] = useState<OracleTimeHorizon>('overview');
  const [activeFocus, setActiveFocus] = useState<OracleActiveFocus | undefined>(undefined);
  const [activeCards, setActiveCards] = useState<DrawnCardState[] | undefined>(undefined);
  const [activeSynastry, setActiveSynastry] = useState<SynastryNarrativeReport | null>(null);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [dayReading, setDayReading] = useState<DayReading | null>(null);
  const [isDayLoading, setIsDayLoading] = useState<boolean>(false);
  const [predictionLog, setPredictionLog] = useState<LoggedPrediction[]>(() => loadPredictionLog(birthInput));
  const [life, setLife] = useState<LifeProfile>(() => loadLifeProfile(birthInput));
  const [dailyCard, setDailyCard] = useState<DailyCard | null>(null);
  const [cardReading, setCardReading] = useState<CardReading | null>(null);
  const [isCardLoading, setIsCardLoading] = useState<boolean>(false);
  const [isRevealing, setIsRevealing] = useState<boolean>(false);
  const prefersStill = useReducedMotion();

  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(
    () => loadPreferences().voiceEnabled
  );
  const [aiVoice, setAiVoice] = useState<AiVoicePersonaId>(() => loadPreferences().aiVoice);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const [reminders, setReminders] = useState<PredictionReminder[]>(() => loadReminders());
  const [archiveRecords, setArchiveRecords] = useState<ArchiveRecord[]>(() =>
    loadArchiveForProfile(loadSavedProfiles()[0]?.input || EMPTY_BIRTH_INPUT)
  );
  const [enneagramVersion, setEnneagramVersion] = useState<number>(0);
  /** A relationship invitation that was opened from its link. */
  const [invite, setInvite] = useState<InviteLink | null>(takeOpenInvite);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);

  // Firebase Auth & Cloud Sync State
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [showPrivacy, setShowPrivacy] = useState<boolean>(() =>
    new URLSearchParams(window.location.search).has(DELETE_ACCOUNT_QUERY)
  );
  const [pendingGuest, setPendingGuest] = useState<GuestRecordCounts | null>(null);

  /** Changes with the date, so everything calculated from today's sky is calculated again. */
  const [skyDay, setSkyDay] = useState<string>(() => new Date().toDateString());

  const lastPayloadRef = useRef<OracleCallPayload | null>(null);
  const syncedUidRef = useRef<string | null>(null);
  /** Goes up when the person using the app changes, so late answers for the last one are dropped. */
  const sessionRef = useRef<number>(0);
  /** Goes up when another chart is opened, so a late reading never lands on it. */
  const dayRequestRef = useRef<number>(0);
  /** The form showed a guest's saved chart when an account opened, so it was cleared. */
  const guestFormClearedRef = useRef<boolean>(false);

  const goTo = useCallback(
    (tab: WorkspaceTabId, next: SubViews) => {
      setIsEditingBirth(false);
      if (tab === activeTab && next.analysis === subViews.analysis && next.systems === subViews.systems) return;
      setTabHistory((prev) => [...prev.slice(-10), { tab: activeTab, subViews }]);
      setActiveTab(tab);
      setSubViews(next);
    },
    [activeTab, subViews]
  );
  const handleSelectTab = useCallback((next: WorkspaceTabId) => goTo(next, subViews), [goTo, subViews]);
  /** Opens a page inside Analiz or Sistem, from any tab. */
  const handleOpenView = useCallback(
    (next: Partial<SubViews>) => goTo(next.analysis ? 'analysis' : 'systems', { ...subViews, ...next }),
    [goTo, subViews]
  );

  const handleGoBack = useCallback(() => {
    if (isEditingBirth) {
      setIsEditingBirth(false);
      return;
    }
    const last = tabHistory.at(-1);
    if (!last) return;
    setTabHistory(tabHistory.slice(0, -1));
    setActiveTab(last.tab);
    setSubViews(last.subViews);
  }, [isEditingBirth, tabHistory]);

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

  const dossier: FortuneDossier = useMemo(
    () =>
      hasBirthData(birthInput)
        ? buildFortuneDossier(birthInput, isTimeApprox)
        : buildFortuneDossier(buildCurrentSkyInput(), false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [birthInput, isTimeApprox, enneagramVersion, skyDay]
  );

  // Notes are written two weeks ahead; opening the app writes the next two weeks.
  useEffect(() => {
    if (!hasStartedReading) return;
    refreshDailyNotes(birthInput, dueDatesOf(reminders)).catch((err) => console.error('Daily notes not renewed:', err));
  }, [hasStartedReading, birthInput, reminders, skyDay]);

  // The phone app hands over a link it was opened with.
  useEffect(() => {
    const onOpenUrl = (e: Event) => {
      const link = parseInviteUrl(String((e as CustomEvent).detail));
      if (link) setInvite(link);
    };
    window.addEventListener(OPEN_URL_EVENT, onOpenUrl);
    return () => window.removeEventListener(OPEN_URL_EVENT, onOpenUrl);
  }, []);

  const latestContextRef = useRef({
    birthInput,
    dossier,
    archiveRecords,
    activeSynastry,
    messages,
    reminders,
    cloudUser,
    hasStartedReading,
  });
  latestContextRef.current = {
    birthInput,
    dossier,
    archiveRecords,
    activeSynastry,
    messages,
    reminders,
    cloudUser,
    hasStartedReading,
  };

  /** Clears everything the previous person left on screen. */
  const resetSession = useCallback(() => {
    sessionRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
    setSpeakingMsgId(null);
    const input = loadSavedProfiles()[0]?.input || EMPTY_BIRTH_INPUT;
    setBirthInput(input);
    setIsTimeApprox(Boolean(input.timeUnknown));
    setHasStartedReading(false);
    setIsEditingBirth(false);
    setActiveTab('today');
    setTabHistory([]);
    setSubViews(FIRST_PAGES);
    setMessages([]);
    setActiveFocus(undefined);
    setActiveCards(undefined);
    setActiveSynastry(null);
    setShareCardPayload(null);
    setIsThinking(false);
    dayRequestRef.current += 1;
    setDayReading(null);
    setIsDayLoading(false);
    setDailyCard(null);
    setCardReading(null);
    setIsCardLoading(false);
    setIsRevealing(false);
    lastPayloadRef.current = null;
    guestFormClearedRef.current = false;
  }, []);

  /** Points storage at the given account's own area and shows its records. */
  const switchAccount = useCallback(
    (uid: string | null) => {
      const previous = getActiveAccount();
      if (previous === uid) return;
      const context = latestContextRef.current;
      const guestChart = previous ? undefined : loadSavedProfiles()[0];
      setActiveAccount(uid);
      setPendingGuest(null);
      // The next person on this phone must not get the last one's notes.
      if (previous) void turnOffDailyNotes().catch(() => undefined);
      // Someone who signs in part-way keeps their reading; leaving an account clears it.
      if (previous) resetSession();
      const profiles = loadSavedProfiles();
      setSavedProfiles(profiles);
      setReminders(loadReminders());
      setArchiveRecords(
        loadArchiveForProfile(
          previous
            ? profiles[0]?.input || EMPTY_BIRTH_INPUT
            : context.birthInput
        )
      );
      setEnneagramVersion((v) => v + 1);
      // The guest's chart may be someone else's: do not leave it filled in for this account.
      if (
        guestChart &&
        !context.hasStartedReading &&
        buildProfileKey(guestChart.input) === buildProfileKey(context.birthInput)
      ) {
        guestFormClearedRef.current = true;
        const input = profiles[0]?.input || EMPTY_BIRTH_INPUT;
        setBirthInput(input);
        setIsTimeApprox(Boolean(input.timeUnknown));
      }
    },
    [resetSession]
  );

  /** Fills the cleared form again once the account's own charts are known. */
  const refillClearedForm = useCallback(() => {
    const first = loadSavedProfiles()[0];
    if (!guestFormClearedRef.current || !first) return;
    guestFormClearedRef.current = false;
    if (latestContextRef.current.hasStartedReading) return;
    setBirthInput(first.input);
    setIsTimeApprox(Boolean(first.input.timeUnknown));
  }, []);

  const syncAccount = useCallback(async (user: User) => {
    const uid = user.uid;
    // The account can change during any request; nothing may be stored after that.
    const isCurrent = () => getActiveAccount() === uid;
    setIsCloudSyncing(true);

    try {
      await ensureUserAccountDoc(user);
      const cloud = await loadUserCloudBundle(uid);
      if (!isCurrent()) return;

      // Guest records this account already has in the cloud are its own older copies.
      moveGuestRecordsToAccount(
        new Set([...cloud.profiles, ...cloud.archive, ...cloud.reminders].map((r) => r.id))
      );
      setEnneagramVersion((v) => v + 1);

      // Merge profiles (cloud + local)
      const localProfiles = loadSavedProfiles();
      const profMap = new Map<string, SavedBirthProfile>();
      /** Names corrected here or on another device: the wrong one, then the right one. */
      const corrected: [BirthInput, BirthInput][] = [];
      const correctedHere: SavedBirthProfile[] = [];
      for (const p of [...cloud.profiles, ...localProfiles]) {
        const cloudCopy = profMap.get(p.id);
        if (!cloudCopy) {
          profMap.set(p.id, p);
          continue;
        }
        const inCloud = { ...cloudCopy.input };
        if (inCloud.birthDate === p.input.birthDate && buildProfileKey(inCloud) !== buildProfileKey(p.input)) {
          if (p.createdAt > (cloud.profileUpdatedAt[p.id] ?? '')) {
            const { name, surname, birthSurname } = p.input;
            Object.assign(cloudCopy.input, { name, surname, birthSurname });
            corrected.push([inCloud, cloudCopy.input]);
            correctedHere.push(cloudCopy);
          } else {
            corrected.push([p.input, cloudCopy.input]);
          }
        }
        if (cloudCopy.input.surname === undefined && cloudCopy.input.name === p.input.name) {
          cloudCopy.input.surname = p.input.surname;
          cloudCopy.input.birthSurname = p.input.birthSurname;
        }
        if (cloudCopy.input.timeUnknown === undefined) {
          // Written before the cloud stored these fields: keep what this device knows.
          cloudCopy.input.timeUnknown = p.input.timeUnknown;
          cloudCopy.input.location.timeZoneId ??= p.input.location.timeZoneId;
        }
      }
      const mergedProfiles = replaceSavedProfiles(Array.from(profMap.values()));
      setSavedProfiles(mergedProfiles);
      refillClearedForm();

      // Merge archive
      const localArchive = loadAllLocalArchiveRecords();
      mergeArchiveRecordsFromCloud(cloud.archive, latestContextRef.current.birthInput);
      // The cloud keeps old records under the name they were made with.
      for (const [wrong, right] of corrected) moveRecordsToCorrectedName(wrong, right);
      for (const p of mergedProfiles) moveRecordsToCompletedName(p.input, mergedProfiles);
      adoptStrayAnswers(mergedProfiles);
      const openKey = buildProfileKey(latestContextRef.current.birthInput);
      const renamed = corrected.find(([wrong]) => buildProfileKey(wrong) === openKey)?.[1];
      if (renamed) {
        const { name, surname, birthSurname } = renamed;
        const open = { ...latestContextRef.current.birthInput, name, surname, birthSurname };
        latestContextRef.current.birthInput = open;
        setBirthInput(open);
      }
      setArchiveRecords(loadArchiveForProfile(latestContextRef.current.birthInput));

      // Merge reminders
      const localReminders = loadReminders();
      const remMap = new Map<string, PredictionReminder>();
      for (const r of [...cloud.reminders, ...localReminders]) {
        if (!remMap.has(r.id)) remMap.set(r.id, r);
      }
      const mergedReminders = Array.from(remMap.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      setReminders(mergedReminders);
      saveReminders(mergedReminders);

      // Push records that only this device has
      const cloudProfIds = new Set(cloud.profiles.map((p) => p.id));
      const localOnlyProfs = localProfiles.filter(
        (p) => !cloudProfIds.has(p.id)
      );
      for (const p of [...correctedHere, ...localOnlyProfs.slice(0, 15)]) {
        if (!isCurrent()) return;
        await upsertCloudProfile(uid, p).catch(() => undefined);
      }
      const cloudArcIds = new Set(cloud.archive.map((a) => a.id));
      for (const rec of localArchive.filter((a) => !cloudArcIds.has(a.id)).slice(0, 20)) {
        if (!isCurrent()) return;
        await createCloudArchiveRecord(uid, rec).catch(() => undefined);
      }
      const cloudRemIds = new Set(cloud.reminders.map((r) => r.id));
      for (const rem of localReminders.filter((r) => !cloudRemIds.has(r.id)).slice(0, 20)) {
        if (!isCurrent()) return;
        await createCloudReminder(uid, rem).catch(() => undefined);
      }
    } catch (err) {
      console.error('Cloud sync failed:', err);
      if (isCurrent()) {
        setCloudError('Bulut verileri eşlenirken bağlantı sorunu oluştu. Yerel kayıtların korunuyor.');
      }
    } finally {
      if (isCurrent()) {
        setIsCloudSyncing(false);
        const pending = getPendingGuestRecords();
        setPendingGuest(pending);
        // The question is asked in the birth form.
        if (pending) setIsEditingBirth(true);
      }
    }
  }, [refillClearedForm]);

  // Goes up once: when there is an account to follow.
  const [followsAccount, setFollowsAccount] = useState<boolean>(() => getActiveAccount() !== null);

  // The other parts of the app are fetched once the first screen has had its time.
  useEffect(() => {
    const timer = setTimeout(() => {
      warmUpCloud();
      void importForm().catch(() => undefined);
      void importParlor().catch(() => undefined);
    }, 6000);
    return () => clearTimeout(timer);
  }, []);

  // Subscribe to Firebase Auth & hydrate merged cloud bundle
  useEffect(() => {
    if (!followsAccount) return;
    const unsub = watchAccount((user) => {
      setCloudUser(user);
      setCloudError(null);
      switchAccount(user?.emailVerified ? user.uid : null);

      if (!user?.emailVerified) {
        syncedUidRef.current = null;
        setIsCloudSyncing(false);
        if (user) {
          setCloudError('Bulut senkronizasyonu için doğrulanmış bir Google e-posta hesabı gerekiyor.');
        }
        return;
      }

      if (syncedUidRef.current === user.uid) return;
      syncedUidRef.current = user.uid;
      void syncAccount(user);
    });

    return () => unsub();
  }, [followsAccount, switchAccount, syncAccount]);

  const handleImportGuestRecords = useCallback(() => {
    const user = latestContextRef.current.cloudUser;
    if (!user || getActiveAccount() !== user.uid) return;
    setPendingGuest(null);
    moveGuestRecordsToAccount();
    void syncAccount(user);
  }, [syncAccount]);

  const handleKeepGuestRecords = useCallback(() => {
    declineGuestRecords();
    setPendingGuest(null);
  }, []);

  const handleSignInCloud = useCallback(async () => {
    setCloudError(null);
    setIsCloudSyncing(true);
    try {
      await signInWithGoogle();
      setFollowsAccount(true);
    } catch (err: unknown) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setCloudError('Giriş penceresi kapatıldı.');
      } else if (code === 'auth/popup-blocked') {
        setCloudError('Tarayıcı açılır pencereyi engelledi. Lütfen izin verip tekrar dene.');
      } else {
        setCloudError('Google ile giriş yapılamadı. Biraz sonra tekrar dene.');
      }
      setIsCloudSyncing(false);
    }
  }, []);

  const handleSignOutCloud = useCallback(async () => {
    setCloudError(null);
    try {
      await signOutOfCloud();
    } catch {
      setCloudError('Çıkış yapılırken sorun oluştu.');
    }
  }, []);

  const handleDeleteAccount = useCallback(async () => {
    const uid = latestContextRef.current.cloudUser?.uid;
    if (!uid) return;
    try {
      await deleteCloudAccount(deleteAllInvites);
    } catch (err) {
      console.error('Account could not be deleted:', err);
      throw new Error('Hesap silinemedi. İnternet bağlantını kontrol edip tekrar dene; giriş penceresi açılırsa aynı hesabı seç.');
    }
    // Signing out has already moved the app to the guest area.
    eraseAccountFromDevice(uid);
  }, []);

  const handleDeleteDevice = useCallback(async () => {
    await turnOffDailyNotes();
    await deleteAllInvites(true);
    if (latestContextRef.current.cloudUser) await signOutOfCloud();
    localStorage.clear();
    // The next start begins as on a new phone.
    window.location.replace('/');
  }, []);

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
      domain?: PredictionDomain;
    }) => {
      const item = createReminderItem(params);
      setReminders((prev) => [item, ...prev]);
      const user = latestContextRef.current.cloudUser;
      if (user?.emailVerified) {
        void createCloudReminder(user.uid, item).catch(() => undefined);
      }
    },
    []
  );

  const handleResolveReminder = useCallback(
    (id: string, status: 'true' | 'partial' | 'false', feedbackNote?: string) => {
      setReminders((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                feedbackNote: feedbackNote?.trim() || r.feedbackNote,
                resolvedAt: new Date().toISOString(),
              }
            : r
        )
      );
      const user = latestContextRef.current.cloudUser;
      if (user?.emailVerified) {
        void resolveCloudReminder(user.uid, id, status, feedbackNote).catch(() => undefined);
      }
    },
    []
  );

  const handleSnoozeReminder = useCallback((id: string, days: number) => {
    const newDueDate = computeDueDateIso(days);
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dueDate: newDueDate } : r))
    );
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified) {
      void snoozeCloudReminder(user.uid, id, newDueDate).catch(() => undefined);
    }
  }, []);

  const handleDeleteReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified) {
      void deleteCloudReminder(user.uid, id).catch(() => undefined);
    }
  }, []);

  const callOracleServer = useCallback(
    async (payload: OracleCallPayload) => {
      lastPayloadRef.current = payload;
      handleStopSpeaking();
      const crisis = crisisNote(payload.userMessage ?? '');
      if (crisis) {
        setOracleMood('listening');
        setMessages((prev) => [
          ...prev.filter((m) => !m.isError),
          { id: `care_${Date.now()}`, sender: 'oracle', text: crisis, mood: 'listening', isCare: true },
        ]);
        return;
      }
      setIsThinking(true);
      setOracleMood('gazing');
      if (payload.attachedCards && payload.attachedCards.length > 0) {
        setActiveCards(payload.attachedCards);
      }

      const activeBirth = payload.birthInputOverride || latestContextRef.current.birthInput;
      const activeDossier = payload.dossierOverride || latestContextRef.current.dossier;
      const activeArchive = payload.archiveOverride ?? latestContextRef.current.archiveRecords;
      const archiveMemory = buildPersonAiMemory(activeDossier, activeArchive, activeBirth);
      const accuracyCalibration = buildAccuracyAiCalibration(latestContextRef.current.reminders);
      const expertBlock = [
        payload.extraFacts,
        buildReadingFocus(
          activeDossier,
          activeBirth,
          // A ready question shows a short label; its full wording says which part of the chart to read.
          [payload.userMessage, payload.extraFacts?.startsWith(QUESTION_NOTE) && payload.extraFacts].filter(Boolean).join(' '),
          payload.attachedCards
        ),
      ]
        .filter(Boolean)
        .join('\n\n');

      const msgId = `oracle_${Date.now()}`;
      const session = sessionRef.current;
      const isStale = () => sessionRef.current !== session;
      let placeholderAdded = false;

      try {
        let streamError: string | null = null;
        let finalMsg: OracleMessage | null = null;
        let learnedFacts: unknown;

        await fetchSseStream<OracleApiResponse>(
          '/api/oracle-stream',
          {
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
            accuracyCalibration,
          },
          {
            onDelta: (_chunk, accumulated) => {
              if (isStale()) return;
              if (!placeholderAdded) {
                placeholderAdded = true;
                setMessages((prev) => [
                  ...prev.filter((m) => !m.isError),
                  {
                    id: msgId,
                    sender: 'oracle',
                    text: accumulated,
                    horizon: payload.focusHorizon || 'overview',
                    mood: 'gazing',
                    drawnCards: payload.attachedCards,
                    isStreaming: true,
                  },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) => (m.id === msgId ? { ...m, text: accumulated } : m))
                );
              }
            },
            onDone: (fullText, data) => {
              if (isStale()) return;
              const nextMood: OracleMood = data.mood || 'mystic';
              const nextHorizon: OracleTimeHorizon =
                data.horizon || payload.focusHorizon || 'overview';

              setOracleMood(nextMood);
              setOracleHorizon(nextHorizon);
              if (data.activeFocus) {
                setActiveFocus(data.activeFocus);
              }

              const resolvedText = fullText.trim() || data.narration || '';
              const oracleMsg: OracleMessage = {
                id: msgId,
                sender: 'oracle',
                text: resolvedText,
                teaserQuestion: data.teaserQuestion,
                suggestedReplies: Array.isArray(data.suggestedReplies)
                  ? data.suggestedReplies.slice(0, 4)
                  : undefined,
                askPerson:
                  readAiQuestion(data.askPerson, loadLifeProfile(activeBirth)) ?? undefined,
                horizon: nextHorizon,
                mood: nextMood,
                activeFocus: data.activeFocus,
                basis: describeBasis(activeDossier, data.basisIds),
                tarotConfirmationNeeded: Boolean(data.tarotConfirmationNeeded),
                tarotConfirmationReason: data.tarotConfirmationReason || undefined,
                predictionCue:
                  typeof data.predictionCue === 'string' && data.predictionCue.trim()
                    ? data.predictionCue.trim()
                    : undefined,
                predictionDaysAhead:
                  typeof data.predictionDaysAhead === 'number' && data.predictionDaysAhead > 0
                    ? Math.min(365, Math.round(data.predictionDaysAhead))
                    : undefined,
                drawnCards: payload.attachedCards,
                isStreaming: false,
              };

              finalMsg = oracleMsg;
              learnedFacts = data.learnedFacts;
              setMessages((prev) => {
                const withoutErr = prev.filter((m) => !m.isError);
                const exists = withoutErr.some((m) => m.id === msgId);
                return exists
                  ? withoutErr.map((m) => (m.id === msgId ? oracleMsg : m))
                  : [...withoutErr, oracleMsg];
              });
            },
            onError: (msg) => {
              streamError = msg;
            },
          }
        );

        if (isStale()) return;
        if (streamError) {
          throw new Error(streamError);
        }

        if (finalMsg && (finalMsg as OracleMessage).text) {
          const completedMsg = finalMsg as OracleMessage;
          const updatedArchive = appendArchiveRecord({
            birthInput: activeBirth,
            dossier: activeDossier,
            question: payload.userMessage || FIRST_READING_LABEL,
            oracleMsg: completedMsg,
            tarotCards: payload.attachedCards,
            learnedFacts: keepToldFacts(learnedFacts, payload.userMessage),
          });
          setArchiveRecords(updatedArchive);

          const user = latestContextRef.current.cloudUser;
          if (user?.emailVerified && updatedArchive[0]) {
            void createCloudArchiveRecord(user.uid, updatedArchive[0]).catch(() => undefined);
          }

          if (voiceEnabled && completedMsg.text) {
            const spoken = completedMsg.teaserQuestion
              ? `${completedMsg.text}. ${completedMsg.teaserQuestion}`
              : completedMsg.text;
            handleSpeakMessage(msgId, spoken);
          }
        }
      } catch (err: unknown) {
        if (isStale()) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Küreyle iletişim kurulurken bir hata oluştu.';
        setOracleMood('listening');
        const context = latestContextRef.current;
        const local = buildLocalReading(activeDossier, {
          mode: payload.mode,
          focusHorizon: payload.focusHorizon,
          question: payload.userMessage,
          birthInput: activeBirth,
          cards: payload.attachedCards,
          synastry: context.activeSynastry,
          usedLabels: context.messages.flatMap((m) => m.activeFocus?.aspectLabel || []),
        });
        if (local) {
          setMessages((prev) => [
            ...prev.filter((m) => !m.isError && m.id !== msgId),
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
          ...prev.filter((m) => !m.isError && m.id !== msgId),
          {
            id: `err_${Date.now()}`,
            sender: 'oracle',
            text: message,
            isError: true,
          },
        ]);
      } finally {
        if (!isStale()) setIsThinking(false);
      }
    },
    [handleSpeakMessage, handleStopSpeaking, voiceEnabled]
  );

  /** Keeps an answer that did not come from the chat, so later talks can refer to it. */
  const rememberReading = useCallback(
    (
      question: string,
      oracleMsg: OracleMessage,
      input: BirthInput,
      readingDossier: FortuneDossier,
      snapshot?: Partial<ArchiveLiveSnapshot>
    ): ArchiveRecord | undefined => {
      const updated = appendArchiveRecord({ birthInput: input, dossier: readingDossier, question, oracleMsg, snapshot });
      setArchiveRecords(updated);
      const user = latestContextRef.current.cloudUser;
      if (user?.emailVerified && updated[0]) {
        void createCloudArchiveRecord(user.uid, updated[0]).catch(() => undefined);
      }
      return updated[0];
    },
    []
  );

  const removeArchiveRecord = useCallback((id: string) => {
    setArchiveRecords(deleteArchiveRecord(id, latestContextRef.current.birthInput));
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified) {
      void deleteCloudArchiveRecord(user.uid, id).catch(() => undefined);
    }
  }, []);

  /** Asks for the reading of the day, once per person and day; later visits use the saved one. */
  const requestDayReading = useCallback(
    async (readingDossier: FortuneDossier, input: BirthInput, records: ArchiveRecord[], renew = false) => {
      const saved = getSavedReading<DayReading>('day', input);
      if (saved && !renew) {
        setDayReading(saved);
        return;
      }
      const request = dayRequestRef.current;
      setIsDayLoading(true);
      const surprises = findChartSurprises(readingDossier);
      const reading = await loadDayReading(
        {
          dossier: readingDossier,
          input,
          pulse: buildDailyPulse(readingDossier, new Date(), loadLifeProfile(input)),
          records,
          accuracyCalibration: buildAccuracyAiCalibration(latestContextRef.current.reminders),
          log: loadPredictionLog(input),
        },
        surprises[pickSurpriseIndex(surprises.length, records)]
      );
      if (dayRequestRef.current !== request) return;
      setIsDayLoading(false);
      // A failed renewal must not cost the person the reading they already have.
      if (renew && saved && reading.isLocal) {
        setDayReading({ ...saved, notice: reading.notice });
        return;
      }
      setDayReading(reading);
      setPredictionLog(logPredictions(input, [...reading.today, ...reading.week]));
      const message: OracleMessage = {
        id: `day_${Date.now()}`,
        sender: 'oracle',
        text: joinDayReading(reading),
        teaserQuestion: reading.question,
        suggestedReplies: [reading.question],
        horizon: 'today',
        mood: 'mystic',
        activeFocus: { aspectLabel: DAY_READING_LABEL },
        isLocal: reading.isLocal,
        localNotice: reading.isLocal
          ? `${reading.notice} Bu metin haritandan cihazında derlendi.`
          : undefined,
      };
      // Something may have been asked meanwhile; the reading still belongs before it.
      setMessages((prev) => {
        const rest = prev.filter((m) => !m.id.startsWith('day_'));
        const firstNew = rest.findIndex((m) => !m.id.startsWith('restored_'));
        const at = firstNew === -1 ? rest.length : firstNew;
        return [...rest.slice(0, at), message, ...rest.slice(at)];
      });
      if (!reading.isLocal) {
        rememberReading(
          records.length === 0 ? FIRST_READING_LABEL : DAY_READING_LABEL,
          message,
          input,
          readingDossier
        );
        if (voiceEnabled) handleSpeakMessage(message.id, message.text);
      }
    },
    [handleSpeakMessage, rememberReading, voiceEnabled]
  );

  const requestCardReading = useCallback(
    async (card: DailyCard, readingDossier: FortuneDossier, input: BirthInput) => {
      const saved = getSavedReading<CardReading>('card', input);
      if (saved) {
        setCardReading(saved);
        return;
      }
      const request = dayRequestRef.current;
      setIsCardLoading(true);
      const reading = await loadCardReading(
        {
          dossier: readingDossier,
          input,
          pulse: buildDailyPulse(readingDossier, new Date(), loadLifeProfile(input)),
          records: latestContextRef.current.archiveRecords,
          accuracyCalibration: buildAccuracyAiCalibration(latestContextRef.current.reminders),
          log: loadPredictionLog(input),
        },
        card
      );
      if (dayRequestRef.current !== request) return;
      setIsCardLoading(false);
      setCardReading(reading);
      if (!reading.isLocal) {
        rememberReading(
          DAY_CARD_LABEL,
          {
            id: `card_${Date.now()}`,
            sender: 'oracle',
            text: `${card.card.nameTr}${card.isReversed ? ' (ters)' : ''}: ${reading.reading}`,
            horizon: 'today',
            activeFocus: { aspectLabel: DAY_CARD_LABEL },
          },
          input,
          readingDossier
        );
      }
    },
    [rememberReading]
  );

  /** "Önce bana sor": words for an answer that was already calculated. */
  const explainAndRemember = async (question: string, result: DecisionResult) => {
    const words = await explainDecision(
      {
        dossier,
        input: birthInput,
        pulse,
        records: archiveRecords,
        accuracyCalibration: buildAccuracyAiCalibration(reminders),
        log: predictionLog,
      },
      question,
      result
    );
    if (words && latestContextRef.current.birthInput === birthInput) {
      rememberReading(
        question,
        {
          id: `decide_${Date.now()}`,
          sender: 'oracle',
          text: `${result.headline}. ${words.answer} ${words.how}`,
          horizon: 'today',
          activeFocus: { aspectLabel: result.basis[0] ?? 'Önce bana sor' },
        },
        birthInput,
        dossier
      );
    }
    return words;
  };

  /** Reads a dream and keeps it either way: a busy AI must not cost the person what they wrote. */
  const tellDream = async (dream: string, night: DreamNight, replaces?: string) => {
    const session = sessionRef.current;
    const { loadDreamReading, joinDreamReading } = await import('./services/dreamService');
    const reading = await loadDreamReading(
      {
        dossier,
        input: birthInput,
        pulse,
        records: archiveRecords.filter((r) => r.id !== replaces),
        accuracyCalibration: buildAccuracyAiCalibration(reminders),
        log: predictionLog,
      },
      night,
      dream
    );
    if (sessionRef.current !== session || latestContextRef.current.birthInput !== birthInput) return { reading };
    if (replaces && reading.isLocal) return { reading, id: replaces };
    if (replaces) removeArchiveRecord(replaces);
    const kept = rememberReading(
      dream,
      {
        id: `dream_${Date.now()}`,
        sender: 'oracle',
        text: joinDreamReading(reading),
        horizon: 'past',
        activeFocus: { aspectLabel: DREAM_LABEL },
      },
      birthInput,
      dossier,
      { isoDate: night.isoDate, moonPhaseName: night.phaseName, topTransitKeys: [] }
    );
    return { reading, id: kept?.id };
  };

  const startWelcomeReading = useCallback(
    (nextDossier: FortuneDossier, nextInput?: BirthInput, nextArchive?: ArchiveRecord[]) => {
      const targetInput = nextInput || latestContextRef.current.birthInput;
      const targetArchive = nextArchive ?? loadArchiveForProfile(targetInput);
      setOracleHorizon('overview');
      setActiveFocus(undefined);
      setActiveCards(undefined);
      setActiveSynastry(null);
      setMessages(restoreMessagesFromArchive(targetArchive, 8));

      dayRequestRef.current += 1;
      setDayReading(null);
      setPredictionLog(loadPredictionLog(targetInput));
      setLife(loadLifeProfile(targetInput));
      setIsDayLoading(false);
      setCardReading(null);
      setIsCardLoading(false);
      void requestDayReading(nextDossier, targetInput, targetArchive);
      const card = getDailyCard(`${nextDossier.personName}|${targetInput.birthDate}`);
      setDailyCard(card);
      if (card) void requestCardReading(card, nextDossier, targetInput);
    },
    [requestCardReading, requestDayReading]
  );

  const handleRetryLast = () => {
    if (isThinking || isDayLoading) return;
    if (messages.at(-1)?.id.startsWith('day_')) {
      void requestDayReading(dossier, birthInput, archiveRecords);
      return;
    }
    if (!lastPayloadRef.current) return;
    setMessages((prev) => (prev[prev.length - 1]?.isLocal ? prev.slice(0, -1) : prev));
    void callOracleServer(lastPayloadRef.current);
  };

  // Opening the app with a saved chart starts the day at once, without the form.
  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current || !opensDirectly) return;
    openedRef.current = true;
    startWelcomeReading(dossier, birthInput);
  }, [birthInput, dossier, startWelcomeReading]);

  // An app left open overnight must not go on showing yesterday.
  const dayRef = useRef(new Date().toDateString());
  useEffect(() => {
    const check = () => {
      const today = new Date().toDateString();
      if (document.visibilityState !== 'visible' || dayRef.current === today) return;
      dayRef.current = today;
      const context = latestContextRef.current;
      if (!context.hasStartedReading) return;
      setSkyDay(today);
      startWelcomeReading(
        buildFortuneDossier(context.birthInput, Boolean(context.birthInput.timeUnknown)),
        context.birthInput
      );
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [startWelcomeReading]);

  const handleDrawDailyCard = () => {
    const card = drawDailyCard(`${dossier.personName}|${birthInput.birthDate}`);
    setDailyCard(card);
    void requestCardReading(card, dossier, birthInput);
  };

  const handleBirthRitualSubmit = (data: BirthInput, approx: boolean) => {
    playOrbChime();
    setBirthInput(data);
    setIsTimeApprox(approx);
    setHasStartedReading(true);
    setIsEditingBirth(false);
    setActiveTab('today');
    setTabHistory([]);
    setSubViews(FIRST_PAGES);

    const freshDossier = buildFortuneDossier(data, approx);
    const freshArchive = loadArchiveForProfile(data);
    setArchiveRecords(freshArchive);
    setIsRevealing(!prefersStill);
    window.scrollTo(0, 0);
    startWelcomeReading(freshDossier, data, freshArchive);
  };

  const handleStageTouch = () => {
    if (hasStartedReading) {
      handleSelectTab('chat');
    } else {
      // Goes through the form's own checks, which move to the first field that needs fixing.
      document.querySelector<HTMLInputElement>('#ritual-name')?.form?.requestSubmit();
    }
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

  /** Corrects a name everywhere: the saved chart, its records, the cloud copy. Returns the new chart. */
  const renamePerson = (from: BirthInput, names: NameInput): BirthInput => {
    const { profiles, input, saved, removedId } = renameBirthProfile(from, names);
    setSavedProfiles(profiles);
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified) {
      if (saved) void upsertCloudProfile(user.uid, saved).catch(() => undefined);
      if (removedId) void deleteCloudProfile(user.uid, removedId).catch(() => undefined);
    }
    return input;
  };

  const handleFixName = (names: NameInput) => {
    if (!fixingName) return;
    const isOpenChart = buildProfileKey(fixingName) === buildProfileKey(birthInput);
    const input = renamePerson(fixingName, names);
    setFixingName(null);
    if (!isOpenChart) return;
    const archive = loadArchiveForProfile(input);
    setBirthInput(input);
    setArchiveRecords(archive);
    // The name numbers, the ebced and the reading of the day all rest on the name.
    if (hasStartedReading) startWelcomeReading(buildFortuneDossier(input, isTimeApprox), input, archive);
  };

  const handleSaveProfile = (
    data: BirthInput,
    relationTag: ProfileRelationTag = 'self',
    correctedFrom?: BirthInput
  ) => {
    if (correctedFrom) renamePerson(correctedFrom, data);
    const updated = saveBirthProfile(data, relationTag);
    setSavedProfiles(updated);
    const savedItem = updated.find(
      (p) => p.input.name.toLowerCase() === (data.name.trim() || 'İsimsiz Harita').toLowerCase()
    );
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified && savedItem) {
      void upsertCloudProfile(user.uid, savedItem).catch(() => undefined);
    }
  };

  const handleDeleteProfile = (id: string) => {
    const updated = deleteBirthProfile(id);
    setSavedProfiles(updated);
    const user = latestContextRef.current.cloudUser;
    if (user?.emailVerified) {
      void deleteCloudProfile(user.uid, id).catch(() => undefined);
    }
  };

  const handleSendPrompt = (
    userText: string,
    focusHorizon?: OracleTimeHorizon,
    tarotCards?: DrawnCardState[],
    synastrySummary?: string,
    extraFacts?: string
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
      extraFacts,
      history: nextHistory,
      coveredTopics,
      attachedCards: tarotCards,
    });
  };

  const pulse = useMemo(() => buildDailyPulse(dossier, new Date(), life), [dossier, life]);
  const surprises = useMemo(() => findChartSurprises(dossier), [dossier]);
  const opening = useMemo(
    () => (hasStartedReading ? buildDailyOpening(birthInput, dossier, pulse, new Date(), recentOpenings(birthInput)) : null),
    [hasStartedReading, birthInput, dossier, pulse]
  );
  useEffect(() => {
    if (opening) rememberOpening(birthInput, opening);
  }, [birthInput, opening]);
  const accent = useMemo(() => accentForChart(dossier), [dossier]);
  const endReveal = useCallback(() => setIsRevealing(false), []);

  const closeInvite = () => {
    forgetOpenInvite();
    setInvite(null);
    window.scrollTo(0, 0);
  };
  useBackToClose(invite !== null, closeInvite);

  const showingWorkspace = hasStartedReading && !isEditingBirth;
  const fixOpenName =
    showingWorkspace && savedProfiles.some((p) => buildProfileKey(p.input) === buildProfileKey(birthInput))
      ? () => setFixingName(birthInput)
      : undefined;
  const canGoBack = hasStartedReading && (isEditingBirth || tabHistory.length > 0);

  const phoneBackRef = useRef<() => boolean>(() => false);
  phoneBackRef.current = () => {
    if (closeTopLayer()) return true;
    if (canGoBack) handleGoBack();
    return canGoBack;
  };
  useEffect(() => connectNativeApp(() => phoneBackRef.current()), []);
  useEffect(() => connectBrowserBack(() => phoneBackRef.current()), []);
  const backSteps = hasStartedReading ? tabHistory.length + (isEditingBirth ? 1 : 0) : 0;
  useEffect(() => setTabSteps(backSteps), [backSteps]);

  return (
    <div
      className="min-h-screen text-[#F4EFE0] flex flex-col relative overflow-x-clip"
      style={{ '--accent': accent } as React.CSSProperties}
    >
      <SkyBackdrop still={shareCardPayload !== null} dim={activeTab !== 'today'} />
      <AnimatePresence>
        {isRevealing && <ChartReveal dossier={dossier} onDone={endReveal} />}
      </AnimatePresence>

      <div className="relative z-10 flex flex-col min-h-screen">
        <OfflineIndicator />
        <Navbar
          voiceEnabled={voiceEnabled}
          onToggleVoice={handleToggleVoice}
          ambientEnabled={ambientEnabled}
          onToggleAmbient={handleToggleAmbient}
          showBirthButton={hasStartedReading}
          isEditingBirth={isEditingBirth}
          onOpenBirthModal={() => setIsEditingBirth((prev) => !prev)}
          onFixName={fixOpenName}
          onOpenReminders={() => handleSelectTab('reminders')}
          dueRemindersCount={dueReminders.length}
          canGoBack={canGoBack}
          onGoBack={handleGoBack}
          onOpenPrivacy={() => setShowPrivacy(true)}
          cloudUserName={cloudUser?.displayName || cloudUser?.email || null}
          isCloudSyncing={isCloudSyncing}
          onCloudAction={() => {
            if (cloudUser) {
              setIsEditingBirth(true);
            } else {
              void handleSignInCloud();
            }
          }}
        />

        <main
          className={`flex-1 max-w-7xl w-full mx-auto ${
            hasStartedReading
              ? 'px-0 sm:px-5 lg:px-8 py-0 sm:py-3 lg:py-4 pb-[calc(60px+env(safe-area-inset-bottom))] lg:pb-8'
              : 'px-3 sm:px-6 lg:px-8 py-3 sm:py-6'
          }`}
        >
          {invite ? (
            <Suspense fallback={null}>
              <InviteView
                key={invite.id}
                link={invite}
                own={hasBirthData(birthInput) && hasStartedReading ? birthInput : null}
                noPlace={EMPTY_BIRTH_INPUT.location}
                onClose={closeInvite}
                onStart={(input) => {
                  setBirthInput(input);
                  setIsTimeApprox(Boolean(input.timeUnknown));
                  closeInvite();
                }}
              />
            </Suspense>
          ) : !showingWorkspace ? (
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
                    10 Sistem · Dinamik Çark · İnteraktif Tarot
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-start">
                <div className="lg:col-span-5 order-2 lg:order-1">
                  <Suspense
                    fallback={
                      <div className="glass-panel rounded-2xl aspect-[4/5] max-h-[520px] w-full flex items-center justify-center text-xs text-[#F2D680]/80">
                        Kozmik sahne hazırlanıyor...
                      </div>
                    }
                  >
                    <FortuneTellerStage
                      dossier={dossier}
                      mood="smiling"
                      horizon="overview"
                      isThinking={false}
                      isSpeaking={isSpeaking}
                      onAskAboutPlacement={handleStageTouch}
                      onTouchOrb={handleStageTouch}
                      onStopSpeaking={handleStopSpeaking}
                    />
                  </Suspense>
                </div>

                <div className="lg:col-span-7 order-1 lg:order-2">
                  <Suspense fallback={<div className="glass-panel rounded-2xl min-h-[560px]" />}>
                  <BirthRitualForm
                    key={sessionRef.current}
                    currentInput={birthInput}
                    previewDossier={dossier}
                    savedProfiles={savedProfiles}
                    aiVoice={aiVoice}
                    onChangeAiVoice={setAiVoice}
                    onPreviewChange={handlePreviewChange}
                    onSubmit={handleBirthRitualSubmit}
                    onSaveProfile={handleSaveProfile}
                    onFixName={setFixingName}
                    onDeleteProfile={handleDeleteProfile}
                    onClose={() => setIsEditingBirth(false)}
                    isFirstTime={!hasStartedReading}
                    cloudUser={
                      cloudUser
                        ? { displayName: cloudUser.displayName, email: cloudUser.email }
                        : null
                    }
                    isCloudSyncing={isCloudSyncing}
                    cloudError={cloudError}
                    onSignInCloud={() => void handleSignInCloud()}
                    onSignOutCloud={() => void handleSignOutCloud()}
                    pendingGuest={pendingGuest}
                    onImportGuest={handleImportGuestRecords}
                    onKeepGuest={handleKeepGuestRecords}
                  />
                  </Suspense>
                </div>
              </div>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="glass-panel sm:rounded-2xl p-8 flex items-center justify-center text-xs text-[#F2D680]/85">
                  Müneccime hazırlanıyor...
                </div>
              }
            >
              <OracleParlorView
                key={isRevealing ? 'behind-reveal' : 'shown'}
                nextQuestion={(about) =>
                  nextLifeQuestion(birthInput, life, archiveRecords, {
                    about,
                    todayAreas: pulse.todayEvents.map((e) => e.area),
                  })
                }
                onAnswerLife={(question, answer) => setLife(answerLifeQuestion(birthInput, question, answer))}
                onSkipLife={(question) => setLife(skipLifeQuestion(birthInput, question.id))}
                todayProps={{
                  onFixName: fixOpenName,
                  pulse,
                  surprises,
                  opening,
                  reading: dayReading,
                  isReadingLoading: isDayLoading,
                  onRetryReading: () => void requestDayReading(dossier, birthInput, archiveRecords),
                  card: dailyCard,
                  cardReading,
                  isCardLoading,
                  onDrawCard: handleDrawDailyCard,
                  onRetryCard: () => {
                    if (dailyCard) void requestCardReading(dailyCard, dossier, birthInput);
                  },
                  log: predictionLog,
                  onMark: (id, result) => setPredictionLog(markPrediction(birthInput, id, result)),
                  onExplain: explainAndRemember,
                  onForgetFact: (fact) => {
                    setLife(forgetLifeFact(birthInput, fact));
                    setArchiveRecords(forgetToldFact(fact, birthInput));
                  },
                  life,
                  isReadingOutdated: Boolean(
                    dayReading &&
                      !dayReading.isLocal &&
                      (dayReading.knownFacts ?? '') !== listKnownFacts(life, archiveRecords).join('|')
                  ),
                  onRenewReading: () => void requestDayReading(dossier, birthInput, archiveRecords, true),
                }}
                activeTab={activeTab}
                onChangeTab={handleSelectTab}
                subViews={subViews}
                onOpenView={handleOpenView}
                birthInput={birthInput}
                dossier={dossier}
                messages={messages}
                mood={oracleMood}
                horizon={oracleHorizon}
                activeFocus={activeFocus}
                activeCards={activeCards}
                activeSynastry={activeSynastry}
                isThinking={isThinking || (isDayLoading && messages.length === 0)}
                isSpeaking={isSpeaking}
                speakingMsgId={speakingMsgId}
                reminders={reminders}
                dueReminders={dueReminders}
                archiveRecords={archiveRecords}
                onDeleteArchiveRecord={removeArchiveRecord}
                onTellDream={tellDream}
                onClearArchive={() => {
                  const toDelete = archiveRecords.map((r) => r.id);
                  setArchiveRecords(clearArchiveForProfile(birthInput));
                  setLife(clearLifeProfile(birthInput));
                  const user = latestContextRef.current.cloudUser;
                  if (user?.emailVerified) {
                    for (const id of toDelete) {
                      void deleteCloudArchiveRecord(user.uid, id).catch(() => undefined);
                    }
                  }
                }}
                onAddReminder={handleAddReminder}
                onResolveReminder={handleResolveReminder}
                onSnoozeReminder={handleSnoozeReminder}
                onDeleteReminder={handleDeleteReminder}
                onShareCard={setShareCardPayload}
                onSetSynastry={setActiveSynastry}
                onSendPrompt={handleSendPrompt}
                onSpeakMessage={handleSpeakMessage}
                onStopSpeaking={handleStopSpeaking}
                onResetSession={() => startWelcomeReading(dossier, birthInput, archiveRecords)}
                onRetryLast={handleRetryLast}
                onEnneagramUpdated={() => setEnneagramVersion((v) => v + 1)}
                onEditBirth={() => {
                  setIsEditingBirth(true);
                  window.scrollTo(0, 0);
                }}
                people={savedProfiles}
                onRememberReading={(question, answer, basis) =>
                  rememberReading(
                    question,
                    {
                      id: `analysis_${Date.now()}`,
                      sender: 'oracle',
                      text: answer,
                      horizon: 'overview',
                      activeFocus: { aspectLabel: basis },
                    },
                    birthInput,
                    dossier
                  )
                }
              />
            </Suspense>
          )}
        </main>

        {fixingName && (
          <Suspense fallback={null}>
            <NameSheet
              key={buildProfileKey(fixingName)}
              input={fixingName}
              isBusy={isThinking}
              onSave={handleFixName}
              onClose={() => setFixingName(null)}
            />
          </Suspense>
        )}

        {showPrivacy && (
          <Suspense fallback={null}>
            <PrivacySheet
              accountName={cloudUser?.email || cloudUser?.displayName || null}
              onClose={() => setShowPrivacy(false)}
              onSignIn={() => void handleSignInCloud()}
              onDeleteAccount={handleDeleteAccount}
              onDeleteDevice={handleDeleteDevice}
            />
          </Suspense>
        )}

        <ShareCardModal
          payload={shareCardPayload}
          onClose={() => setShareCardPayload(null)}
        />

        {/* Persistent Mobile Bottom Navigation Bar — stays visible even inside Settings! */}
        {hasStartedReading && !invite && (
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
