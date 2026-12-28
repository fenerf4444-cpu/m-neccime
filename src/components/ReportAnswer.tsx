import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Flag, X } from 'lucide-react';
import { useBackToClose } from '../hooks/useBackToClose';
import { hapticTick } from '../services/hapticService';
import { REPORT_REASONS, ReportReason, reportAnswer } from '../services/reportService';

/** Lets the person report an AI answer without leaving the app. */
export const ReportAnswer: React.FC<{ answer: string }> = ({ answer }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('offensive');
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const close = () => setOpen(false);
  useBackToClose(open, close);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError(null);
    try {
      await reportAnswer(reason, answer, note);
      setState('sent');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gönderilemedi. Tekrar dene.');
      setState('idle');
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Bu cevabı bildir"
        title="Bu cevabı bildir"
        onClick={() => {
          hapticTick();
          setOpen(true);
        }}
        className="w-11 h-11 rounded-full text-[#9AA2A5] hover:text-[#F0B088] hover:bg-[#F0B088]/10 flex items-center justify-center cursor-pointer shrink-0"
      >
        <Flag className="w-3.5 h-3.5" />
      </button>
      {open && createPortal(
        <div onClick={close} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Cevabı bildir"
            onSubmit={send}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-sm w-full max-h-[90dvh] overflow-y-auto p-5 space-y-3.5 text-[#F4EFE0]"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-retro text-lg font-bold text-[#F2D680]">Bu cevabı bildir</h3>
              <button type="button" aria-label="Kapat" onClick={close} className="w-11 h-11 rounded-full flex items-center justify-center text-[#9AA2A5] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {state === 'sent' ? (
              <p role="status" className="text-[15px] leading-relaxed">Bildirimin bize ulaştı. Teşekkür ederiz.</p>
            ) : (
              <>
                <fieldset className="space-y-1">
                  <legend className="text-[13px] text-[#B9B2A0] pb-1">Sorun ne?</legend>
                  {REPORT_REASONS.map((r) => (
                    <label key={r.id} className="min-h-11 flex items-center gap-3 text-[15px] cursor-pointer">
                      <input type="radio" name="report-reason" checked={reason === r.id} onChange={() => setReason(r.id)} className="w-5 h-5 accent-[#D4AF37]" />
                      {r.label}
                    </label>
                  ))}
                </fieldset>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  aria-label="Eklemek istediğin not"
                  placeholder="Eklemek istediğin bir not varsa yaz"
                  className="w-full rounded-xl bg-[#0C171E] border border-[#D4AF37]/25 p-3 text-base"
                />
                <p className="text-[13px] leading-relaxed text-[#9AA2A5]">Yalnız bu cevap ve notun gönderilir. Adın ve doğum bilgin eklenmez.</p>
                {error && <p role="alert" className="text-[13px] text-[#F0B088]">{error}</p>}
                <button type="submit" disabled={state === 'sending'} className="w-full h-12 rounded-full bg-[#D4AF37] text-[#060A0E] text-[15px] font-bold cursor-pointer disabled:opacity-50">
                  {state === 'sending' ? 'Gönderiliyor...' : 'Gönder'}
                </button>
              </>
            )}
          </form>
        </div>,
        document.body
      )}
    </>
  );
};
