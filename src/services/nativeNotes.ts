import { loadLocalNotifications } from './platform';

/**
 * Daily notes in the Android app: the texts are worked out on the phone and handed to Android,
 * which shows them at their time. Nothing is sent to a server.
 */

export interface TimedNote {
  /** Moment to show it, in milliseconds. */
  at: number;
  title: string;
  body: string;
}

const ENABLED_KEY = 'muneccime_native_notes_v1';
const CHANNEL_ID = 'gunluk';
/** Our notifications are numbered from here, one per note. */
const FIRST_ID = 1000;

const isEnabled = () => localStorage.getItem(ENABLED_KEY) === '1';

async function cancelAll(): Promise<void> {
  const { plugin } = await loadLocalNotifications();
  const { notifications } = await plugin.getPending();
  if (notifications.length > 0) await plugin.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
}

async function schedule(notes: TimedNote[]): Promise<void> {
  const { plugin } = await loadLocalNotifications();
  await cancelAll();
  const upcoming = notes.filter((note) => note.at > Date.now());
  if (upcoming.length === 0) return;
  await plugin.createChannel({ id: CHANNEL_ID, name: 'Günlük yorum', importance: 3, visibility: 0 });
  await plugin.schedule({
    notifications: upcoming.map((note, i) => ({
      id: FIRST_ID + i,
      title: note.title,
      body: note.body,
      largeBody: note.body,
      channelId: CHANNEL_ID,
      schedule: { at: new Date(note.at), allowWhileIdle: true },
      // To the minute is enough, and exact alarms would need a special permission.
      isExactNotification: false,
    })),
  });
}

export const nativeNotes = {
  async state(): Promise<'on' | 'off' | 'denied'> {
    const { plugin } = await loadLocalNotifications();
    const { display } = await plugin.checkPermissions();
    if (display === 'denied') return 'denied';
    return display === 'granted' && isEnabled() ? 'on' : 'off';
  },
  async enable(notes: TimedNote[]): Promise<'on' | 'denied'> {
    const { plugin } = await loadLocalNotifications();
    const { display } = await plugin.requestPermissions();
    if (display !== 'granted') return 'denied';
    await schedule(notes);
    localStorage.setItem(ENABLED_KEY, '1');
    return 'on';
  },
  async update(notes: TimedNote[]): Promise<void> {
    if (isEnabled()) await schedule(notes);
  },
  async disable(): Promise<void> {
    localStorage.removeItem(ENABLED_KEY);
    await cancelAll();
  },
};
