import type { BirthInput, SavedBirthProfile } from '../types';
import { ARCHIVE_KEY, DAILY_CARD_KEY, ENNEAGRAM_KEY, INVITES_KEY, OPENING_KEY, accountKey } from './accountStorage';
import { buildProfileKey, type ArchiveRecord } from './archiveMemoryService';
import { renameNotesOwner } from './dailyNotes';
import { LIFE_KEY, type LifeProfile } from './lifeProfileService';
import { formatLocationDisplay } from './locationService';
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

const LISTS: { key: string; owner: 'profileKey' | 'person' }[] = [
  { key: ARCHIVE_KEY, owner: 'profileKey' },
  { key: LOG_KEY, owner: 'profileKey' },
  { key: INVITES_KEY, owner: 'person' },
];

type ByPerson = Record<string, unknown>;

/** Two sets of answers become one; on the same question the one under the right name stays. */
function joinAnswers(kept: unknown, moved: unknown): unknown {
  const [a, b] = [kept, moved] as Partial<LifeProfile>[];
  return { answers: { ...b?.answers, ...a?.answers }, skips: { ...b?.skips, ...a?.skips } };
}

/** Everything this device keeps under "name|birth date" goes from the matching keys to `target`. */
function moveRecords(target: string, isOld: (key: unknown) => boolean): void {
  for (const { key, owner } of LISTS) {
    const list = read<Record<string, string>[]>(key);
    if (!Array.isArray(list) || !list.some((r) => isOld(r[owner]))) continue;
    write(
      key,
      list.map((r) => {
        const old = r[owner];
        if (!isOld(old)) return r;
        // The id of a logged prediction starts with the key, and is how a repeat is recognised.
        return { ...r, [owner]: target, id: r.id.startsWith(`${old}|`) ? target + r.id.slice(old.length) : r.id };
      })
    );
  }
  for (const key of [LIFE_KEY, ENNEAGRAM_KEY, OPENING_KEY]) {
    const map = read<ByPerson>(key);
    const old = map && Object.keys(map).filter(isOld);
    if (!map || !old?.length) continue;
    for (const from of old) {
      map[target] = key === LIFE_KEY ? joinAnswers(map[target], map[from]) : map[target] ?? map[from];
      delete map[from];
    }
    write(key, map);
  }
}

/**
 * When a person completes the name, what was stored under the shorter one follows. A name that
 * still has a saved chart of its own is left alone.
 */
export function moveRecordsToCompletedName(input: BirthInput, profiles: SavedBirthProfile[]): void {
  const target = buildProfileKey(input);
  const taken = new Set(profiles.map((p) => buildProfileKey(p.input)));
  moveRecords(target, (key) => {
    if (typeof key !== 'string' || key === target || taken.has(key)) return false;
    const cut = key.lastIndexOf('|');
    return key.slice(cut + 1) === input.birthDate && isEarlierName(key.slice(0, cut), input);
  });
}

/** The person says the name was written wrong: all of its records go to the right one. */
export function moveRecordsToCorrectedName(from: BirthInput, to: BirthInput): void {
  const [old, target] = [buildProfileKey(from), buildProfileKey(to)];
  if (old !== target) moveRecords(target, (key) => key === old);
  renameNotesOwner(from, to);

  // The card of the day is kept under the name exactly as written.
  const draws = read<ByPerson>(DAILY_CARD_KEY);
  const [oldDraw, newDraw] = [from, to].map((p) => `${p.name}|${p.birthDate}`);
  if (draws?.[oldDraw] && oldDraw !== newDraw) {
    draws[newDraw] ??= draws[oldDraw];
    delete draws[oldDraw];
    write(DAILY_CARD_KEY, draws);
  }
}

/**
 * The cloud never changes an archived answer, so on another device it arrives under the name it
 * was made with. When no chart has that name, it belongs to the only one
 * born at the same minute in the same place. A chart without a birth time never proves that.
 */
export function adoptStrayAnswers(profiles: SavedBirthProfile[]): void {
  const list = read<ArchiveRecord[]>(ARCHIVE_KEY);
  if (!Array.isArray(list)) return;
  const taken = new Set(profiles.map((p) => buildProfileKey(p.input)));
  let changed = false;
  const next = list.map((r) => {
    if (taken.has(r.profileKey)) return r;
    const born = profiles.filter(
      ({ input }) =>
        !input.timeUnknown &&
        input.birthDate === r.birthDate &&
        input.birthTime === r.birthTime &&
        formatLocationDisplay(input.location) === r.locationLabel
    );
    if (born.length !== 1) return r;
    changed = true;
    return { ...r, profileKey: buildProfileKey(born[0].input) };
  });
  if (changed) write(ARCHIVE_KEY, next);
}
