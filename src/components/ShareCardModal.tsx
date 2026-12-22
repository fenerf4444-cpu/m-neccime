import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Share2, Copy, Check, X, Loader2 } from 'lucide-react';
import {
  renderShareCardBlob,
  ShareCardFormat,
  ShareCardPayload,
} from '../services/shareCardGenerator';
import { hapticTick } from '../services/hapticService';

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ payload, onClose }) => {
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!payload) {
      setBlob(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    setLoading(true);
    renderShareCardBlob(payload, format)
      .then((nextBlob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(nextBlob);
        setBlob(nextBlob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch(() => {
        if (!cancelled) setBlob(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payload, format]);

  const handleDownload = () => {
    if (!blob || !payload) return;
    hapticTick();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muneccime-${payload.kind}-${format}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleNativeShare = async () => {
    if (!blob || !payload) return;
    hapticTick();
    const file = new File([blob], `muneccime-${payload.kind}-${format}.png`, {
      type: 'image/png',
    });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `Müneccime · ${payload.headline}`,
          text: `${payload.headline} — ${payload.body}`,
          files: [file],
        });
        return;
      } catch {
        // user cancelled or unavailable; fall through to download
      }
    }
    handleDownload();
  };

  const handleCopyText = async () => {
    if (!payload) return;
    hapticTick();
    try {
      await navigator.clipboard.writeText(
        `${payload.kicker}\n${payload.headline}${payload.badgeText ? ` (${payload.badgeText})` : ''}\n${payload.body}${
          payload.footerNote ? `\n${payload.footerNote}` : ''
        }\n— Müneccime`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-md w-full p-4 sm:p-5 space-y-3.5 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-[#F2D680] block">
                  Paylaşılabilir Kart
                </span>
                <h3 className="font-retro italic text-lg font-bold text-[#F4EFE0] truncate">
                  {payload.headline}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 flex items-center justify-center text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#060C12] border border-[#D4AF37]/20">
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  setFormat('story');
                }}
                className={`h-8 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  format === 'story'
                    ? 'bg-[#D4AF37] text-[#060A0E]'
                    : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
                }`}
              >
                Hikaye (9:16)
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  setFormat('square');
                }}
                className={`h-8 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  format === 'square'
                    ? 'bg-[#D4AF37] text-[#060A0E]'
                    : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
                }`}
              >
                WhatsApp / Kare (1:1)
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-[#D4AF37]/28 bg-[#050A0E] flex items-center justify-center min-h-[260px]">
              {loading && (
                <div className="flex flex-col items-center gap-2 text-xs text-[#9AA2A5] py-16">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F2D680]" />
                  <span>Kart hazırlanıyor...</span>
                </div>
              )}
              {!loading && previewUrl && (
                <img
                  src={previewUrl}
                  alt={payload.headline}
                  className={
                    format === 'story'
                      ? 'max-h-[46dvh] w-auto object-contain'
                      : 'w-full max-h-[44dvh] object-contain'
                  }
                />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!blob || loading}
                onClick={handleNativeShare}
                className="h-10 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B89226] text-[#060A0E] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Paylaş</span>
              </button>
              <button
                type="button"
                disabled={!blob || loading}
                onClick={handleDownload}
                className="h-10 rounded-xl bg-[#0D1E1C] border border-[#34D399]/40 text-[#6EE7B7] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Download className="w-3.5 h-3.5" />
                <span>İndir</span>
              </button>
              <button
                type="button"
                onClick={handleCopyText}
                className="h-10 rounded-xl bg-[#0C171E] border border-[#D4AF37]/25 text-[#F4EFE0] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#6EE7B7]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Kopya' : 'Metin'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
