import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { RotateCcw, Share2 } from 'lucide-react';
import { DailyCard } from '../services/dailyCardService';
import { CardLink } from '../services/dailyPulseEngine';
import { CardReading } from '../services/dayReadingService';
import { playTarotCardChime } from '../services/ambientAudioService';
import { hapticFlip } from '../services/hapticService';
import { TarotCardVisual } from './TarotCardVisual';

interface DailyCardRitualProps {
  drawn: DailyCard | null;
  reading: CardReading | null;
  isLoading: boolean;
  /** Lucky number, colour and hours of the day; null until the card is drawn. */
  luck: CardLink['luck'] | null;
  onDraw: () => void;
  onRetry: () => void;
  onShare: () => void;
}

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const reach = 120 + (i % 3) * 34;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 1.15, size: 3 + (i % 3) };
});

export const ReadingSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" className="space-y-2.5">
    <span className="text-sm text-[#B9B2A0]">{label}</span>
    {['w-full', 'w-11/12', 'w-2/3'].map((w) => (
      <span key={w} className={`reading-shimmer block h-3 rounded-full ${w}`} />
    ))}
  </div>
);

export const DailyCardRitual: React.FC<DailyCardRitualProps> = ({
  drawn,
  reading,
  isLoading,
  luck,
  onDraw,
  onRetry,
  onShare,
}) => {
  const still = useReducedMotion();
  // A card drawn earlier today is already open; only a fresh draw plays the turn.
  const [justDrawn, setJustDrawn] = useState(false);
  useEffect(() => {
    if (!drawn) setJustDrawn(false);
  }, [drawn]);

  const draw = () => {
    if (drawn) return;
    hapticFlip();
    playTarotCardChime(3);
    setJustDrawn(true);
    onDraw();
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative perspective w-[min(76vw,20rem)]">
        {justDrawn &&
          !still &&
          SPARKS.map((s, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 rounded-full bg-[#F2D680]"
              style={{ width: s.size, height: s.size }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: s.x, y: s.y, opacity: [0, 1, 0] }}
              transition={{ delay: 0.45, duration: 1.3, ease: 'easeOut' }}
            />
          ))}
        <motion.button
          type="button"
          onClick={draw}
          aria-label={drawn ? drawn.card.nameTr : 'Günün şanslı kartını çek'}
          aria-disabled={Boolean(drawn)}
          className={`relative block w-full aspect-[2/3.3] transform-style-3d ${drawn ? 'cursor-default' : 'cursor-pointer'}`}
          initial={false}
          animate={
            drawn
              ? { rotateY: 180, y: 0, rotateZ: 0, scale: justDrawn && !still ? [1, 1.07, 1] : 1 }
              : still
                ? { rotateY: 0 }
                : { rotateY: 0, y: [0, -9, 0], rotateZ: [-1.2, 1.2, -1.2] }
          }
          transition={
            drawn
              ? { duration: justDrawn && !still ? 1.15 : 0, ease: [0.22, 1, 0.36, 1] }
              : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <span className="absolute inset-0 backface-hidden">
            <TarotCardVisual faceDown size="xl" />
          </span>
          <span className="absolute inset-0 backface-hidden rotate-y-180">
            {drawn && (
              <TarotCardVisual card={drawn.card} isReversed={drawn.isReversed} foilShimmer={justDrawn} size="xl" />
            )}
          </span>
        </motion.button>
      </div>

      {!drawn ? (
        <button
          type="button"
          onClick={draw}
          className="h-12 px-7 rounded-full bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[15px] font-bold cursor-pointer transition-colors active:scale-[0.97]"
        >
          Şanslı kartımı çek
        </button>
      ) : (
        <motion.div
          initial={justDrawn && !still ? { opacity: 0, y: 16 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: justDrawn ? 0.9 : 0, duration: 0.6 }}
          className="w-full max-w-prose space-y-5"
          aria-live="polite"
        >
          <h3 className="font-retro text-2xl font-semibold text-center text-[#F4EFE0]">
            {drawn.card.nameTr}
            {drawn.isReversed && <span className="text-[#B9B2A0]"> (ters)</span>}
          </h3>
          {luck && (
            <div className="space-y-2">
              <dl className="flex justify-center divide-x divide-[#D4AF37]/20 text-center">
                {[
                  ['Şans sayın', luck.number],
                  ['Rengin', luck.color],
                  ['En rahat saatin', luck.hours],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label} className="flex-1 px-2 flex flex-col-reverse justify-end gap-1">
                      <dt className="text-[13px] text-[#B9B2A0]">{label}</dt>
                      <dd className="font-retro text-lg leading-tight font-semibold text-[#F2D680]">{value}</dd>
                    </div>
                  ))}
              </dl>
              <p className="text-center text-[13px] text-[#9AA2A5]">
                Renk ve sayı kartın geleneksel karşılığıdır{luck.hours ? ', saat haritandan hesaplandı' : ''}.
              </p>
            </div>
          )}
          {reading ? (
            <>
              <p className="text-[15px] leading-[1.72] text-[#EDE7D8]">{reading.reading}</p>
              <dl className="space-y-3 text-[15px] leading-relaxed">
                <div>
                  <dt className="text-[13px] font-semibold text-[#7FD6CB]">Bugün yap</dt>
                  <dd className="text-[#E5DFD0]">{reading.doToday}</dd>
                </div>
                <div>
                  <dt className="text-[13px] font-semibold text-[#F0B088]">Bugün yapma</dt>
                  <dd className="text-[#E5DFD0]">{reading.avoid}</dd>
                </div>
                {reading.sign && (
                  <div>
                    <dt className="text-[13px] font-semibold text-[#F2D680]">Akşam kontrol et</dt>
                    <dd className="text-[#E5DFD0]">{reading.sign}</dd>
                  </div>
                )}
              </dl>
              <button
                type="button"
                onClick={onShare}
                className="mx-auto min-h-12 px-6 rounded-full border border-[#D4AF37]/45 text-[15px] font-semibold text-[#F2D680] flex items-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" /> Kartımı paylaş
              </button>
              {reading.isLocal && <LocalNotice text={reading.notice} onRetry={onRetry} isLoading={isLoading} />}
            </>
          ) : (
            <ReadingSkeleton label="Kartı haritanla ve bugünle birlikte okuyorum." />
          )}
        </motion.div>
      )}
    </div>
  );
};

export const LocalNotice: React.FC<{ text?: string; onRetry: () => void; isLoading: boolean }> = ({
  text,
  onRetry,
  isLoading,
}) => (
  <div className="flex items-center justify-between gap-3 text-[13px] text-[#9AA2A5]">
    <span>{text} Bu metin haritandan cihazında derlendi.</span>
    <button
      type="button"
      disabled={isLoading}
      onClick={onRetry}
      className="h-11 px-3 shrink-0 text-[#F2D680] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
    >
      <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
      Tekrar dene
    </button>
  </div>
);
