import React, { useMemo, useState } from 'react';
import {
  DOMAIN_LABELS_TR,
  PredictionDomain,
  PredictionReminder,
  computeAccuracyStats,
  computeDueDateIso,
  formatIsoDateTr,
  getTodayIsoDate,
  isNotificationSupported,
  requestReminderNotifications,
} from '../services/predictionReminderService';
import { playOrbChime } from '../services/ambientAudioService';
import {
  BellRing,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Trash2,
  Plus,
  Sparkles,
  Trophy,
  Target,
} from 'lucide-react';

interface RemindersViewProps {
  reminders: PredictionReminder[];
  isThinking: boolean;
  onAddReminder: (params: {
    title: string;
    predictionText: string;
    dueDate: string;
    timeframeLabel: string;
    source: 'custom';
    domain?: PredictionDomain;
  }) => void;
  onResolveReminder: (id: string, status: 'true' | 'partial' | 'false', feedbackNote?: string) => void;
  onSnoozeReminder: (id: string, days: number) => void;
  onDeleteReminder: (id: string) => void;
  onAskOracle: (prompt: string) => void;
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  reminders,
  isThinking,
  onAddReminder,
  onResolveReminder,
  onSnoozeReminder,
  onDeleteReminder,
  onAskOracle,
}) => {
  const [titleInput, setTitleInput] = useState('');
  const [predictionInput, setPredictionInput] = useState('');
  const [dueDateInput, setDueDateInput] = useState(() => computeDueDateIso(7));
  const [domainInput, setDomainInput] = useState<PredictionDomain>('career');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (!isNotificationSupported()) return 'unsupported';
    return Notification.permission;
  });

  const stats = useMemo(() => computeAccuracyStats(reminders), [reminders]);

  const todayIso = getTodayIsoDate();
  const dueNow = reminders.filter((r) => r.status === 'pending' && r.dueDate <= todayIso);
  const upcoming = reminders.filter((r) => r.status === 'pending' && r.dueDate > todayIso);
  const resolved = reminders.filter((r) => r.status !== 'pending');

  const handleEnableNotifications = async () => {
    const perm = await requestReminderNotifications();
    setNotifStatus(perm);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = predictionInput.trim();
    if (!cleaned) return;
    playOrbChime();
    onAddReminder({
      title: titleInput.trim() || 'Kişisel Fal Notu',
      predictionText: cleaned,
      dueDate: dueDateInput || computeDueDateIso(7),
      timeframeLabel: 'Kişisel Takip',
      source: 'custom',
      domain: domainInput,
    });
    setTitleInput('');
    setPredictionInput('');
  };

  const statusBadge = (status: PredictionReminder['status']) => {
    if (status === 'true') return { label: 'Tuttu', color: 'text-[#7FD6CB]' };
    if (status === 'partial') return { label: 'Kısmen', color: 'text-[#FDE68A]' };
    return { label: 'Tutmadı', color: 'text-[#F0B088]' };
  };

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-retro text-base sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
              Tahmin İsabet Karnesi
            </h2>
            <p className="text-[13px] text-[#9AA2A5] truncate">
              Verdiğin her geri bildirim yapay zekâyı senin hayatına göre keskinleştirir
            </p>
          </div>

          {notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className={`h-11 px-3 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                notifStatus === 'granted'
                  ? 'bg-[#1F8A82]/22 text-[#7FD6CB] border-[#2AA39A]/50'
                  : 'bg-[#0C161D] text-[#F2D680] border-[#D4AF37]/30'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{notifStatus === 'granted' ? 'Uyarı Açık' : 'Uyarıları Aç'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#9AA2A5]">
          <span>
            Bekleyen: <strong className="text-[#F4EFE0]">{dueNow.length + upcoming.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sonuçlanan: <strong className="text-[#F4EFE0]">{stats.totalResolved}</strong>
          </span>
          {stats.weightedRate !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#7FD6CB]">
                Genel İsabet: %{stats.weightedRate}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-5">
        {/* Accuracy Scorecard */}
        {stats.totalResolved > 0 && (
          <section className="glass-card rounded-2xl p-4 border-[#D4AF37]/35 bg-gradient-to-br from-[#D4AF37]/10 via-transparent to-[#1F8A82]/10 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#F2D680]" />
                <span className="font-retro text-base font-bold text-[#F4EFE0]">
                  Kişisel Kalibrasyon Özeti
                </span>
              </div>
              {stats.streakHits > 0 && (
                <span className="text-[13px] font-semibold text-[#7FD6CB]">
                  Seri: {stats.streakHits} isabetli tahmin
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#071117]/80 border border-[#2AA39A]/25 p-2.5">
                <span className="font-mono text-lg font-bold text-[#7FD6CB] block leading-none">
                  {stats.trueCount}
                </span>
                <span className="text-[13px] text-[#9AA2A5] mt-1 block">Tuttu</span>
              </div>
              <div className="rounded-xl bg-[#071117]/80 border border-[#F59E0B]/25 p-2.5">
                <span className="font-mono text-lg font-bold text-[#FDE68A] block leading-none">
                  {stats.partialCount}
                </span>
                <span className="text-[13px] text-[#9AA2A5] mt-1 block">Kısmen</span>
              </div>
              <div className="rounded-xl bg-[#071117]/80 border border-[#F0B088]/25 p-2.5">
                <span className="font-mono text-lg font-bold text-[#F0B088] block leading-none">
                  {stats.falseCount}
                </span>
                <span className="text-[13px] text-[#9AA2A5] mt-1 block">Tutmadı</span>
              </div>
            </div>

            {stats.domains.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5 text-[13px] text-[#9AA2A5]">
                  <Target className="w-3.5 h-3.5 text-[#F2D680]" />
                  <span>Alan Bazlı İsabet Dağılımı</span>
                </div>
                <div className="space-y-1.5">
                  {stats.domains.map((dom) => (
                    <div key={dom.domain} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="text-[#EDE7D8] font-medium">
                          {dom.labelTr}{' '}
                          <span className="text-[#7F878B]">({dom.total})</span>
                        </span>
                        <span className="font-mono font-bold text-[#F2D680]">
                          %{dom.weightedRate}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#060C12] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#1F8A82] to-[#F2D680] transition-all duration-300"
                          style={{ width: `${Math.max(4, dom.weightedRate)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Due Reminders */}
        {dueNow.length > 0 && (
          <div className="space-y-2.5">
            <span className="text-[13px] font-bold text-[#F0B088] block">
              Günü Gelenler ({dueNow.length})
            </span>
            {dueNow.map((item) => (
              <div key={item.id} className="glass-card p-4 rounded-xl border-[#F0B088]/45 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[13px] font-semibold text-[#F2D680] block">
                      {formatIsoDateTr(item.dueDate)} · {DOMAIN_LABELS_TR[item.domain]}
                    </span>
                    <h3 className="font-retro text-base font-bold text-[#F4EFE0]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Sil"
                    onClick={() => onDeleteReminder(item.id)}
                    className="p-1 text-[#7F878B] hover:text-[#F0B088] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#E5DFD0]">“{item.predictionText}”</p>

                <input
                  type="text"
                  value={noteDrafts[item.id] || ''}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="Kısa not (isteğe bağlı: ne oldu / ne eksik kaldı?)"
                  className="w-full h-11 px-3.5 rounded-full bg-[#060C12] border border-[#D4AF37]/20 text-[13px] text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playOrbChime();
                      onResolveReminder(item.id, 'true', noteDrafts[item.id]);
                    }}
                    className="h-11 px-3.5 rounded-full bg-[#1F8A82] text-[#060A0E] text-[13px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Tuttu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playOrbChime();
                      onResolveReminder(item.id, 'partial', noteDrafts[item.id]);
                    }}
                    className="h-11 px-3.5 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/45 text-[#FDE68A] text-[13px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <MinusCircle className="w-3.5 h-3.5" />
                    <span>Kısmen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveReminder(item.id, 'false', noteDrafts[item.id])}
                    className="h-11 px-3.5 rounded-full bg-[#0C161D] border border-[#F0B088]/40 text-[#F0B088] text-[13px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tutmadı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSnoozeReminder(item.id, 3)}
                    className="h-11 px-3.5 rounded-full bg-[#0C161D] border border-[#D4AF37]/20 text-[#F2D680] text-[13px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>3 Gün</span>
                  </button>
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() =>
                      onAskOracle(
                        `Daha önce kaydettiğim şu tahminin vadesi geldi: "${item.predictionText}". Bugünkü açılarla tekrar değerlendir.`
                      )
                    }
                    className="h-11 px-3.5 rounded-full bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sor</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upcoming Reminders */}
        <div className="space-y-2">
          <span className="text-[13px] font-semibold text-[#9AA2A5] block">
            Yaklaşan Hatırlatıcılar ({upcoming.length})
          </span>
          {upcoming.length === 0 ? (
            <div className="glass-card p-4 rounded-xl text-[13px] text-[#9AA2A5]">
              İleri tarihli bekleyen bir tahmin yok. Fal veya Zamanlar sekmesinden “Hatırlat” diyerek ekleyebilirsin.
            </div>
          ) : (
            <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
              {upcoming.map((item) => (
                <div key={item.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                      <span className="text-[#F2D680]">{formatIsoDateTr(item.dueDate)}</span>
                      <span aria-hidden="true" className="text-[#5C666B]">·</span>
                      <span className="text-[#7FD6CB]">{DOMAIN_LABELS_TR[item.domain]}</span>
                    </div>
                    <h4 className="font-retro text-sm font-bold text-[#F4EFE0]">{item.title}</h4>
                    <p className="text-[13px] text-[#B9B2A0]">“{item.predictionText}”</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResolveReminder(item.id, 'true')}
                      className="h-11 px-3.5 rounded-full bg-[#1F8A82]/18 border border-[#2AA39A]/35 text-[13px] font-semibold text-[#7FD6CB] cursor-pointer"
                    >
                      Tuttu
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveReminder(item.id, 'partial')}
                      className="h-11 px-3.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[13px] font-semibold text-[#FDE68A] cursor-pointer"
                    >
                      Kısmen
                    </button>
                    <button
                      type="button"
                      aria-label="Sil"
                      onClick={() => onDeleteReminder(item.id)}
                      className="p-1.5 text-[#7F878B] hover:text-[#F0B088] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Custom Note */}
        <form onSubmit={handleAddCustom} className="glass-card p-4 rounded-xl space-y-3">
          <span className="text-[13px] font-bold text-[#F2D680] block">
            Kendi Tahmin Notunu Ekle
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Başlık (ör. İş Görüşmesi)"
              className="bg-[#060C12] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
            />
            <select
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value as PredictionDomain)}
              className="bg-[#060C12] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-[13px] text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37]"
            >
              {(Object.keys(DOMAIN_LABELS_TR) as PredictionDomain[]).map((d) => (
                <option key={d} value={d}>
                  {DOMAIN_LABELS_TR[d]}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
              required
              className="bg-[#060C12] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <textarea
            rows={2}
            value={predictionInput}
            onChange={(e) => setPredictionInput(e.target.value)}
            placeholder="Tarihi geldiğinde neyi kontrol edeceksin?"
            required
            className="w-full bg-[#060C12] border border-[#D4AF37]/22 rounded-xl px-3 py-2 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
          </div>
        </form>

        {/* Resolved List */}
        {resolved.length > 0 && (
          <div className="space-y-2">
            <span className="text-[13px] font-semibold text-[#9AA2A5] block">
              Sonuçlananlar ({resolved.length})
            </span>
            <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
              {resolved.map((item) => {
                const badge = statusBadge(item.status);
                return (
                  <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px]">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#F4EFE0] block truncate">
                        {item.title}{' '}
                        <span className="text-[13px] text-[#7F878B] font-normal">
                          · {DOMAIN_LABELS_TR[item.domain]}
                        </span>
                      </span>
                      <span className="text-[13px] text-[#8F9699] block truncate">
                        {item.predictionText}
                        {item.feedbackNote ? ` — “${item.feedbackNote}”` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-bold ${badge.color}`}>{badge.label}</span>
                      <button
                        type="button"
                        aria-label="Sil"
                        onClick={() => onDeleteReminder(item.id)}
                        className="p-1 text-[#7F878B] hover:text-[#F0B088] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
