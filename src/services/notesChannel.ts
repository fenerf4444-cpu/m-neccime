import { VAPID_PUBLIC_KEY } from '../config/site';
import type { DailyNote } from './dailyNotes';
import { callLinkApi } from './linkClient';
import { nativeNotes } from './nativeNotes';
import { isNativeApp } from './platform';

/** How the daily notes reach the phone. The website uses web push; the phone app plans them itself. */

export type ChannelState = 'on' | 'off' | 'denied' | 'install-first' | 'unsupported';

export interface NotesChannel {
  state(): Promise<ChannelState>;
  /** Asks for permission. Throws a sentence for the person when it cannot be turned on. */
  enable(notes: DailyNote[]): Promise<void>;
  update(notes: DailyNote[]): Promise<void>;
  disable(): Promise<void>;
}

export const DENIED = 'Bildirim izni kapalı. Telefonunun ayarlarından Müneccime’ye izin ver.';

const hasPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function isIosBrowser(): boolean {
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos && !window.matchMedia('(display-mode: standalone)').matches;
}

/** Never settles by itself where the page has no service worker, as in development. */
async function registration(): Promise<ServiceWorkerRegistration> {
  const late = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Bildirim hazırlanamadı. Sayfayı yenileyip tekrar dene.')), 8000)
  );
  return Promise.race([navigator.serviceWorker.ready, late]);
}

const currentSubscription = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;

async function subscribeAndSend(notes: DailyNote[]): Promise<void> {
  const { pushManager } = await registration();
  const subscription =
    (await pushManager.getSubscription()) ??
    (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY }).catch(() => {
      throw new Error('Tarayıcın bildirime izin vermedi. Chrome’da açıp tekrar dene.');
    }));
  await callLinkApi('POST', '/api/push', { subscription: subscription.toJSON(), notes });
}

const webPush: NotesChannel = {
  async state() {
    if (!hasPush()) return isIosBrowser() ? 'install-first' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return Notification.permission === 'granted' && (await currentSubscription()) ? 'on' : 'off';
  },
  async enable(notes) {
    if ((await Notification.requestPermission()) !== 'granted') throw new Error(DENIED);
    await subscribeAndSend(notes);
  },
  update: subscribeAndSend,
  async disable() {
    const subscription = await currentSubscription();
    if (!subscription) return;
    // The address dies here, so notes stop even when the server cannot be told.
    await subscription.unsubscribe();
    await callLinkApi('POST', '/api/push/stop', { subscription: { endpoint: subscription.endpoint } }).catch(() => undefined);
  },
};

export const pickChannel = (): NotesChannel => (isNativeApp() ? nativeNotes : webPush);
