import type { BirthInput, SavedBirthProfile } from '../types';
import { ARCHIVE_KEY, ENNEAGRAM_KEY, accountKey } from './accountStorage';
import { buildProfileKey } from './archiveMemoryService';
import { LIFE_KEY } from './lifeProfileService';
import { isEarlierName } from './nameService';
import { LOG_KEY } from './predictionLogService';

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(accountKey(key)) || 'null') as T | null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(accountKey(key), JSON.stringify(value));
  } catch {
    // With a full storage the records stay under the earlier name.
  }
}

/**
 * Records are kept under "name|birth date". When a person completes the name, what was stored
 * under the shorter one follows. A name that still has a saved chart of its own is left alone.
 */
export function moveRecordsToCompletedName(input: BirthInput, profiles: SavedBirthProfile[]): void {
  const target = buildProfileKey(input);
  const taken = new Set(profiles.map((p) => buildProfileKey(p.input)));
  const isOld = (key: unknown): key is string => {
    if (typeof key !== 'string' || key === target || taken.has(key)) return false;
    const cut = key.lastIndexOf('|');
    return key.slice(cut + 1) === input.birthDate && isEarlierName(key.slice(0, cut), input);
  };

  for (const storeKey of [ARCHIVE_KEY, LOG_KEY]) {
    const list = read<{ id: string; profileKey: string }[]>(storeKey);
    if (!Array.isArray(list) || !list.some((r) => isOld(r.profileKey))) continue;
    write(
      storeKey,
      list.map((r) =>
        isOld(r.profileKey)
          ? // The id of a logged prediction starts with the key, and is how a repeat is recognised.
            { ...r, profileKey: target, id: r.id.startsWith(`${r.profileKey}|`) ? target + r.id.slice(r.profileKey.length) : r.id }
          : r
      )
    );
  }

  for (const storeKey of [LIFE_KEY, ENNEAGRAM_KEY]) {
    const map = read<Record<string, unknown>>(storeKey);
    const old = map && Object.keys(map).filter(isOld);
    if (!map || !old?.length) continue;
    for (const key of old) {
      map[target] ??= map[key];
      delete map[key];
    }
    write(storeKey, map);
  }
}
