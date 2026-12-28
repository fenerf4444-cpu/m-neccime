import { ARCHIVE_KEY, accountKey } from './accountStorage';
import { BirthInput, DrawnCardState, FortuneDossier, OracleMessage, OracleTimeHorizon } from '../types';
import { formatLocationDisplay } from './locationService';
import { computeDueDateIso, getTodayIsoDate } from './predictionReminderService';

export interface ArchiveLiveSnapshot {
  isoDate: string;
  moonPhaseName: string;
  planetaryHourTheme: string;
  topTransitKeys: string[];
  personalMonthTag: string;
  personalDayTag: string;
}

export interface ArchiveRecord {
  id: string;
  profileKey: string;
  personName: string;
  birthDate: string;
  birthTime: string;
  locationLabel: string;
  createdAt: string;
  dateLabelTr: string;
  question: string;
  answer: string;
  teaserQuestion?: string;
  suggestedReplies?: string[];
  horizon?: OracleTimeHorizon;
  topicLabel?: string;
  predictionCue?: string;
  predictionDueDate?: string;
  tarotCardsSummary?: string;
  /** What the person told about themself in this message. Kept on this device only. */
  learnedFacts?: string[];
  liveSnapshot: ArchiveLiveSnapshot;
}

export interface ArchiveComparisonReport {
  hasPreviousRecords: boolean;
  totalRecords: number;
  lastSessionDateTr?: string;
  lastTopicLabel?: string;
  changesDetected: string[];
  continuitySummary: string;
  archivedQuestionsList: string[];
  archivedSuggestedRepliesList: string[];
}

const MAX_RECORDS_TOTAL = 240;

/** Records the app made by itself; there is no question of the person's to show for them. */
export const FIRST_READING_LABEL = 'İlk Harita & Geçmiş Tespiti';
export const DAY_READING_LABEL = 'Günün okuması';
export const DAY_CARD_LABEL = 'Günün kartı';
/** Topic of a record that holds a dream: the dream is the question, its reading the answer. */
export const DREAM_LABEL = 'Rüya';
export const isDream = (r: ArchiveRecord) => r.topicLabel === DREAM_LABEL;
export const OWN_LABELS = [FIRST_READING_LABEL, DAY_READING_LABEL, DAY_CARD_LABEL];

const stems = (text: string) =>
  (text.toLocaleLowerCase('tr-TR').match(/\p{L}{4,}/gu) ?? []).map((w) => w.slice(0, 4));

/** Keeps only facts built from the person's own words, so a guess is never remembered as told. */
export function keepToldFacts(facts: unknown, userMessage: string | undefined): string[] {
  if (!Array.isArray(facts) || !userMessage) return [];
  const said = new Set(stems(userMessage));
  return facts
    .filter((f): f is string => typeof f === 'string' && f.trim().length > 3)
    .map((f) => f.trim().slice(0, 120))
    .filter((f) => stems(f).filter((w) => said.has(w)).length >= Math.max(1, stems(f).length / 2))
    .slice(0, 2);
}

/** Everything the person told so far, newest first, without repeats. */
export function listToldFacts(records: ArchiveRecord[]): string[] {
  return [...new Set(records.flatMap((r) => r.learnedFacts ?? []))].slice(0, 16);
}

export function forgetToldFact(fact: string, input: BirthInput): ArchiveRecord[] {
  const key = buildProfileKey(input);
  const updated = loadAllArchiveRecords().map((r) =>
    r.profileKey === key && r.learnedFacts?.includes(fact)
      ? { ...r, learnedFacts: r.learnedFacts.filter((f) => f !== fact) }
      : r
  );
  saveAllArchiveRecords(updated);
  return updated.filter((r) => r.profileKey === key);
}

export function buildProfileKey(input: BirthInput): string {
  const normName = (input.name || 'Misafir')
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ')
    .trim();
  return `${normName}|${input.birthDate}`;
}

