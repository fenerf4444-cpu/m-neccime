import { BirthInput, SavedBirthProfile, SavedTarotReading } from '../types';
import { PROFILES_KEY, SEED_PROFILE_IDS, TAROT_JOURNAL_KEY, accountKey } from './accountStorage';
import { buildProfileKey } from './archiveMemoryService';
import { moveRecordsToCompletedName, moveRecordsToCorrectedName } from './nameChangeService';
import { isEarlierName, type NameInput } from './nameService';

/** Starting state of the form. Nothing is read from it until the person fills it in. */
export const EMPTY_BIRTH_INPUT: BirthInput = {
  name: '',
  birthDate: '',
  birthTime: '',
  location: { city: '', country: 'Türkiye', latitude: 39, longitude: 35, timezone: 3 },
  houseSystem: 'placidus',
  ayanamsa: 'lahiri',
};

export function hasBirthData(input: BirthInput): boolean {
  return Boolean(
    input.birthDate && input.location.city && (input.birthTime || input.timeUnknown)
  );
}

/** Chart of the present moment, drawn on the start screen while there is no birth data yet. */
export function buildCurrentSkyInput(now = new Date()): BirthInput {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    ...EMPTY_BIRTH_INPUT,
    name: 'Bugünkü Gökyüzü',
    birthDate: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    birthTime: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    location: {
      // An unnamed country keeps the device's own offset instead of the Turkish zone.
      city: '',
      country: '',
      latitude: 41.0082,
      longitude: 28.9784,
      timezone: -now.getTimezoneOffset() / 60,
    },
  };
}

export function loadSavedProfiles(): SavedBirthProfile[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(PROFILES_KEY)) || '[]');
    // Older versions stored two sample charts on every device.
    return Array.isArray(parsed)
      ? parsed.filter((p: SavedBirthProfile) => !SEED_PROFILE_IDS.includes(p.id))
      : [];
  } catch {
    return [];
  }
}

export function saveBirthProfile(
  input: BirthInput,
  relationTag: SavedBirthProfile['relationTag'] = 'self'
): SavedBirthProfile[] {
  const profiles = loadSavedProfiles();
  const cleanName = input.name.trim() || 'İsimsiz Harita';
  const sameName = profiles.findIndex(
    (p) => p.input.name.toLowerCase() === cleanName.toLowerCase()
  );
  // A completed name is still the same person, so the chart is renamed instead of doubled.
  const existingIdx =
    sameName >= 0
      ? sameName
      : profiles.findIndex((p) => p.input.birthDate === input.birthDate && isEarlierName(p.input.name, input));

  const entry: SavedBirthProfile = {
    id: existingIdx >= 0 ? profiles[existingIdx].id : `prof_${Date.now()}`,
    createdAt: new Date().toISOString(),
    input: { ...input, name: cleanName },
    relationTag,
  };

  const next =
    existingIdx >= 0
      ? [entry, ...profiles.filter((_, idx) => idx !== existingIdx)]
      : [entry, ...profiles];

  try {
    localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  moveRecordsToCompletedName(entry.input, next);
  return next;
}

/**
 * Corrects the name of a chart and keeps its records. When the right name was already saved for
 * the same birth date, the two are one person, so they become one chart; `removedId` is the other.
 */
export function renameBirthProfile(
  from: BirthInput,
  names: NameInput
): { profiles: SavedBirthProfile[]; input: BirthInput; saved?: SavedBirthProfile; removedId?: string } {
  const input: BirthInput = { ...from, name: names.name, surname: names.surname, birthSurname: names.birthSurname };
  const [old, target] = [buildProfileKey(from), buildProfileKey(input)];
  const current = loadSavedProfiles();
  const own = current.find((p) => buildProfileKey(p.input) === old);
  const twin = current.find((p) => p !== own && buildProfileKey(p.input) === target);
  const saved = own && { ...own, createdAt: new Date().toISOString(), input };
  const profiles = own
    ? replaceSavedProfiles(current.filter((p) => p !== twin).map((p) => (p === own ? saved! : p)))
    : current;
  moveRecordsToCorrectedName(from, input);
  return { profiles, input, saved, removedId: own && twin?.id };
}

export function replaceSavedProfiles(next: SavedBirthProfile[]): SavedBirthProfile[] {
  try {
    localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteBirthProfile(id: string): SavedBirthProfile[] {
  const profiles = loadSavedProfiles();
  const filtered = profiles.filter((p) => p.id !== id);
  try {
    localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(filtered));
  } catch {
    // Ignore
  }
  return filtered;
}

export function loadTarotJournal(): SavedTarotReading[] {
  try {
    const raw = localStorage.getItem(accountKey(TAROT_JOURNAL_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTarotReading(entry: SavedTarotReading): SavedTarotReading[] {
  const current = loadTarotJournal();
  const next = [entry, ...current].slice(0, 20);
  try {
    localStorage.setItem(accountKey(TAROT_JOURNAL_KEY), JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function deleteTarotReading(id: string): SavedTarotReading[] {
  const current = loadTarotJournal();
  const next = current.filter((item) => item.id !== id);
  try {
    localStorage.setItem(accountKey(TAROT_JOURNAL_KEY), JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}
