import { BirthInput, SavedBirthProfile, SavedTarotReading } from '../types';
import { PROFILES_KEY, TAROT_JOURNAL_KEY, accountKey } from './accountStorage';

export const DEFAULT_BIRTH_INPUT: BirthInput = {
  name: 'Harita A · İstanbul',
  birthDate: '1995-05-15',
  birthTime: '14:30',
  location: {
    district: 'Fatih',
    city: 'İstanbul',
    country: 'Türkiye',
    latitude: 41.0082,
    longitude: 28.9784,
    timezone: 3,
  },
  houseSystem: 'placidus',
  ayanamsa: 'lahiri',
};

const SEED_PROFILES: SavedBirthProfile[] = [
  {
    id: 'default-istanbul',
    createdAt: '2026-01-01T00:00:00.000Z',
    input: DEFAULT_BIRTH_INPUT,
  },
  {
    id: 'ankara-chart',
    createdAt: '2026-01-02T00:00:00.000Z',
    input: {
      name: 'Harita B · Ankara',
      birthDate: '1991-11-08',
      birthTime: '06:45',
      location: {
        district: 'Çankaya',
        city: 'Ankara',
        country: 'Türkiye',
        latitude: 39.9208,
        longitude: 32.8541,
        timezone: 3,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
];

export function loadSavedProfiles(): SavedBirthProfile[] {
  try {
    const raw = localStorage.getItem(accountKey(PROFILES_KEY));
    if (!raw) {
      localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(SEED_PROFILES));
      return SEED_PROFILES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to starter profiles if storage is unavailable
  }
  return SEED_PROFILES;
}

export function saveBirthProfile(
  input: BirthInput,
  relationTag: SavedBirthProfile['relationTag'] = 'self'
): SavedBirthProfile[] {
  const profiles = loadSavedProfiles();
  const cleanName = input.name.trim() || 'İsimsiz Harita';
  const existingIdx = profiles.findIndex(
    (p) => p.input.name.toLowerCase() === cleanName.toLowerCase()
  );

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
  return next;
}

export function replaceSavedProfiles(next: SavedBirthProfile[]): SavedBirthProfile[] {
  const safe = next.length > 0 ? next : SEED_PROFILES;
  try {
    localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(safe));
  } catch {
    // Ignore storage quota errors
  }
  return safe;
}

export function deleteBirthProfile(id: string): SavedBirthProfile[] {
  const profiles = loadSavedProfiles();
  const filtered = profiles.filter((p) => p.id !== id);
  const finalProfiles = filtered.length > 0 ? filtered : SEED_PROFILES;
  try {
    localStorage.setItem(accountKey(PROFILES_KEY), JSON.stringify(finalProfiles));
  } catch {
    // Ignore
  }
  return finalProfiles;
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
