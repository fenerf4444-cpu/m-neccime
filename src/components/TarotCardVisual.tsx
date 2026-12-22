import React, { useState } from 'react';
import { TarotCard } from '../types';
import { getTarotCardImageFileName } from '../services/tarotEngine';
import collageSunImg from '../assets/images/collage_sun_tarot_1797513331089.jpg';
import collageMoonImg from '../assets/images/collage_moon_tarot_1797513331839.jpg';
import collageLoversImg from '../assets/images/collage_destiny_lovers_1797513332711.jpg';
import collageMuseImg from '../assets/images/collage_oracle_muse_1797513331409.jpg';

interface TarotCardVisualProps {
  card?: TarotCard;
  isReversed?: boolean;
  faceDown?: boolean;
  foilShimmer?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
];

function getCollageArtForCard(card: TarotCard): string {
  const name = card.name.toLowerCase();
  if (
    name.includes('sun') ||
    name.includes('chariot') ||
    name.includes('strength') ||
    name.includes('wheel') ||
    card.suit === 'Wands'
  ) {
    return collageSunImg;
  }
  if (
    name.includes('moon') ||
    name.includes('priestess') ||
    name.includes('hermit') ||
    name.includes('star') ||
    card.suit === 'Cups'
  ) {
    return collageMoonImg;
  }
  if (
    name.includes('lovers') ||
    name.includes('empress') ||
    name.includes('temperance') ||
    name.includes('world') ||
    card.suit === 'Pentacles'
  ) {
    return collageLoversImg;
  }
  return collageMuseImg;
}

function getSuitGlyph(card?: TarotCard): string {
  if (!card) return '☉';
  if (card.arcana === 'Major') return '✶';
  switch (card.suit) {
    case 'Wands': return '🜂';
    case 'Cups': return '🜄';
    case 'Swords': return '🜁';
    case 'Pentacles': return '🜃';
    default: return '✦';
  }
}

function getCardLabelNumeral(card: TarotCard): string {
  if (card.arcana === 'Major') {
    return ROMAN_NUMERALS[card.number] || String(card.number);
  }
  if (card.number === 1) return 'AS';
  if (card.number === 11) return 'PRENS';
  if (card.number === 12) return 'ŞÖVALYE';
  if (card.number === 13) return 'KRALİÇE';
  if (card.number === 14) return 'KRAL';
  return String(card.number);
}

