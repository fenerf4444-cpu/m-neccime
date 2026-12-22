import React, { useState } from 'react';
import {
  PredictionReminder,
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
  Clock,
  Trash2,
  Plus,
  Sparkles,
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
  }) => void;
  onResolveReminder: (id: string, status: 'true' | 'false') => void;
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
  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (!isNotificationSupported()) return 'unsupported';
    return Notification.permission;
  });

  const todayIso = getTodayIsoDate();
  const dueNow = reminders.filter((r) => r.status === 'pending' && r.dueDate <= todayIso);
  const upcoming = reminders.filter((r) => r.status === 'pending' && r.dueDate > todayIso);
  const resolved = reminders.filter((r) => r.status !== 'pending');

  const trueCount = resolved.filter((r) => r.status === 'true').length;
  const hitRate = resolved.length > 0 ? Math.round((trueCount / resolved.length) * 100) : null;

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
    });
    setTitleInput('');
    setPredictionInput('');
  };

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-retro italic text-base sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
              Tahmin Takibi · Tuttu mu?
            </h2>
            <p className="text-[11px] text-[#9AA2A5] truncate">
              Günü gelen tahminleri gerçek hayatta test et
            </p>
          </div>

          {notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className={`h-8 px-3 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                notifStatus === 'granted'
                  ? 'bg-[#10B981]/22 text-[#6EE7B7] border-[#34D399]/50'
                  : 'bg-[#0C161D] text-[#F2D680] border-[#D4AF37]/30'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{notifStatus === 'granted' ? 'Bildirim Açık' : 'Bildir'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9AA2A5]">
          <span>
            Bekleyen: <strong className="text-[#F4EFE0]">{dueNow.length + upcoming.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sonuçlanan: <strong className="text-[#F4EFE0]">{resolved.length}</strong>
          </span>
          {hitRate !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#6EE7B7]">
                Tutma: %{hitRate} ({trueCount}/{resolved.length})
              </span>
            </>
          )}
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-5">
        {dueNow.length > 0 && (
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold text-[#FDA4AF] block">
              Günü Gelenler ({dueNow.length})
            </span>
            {dueNow.map((item) => (
              <div key={item.id} className="glass-card p-4 rounded-xl border-[#FB7185]/45 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[#F2D680] block">
                      {formatIsoDateTr(item.dueDate)} · {item.timeframeLabel}
                    </span>
                    <h3 className="font-retro italic text-base font-bold text-[#F4EFE0]">
                      {item.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Sil"
                    onClick={() => onDeleteReminder(item.id)}
                    className="p-1 text-[#7F878B] hover:text-[#FB7185] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#E5DFD0]">“{item.predictionText}”</p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playOrbChime();
                      onResolveReminder(item.id, 'true');
                    }}
                    className="h-9 px-3.5 rounded-lg bg-[#10B981] text-[#060A0E] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Tuttu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveReminder(item.id, 'false')}
                    className="h-9 px-3.5 rounded-lg bg-[#0C161D] border border-[#FB7185]/40 text-[#FDA4AF] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Tutmadı</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSnoozeReminder(item.id, 3)}
                    className="h-9 px-3 rounded-lg bg-[#0C161D] border border-[#D4AF37]/20 text-[#F2D680] text-xs font-semibold flex items-center gap-1 cursor-pointer"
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
                    className="h-9 px-3 rounded-lg bg-[#D4AF37] text-[#060A0E] text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Sor</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-[#9AA2A5] block">
            Yaklaşan Hatırlatıcılar ({upcoming.length})
          </span>
          {upcoming.length === 0 ? (
            <div className="glass-card p-4 rounded-xl text-xs text-[#9AA2A5]">
              İleri tarihli bekleyen bir tahmin yok. Fal veya Zamanlar sekmesinden “Hatırlat” diyerek ekleyebilirsin.
            </div>
          ) : (
            <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
              {upcoming.map((item) => (
                <div key={item.id} className="p-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="text-[#F2D680]">{formatIsoDateTr(item.dueDate)}</span>
                      <span aria-hidden="true" className="text-[#5C666B]">·</span>
                      <span className="text-[#6EE7B7]">{item.timeframeLabel}</span>
                    </div>
                    <h4 className="font-retro italic text-sm font-bold text-[#F4EFE0]">{item.title}</h4>
                    <p className="text-xs text-[#B9B2A0]">“{item.predictionText}”</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onResolveReminder(item.id, 'true')}
                      className="h-8 px-2.5 rounded-lg bg-[#10B981]/18 border border-[#34D399]/35 text-[11px] font-semibold text-[#6EE7B7] cursor-pointer"
                    >
                      Tuttu
                    </button>
                    <button
                      type="button"
                      aria-label="Sil"
                      onClick={() => onDeleteReminder(item.id)}
                      className="p-1.5 text-[#7F878B] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleAddCustom} className="glass-card p-4 rounded-xl space-y-3">
          <span className="text-[11px] font-bold text-[#F2D680] block">
            Kendi Tahmin Notunu Ekle
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Başlık (ör. İş Görüşmesi)"
              className="bg-[#060C12] border border-[#D4AF37]/22 rounded-xl px-3 h-10 text-sm text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
            />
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
              className="h-9 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
          </div>
        </form>

        {resolved.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-[#9AA2A5] block">
              Sonuçlananlar ({resolved.length})
            </span>
            <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
              {resolved.map((item) => (
                <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-[#F4EFE0] block truncate">{item.title}</span>
                    <span className="text-[11px] text-[#8F9699] block truncate">{item.predictionText}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`font-bold ${item.status === 'true' ? 'text-[#6EE7B7]' : 'text-[#FDA4AF]'}`}>
                      {item.status === 'true' ? 'Tuttu' : 'Tutmadı'}
                    </span>
                    <button
                      type="button"
                      aria-label="Sil"
                      onClick={() => onDeleteReminder(item.id)}
                      className="p-1 text-[#7F878B] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
