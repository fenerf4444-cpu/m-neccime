import { REMINDERS_KEY, accountKey } from './accountStorage';
export type ReminderStatus = 'pending' | 'true' | 'partial' | 'false';

export type PredictionDomain = 'love' | 'career' | 'money' | 'personal' | 'general';

export const DOMAIN_LABELS_TR: Record<PredictionDomain, string> = {
  love: 'Aşk & İlişki',
  career: 'İş & Kariyer',
  money: 'Para & Karar',
  personal: 'Kişisel & İçgörü',
  general: 'Genel Akış',
};

export interface PredictionReminder {
  id: string;
  createdAt: string; // ISO
  dueDate: string; // YYYY-MM-DD
  timeframeLabel: string;
  title: string;
  predictionText: string;
  source: 'oracle' | 'timeframe' | 'custom';
  domain: PredictionDomain;
  status: ReminderStatus;
  feedbackNote?: string;
  resolvedAt?: string;
}

export interface DomainAccuracyStat {
  domain: PredictionDomain;
  labelTr: string;
  total: number;
  trueCount: number;
  partialCount: number;
  falseCount: number;
  weightedRate: number; // 0..100
}

export interface PredictionAccuracyStats {
  totalResolved: number;
  trueCount: number;
  partialCount: number;
  falseCount: number;
  weightedRate: number | null;
  streakHits: number;
  domains: DomainAccuracyStat[];
  strongestDomain: DomainAccuracyStat | null;
  weakestDomain: DomainAccuracyStat | null;
}

const DAILY_ALERT_KEY = 'muneccime_last_daily_alert_date_v1';

export function inferPredictionDomain(title: string, text: string): PredictionDomain {
  const hay = `${title} ${text}`.toLocaleLowerCase('tr-TR');
  if (/aşk|ilişki|kalp|partner|evlilik|eski|sevgili|kopuş|bağ|uyum/.test(hay)) {
    return 'love';
  }
  if (/iş|kariyer|terfi|patron|ofis|görüşme|proje|ortak|statü/.test(hay)) {
    return 'career';
  }
  if (/para|borç|ödeme|yatırım|kazanç|kayıp|harcama|maddi|sözleşme|imza/.test(hay)) {
    return 'money';
  }
  if (/korku|sınır|sabır|duruş|sağlık|uyku|karakter|ayna|alışkanlık|kör nokta/.test(hay)) {
    return 'personal';
  }
  return 'general';
}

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

function normalizeReminder(raw: Partial<PredictionReminder>): PredictionReminder | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.predictionText !== 'string') return null;
  const title = (raw.title || 'Müneccime Tahmini').trim();
  const status: ReminderStatus =
    raw.status === 'true' || raw.status === 'partial' || raw.status === 'false'
      ? raw.status
      : 'pending';
  const domain: PredictionDomain =
    raw.domain && raw.domain in DOMAIN_LABELS_TR
      ? raw.domain
      : inferPredictionDomain(title, raw.predictionText);
  return {
    id: raw.id,
    createdAt: raw.createdAt || new Date().toISOString(),
    dueDate: raw.dueDate || getTodayIsoDate(),
    timeframeLabel: raw.timeframeLabel || 'Takip',
    title,
    predictionText: raw.predictionText,
    source: raw.source === 'timeframe' || raw.source === 'custom' ? raw.source : 'oracle',
    domain,
    status,
    feedbackNote: typeof raw.feedbackNote === 'string' && raw.feedbackNote.trim() ? raw.feedbackNote.trim() : undefined,
    resolvedAt: typeof raw.resolvedAt === 'string' ? raw.resolvedAt : undefined,
  };
}

