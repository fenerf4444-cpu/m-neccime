import type { User } from 'firebase/auth';
import type * as Sync from './cloudSyncService';
import { forgetGoogleAccount, getGoogleIdToken, isNativeApp } from './platform';

/**
 * The account and cloud code is large and most visits never need it, so it is fetched apart from
 * the app: at once for someone who is signed in, otherwise when signing in.
 */
const loadSync = () => import('./cloudSyncService');
const loadAuth = async () => {
  const [sdk, lib] = await Promise.all([import('firebase/auth'), import('../lib/firebase')]);
  return { ...sdk, auth: lib.auth, provider: lib.googleProvider, googleServerClientId: lib.googleServerClientId };
};

/** Browsers only open the sign-in window right after a tap, so the code should already be there. */
export function warmUpCloud(): void {
  void loadAuth().catch(() => undefined);
}

/** Follows the signed-in account. Returns the function that stops following. */
export function watchAccount(onChange: (user: User | null) => void): () => void {
  let stop: (() => void) | undefined;
  let stopped = false;
  loadAuth()
    .then(({ onAuthStateChanged, auth }) => {
      if (!stopped) stop = onAuthStateChanged(auth, onChange);
    })
    .catch((err) => console.error('Account code could not be loaded:', err));
  return () => {
    stopped = true;
    stop?.();
  };
}

async function getNativeCredential() {
  const { GoogleAuthProvider, googleServerClientId } = await loadAuth();
  return GoogleAuthProvider.credential(await getGoogleIdToken(googleServerClientId));
}

export async function signInWithGoogle(): Promise<void> {
  const { signInWithCredential, signInWithPopup, auth, provider } = await loadAuth();
  if (isNativeApp()) await signInWithCredential(auth, await getNativeCredential());
  else await signInWithPopup(auth, provider);
}

export async function signOutOfCloud(): Promise<void> {
  const { signOut, auth } = await loadAuth();
  await signOut(auth);
  if (isNativeApp()) await forgetGoogleAccount().catch(() => undefined);
}

/** Firebase only deletes an account that signed in within the last five minutes. */
const FRESH_SIGN_IN_MS = 4 * 60_000;

/** Deletes the signed-in account: `alsoDelete` and its cloud records first, then the account itself. */
export async function deleteCloudAccount(alsoDelete: () => Promise<void>): Promise<void> {
  const { deleteUser, getIdTokenResult, reauthenticateWithCredential, reauthenticateWithPopup, auth, provider } =
    await loadAuth();
  const user = auth.currentUser;
  if (!user) throw new Error('No account is signed in');
  // Asked before anything is deleted, so a cancelled sign-in leaves everything as it was.
  const { authTime } = await getIdTokenResult(user);
  if (Date.now() - new Date(authTime).getTime() > FRESH_SIGN_IN_MS) {
    if (isNativeApp()) await reauthenticateWithCredential(user, await getNativeCredential());
    else await reauthenticateWithPopup(user, provider);
  }
  await alsoDelete();
  await (await loadSync()).deleteAllCloudRecords(user.uid);
  await deleteUser(user);
  if (isNativeApp()) await forgetGoogleAccount().catch(() => undefined);
}

export const ensureUserAccountDoc: typeof Sync.ensureUserAccountDoc = async (...a) =>
  (await loadSync()).ensureUserAccountDoc(...a);
export const loadUserCloudBundle: typeof Sync.loadUserCloudBundle = async (...a) =>
  (await loadSync()).loadUserCloudBundle(...a);
export const upsertCloudProfile: typeof Sync.upsertCloudProfile = async (...a) =>
  (await loadSync()).upsertCloudProfile(...a);
export const deleteCloudProfile: typeof Sync.deleteCloudProfile = async (...a) =>
  (await loadSync()).deleteCloudProfile(...a);
export const createCloudArchiveRecord: typeof Sync.createCloudArchiveRecord = async (...a) =>
  (await loadSync()).createCloudArchiveRecord(...a);
export const deleteCloudArchiveRecord: typeof Sync.deleteCloudArchiveRecord = async (...a) =>
  (await loadSync()).deleteCloudArchiveRecord(...a);
export const createCloudReminder: typeof Sync.createCloudReminder = async (...a) =>
  (await loadSync()).createCloudReminder(...a);
export const resolveCloudReminder: typeof Sync.resolveCloudReminder = async (...a) =>
  (await loadSync()).resolveCloudReminder(...a);
export const snoozeCloudReminder: typeof Sync.snoozeCloudReminder = async (...a) =>
  (await loadSync()).snoozeCloudReminder(...a);
export const deleteCloudReminder: typeof Sync.deleteCloudReminder = async (...a) =>
  (await loadSync()).deleteCloudReminder(...a);
