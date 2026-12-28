import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Loader2, X } from 'lucide-react';
import { PRIVACY_URL } from '../config/site';
import { useBackToClose } from '../hooks/useBackToClose';

interface PrivacySheetProps {
  /** Name or address of the signed-in account, or null for a guest. */
  accountName: string | null;
  onClose: () => void;
  onSignIn: () => void;
  /** Deletes the account with its cloud records. Rejects with a message for the person. */
  onDeleteAccount: () => Promise<void>;
  /** Deletes everything this device keeps. */
  onDeleteDevice: () => Promise<void>;
}

type Target = 'account' | 'device';

const TEXTS: Record<Target, { button: string; warning: string; confirm: string }> = {
  account: {
    button: 'Hesabımı sil',
    warning: 'Hesabın, buluttaki haritaların, arşivin, hatırlatıcıların ve ilişki davetlerin kalıcı olarak silinir. Google hesabına dokunulmaz.',
    confirm: 'Evet, hesabımı sil',
  },
  device: {
    button: 'Bu cihazdaki verileri sil',
    warning: 'Bu cihazdaki haritalar, arşiv, rüyalar, davetler ve ayarlar kalıcı olarak silinir, günlük bildirim kapanır. Buluttaki kayıtlar kalır.',
    confirm: 'Evet, cihazdakileri sil',
  },
};

const DANGER = 'w-full min-h-12 px-4 rounded-2xl border border-[#F0B088]/45 text-[#F0B088] text-[15px] font-semibold cursor-pointer disabled:opacity-50';

export const PrivacySheet: React.FC<PrivacySheetProps> = ({ accountName, onClose, onSignIn, onDeleteAccount, onDeleteDevice }) => {
  const [asking, setAsking] = useState<Target | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const close = () => {
    if (!busy) onClose();
  };
  useBackToClose(true, close);

  const remove = async (target: Target) => {
    setBusy(true);
    setMessage(null);
    try {
      await (target === 'account' ? onDeleteAccount() : onDeleteDevice());
      setMessage({ text: target === 'account' ? 'Hesabın ve buluttaki kayıtların silindi.' : 'Bu cihazdaki veriler silindi.', isError: false });
      setAsking(null);
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'Silinemedi. Tekrar dene.', isError: true });
    } finally {
      setBusy(false);
    }
  };

  const renderRemoval = (target: Target) =>
    asking === target ? (
      <div className="rounded-2xl border border-[#F0B088]/45 p-4 space-y-3">
        <p className="text-[15px] leading-relaxed">{TEXTS[target].warning}</p>
        <button type="button" disabled={busy} onClick={() => void remove(target)} className={`${DANGER} bg-[#F0B088]/14 flex items-center justify-center gap-2`}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {busy ? 'Siliniyor...' : TEXTS[target].confirm}
        </button>
        <button type="button" disabled={busy} onClick={() => setAsking(null)} className="w-full min-h-11 text-[15px] font-semibold text-[#F4EFE0] cursor-pointer disabled:opacity-50">
          Vazgeç
        </button>
      </div>
    ) : (
      <button type="button" disabled={busy} onClick={() => setAsking(target)} className={DANGER}>
        {TEXTS[target].button}
      </button>
    );

  return createPortal(
    <div onClick={close} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Gizlilik ve verilerim"
        onClick={(e) => e.stopPropagation()}
        className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 space-y-3.5 text-[#F4EFE0]"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-retro text-lg font-bold text-[#F2D680]">Gizlilik ve verilerim</h3>
          <button type="button" aria-label="Kapat" onClick={close} className="w-11 h-11 rounded-full flex items-center justify-center text-[#9AA2A5] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="min-h-11 inline-flex items-center gap-2 text-[15px] underline underline-offset-4 decoration-[#D4AF37]/60">
          Gizlilik politikasını oku <ExternalLink className="w-4 h-4" />
        </a>
        {message && (
          <p role="status" className={`text-[15px] leading-relaxed ${message.isError ? 'text-[#F0B088]' : 'text-[#7FD6CB]'}`}>{message.text}</p>
        )}
        {accountName ? (
          <>
            <p className="text-[13px] text-[#B9B2A0]">Açık hesap: {accountName}</p>
            {renderRemoval('account')}
          </>
        ) : (
          <p className="text-[13px] leading-relaxed text-[#B9B2A0]">
            Bulut hesabını silmek için önce o hesapla{' '}
            <button type="button" onClick={onSignIn} className="underline underline-offset-4 text-[#F2D680] cursor-pointer">Google ile giriş yap</button>.
          </p>
        )}
        {renderRemoval('device')}
      </div>
    </div>,
    document.body
  );
};