export function loadReminders(): PredictionReminder[] {
  try {
    const raw = localStorage.getItem(accountKey(REMINDERS_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeReminder(item as Partial<PredictionReminder>))
      .filter((x): x is PredictionReminder => x !== null);
  } catch {
    return [];
  }
}

export function saveReminders(list: PredictionReminder[]): void {
  try {
    localStorage.setItem(accountKey(REMINDERS_KEY), JSON.stringify(list));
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
  domain?: PredictionDomain;
}): PredictionReminder {
  const cleanTitle = params.title.trim() || 'Müneccime Tahmini';
  const cleanText = params.predictionText.trim();
  const safeId = `rem_${Date.now()}_${Math.random().toString(36).slice(2, 7).replace(/[^a-z0-9]/gi, 'a')}`;
  return {
    id: safeId,
    createdAt: new Date().toISOString(),
    dueDate: params.dueDate,
    timeframeLabel: params.timeframeLabel.slice(0, 60),
    title: cleanTitle.slice(0, 120),
    predictionText: cleanText.slice(0, 800),
    source: params.source,
    domain: params.domain || inferPredictionDomain(cleanTitle, cleanText),
    status: 'pending',
  };
}

export function getDueReminders(list: PredictionReminder[]): PredictionReminder[] {
  const today = getTodayIsoDate();
  return list.filter((r) => r.status === 'pending' && r.dueDate <= today);
}

export function computeAccuracyStats(list: PredictionReminder[]): PredictionAccuracyStats {
  const resolved = list
    .filter((r) => r.status !== 'pending')
    .sort((a, b) => (b.resolvedAt || b.createdAt).localeCompare(a.resolvedAt || a.createdAt));

  const trueCount = resolved.filter((r) => r.status === 'true').length;
  const partialCount = resolved.filter((r) => r.status === 'partial').length;
  const falseCount = resolved.filter((r) => r.status === 'false').length;
  const totalResolved = resolved.length;
  const weightedRate =
    totalResolved > 0
      ? Math.round(((trueCount * 1 + partialCount * 0.5) / totalResolved) * 100)
      : null;

  let streakHits = 0;
  for (const r of resolved) {
    if (r.status === 'true' || r.status === 'partial') {
      streakHits++;
    } else {
      break;
    }
  }

  const map = new Map<PredictionDomain, { t: number; p: number; f: number }>();
  for (const r of resolved) {
    const bucket = map.get(r.domain) || { t: 0, p: 0, f: 0 };
    if (r.status === 'true') bucket.t++;
    else if (r.status === 'partial') bucket.p++;
    else bucket.f++;
    map.set(r.domain, bucket);
  }

  const domains: DomainAccuracyStat[] = Array.from(map.entries())
    .map(([domain, counts]) => {
      const total = counts.t + counts.p + counts.f;
      return {
        domain,
        labelTr: DOMAIN_LABELS_TR[domain],
        total,
        trueCount: counts.t,
        partialCount: counts.p,
        falseCount: counts.f,
        weightedRate: Math.round(((counts.t + counts.p * 0.5) / total) * 100),
      };
    })
    .sort((a, b) => b.weightedRate - a.weightedRate || b.total - a.total);

  return {
    totalResolved,
    trueCount,
    partialCount,
    falseCount,
    weightedRate,
    streakHits,
    domains,
    strongestDomain: domains.length > 0 ? domains[0] : null,
    weakestDomain:
      domains.length > 1 ? domains[domains.length - 1] : null,
  };
}

/**
 * Feeds real prediction accuracy feedback back into Gemini prompts so the AI
 * sharpens predictions in weaker life domains and stays calibrated.
 */
export function buildAccuracyAiCalibration(list: PredictionReminder[]): string {
  const stats = computeAccuracyStats(list);
  if (stats.totalResolved === 0) return '';

  const lines = stats.domains
    .map(
      (d) =>
        `- ${d.labelTr}: %${d.weightedRate} isabet (${d.trueCount} tuttu, ${d.partialCount} kısmen, ${d.falseCount} tutmadı)`
    )
    .join('\n');

  const recentMisses = list
    .filter((r) => r.status === 'false' || r.status === 'partial')
    .slice(0, 3)
    .map(
      (r) =>
        `- [${DOMAIN_LABELS_TR[r.domain]} · ${r.status === 'partial' ? 'Kısmen' : 'Tutmadı'}] "${r.predictionText.slice(0, 110)}"${
          r.feedbackNote ? ` | Kullanıcı notu: "${r.feedbackNote}"` : ''
        }`
    )
    .join('\n');

  return `GERÇEK TAHMİN İSABET KARNESİ (BU GERİ BİLDİRİMİ DİKKATE ALARAK KALİBRE OL!):
Genel Ağırlıklı İsabet: %${stats.weightedRate} (${stats.trueCount} tuttu, ${stats.partialCount} kısmen, ${stats.falseCount} tutmadı)
Alan Bazlı Performans:
${lines}
${
  stats.strongestDomain
    ? `En güçlü sinyal alanı: ${stats.strongestDomain.labelTr} (%${stats.strongestDomain.weightedRate}).`
    : ''
}
${
  stats.weakestDomain && stats.weakestDomain.weightedRate < 60
    ? `Dikkatli ol: ${stats.weakestDomain.labelTr} alanında kesin zaman/iddia yerine koşullu ve ölçülebilir sinyal ver.`
    : ''
}${recentMisses ? `\nYakın Dönem Iskalar / Kısmi Tutmalar:\n${recentMisses}` : ''}`;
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
      icon: '/pwa-192x192.png',
    });
  } catch {
    // ignore browser notification restrictions
  }
}

export function maybeSendDailyCosmicAlert(params: {
  dueReminders: PredictionReminder[];
  moonPhaseName: string;
  activeRetroCount: number;
}): void {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return;
  const today = getTodayIsoDate();
  try {
    if (localStorage.getItem(DAILY_ALERT_KEY) === today) return;

    const isKeyMoon = /dolunay|yeni ay|yeniay/i.test(params.moonPhaseName);
    if (params.dueReminders.length > 0) {
      localStorage.setItem(DAILY_ALERT_KEY, today);
      notifyDuePrediction(params.dueReminders[0]);
      return;
    }

    if (isKeyMoon || params.activeRetroCount >= 2) {
      localStorage.setItem(DAILY_ALERT_KEY, today);
      const summary = isKeyMoon
        ? `Bugün ${params.moonPhaseName.split('·')[0].trim()} var — kararlarını aceleye getirmeden haritana göz at.`
        : `Gökyüzünde ${params.activeRetroCount} gezegen geri harekette — eski konular ve ertelemelere dikkat et.`;
      new Notification('Müneccime · Günlük Gökyüzü Uyarısı', {
        body: summary,
        icon: '/pwa-192x192.png',
      });
    }
  } catch {
    // ignore storage/notification errors
  }
}