export function buildLiveSnapshot(dossier: FortuneDossier): ArchiveLiveSnapshot {
  const topTransitKeys = dossier.personalTransits
    .slice(0, 5)
    .map((t) => `${t.transitPlanetTr} ${t.aspectNameTr} ${t.natalPlanetTr}`);

  return {
    isoDate: getTodayIsoDate(),
    moonPhaseName: dossier.liveSky.moonPhaseName,
    planetaryHourTheme: dossier.liveSky.planetaryHourTheme,
    topTransitKeys,
    personalMonthTag: dossier.numerology.personalMonthTag,
    personalDayTag: dossier.numerology.personalDayTag,
  };
}

function loadAllArchiveRecords(): ArchiveRecord[] {
  try {
    const raw = localStorage.getItem(accountKey(ARCHIVE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Drops the oldest talks when there are too many. A diary is kept whole: only the person deletes a dream. */
export function trimRecords(records: ArchiveRecord[], max = MAX_RECORDS_TOTAL): ArchiveRecord[] {
  let room = max;
  return records.filter((r) => isDream(r) || room-- > 0);
}

function saveAllArchiveRecords(records: ArchiveRecord[]): void {
  try {
    localStorage.setItem(accountKey(ARCHIVE_KEY), JSON.stringify(trimRecords(records)));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadArchiveForProfile(input: BirthInput): ArchiveRecord[] {
  const key = buildProfileKey(input);
  return loadAllArchiveRecords().filter((r) => r.profileKey === key);
}

export function loadAllLocalArchiveRecords(): ArchiveRecord[] {
  return loadAllArchiveRecords();
}

export function mergeArchiveRecordsFromCloud(
  cloudRecords: ArchiveRecord[],
  activeInput: BirthInput
): ArchiveRecord[] {
  const local = loadAllArchiveRecords();
  const byId = new Map<string, ArchiveRecord>();
  for (const r of [...cloudRecords, ...local]) {
    const cloudCopy = byId.get(r.id);
    // The cloud does not store what the person told, so this device's list is kept.
    byId.set(r.id, cloudCopy ? { ...cloudCopy, learnedFacts: r.learnedFacts } : r);
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  saveAllArchiveRecords(merged);
  const key = buildProfileKey(activeInput);
  return merged.filter((r) => r.profileKey === key);
}

export function appendArchiveRecord(params: {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  question: string;
  oracleMsg: OracleMessage;
  tarotCards?: DrawnCardState[];
  learnedFacts?: string[];
  /** The sky the record is about, when that is not today's. */
  snapshot?: Partial<ArchiveLiveSnapshot>;
}): ArchiveRecord[] {
  const { birthInput, dossier, question, oracleMsg, tarotCards, learnedFacts, snapshot } = params;
  if (oracleMsg.isError || !oracleMsg.text.trim()) {
    return loadArchiveForProfile(birthInput);
  }

  const all = loadAllArchiveRecords();
  const key = buildProfileKey(birthInput);
  const now = new Date();
  const cleanQuestion = question.trim() || FIRST_READING_LABEL;
  const cleanAnswer = oracleMsg.text.trim();

  // Prevent duplicate identical entry back-to-back
  const latestSameProfile = all.find((r) => r.profileKey === key);
  if (
    latestSameProfile &&
    latestSameProfile.question === cleanQuestion &&
    latestSameProfile.answer === cleanAnswer
  ) {
    return all.filter((r) => r.profileKey === key);
  }

  const tarotCardsSummary =
    tarotCards && tarotCards.length > 0
      ? tarotCards
          .map((c) => `${c.position.titleTr}: ${c.card.nameTr} (${c.isReversed ? 'Ters' : 'Düz'})`)
          .join(' · ')
      : undefined;

  const newRecord: ArchiveRecord = {
    id: `arc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    profileKey: key,
    personName: birthInput.name || 'Misafir',
    birthDate: birthInput.birthDate,
    birthTime: dossier.isTimeApproximate ? 'Saat belirsiz' : birthInput.birthTime,
    locationLabel: formatLocationDisplay(birthInput.location),
    createdAt: now.toISOString(),
    dateLabelTr: now.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    question: cleanQuestion,
    answer: cleanAnswer,
    teaserQuestion: oracleMsg.teaserQuestion,
    suggestedReplies: oracleMsg.suggestedReplies,
    horizon: oracleMsg.horizon,
    topicLabel: oracleMsg.activeFocus?.aspectLabel,
    predictionCue: oracleMsg.predictionCue,
    predictionDueDate:
      oracleMsg.predictionCue && oracleMsg.predictionDaysAhead
        ? computeDueDateIso(oracleMsg.predictionDaysAhead)
        : undefined,
    tarotCardsSummary,
    learnedFacts: learnedFacts?.length ? learnedFacts : undefined,
    liveSnapshot: { ...buildLiveSnapshot(dossier), ...snapshot },
  };

  const updated = trimRecords([newRecord, ...all]);
  saveAllArchiveRecords(updated);
  return updated.filter((r) => r.profileKey === key);
}

export function deleteArchiveRecord(id: string, currentInput: BirthInput): ArchiveRecord[] {
  const updated = loadAllArchiveRecords().filter((r) => r.id !== id);
  saveAllArchiveRecords(updated);
  return updated.filter((r) => r.profileKey === buildProfileKey(currentInput));
}

export function clearArchiveForProfile(input: BirthInput): ArchiveRecord[] {
  const key = buildProfileKey(input);
  const updated = loadAllArchiveRecords().filter((r) => r.profileKey !== key);
  saveAllArchiveRecords(updated);
  return [];
}

/**
 * Compares today's live transits & numerology snapshot against archived readings
 * so any new data change is automatically surfaced and explained without repeating old readings.
 */
export function compareLiveStateWithArchive(
  dossier: FortuneDossier,
  records: ArchiveRecord[],
  birthInput: BirthInput
): ArchiveComparisonReport {
  void birthInput;
  const currentSnap = buildLiveSnapshot(dossier);
  const archivedQuestionsList = Array.from(
    new Set(records.filter((r) => !isDream(r)).map((r) => r.question.trim()).filter((q) => q && !OWN_LABELS.includes(q)))
  );
  const archivedSuggestedRepliesList = Array.from(
    new Set(
      records
        .flatMap((r) => r.suggestedReplies || [])
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  if (records.length === 0) {
    return {
      hasPreviousRecords: false,
      totalRecords: 0,
      changesDetected: [],
      continuitySummary: 'Bu profil için ilk danışma kaydı açılıyor; bundan sonraki tüm sorular, tespitler ve tahminler otomatik arşivlenecek.',
      archivedQuestionsList: [],
      archivedSuggestedRepliesList: [],
    };
  }

  // A dream keeps the sky of its own night, which says nothing about the last visit.
  const latest = records.find((r) => !isDream(r)) ?? records[0];
  const prevSnap = latest.liveSnapshot;
  const changes: string[] = [];

  if (prevSnap.isoDate !== currentSnap.isoDate) {
    changes.push(`Tarih ilerledi (${prevSnap.isoDate} → ${currentSnap.isoDate}).`);
  }

  if (prevSnap.personalDayTag !== currentSnap.personalDayTag) {
    changes.push(
      `Günlük numeroloji döngün değişti: "${prevSnap.personalDayTag}" enerjisinden "${currentSnap.personalDayTag}" gününe geçtin.`
    );
  }

  if (prevSnap.personalMonthTag !== currentSnap.personalMonthTag) {
    changes.push(
      `Aylık numeroloji teması yenilendi: "${prevSnap.personalMonthTag}" → "${currentSnap.personalMonthTag}".`
    );
  }

  if (prevSnap.moonPhaseName !== currentSnap.moonPhaseName) {
    changes.push(
      `Gökyüzündeki Ay evresi değişti: ${prevSnap.moonPhaseName.split('·')[0].trim()} → ${currentSnap.moonPhaseName.split('·')[0].trim()}.`
    );
  }

  const prevSet = new Set(prevSnap.topTransitKeys);
  const newTransits = currentSnap.topTransitKeys.filter((k) => !prevSet.has(k));
  const fadedTransits = prevSnap.topTransitKeys.filter((k) => !currentSnap.topTransitKeys.includes(k));

  if (newTransits.length > 0) {
    changes.push(`Haritana yeni gökyüzü teması girdi (önceki kayıtta yoktu).`);
  } else if (fadedTransits.length > 0) {
    changes.push(`Önceki kayıttaki geçici bir gerginlik etkisini kaybetmeye başladı.`);
  }

  // Check if any archived prediction reached or passed its due date
  const todayIso = getTodayIsoDate();
  const dueArchived = records.filter(
    (r) => r.predictionCue && r.predictionDueDate && r.predictionDueDate <= todayIso
  );
  if (dueArchived.length > 0) {
    changes.push(
      `Arşivdeki "${dueArchived[0].predictionCue}" tahmininin kontrol tarihi geldi.`
    );
  }

  const continuitySummary =
    changes.length > 0
      ? `Son kayıttan (${latest.dateLabelTr}) bu yana ${changes.slice(0, 2).join(' ')}`
      : `Aynı gün içindeki devam oturumu (${records.length} kayıt arşivde): önceki tespitlerin üzerine yeni alanlar açılıyor.`;

  return {
    hasPreviousRecords: true,
    totalRecords: records.length,
    lastSessionDateTr: latest.dateLabelTr,
    lastTopicLabel: latest.topicLabel,
    changesDetected: changes,
    continuitySummary,
    archivedQuestionsList,
    archivedSuggestedRepliesList,
  };
}

/**
 * Formats compact, high-signal archive memory for Gemini /api/oracle
 * so the AI remembers every past detection, compares live shifts, and never repeats questions.
 */
export function buildArchiveAiMemory(
  dossier: FortuneDossier,
  records: ArchiveRecord[],
  birthInput: BirthInput
): string {
  if (records.length === 0) return '';

  const comparison = compareLiveStateWithArchive(dossier, records, birthInput);
  const recentFindings = records
    .slice(0, 8)
    .map(
      (r, idx) =>
        `${idx + 1}. [${r.dateLabelTr}${r.topicLabel ? ` · ${r.topicLabel}` : ''}] ${isDream(r) ? 'Rüyası' : 'Soru'}: "${r.question.slice(0, 110)}" -> Verilen Tespit: "${r.answer.slice(0, 240)}"${
          r.predictionCue ? ` | Tahmin: "${r.predictionCue}"` : ''
        }`
    )
    .join('\n');

  const forbiddenQuestions = [
    ...comparison.archivedQuestionsList.slice(0, 15),
    ...comparison.archivedSuggestedRepliesList.slice(0, 15),
  ]
    .slice(0, 22)
    .map((q) => `- "${q}"`)
    .join('\n');

  return `DANIŞANIN KAYITLI ARŞİV HAFIZASI (TOPLAM ${records.length} GEÇMİŞ TESPİT — ASLA UNUTMA VE TEKRARLAMA!):
GÜNCEL VERİ × ARŞİV KARŞILAŞTIRMASI:
${comparison.continuitySummary}
${comparison.changesDetected.length > 0 ? comparison.changesDetected.map((c) => `- ${c}`).join('\n') : '- Aynı gün içindeki güncel devam.'}

DAHA ÖNCE VERİLEN CEVAPLAR VE TESPİTLER (BUNLARI BİLDİĞİNİ GÖSTER, ÜSTÜNE YENİ KATMAN EKLE):
${recentFindings}

TEKRAR YASAĞI — ŞU SORULARI VE BENZERLERİNİ "suggestedReplies" VEYA "teaserQuestion" OLARAK KESİNLİKLE BİR DAHA SORMA:
${forbiddenQuestions || '- Yok'}`;
}

/**
 * Reconstructs recent OracleMessage turns from archive so returning users immediately see their memory.
 */
export function restoreMessagesFromArchive(records: ArchiveRecord[], limit = 6): OracleMessage[] {
  const recentAsc = records.filter((r) => !isDream(r)).slice(0, limit).reverse();
  const msgs: OracleMessage[] = [];
  for (const rec of recentAsc) {
    if (rec.question && !OWN_LABELS.includes(rec.question)) {
      msgs.push({
        id: `restored_u_${rec.id}`,
        sender: 'user',
        text: rec.question,
      });
    }
    msgs.push({
      id: `restored_o_${rec.id}`,
      sender: 'oracle',
      text: rec.answer,
      teaserQuestion: rec.teaserQuestion,
      suggestedReplies: rec.suggestedReplies,
      horizon: rec.horizon,
      activeFocus: rec.topicLabel ? { aspectLabel: rec.topicLabel } : undefined,
      predictionCue: rec.predictionCue,
    });
  }
  return msgs;
}
