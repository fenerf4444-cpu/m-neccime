/**
 * Keeps each Google account's birth data in its own area of this device's storage, so two
 * people sharing a device never see or upload each other's records. Records made without
 * signing in live in the guest area under the original key names.
 */

const ACTIVE_ACCOUNT_KEY = 'muneccime_active_account_v1';

export const PROFILES_KEY = 'kozmik_portal_profiles_v2';
export const TAROT_JOURNAL_KEY = 'kozmik_portal_tarot_journal_v1';
export const ARCHIVE_KEY = 'muneccime_archive_v1';
export const REMINDERS_KEY = 'muneccime_prediction_reminders_v1';
export const INVITES_KEY = 'muneccime_invites_v1';
export const ENNEAGRAM_KEY = 'muneccime_enneagram_v1';
export const OPENING_KEY = 'muneccime_openings_v1';
export const DAILY_CARD_KEY = 'muneccime_daily_card_v1';
const DECLINED_KEY = 'muneccime_guest_import_declined_v1';

export const SEED_PROFILE_IDS = ['default-istanbul', 'ankara-chart'];

const LIST_KEYS = [PROFILES_KEY, ARCHIVE_KEY, REMINDERS_KEY, TAROT_JOURNAL_KEY, INVITES_KEY] as const;
type ListKey = (typeof LIST_KEYS)[number];
type StoredItem = { id: string; input?: { name?: string; birthDate?: string } };

function readStoredAccount(): string | null {
  try {
    return localStorage.getItem(ACTIVE_ACCOUNT_KEY) || null;
  } catch {
    return null;
  }
}

// Held per tab: another tab changing the account must not redirect this tab's writes
// before this tab has been told about the change.
let activeAccount = readStoredAccount();

export function getActiveAccount(): string | null {
  return activeAccount;
}

export function setActiveAccount(uid: string | null): void {
  activeAccount = uid;
  try {
    if (uid) localStorage.setItem(ACTIVE_ACCOUNT_KEY, uid);
    else localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
  } catch {
    // storage may be unavailable in private mode
  }
}

export function accountKey(base: string): string {
  return activeAccount ? `${base}::${activeAccount}` : base;
}

function readList(key: string): StoredItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x.id === 'string') : [];
  } catch {
    return [];
  }
}

function readGuestList(key: ListKey): StoredItem[] {
  return readList(key).filter((item) => !SEED_PROFILE_IDS.includes(item.id));
}

function readMap(key: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function enneagramProfileKey(input: { name?: string; birthDate?: string }): string {
  return `${(input.name || 'misafir').trim().toLocaleLowerCase('tr-TR')}|${input.birthDate || ''}`;
}

/**
 * Moves guest records into the signed-in account: all of them, or only those whose id is
 * listed. Writes the account copy first, so a full storage never loses the originals.
 */
export function moveGuestRecordsToAccount(onlyIds?: Set<string>): void {
  if (!activeAccount) return;
  try {
    // Enneagram results have no id; they follow the profile they belong to.
    const results = readMap(ENNEAGRAM_KEY);
    const movedProfiles = readGuestList(PROFILES_KEY).filter((p) => !onlyIds || onlyIds.has(p.id));
    const resultKeys = onlyIds
      ? movedProfiles.map((p) => enneagramProfileKey(p.input || {})).filter((k) => k in results)
      : Object.keys(results);
    if (resultKeys.length > 0) {
      const target = readMap(accountKey(ENNEAGRAM_KEY));
      for (const k of resultKeys) {
        target[k] ??= results[k];
        delete results[k];
      }
      localStorage.setItem(accountKey(ENNEAGRAM_KEY), JSON.stringify(target));
      localStorage.setItem(ENNEAGRAM_KEY, JSON.stringify(results));
    }

    for (const key of LIST_KEYS) {
      const moving = readGuestList(key).filter((item) => !onlyIds || onlyIds.has(item.id));
      if (moving.length === 0) continue;
      const existing = readList(accountKey(key)).filter((i) => !SEED_PROFILE_IDS.includes(i.id));
      const existingIds = new Set(existing.map((i) => i.id));
      localStorage.setItem(
        accountKey(key),
        JSON.stringify([...existing, ...moving.filter((i) => !existingIds.has(i.id))])
      );
      const movedIds = new Set(moving.map((i) => i.id));
      const remaining = readList(key).filter((i) => !movedIds.has(i.id));
      if (remaining.length > 0) localStorage.setItem(key, JSON.stringify(remaining));
      else localStorage.removeItem(key);
    }
  } catch {
    // Storage is full: whatever was not copied stays in the guest area.
  }
}

export interface GuestRecordCounts {
  profiles: number;
  archive: number;
  reminders: number;
}

function guestSignature(): string {
  return LIST_KEYS.flatMap((key) => readGuestList(key).map((i) => i.id)).sort().join(',');
}

/** Guest records this account has not been asked about yet, or null when there are none. */
export function getPendingGuestRecords(): GuestRecordCounts | null {
  if (!activeAccount) return null;
  const counts = {
    profiles: readGuestList(PROFILES_KEY).length,
    archive: readGuestList(ARCHIVE_KEY).length,
    reminders: readGuestList(REMINDERS_KEY).length,
  };
  if (counts.profiles + counts.archive + counts.reminders === 0) return null;
  try {
    if (localStorage.getItem(accountKey(DECLINED_KEY)) === guestSignature()) return null;
  } catch {
    return null;
  }
  return counts;
}

export function declineGuestRecords(): void {
  try {
    localStorage.setItem(accountKey(DECLINED_KEY), guestSignature());
  } catch {
    // asked again next time
  }
}

/** Every record of one account on this device. */
export function eraseAccountFromDevice(uid: string): void {
  for (const key of Object.keys(localStorage)) {
    if (key.endsWith(`::${uid}`)) localStorage.removeItem(key);
  }
  if (activeAccount === uid) setActiveAccount(null);
}
