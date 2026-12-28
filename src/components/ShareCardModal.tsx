import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Share2, Copy, Check, X, Loader2 } from 'lucide-react';
import {
  buildShareText,
  canMakeShareVideo,
  renderShareCardBlob,
  renderShareCardVideo,
  ShareCardFormat,
  ShareCardPayload,
} from '../services/shareCardGenerator';
import { SITE_URL } from '../config/site';
import { hapticTick } from '../services/hapticService';
import { useBackToClose } from '../hooks/useBackToClose';

const FORMATS: { id: ShareCardFormat; label: string }[] = [
  { id: 'story', label: 'Hikâye' },
  { id: 'post', label: 'Gönderi' },
  { id: 'square', label: 'Kare' },
];

type Media = 'video' | 'image';

const MEDIA: { id: Media; label: string }[] = [
  { id: 'video', label: 'Hareketli' },
  { id: 'image', label: 'Resim' },
];

interface Output {
  blob: Blob;
  url: string;
}

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ payload, onClose }) => {
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [media, setMedia] = useState<Media>('video');
  /** null until the device has answered. */
  const [canMove, setCanMove] = useState<boolean | null>(null);
  const [picture, setPicture] = useState<Output | null>(null);
  const [video, setVideo] = useState<Output | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const moving = canMove === true && media === 'video';
  const blob = (moving ? video : picture)?.blob ?? null;
  const fileName = payload ? `muneccime-${payload.kind}-${format}.${moving ? 'mp4' : 'jpg'}` : '';
  useBackToClose(payload !== null, onClose);

  useEffect(() => {
    canMakeShareVideo().then(setCanMove, () => setCanMove(false));
  }, []);

  useEffect(() => setFailed(null), [payload]);

  useEffect(() => {
    if (!payload || canMove === null) return;

    const stop = new AbortController();
    const urls: string[] = [];
    const show = (blob: Blob): Output => {
      const url = URL.createObjectURL(blob);
      urls.push(url);
      return { blob, url };
    };
    setPicture(null);
    setVideo(null);
    setProgress(0);
    (async () => {
      const still = await renderShareCardBlob(payload, format);
      if (stop.signal.aborted) return;
      setPicture(show(still));
      if (!moving) return;
      try {
        const clip = await renderShareCardVideo(payload, format, stop.signal, setProgress);
        if (!stop.signal.aborted) setVideo(show(clip));
      } catch {
        if (stop.signal.aborted) return;
        // The picture is already there, so there is still something to share.
        setCanMove(false);
        setFailed('Video bu telefonda hazırlanamadı. Resim olarak paylaşabilirsin.');
      }
    })().catch(() => {
      if (!stop.signal.aborted) setFailed('Kart hazırlanamadı. Kapatıp yeniden dene.');
    });

    return () => {
      stop.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [payload, format, canMove, moving]);

  const handleDownload = () => {
    if (!blob || !payload) return;
    hapticTick();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleNativeShare = async () => {
    if (!blob || !payload) return;
    hapticTick();
    const file = new File([blob], fileName, { type: blob.type });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `Müneccime · ${payload.headline}`,
          text: buildShareText(payload),
          files: [file],
        });
        return;
      } catch (err) {
        // Closing the share sheet is a choice, not a failure.
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    handleDownload();
  };

  const handleCopyText = async () => {
    if (!payload) return;
    hapticTick();
    try {
      await navigator.clipboard.writeText(buildShareText(payload));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const previewClass = format === 'square' ? 'w-full max-h-[46dvh] object-contain' : 'max-h-[50dvh] w-auto object-contain';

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
            className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-md w-full p-4 sm:p-5 space-y-3.5 max-h-[94dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[13px] font-semibold text-[#F2D680] block">
                  Paylaşılabilir Kart
                </span>
                <h3 className="font-retro text-lg font-bold text-[#F4EFE0] truncate">
                  {payload.headline}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={onClose}
                className="w-11 h-11 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 flex items-center justify-center text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {canMove && (
              <div role="group" aria-label="Paylaşım türü" className="grid grid-cols-2 gap-1.5 rounded-full bg-[#0C171E] p-1">
                {MEDIA.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={media === m.id}
                    onClick={() => {
                      hapticTick();
                      setMedia(m.id);
                    }}
                    className={`min-h-11 rounded-full text-sm font-semibold cursor-pointer transition-colors ${
                      media === m.id ? 'bg-[#F4EFE0]/14 text-[#F4EFE0]' : 'text-[#9AA2A5]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            <div role="group" aria-label="Görsel boyutu" className="grid grid-cols-3 gap-1.5">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={format === f.id}
                  onClick={() => {
                    hapticTick();
                    setFormat(f.id);
                  }}
                  className={`min-h-11 rounded-full text-sm font-semibold cursor-pointer transition-colors ${
                    format === f.id ? 'bg-[#D4AF37] text-[#060A0E]' : 'text-[#D8D2C2] hover:bg-[#F4EFE0]/6'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative rounded-xl overflow-hidden border border-[#D4AF37]/28 bg-[#050A0E] flex items-center justify-center min-h-[260px]">
              {!picture && !failed && (
                <div className="flex flex-col items-center gap-2 text-[13px] text-[#9AA2A5] py-16">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F2D680]" />
                  <span>Kart hazırlanıyor...</span>
                </div>
              )}
              {moving && video ? (
                <video src={video.url} autoPlay loop muted playsInline aria-label={payload.headline} className={previewClass} />
              ) : (
                picture && <img src={picture.url} alt={payload.headline} className={previewClass} />
              )}
              {moving && picture && !video && (
                <div className="absolute inset-x-3 bottom-3 rounded-xl bg-[#060A14]/90 px-3.5 py-2.5 space-y-2">
                  <p className="text-[13px] font-semibold text-[#F4EFE0]">Video hazırlanıyor… %{Math.round(progress * 100)}</p>
                  <div className="h-1 rounded-full bg-[#F4EFE0]/15 overflow-hidden">
                    <div className="h-full origin-left bg-[#F2D680]" style={{ transform: `scaleX(${progress})` }} />
                  </div>
                </div>
              )}
            </div>
            {failed && (
              <p role="status" className="text-center text-[13px] leading-relaxed text-[#F0B088]">
                {failed}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!blob}
                onClick={handleNativeShare}
                className="h-12 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#B89226] text-[#060A0E] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Paylaş</span>
              </button>
              <button
                type="button"
                disabled={!blob}
                onClick={handleDownload}
                className="h-12 rounded-full bg-[#0D1E1C] border border-[#2AA39A]/40 text-[#7FD6CB] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                <Download className="w-3.5 h-3.5" />
                <span>İndir</span>
              </button>
              <button
                type="button"
                onClick={handleCopyText}
                className="h-12 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 text-[#F4EFE0] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#7FD6CB]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Kopyalandı' : 'Metin'}</span>
              </button>
            </div>
            <p className="text-center text-[13px] leading-relaxed text-[#9AA2A5]">
              Kartta ve metinde {SITE_URL.replace('https://', '')} adresi yer alır.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
