import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { hapticTick } from '../services/hapticService';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          hapticTick();
          install();
        }}
        title="Telefona Kur"
        aria-label="Uygulamayı telefona kur"
        className={
          compact
            ? 'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-[#10B981]/20 text-[#6EE7B7] border border-[#34D399]/50 hover:bg-[#10B981] hover:text-[#060A0E] transition-colors shrink-0 cursor-pointer'
            : 'h-9 px-3.5 rounded-xl bg-[#10B981]/18 border border-[#34D399]/45 text-[#6EE7B7] hover:bg-[#10B981] hover:text-[#060A0E] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        {!compact && <span>Telefona Kur</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            hapticTick();
            setShowIOSGuide(true);
          }}
          title="Ana Ekrana Ekle"
          aria-label="iPhone veya iPad ana ekrana ekle"
          className={
            compact
              ? 'w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-[#10B981]/18 text-[#6EE7B7] border border-[#34D399]/45 transition-colors shrink-0 cursor-pointer'
              : 'h-9 px-3.5 rounded-xl bg-[#10B981]/18 border border-[#34D399]/45 text-[#6EE7B7] text-xs font-semibold flex items-center gap-1.5 cursor-pointer'
          }
        >
          <Download className="w-3.5 h-3.5" />
          {!compact && <span>Ana Ekrana Ekle</span>}
        </button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-sm w-full p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-retro italic text-lg font-bold text-[#F2D680]">
                  iPhone / iPad’e Kur
                </h3>
                <button
                  type="button"
                  aria-label="Kapat"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-7 h-7 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 flex items-center justify-center text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <ol className="text-xs text-[#EDE7D8] space-y-2 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="font-bold text-[#F2D680]">1.</span>
                  <span>Safari alt çubuğundaki</span>
                  <Share className="w-3.5 h-3.5 text-[#6EE7B7] inline shrink-0" />
                  <span><strong>Paylaş</strong> simgesine dokun.</span>
                </li>
                <li>
                  <span className="font-bold text-[#F2D680]">2.</span> Listeyi kaydırıp{' '}
                  <strong>Ana Ekrana Ekle</strong> seçeneğini işaretle.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full h-9 rounded-xl bg-[#D4AF37] text-[#060A0E] text-xs font-bold cursor-pointer"
              >
                Tamam
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
