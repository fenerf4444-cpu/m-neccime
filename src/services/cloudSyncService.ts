import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { BirthInput, ProfileRelationTag, SavedBirthProfile } from '../types';
import { ArchiveRecord } from './archiveMemoryService';
import { PredictionDomain, PredictionReminder, ReminderStatus } from './predictionReminderService';

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

function toSafeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  if (cleaned && VALID_ID_RE.test(cleaned)) return cleaned;
  return `${fallbackPrefix}_${Date.now()}`;
}

function clampStr(value: string | undefined, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

/** Unlike `Number(x) || fallback`, keeps 0 (UTC+0, the equator, Greenwich). */
function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

function sanitizeDate(iso: string | undefined): string {
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return '1995-05-15';
}

function sanitizeTime(t: string | undefined): string {
  if (t && /^\d{2}:\d{2}$/.test(t)) return t;
  return '12:00';
}

/**
 * Newer shapes need newer firestore.rules: `names` adds the surnames, `extended` the exact
 * time zone and the unknown birth time. Writes step down until the published rules accept one.
 */
export type ProfileShape = 'names' | 'extended' | 'legacy';
const PROFILE_SHAPES: ProfileShape[] = ['names', 'extended', 'legacy'];

export function buildProfilePayload(userId: string, profile: SavedBirthProfile, shape: ProfileShape = 'names') {
  const extended = shape !== 'legacy';
  const { surname, birthSurname } = profile.input;
  const relationTag: ProfileRelationTag =
    profile.relationTag && ['self', 'partner', 'friend', 'family'].includes(profile.relationTag)
      ? profile.relationTag
      : 'self';

  const loc = profile.input.location;
  const locationMap: Record<string, string | number> = {
    city: clampStr(loc.city, 80) || 'İstanbul',
    country: clampStr(loc.country, 80) || 'Türkiye',
    latitude: Math.max(-90, Math.min(90, finiteOr(loc.latitude, 41.0082))),
    longitude: Math.max(-180, Math.min(180, finiteOr(loc.longitude, 28.9784))),
    timezone: Math.max(-14, Math.min(14, finiteOr(loc.timezone, 3))),
  };
  if (loc.district && loc.district.trim()) {
    locationMap.district = clampStr(loc.district, 80);
  }
  if (extended && loc.timeZoneId) {
    locationMap.timeZoneId = clampStr(loc.timeZoneId, 60);
  }

  return {
    ownerId: userId,
    name: clampStr(profile.input.name, 80) || 'Misafir',
    birthDate: sanitizeDate(profile.input.birthDate),
    birthTime: sanitizeTime(profile.input.birthTime),
    location: locationMap,
    houseSystem: ['placidus', 'whole_sign', 'equal'].includes(profile.input.houseSystem)
      ? profile.input.houseSystem
      : 'placidus',
    ayanamsa: ['lahiri', 'raman', 'kp'].includes(profile.input.ayanamsa)
      ? profile.input.ayanamsa
      : 'lahiri',
    relationTag,
    ...(extended ? { timeUnknown: Boolean(profile.input.timeUnknown) } : {}),
    // An empty text is an answer too: no surname, or the same one since birth.
    ...(shape === 'names' && surname !== undefined
      ? { surname: clampStr(surname, 80), birthSurname: clampStr(birthSurname, 80) }
      : {}),
  };
}

export async function ensureUserAccountDoc(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'Misafir', 100) || 'Misafir';

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (snap.data()?.displayName !== displayName) {
      await updateDoc(ref, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export interface CloudUserBundle {
  profiles: SavedBirthProfile[];
  /** When each profile was last written, by id. */
  profileUpdatedAt: Record<string, string>;
  archive: ArchiveRecord[];
  reminders: PredictionReminder[];
}

export async function loadUserCloudBundle(userId: string): Promise<CloudUserBundle> {
  const profilesPath = `users/${userId}/profiles`;
  const archivePath = `users/${userId}/archive`;
  const remindersPath = `users/${userId}/reminders`;

  try {
    const [profSnap, arcSnap, remSnap] = await Promise.all([
      getDocs(query(collection(db, profilesPath), where('ownerId', '==', userId), limit(50))),
      getDocs(query(collection(db, archivePath), where('ownerId', '==', userId), limit(400))),
      getDocs(query(collection(db, remindersPath), where('ownerId', '==', userId), limit(120))),
    ]);

    const profiles: SavedBirthProfile[] = profSnap.docs.map((d) => {
      const data = d.data();
      const input: BirthInput = {
        name: String(data.name || 'Harita'),
        surname: typeof data.surname === 'string' ? data.surname : undefined,
        birthSurname: data.birthSurname ? String(data.birthSurname) : undefined,
        birthDate: String(data.birthDate || '1995-05-15'),
        birthTime: String(data.birthTime || '12:00'),
        location: {
          district: data.location?.district ? String(data.location.district) : undefined,
          city: String(data.location?.city || 'İstanbul'),
          country: String(data.location?.country || 'Türkiye'),
          latitude: Number(data.location?.latitude ?? 41.0082),
          longitude: Number(data.location?.longitude ?? 28.9784),
          timezone: Number(data.location?.timezone ?? 3),
          timeZoneId: data.location?.timeZoneId ? String(data.location.timeZoneId) : undefined,
        },
        houseSystem: data.houseSystem || 'placidus',
        ayanamsa: data.ayanamsa || 'lahiri',
        timeUnknown: typeof data.timeUnknown === 'boolean' ? data.timeUnknown : undefined,
      };
      return {
        id: d.id,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
        input,
        relationTag: (data.relationTag || 'self') as ProfileRelationTag,
      };
    });

    const archive: ArchiveRecord[] = arcSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          profileKey: String(data.profileKey || ''),
          personName: String(data.personName || 'Misafir'),
          birthDate: String(data.birthDate || '1995-05-15'),
          birthTime: String(data.birthTime || '12:00'),
          locationLabel: String(data.locationLabel || ''),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
          dateLabelTr: String(data.dateLabelTr || ''),
          question: String(data.question || ''),
          answer: String(data.answer || ''),
          teaserQuestion: data.teaserQuestion ? String(data.teaserQuestion) : undefined,
          suggestedReplies: Array.isArray(data.suggestedReplies) ? data.suggestedReplies.map(String) : undefined,
          horizon: data.horizon || undefined,
          topicLabel: data.topicLabel ? String(data.topicLabel) : undefined,
          predictionCue: data.predictionCue ? String(data.predictionCue) : undefined,
          predictionDueDate: data.predictionDueDate ? String(data.predictionDueDate) : undefined,
          tarotCardsSummary: data.tarotCardsSummary ? String(data.tarotCardsSummary) : undefined,
          liveSnapshot: {
            isoDate: String(data.liveSnapshot?.isoDate || '2026-01-01'),
            moonPhaseName: String(data.liveSnapshot?.moonPhaseName || ''),
            planetaryHourTheme: String(data.liveSnapshot?.planetaryHourTheme || ''),
            topTransitKeys: Array.isArray(data.liveSnapshot?.topTransitKeys)
              ? data.liveSnapshot.topTransitKeys.map(String)
              : [],
            personalMonthTag: String(data.liveSnapshot?.personalMonthTag || ''),
            personalDayTag: String(data.liveSnapshot?.personalDayTag || ''),
          },
        } as ArchiveRecord;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const reminders: PredictionReminder[] = remSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
          dueDate: String(data.dueDate || '2026-01-01'),
          timeframeLabel: String(data.timeframeLabel || 'Takip'),
          title: String(data.title || 'Tahmin'),
          predictionText: String(data.predictionText || ''),
          source: data.source || 'oracle',
          domain: (data.domain || 'general') as PredictionDomain,
          status: (data.status || 'pending') as ReminderStatus,
          feedbackNote: data.feedbackNote ? String(data.feedbackNote) : undefined,
          resolvedAt: data.resolvedAt ? String(data.resolvedAt) : undefined,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const profileUpdatedAt = Object.fromEntries(
      profSnap.docs.map((d) => [d.id, d.data().updatedAt?.toDate?.().toISOString() ?? ''])
    );
    return { profiles, profileUpdatedAt, archive, reminders };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, profilesPath);
  }
}

export async function upsertCloudProfile(userId: string, profile: SavedBirthProfile): Promise<void> {
  const safeId = toSafeId(profile.id, 'prof');
  const path = `users/${userId}/profiles/${safeId}`;
  const ref = doc(db, 'users', userId, 'profiles', safeId);

  const write = async (shape: ProfileShape) => {
    const payload = buildProfilePayload(userId, profile, shape);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else {
      const { ownerId: _ownerId, ...changes } = payload;
      await updateDoc(ref, { ...changes, updatedAt: serverTimestamp() });
    }
  };

  try {
    for (const shape of PROFILE_SHAPES) {
      try {
        await write(shape);
        break;
      } catch (err) {
        if (shape === 'legacy' || (err as { code?: string }).code !== 'permission-denied') throw err;
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCloudProfile(userId: string, profileId: string): Promise<void> {
  const safeId = toSafeId(profileId, 'prof');
  const path = `users/${userId}/profiles/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'profiles', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createCloudArchiveRecord(userId: string, record: ArchiveRecord): Promise<void> {
  const safeId = toSafeId(record.id, 'arc');
  const path = `users/${userId}/archive/${safeId}`;
  const ref = doc(db, 'users', userId, 'archive', safeId);

  const payload: Record<string, unknown> = {
    ownerId: userId,
    profileKey: clampStr(record.profileKey, 120) || 'misafir|1995-05-15',
    personName: clampStr(record.personName, 80) || 'Misafir',
    birthDate: sanitizeDate(record.birthDate),
    birthTime: clampStr(record.birthTime, 24) || '12:00',
    locationLabel: clampStr(record.locationLabel, 120) || 'İstanbul',
    dateLabelTr: clampStr(record.dateLabelTr, 64) || 'Bugün',
    question: clampStr(record.question, 600) || 'Soru',
    answer: clampStr(record.answer, 2400) || 'Yanıt',
    liveSnapshot: {
      isoDate: sanitizeDate(record.liveSnapshot.isoDate),
      moonPhaseName: clampStr(record.liveSnapshot.moonPhaseName, 80),
      planetaryHourTheme: clampStr(record.liveSnapshot.planetaryHourTheme, 120),
      topTransitKeys: (record.liveSnapshot.topTransitKeys || []).slice(0, 8).map((k) => clampStr(k, 80)),
      personalMonthTag: clampStr(record.liveSnapshot.personalMonthTag, 100),
      personalDayTag: clampStr(record.liveSnapshot.personalDayTag, 100),
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (record.teaserQuestion) payload.teaserQuestion = clampStr(record.teaserQuestion, 400);
  if (record.suggestedReplies && record.suggestedReplies.length > 0) {
    payload.suggestedReplies = record.suggestedReplies.slice(0, 6).map((s) => clampStr(s, 140));
  }
  if (record.horizon) payload.horizon = clampStr(record.horizon, 24);
  if (record.topicLabel) payload.topicLabel = clampStr(record.topicLabel, 120);
  if (record.predictionCue) payload.predictionCue = clampStr(record.predictionCue, 500);
  if (record.predictionDueDate && /^\d{4}-\d{2}-\d{2}$/.test(record.predictionDueDate)) {
    payload.predictionDueDate = record.predictionDueDate;
  }
  if (record.tarotCardsSummary) payload.tarotCardsSummary = clampStr(record.tarotCardsSummary, 400);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCloudArchiveRecord(userId: string, recordId: string): Promise<void> {
  const safeId = toSafeId(recordId, 'arc');
  const path = `users/${userId}/archive/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'archive', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createCloudReminder(userId: string, reminder: PredictionReminder): Promise<void> {
  const safeId = toSafeId(reminder.id, 'rem');
  const path = `users/${userId}/reminders/${safeId}`;
  const ref = doc(db, 'users', userId, 'reminders', safeId);

  const payload: Record<string, unknown> = {
    ownerId: userId,
    dueDate: sanitizeDate(reminder.dueDate),
    timeframeLabel: clampStr(reminder.timeframeLabel, 60) || 'Takip',
    title: clampStr(reminder.title, 120) || 'Tahmin',
    predictionText: clampStr(reminder.predictionText, 800) || 'Takip notu',
    source: ['oracle', 'timeframe', 'custom'].includes(reminder.source) ? reminder.source : 'oracle',
    domain: ['love', 'career', 'money', 'personal', 'general'].includes(reminder.domain)
      ? reminder.domain
      : 'general',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function resolveCloudReminder(
  userId: string,
  reminderId: string,
  status: 'true' | 'partial' | 'false',
  feedbackNote?: string
): Promise<void> {
  const safeId = toSafeId(reminderId, 'rem');
  const path = `users/${userId}/reminders/${safeId}`;
  const updatePayload: Record<string, unknown> = {
    status,
    resolvedAt: new Date().toISOString().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (feedbackNote && feedbackNote.trim()) {
    updatePayload.feedbackNote = clampStr(feedbackNote, 300);
  }
  try {
    await updateDoc(doc(db, 'users', userId, 'reminders', safeId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function snoozeCloudReminder(
  userId: string,
  reminderId: string,
  newDueDate: string
): Promise<void> {
  const safeId = toSafeId(reminderId, 'rem');
  const path = `users/${userId}/reminders/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'reminders', safeId), {
      dueDate: sanitizeDate(newDueDate),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCloudReminder(userId: string, reminderId: string): Promise<void> {
  const safeId = toSafeId(reminderId, 'rem');
  const path = `users/${userId}/reminders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'reminders', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

const DELETE_BATCH = 200;

/** Deletes everything the account has in the cloud. Safe to repeat after an interruption. */
export async function deleteAllCloudRecords(userId: string): Promise<void> {
  const userPath = `users/${userId}`;
  try {
    for (const name of ['profiles', 'archive', 'reminders']) {
      for (;;) {
        const page = await getDocs(
          query(collection(db, `${userPath}/${name}`), where('ownerId', '==', userId), limit(DELETE_BATCH))
        );
        if (page.empty) break;
        const batch = writeBatch(db);
        page.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
        if (page.size < DELETE_BATCH) break;
      }
    }
    await deleteDoc(doc(db, 'users', userId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, userPath);
  }
}
