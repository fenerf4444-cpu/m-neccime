import React, { useEffect, useState } from 'react';
import { BellRing } from 'lucide-react';
import type { BirthInput } from '../types';
import { NOTE_HOURS, loadNoteSettings, saveNoteSettings, turnOffDailyNotes, turnOnDailyNotes } from '../services/dailyNotes';
import { DENIED, pickChannel, type ChannelState } from '../services/notesChannel';
import { dueDatesOf, type PredictionReminder } from '../services/predictionReminderService';
import { PRIMARY } from './ReadingParts';
import { Chips } from './analysis/shared';

interface DailyNotesCardProps {
  input: BirthInput;
  reminders: PredictionReminder[];
  /** On the first page it is an offer: gone once taken or turned down. */
  isOffer?: boolean;
}

const HOURS = NOTE_HOURS.map((h) => ({ id: String(h), label: `${String(h).padStart(2, '0')}:00` }));

export const DailyNotesCard: React.FC<DailyNotesCardProps> = ({ input, reminders, isOffer }) => {
  const [settings, setSettings] = useState(loadNoteSettings);
  const [channel, setChannel] = useState<ChannelState | null>(null);
  const [isHidden, setIsHidden] = useState(() => Boolean(isOffer && (settings.on || settings.dismissed)));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    void pickChannel()
      .state()
      .catch(() => 'unsupported' as const)
      .then((s) => {
        if (stale) return;
        setChannel(s);
        // Nothing to offer where it is already on or cannot work.
        if (isOffer && s !== 'off' && s !== 'install-first') setIsHidden(true);
      });
    return () => {
      stale = true;
    };
  }, [isOffer]);

  if (isHidden || !channel) return null;
  const isOn = settings.on && channel === 'on';

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Olmadı. Biraz sonra tekrar dene.');
    } finally {
      setSettings(loadNoteSettings());
      setChannel(await pickChannel().state().catch(() => channel));
      setIsBusy(false);
    }
  };

  const pickHour = (hour: number) => {
    if (isBusy) return;
    if (isOn) return void run(() => turnOnDailyNotes(input, hour, dueDatesOf(reminders)));
    const next = { ...settings, hour };
    saveNoteSettings(next);
    setSettings(next);
  };

  return (
    <section className="space-y-4" aria-label="Günlük bildirim">
      <div className="flex items-start gap-3">
        <BellRing className="mt-1 w-5 h-5 shrink-0 text-[#F2D680]" />
        <div className="space-y-1">
          <h2 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">
            {isOn ? 'Günlük notun açık' : 'Her gün bir not göndereyim'}
          </h2>
          <p className="text-[15px] leading-relaxed text-[#D8D2C2]">
            {settings.hour >= 18 ? 'Yarın seni ne bekliyor, akşamdan bil.' : 'Günün nasıl geçebilir, başlamadan bil.'} Haritandan hesaplanır, günde bir kez gelir.
          </p>
        </div>
      </div>
      {channel === 'denied' && <p className="text-[15px] leading-relaxed text-[#F0B088]">{DENIED}</p>}
      {channel === 'unsupported' && <p className="text-[15px] leading-relaxed text-[#B9B2A0]">Bu tarayıcı bildirim gösteremiyor. Telefonunda Chrome ile aç.</p>}
      {channel === 'install-first' && (
        <p className="text-[15px] leading-relaxed text-[#EDE7D8]">iPhone’da önce uygulamayı ana ekrana ekle: Safari’de Paylaş, sonra Ana Ekrana Ekle. Oradan açınca bildirimi açabilirsin.</p>
      )}
      {(channel === 'on' || channel === 'off') && (
        <>
          <Chips label="Bildirim saati" items={HOURS} value={String(settings.hour)} onPick={(h) => pickHour(Number(h))} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {isOn ? (
              <button type="button" disabled={isBusy} onClick={() => void run(turnOffDailyNotes)} className="min-h-11 text-[15px] font-semibold text-[#F0B088] cursor-pointer disabled:opacity-45">Bildirimi kapat</button>
            ) : (
              <button type="button" disabled={isBusy} onClick={() => void run(() => turnOnDailyNotes(input, settings.hour, dueDatesOf(reminders)))} className={PRIMARY}>{isBusy ? 'Açılıyor' : 'Bildirimi aç'}</button>
            )}
          </div>
        </>
      )}
      {error && <p role="alert" className="text-[15px] leading-relaxed text-[#F0B088]">{error}</p>}
      {isOn && <p className="text-sm text-[#B9B2A0]">İki hafta hiç girmezsen notlar durur. Bir kez açman yeter.</p>}
      {isOffer && !isOn && (
        <button
          type="button"
          onClick={() => {
            saveNoteSettings({ ...loadNoteSettings(), dismissed: true });
            setIsHidden(true);
          }}
          className="min-h-11 text-sm font-semibold text-[#B9B2A0] cursor-pointer"
        >
          Şimdi değil
        </button>
      )}
    </section>
  );
};
