import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useBackToClose } from '../hooks/useBackToClose';
import { hapticTick } from '../services/hapticService';
import { isNativeApp } from '../services/platform';

const BUTTON =
  'h-11 px-3.5 rounded-full border border-[#D4AF37]/45 text-[#F2D680] hover:bg-[#D4AF37]/12 text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer';

interface PWAInstallButtonProps {
  /** Classes of a settings-menu row; without them it is a round button of its own. */
  menuRow?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ menuRow }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  useBackToClose(showIOSGuide, () => setShowIOSGuide(false));

  if (isInstalled || isNativeApp()) {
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
        className={menuRow ?? BUTTON}
      >
        <Download className={menuRow ? 'w-5 h-5 text-[#F2D680] shrink-0' : 'w-4 h-4'} strokeWidth={1.8} />
        <span>Telefona Kur</span>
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
          className={menuRow ?? BUTTON}
        >
          <Download className={menuRow ? 'w-5 h-5 text-[#F2D680] shrink-0' : 'w-4 h-4'} strokeWidth={1.8} />
          <span>Ana Ekrana Ekle</span>
        </button>

        {/* Outside the header, whose blur would otherwise trap a fixed panel. */}
        {showIOSGuide && createPortal(
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-panel rounded-2xl border border-[#D4AF37]/45 max-w-sm w-full p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-retro text-lg font-bold text-[#F2D680]">
                  iPhone / iPad’e Kur
                </h3>
                <button
                  type="button"
                  aria-label="Kapat"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-11 h-11 rounded-full bg-[#0C171E] border border-[#D4AF37]/25 flex items-center justify-center text-[#9AA2A5] hover:text-[#F4EFE0] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <ol className="text-[13px] text-[#EDE7D8] space-y-2 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="font-bold text-[#F2D680]">1.</span>
                  <span>Safari alt çubuğundaki</span>
                  <Share className="w-3.5 h-3.5 text-[#7FD6CB] inline shrink-0" />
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
                className="w-full h-11 rounded-xl bg-[#D4AF37] text-[#060A0E] text-[13px] font-bold cursor-pointer"
              >
                Tamam
              </button>
            </div>
          </div>,
          document.body
        )}
      </>
    );
  }

  return null;
};
