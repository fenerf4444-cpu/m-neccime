import type { LocalNotificationsPlugin } from '@capacitor/local-notifications';
import { SITE_URL } from '../config/site';

/**
 * Everything that differs between the website and the Android app. The app carries the same web
 * files inside it and shows them at https://localhost, so addresses and phone features such as
 * sharing, saving and printing take another road there. On the website none of the native code
 * is downloaded.
 */

interface MuneccimeNativePlugin {
  signInWithGoogle(options: { serverClientId: string }): Promise<{ idToken: string }>;
  signOutOfGoogle(): Promise<void>;
  saveImage(options: { data: string; fileName: string; mimeType: string }): Promise<{ saved: boolean }>;
  print(options: { title: string }): Promise<void>;
}

export function isNativeApp(): boolean {
  const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return bridge?.isNativePlatform?.() === true;
}

/** Address of one of our own server routes, for example `/api/daily`. */
export function apiUrl(path: string): string {
  return isNativeApp() ? `${SITE_URL}${path}` : path;
}

let nativePlugin: Promise<{ plugin: MuneccimeNativePlugin }> | undefined;
/** A plugin object answers every property, `then` included, so it is never resolved on its own. */
function loadNative(): Promise<{ plugin: MuneccimeNativePlugin }> {
  nativePlugin ??= import('@capacitor/core').then(({ registerPlugin }) => ({
    plugin: registerPlugin<MuneccimeNativePlugin>('MuneccimeNative'),
  }));
  return nativePlugin;
}

export async function loadLocalNotifications(): Promise<{ plugin: LocalNotificationsPlugin }> {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return { plugin: LocalNotifications };
}

export async function getGoogleIdToken(serverClientId: string): Promise<string> {
  const { plugin } = await loadNative();
  return (await plugin.signInWithGoogle({ serverClientId })).idToken;
}

export async function forgetGoogleAccount(): Promise<void> {
  const { plugin } = await loadNative();
  await plugin.signOutOfGoogle();
}

function isCancelled(err: unknown): boolean {
  if (err instanceof DOMException) return err.name === 'AbortError';
  return err instanceof Error && /cancell?ed/i.test(err.message);
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** Opens the phone's share sheet; without one the text is copied. Closing the sheet is a choice, not a failure. */
export async function shareText(content: { title: string; text: string; url?: string }): Promise<ShareResult> {
  try {
    if (isNativeApp()) {
      const { Share } = await import('@capacitor/share');
      await Share.share(content);
      return 'shared';
    }
    if (typeof navigator.share === 'function') {
      await navigator.share(content);
      return 'shared';
    }
  } catch (err) {
    if (isCancelled(err)) return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText([content.text, content.url].filter(Boolean).join('\n'));
    return 'copied';
  } catch {
    return 'failed';
  }
}

export interface ShareableImage {
  blob: Blob;
  fileName: string;
  title: string;
  text: string;
}

/** Returns false when this device cannot share pictures, so the caller can save it instead. */
export async function shareImage({ blob, fileName, title, text }: ShareableImage): Promise<boolean> {
  try {
    if (isNativeApp()) {
      const [{ Share }, { Directory, Filesystem }] = await Promise.all([
        import('@capacitor/share'),
        import('@capacitor/filesystem'),
      ]);
      const { uri } = await Filesystem.writeFile({
        path: fileName,
        data: await toBase64(blob),
        directory: Directory.Cache,
      });
      await Share.share({ title, text, files: [uri] });
      return true;
    }
    const files = [new File([blob], fileName, { type: blob.type || 'image/jpeg' })];
    if (!navigator.canShare?.({ files })) return false;
    await navigator.share({ title, text, files });
    return true;
  } catch (err) {
    // Closing the share sheet is a choice, not a failure.
    return isCancelled(err);
  }
}

/** Saves a picture or a video: to the phone's gallery in the app, to the downloads in a browser. */
export async function saveImage(blob: Blob, fileName: string): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const { plugin } = await loadNative();
      return (await plugin.saveImage({ data: await toBase64(blob), fileName, mimeType: blob.type || 'image/jpeg' })).saved;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}

/** Opens the print window, where "save as PDF" is one of the printers. Resolves when it is done with the page. */
export async function printPage(): Promise<void> {
  if (isNativeApp()) {
    const { plugin } = await loadNative();
    await plugin.print({ title: document.title });
    return;
  }
  await new Promise<void>((resolve) => {
    window.addEventListener('afterprint', () => resolve(), { once: true });
    window.print();
  });
}

/** Sent to the window when a link of our site opens the app; `detail` is the full address. */
export const OPEN_URL_EVENT = 'muneccime:open-url';

/**
 * Connects the phone's back button and the links that open the app. `onBack` returns false when
 * there is nothing left to go back to; the app then goes to the background.
 */
export function connectNativeApp(onBack: () => boolean): () => void {
  if (!isNativeApp()) return () => undefined;
  let stopped = false;
  let removers: (() => void)[] = [];
  void import('@capacitor/app').then(async ({ App }) => {
    const handles = await Promise.all([
      App.addListener('backButton', () => {
        if (!onBack()) void App.minimizeApp();
      }),
      App.addListener('appUrlOpen', ({ url }) => {
        window.dispatchEvent(new CustomEvent(OPEN_URL_EVENT, { detail: url }));
      }),
    ]);
    removers = handles.map((h) => () => void h.remove());
    if (stopped) removers.forEach((remove) => remove());
  });
  return () => {
    stopped = true;
    removers.forEach((remove) => remove());
  };
}