export const TarotCardVisual: React.FC<TarotCardVisualProps> = ({
  card,
  isReversed = false,
  faceDown = false,
  foilShimmer = false,
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const dims =
    size === 'xs'
      ? 'w-20 aspect-[2/3.3]'
      : size === 'sm'
      ? 'w-[104px] sm:w-[116px] aspect-[2/3.3]'
      : size === 'md'
      ? 'w-40 sm:w-44 aspect-[2/3.3]'
      : size === 'lg'
      ? 'w-48 sm:w-56 aspect-[2/3.3]'
      : 'w-60 sm:w-72 aspect-[2/3.3]';

  if (faceDown || !card) {
    return (
      <div
        className={`${dims} rounded-xl border border-[#D4AF37]/55 bg-gradient-to-b from-[#0E1E1B] via-[#091418] to-[#070E14] p-1 overflow-hidden relative select-none shadow-[0_14px_32px_-8px_rgba(0,0,0,0.85),0_0_18px_-8px_rgba(212,175,55,0.45)] ${className}`}
      >
        <div className="w-full h-full rounded-lg overflow-hidden bg-[#060E12] relative">
          <svg viewBox="0 0 120 200" className="w-full h-full">
            <defs>
              <radialGradient id="emerald-gold-back" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.34" />
                <stop offset="52%" stopColor="#0F766E" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#060E12" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="120" height="200" fill="url(#emerald-gold-back)" />
            <rect
              x="6"
              y="6"
              width="108"
              height="188"
              rx="6"
              fill="none"
              stroke="#D4AF37"
              strokeOpacity="0.72"
              strokeWidth="1.2"
            />
            <rect
              x="12"
              y="12"
              width="96"
              height="176"
              rx="4"
              fill="none"
              stroke="#F2D680"
              strokeOpacity="0.28"
              strokeWidth="0.7"
              strokeDasharray="2.5 3.5"
            />
            {/* Geometric Corner Stars */}
            <path d="M18 18l3 0M19.5 16.5l0 3" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="0.9" />
            <path d="M99 18l3 0M100.5 16.5l0 3" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="0.9" />
            <path d="M18 182l3 0M19.5 180.5l0 3" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="0.9" />
            <path d="M99 182l3 0M100.5 180.5l0 3" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="0.9" />

            {/* Sunburst Rays */}
            {Array.from({ length: 12 }).map((_, idx) => {
              const a = (idx * 30 * Math.PI) / 180;
              const x1 = 60 + Math.cos(a) * 26;
              const y1 = 100 + Math.sin(a) * 26;
              const x2 = 60 + Math.cos(a) * 39;
              const y2 = 100 + Math.sin(a) * 39;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#D4AF37"
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
              );
            })}
            <circle cx="60" cy="100" r="32" fill="none" stroke="#D4AF37" strokeOpacity="0.58" strokeWidth="0.9" />
            <circle cx="60" cy="100" r="22" fill="none" stroke="#34D399" strokeOpacity="0.52" strokeWidth="1" />

            {/* Mystic Gold Eye Center */}
            <path
              d="M34 100C43 87 51 83 60 83c9 0 17 4 26 17-9 13-17 17-26 17-9 0-17-4-26-17Z"
              fill="#0B181A"
              stroke="#F2D680"
              strokeWidth="1.2"
            />
            <circle cx="60" cy="100" r="6" fill="#D4AF37" />
            <circle cx="60" cy="100" r="2.5" fill="#060A0E" />
            <circle cx="60" cy="34" r="4" fill="#F2D680" fillOpacity="0.82" />
            <path d="M56 168a5 5 0 0 0 8 0 4 4 0 0 1-8 0Z" fill="#D4AF37" fillOpacity="0.82" />
          </svg>
        </div>
      </div>
    );
  }

  const fileName = getTarotCardImageFileName(card);
  const proxyUrl = `/api/tarot-image/${encodeURIComponent(fileName)}`;
  const collageArtwork = getCollageArtForCard(card);
  const glyph = getSuitGlyph(card);
  const numeral = getCardLabelNumeral(card);

  return (
    <div
      className={`${dims} rounded-xl border border-[#D4AF37]/65 bg-gradient-to-b from-[#111C21] to-[#081014] p-1.5 overflow-hidden relative shadow-[0_18px_40px_-10px_rgba(0,0,0,0.85),0_0_24px_-12px_rgba(212,175,55,0.5)] select-none flex flex-col ${
        foilShimmer ? 'gold-foil-shimmer' : ''
      } ${className}`}
    >
      <div
        className={`relative flex-1 w-full rounded-lg overflow-hidden bg-[#0D161A] border border-[#D4AF37]/30 ${
          isReversed ? 'rotate-180' : ''
        }`}
      >
        <img
          src={collageArtwork}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />

        {!imgFailed && (
          <img
            src={proxyUrl}
            alt={`${card.nameTr} (${isReversed ? 'Ters' : 'Düz'})`}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className={`relative z-10 w-full h-full object-cover transition-opacity duration-300 ${
              imgLoaded ? 'opacity-95' : 'opacity-0'
            }`}
          />
        )}

        {(imgFailed || !imgLoaded) && (
          <div className="absolute inset-0 z-10 flex flex-col justify-between p-1.5 bg-gradient-to-t from-[#060A0E]/90 via-transparent to-[#060A0E]/60">
            <div className="flex items-center justify-between text-[8px] font-retro font-bold text-[#F2D680] px-1">
              <span>{numeral}</span>
              <span>{glyph}</span>
            </div>
            <div className="text-center bg-[#060A0E]/82 rounded px-1 py-0.5 border border-[#D4AF37]/40">
              <span className="font-retro italic text-[8.5px] font-bold text-[#F4EFE0] block truncate">
                {card.nameTr}
              </span>
            </div>
          </div>
        )}
      </div>

      {size !== 'xs' && (
        <div className="pt-1 px-0.5 flex items-center justify-between gap-1 text-[8px] font-semibold text-[#F4EFE0] leading-none">
          <span className="font-mono text-[#D4AF37] shrink-0">{numeral}</span>
          <span className="font-retro italic truncate text-right">{card.nameTr}</span>
        </div>
      )}
    </div>
  );
};
