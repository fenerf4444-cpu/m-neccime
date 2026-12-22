export type ReminderStatus = 'pending' | 'true' | 'false';

export interface PredictionReminder {
  id: string;
  createdAt: string; // ISO
  dueDate: string; // YYYY-MM-DD
  timeframeLabel: string;
  title: string;
  predictionText: string;
  source: 'oracle' | 'timeframe' | 'custom';
  status: ReminderStatus;
  resolvedAt?: string;
}

const STORAGE_KEY = 'muneccime_prediction_reminders_v1';

export function getTodayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeDueDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, Math.round(daysAhead)));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatIsoDateTr(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function loadReminders(): PredictionReminder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReminders(list: PredictionReminder[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota failures
  }
}

export function createReminderItem(params: {
  title: string;
  predictionText: string;
  dueDate: string;
  timeframeLabel: string;
  source: 'oracle' | 'timeframe' | 'custom';
}): PredictionReminder {
  return {
    id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    dueDate: params.dueDate,
    timeframeLabel: params.timeframeLabel,
    title: params.title.trim() || 'Müneccime Tahmini',
    predictionText: params.predictionText.trim(),
    source: params.source,
    status: 'pending',
  };
}

export function getDueReminders(list: PredictionReminder[]): PredictionReminder[] {
  const today = getTodayIsoDate();
  return list.filter((r) => r.status === 'pending' && r.dueDate <= today);
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestReminderNotifications(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const perm = await Notification.requestPermission();
    return perm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export function notifyDuePrediction(reminder: PredictionReminder): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification('Müneccime · Tahmin Kontrol Zamanı', {
      body: `${reminder.title}: "${reminder.predictionText.slice(0, 120)}" — Tuttu mu?`,
    });
  } catch {
    // ignore browser notification restrictions
  }
}
