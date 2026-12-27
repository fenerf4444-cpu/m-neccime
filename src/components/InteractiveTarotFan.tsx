import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DrawnCardState, TarotCard } from '../types';
import { TarotCardVisual } from './TarotCardVisual';
import { hapticFlip, hapticSelect, hapticShuffle, hapticTick } from '../services/hapticService';
import { playTarotCardChime } from '../services/ambientAudioService';
import { Shuffle, X } from 'lucide-react';

interface InteractiveTarotFanProps {
  deck: TarotCard[];
  pickedCards: DrawnCardState[];
  targetCount: 1 | 3;
  onChangeTargetCount: (count: 1 | 3) => void;
  onPickCard: (card: TarotCard) => void;
  onShuffle: () => void;
  onClose: () => void;
}

export const InteractiveTarotFan: React.FC<InteractiveTarotFanProps> = ({
  deck,
  pickedCards,
  targetCount,
  onChangeTargetCount,
  onPickCard,
  onShuffle,
  onClose,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const fanRef = useRef<HTMLDivElement | null>(null);
  const lastHapticIdxRef = useRef<number | null>(null);

  const count = deck.length;
  const mid = (count - 1) / 2;

  const updateHoverByPointer = (clientX: number) => {
    const el = fanRef.current;
    if (!el || count === 0) return;
    const rect = el.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.min(count - 1, Math.max(0, Math.round(rel * (count - 1))));
    if (idx !== lastHapticIdxRef.current) {
      lastHapticIdxRef.current = idx;
      setHoveredIdx(idx);
      hapticTick();
      playTarotCardChime(idx);
    }
  };

  const handleCardSelect = (card: TarotCard) => {
    if (pickedCards.some((p) => p.card.id === card.id) || pickedCards.length >= targetCount) {
      return;
    }
    hapticSelect();
    setFlippedIds((prev) => ({ ...prev, [card.id]: true }));
    setTimeout(() => hapticFlip(), 180);
    onPickCard(card);
  };

  const handleShuffle = () => {
    setIsShuffling(true);
    setHoveredIdx(null);
    lastHapticIdxRef.current = null;
    setFlippedIds({});
    hapticShuffle();
    playTarotCardChime(2);
    onShuffle();
    setTimeout(() => setIsShuffling(false), 380);
  };

  return (
    <div className="relative border-t border-[#D4AF37]/30 bg-gradient-to-b from-[#071514]/96 via-[#081218]/98 to-[#05090D] px-3 sm:px-5 pt-3 pb-3.5 shrink-0 select-none">
      {/* Subtle Emerald-Gold Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-[radial-gradient(ellipse_70%_90%_at_50%_100%,rgba(212,175,55,0.16),rgba(16,185,129,0.08)_50%,transparent_80%)]"
      />

      {/* Compact Control Row */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="font-retro text-sm sm:text-base font-semibold text-[#F4EFE0] truncate">
              {pickedCards.length}/{targetCount} · Kart Yelpazesi
            </h4>
          </div>
          <p className="text-[13px] sm:text-[13px] text-[#9AA2A5] truncate">
            Parmağınla kartların üzerinde kaydır, altın parıltılı kartı seç.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#060B10] border border-[#D4AF37]/20">
            <button
              type="button"
              onClick={() => {
                hapticTick();
                setFlippedIds({});
                onChangeTargetCount(1);
              }}
              className={`h-11 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                targetCount === 1
                  ? 'bg-[#D4AF37] text-[#060A0E]'
                  : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
              }`}
            >
              Tek
            </button>
            <button
              type="button"
              onClick={() => {
                hapticTick();
                setFlippedIds({});
                onChangeTargetCount(3);
              }}
              className={`h-11 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                targetCount === 3
                  ? 'bg-[#D4AF37] text-[#060A0E]'
                  : 'text-[#9AA2A5] hover:text-[#F4EFE0]'
              }`}
            >
              Üç
            </button>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            title="Desteyi Karıştır"
            className="h-11 px-3.5 rounded-full bg-[#0E1D1B] border border-[#34D399]/30 text-[#6EE7B7] hover:bg-[#10B981]/20 text-[13px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Shuffle className="w-3 h-3" />
            <span className="hidden sm:inline">Karıştır</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Yelpazeyi kapat"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#9AA2A5] hover:text-[#F2D680] border border-[#D4AF37]/16 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Curved Arc Fan with Touch/Pointer Scrubbing */}
      <div
        ref={fanRef}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'mouse') {
            updateHoverByPointer(e.clientX);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches[0]) {
            updateHoverByPointer(e.touches[0].clientX);
          }
        }}
        onPointerLeave={() => {
          setHoveredIdx(null);
          lastHapticIdxRef.current = null;
        }}
        className="relative h-[204px] sm:h-[234px] w-full flex items-end justify-center overflow-visible touch-pan-y pt-3"
      >
        {deck.map((card, idx) => {
          const picked = pickedCards.find((p) => p.card.id === card.id);
          const isFlipped = Boolean(picked || flippedIds[card.id]);
          const isFocused = hoveredIdx === idx || Boolean(picked);
          const offset = idx - mid;
          const spreadAngle = offset * (count <= 7 ? 7.2 : 5.6);
          const xPx = offset * (typeof window !== 'undefined' && window.innerWidth < 400 ? 36 : 50);
          const arcDrop = offset * offset * 4.4;
          const liftY = isShuffling ? 18 : picked ? -34 : isFocused ? -26 : 0;
          const scale = isShuffling ? 0.92 : picked ? 1.15 : isFocused ? 1.1 : 0.97;

          return (
            <motion.button
              key={card.id}
              type="button"
              disabled={Boolean(picked)}
              onClick={() => handleCardSelect(card)}
              initial={false}
              animate={{
                x: xPx,
                y: arcDrop + liftY,
                rotate: isShuffling ? 0 : spreadAngle,
                scale,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              style={{ zIndex: picked ? 40 : isFocused ? 30 : 10 + idx }}
              className="absolute bottom-2 origin-bottom cursor-pointer focus:outline-none perspective"
            >
              <div
                className={`relative w-[96px] sm:w-[116px] aspect-[2/3.3] transition-transform duration-500 transform-style-3d ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Card Back */}
                <div
                  className={`absolute inset-0 backface-hidden rounded-xl transition-shadow ${
                    isFocused
                      ? 'shadow-[0_0_26px_rgba(212,175,55,0.68)]'
                      : 'shadow-[0_12px_24px_rgba(0,0,0,0.78)]'
                  }`}
                >
                  <TarotCardVisual faceDown size="sm" className="!w-full !h-full" />
                </div>

                {/* Card Front with 3D Reveal & Gold Foil Shimmer */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-xl shadow-[0_0_34px_rgba(212,175,55,0.72)]">
                  <TarotCardVisual
                    card={picked?.card || card}
                    isReversed={picked?.isReversed}
                    foilShimmer={isFlipped}
                    size="sm"
                    className="!w-full !h-full"
                  />
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected Cards Mini Readout Strip */}
      {pickedCards.length > 0 && (
        <div className="relative mt-2 pt-2 border-t border-[#D4AF37]/16 flex items-center justify-center gap-2 text-[13px] flex-wrap">
          {pickedCards.map((pc) => (
            <span
              key={pc.card.id}
              className="text-[#F2D680] font-semibold tracking-tight"
            >
              {pc.position.titleTr}: <span className="text-[#F4EFE0] font-retro">{pc.card.nameTr}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
