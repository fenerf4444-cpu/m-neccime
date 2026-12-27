import React, { useEffect, useMemo, useState } from 'react';
import { FortuneDossier } from '../types';
import { getDailyCard } from '../services/dailyCardService';
import { getTarotCardImageUrl } from '../services/tarotEngine';
import { TarotCardVisual } from './TarotCardVisual';
import { hapticFlip, hapticTick } from '../services/hapticService';
import { playOrbChime, playTarotCardChime } from '../services/ambientAudioService';
import { Heart, ChevronRight, Share2 } from 'lucide-react';
import { ShareCardPayload } from '../services/shareCardGenerator';

interface CosmicBentoWidgetsProps {
  dossier: FortuneDossier;
  birthDate: string;
  onAskDailyCard: (cardName: string, meaning: string) => void;
  onOpenToday: () => void;
  onOpenSynastry: () => void;
  onOpenChart?: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

function MoonOrb({ ratio }: { ratio: number }) {
  const angle = ratio * Math.PI * 2;
  const rx = Math.abs(Math.cos(angle)) * 13;
  const isWaxing = ratio <= 0.5;
  const sweepOuter = isWaxing ? 1 : 0;
  const sweepInner = ratio < 0.25 || ratio > 0.75 ? (isWaxing ? 0 : 1) : isWaxing ? 1 : 0;

  return (
    <svg viewBox="0 0 34 34" className="w-9 h-9 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="bento-moon-glow" cx="50%" cy="50%" r="55%">
          <stop offset="65%" stopColor="#F2D680" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F2D680" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="17" cy="17" r="16" fill="url(#bento-moon-glow)" />
      <circle cx="17" cy="17" r="13" fill="#0B131B" stroke="#D4AF37" strokeOpacity="0.65" strokeWidth="1" />
      <path
        d={`M 17 4 A 13 13 0 0 ${sweepOuter} 17 30 A ${rx.toFixed(2)} 13 0 0 ${sweepInner} 17 4 Z`}
        fill="#F4EFE0"
      />
    </svg>
  );
}

export const CosmicBentoWidgets: React.FC<CosmicBentoWidgetsProps> = ({
  dossier,
  birthDate,
  onAskDailyCard,
  onOpenToday,
  onOpenSynastry,
  onOpenChart,
  onShareCard,
}) => {
  const profileKey = `${dossier.personName}|${birthDate}`;
  const [dailyFlipped, setDailyFlipped] = useState(() => getDailyCard(profileKey) !== null);
  const [drawn, setDrawn] = useState(() => getDailyCard(profileKey));

  useEffect(() => {
    setDailyFlipped(getDailyCard(profileKey) !== null);
    setDrawn(getDailyCard(profileKey));
  }, [profileKey]);

  const dailyMeaning = drawn
    ? drawn.isReversed
      ? drawn.card.reversedMeaning
      : drawn.card.uprightMeaning
    : '';
  const dailyKeywords = drawn
    ? drawn.isReversed
      ? drawn.card.reversedKeywords
      : drawn.card.uprightKeywords
    : [];
  const dailyName = drawn ? `${drawn.card.nameTr}${drawn.isReversed ? ' (Ters)' : ''}` : '';

  // Real Live Retrograde Planets from actual astronomy engine calculation
  const liveRetros = useMemo(
    () =>
      dossier.todayTransits.filter(
        (p) => p.isRetrograde && !['rahu', 'ketu', 'moon', 'sun'].includes(p.id)
      ),
    [dossier.todayTransits]
  );

  const illuminationPct = Math.round(dossier.liveSky.moonIllumination);

  // Where the current retrogrades touch this chart, tightest contact first.
  const retroHit = dossier.personalTransits.find((t) =>
    liveRetros.some((r) => r.nameTr === t.transitPlanetTr)
  );
  const retroText = retroHit
    ? `Geri giden ${retroHit.transitPlanetTr}, doğum haritandaki ${retroHit.natalPlanetTr} ile ${retroHit.aspectNameTr.toLocaleLowerCase('tr-TR')} açıda.`
    : 'Geri giden gezegenler bugün doğum haritana yakın açı yapmıyor.';

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {/* 1. Günün Kartı — 3D Gold-Foil Flip */}
      <div className="glass-card rounded-2xl p-3 flex flex-col justify-between gap-2 min-w-0 relative overflow-hidden">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[13px] font-semibold text-[#F2D680] truncate">Günün Kartı</span>
          <span className="text-[13px] text-[#8F9699] shrink-0">Dokun</span>
        </div>

        <button
          type="button"
          onClick={() => {
            hapticFlip();
            playTarotCardChime(dailyFlipped ? 0 : 3);
            // The card is drawn in one place, where it is also read.
            if (!drawn) {
              onOpenToday();
              return;
            }
            setDailyFlipped((prev) => !prev);
          }}
          className="perspective w-full flex items-center gap-2.5 text-left cursor-pointer group"
        >
          <div
            className={`relative w-12 aspect-[2/3.35] shrink-0 transition-transform duration-500 transform-style-3d ${
              dailyFlipped ? 'rotate-y-180' : ''
            }`}
          >
            <div className="absolute inset-0 backface-hidden">
              <TarotCardVisual faceDown size="xs" className="!w-12" />
            </div>
            <div className="absolute inset-0 backface-hidden rotate-y-180">
              {drawn && (
                <TarotCardVisual
                  card={drawn.card}
                  isReversed={drawn.isReversed}
                  foilShimmer={dailyFlipped}
                  size="xs"
                  className="!w-12"
                />
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <span className="font-retro text-sm font-semibold text-[#F4EFE0] block truncate">
              {dailyFlipped ? dailyName : 'Kapalı Kart'}
            </span>
            <span className="text-[13px] text-[#B9B2A0] leading-snug line-clamp-2 block mt-0.5">
              {dailyFlipped ? dailyKeywords.slice(0, 2).join(' · ') : 'Bugünün kartını çek'}
            </span>
          </div>
        </button>

        {dailyFlipped && (
          <div className="flex items-center justify-between gap-2">
            {onShareCard ? (
              <button
                type="button"
                onClick={() => {
                  hapticTick();
                  onShareCard({
                    kind: 'daily_card',
                    kicker: 'Günün Tarot Kartı',
                    headline: dailyName,
                    body: dailyMeaning,
                    footerNote: dailyKeywords.slice(0, 3).join(' · '),
                    scene: drawn && { type: 'card', image: getTarotCardImageUrl(drawn.card), isReversed: drawn.isReversed },
                  });
                }}
                className="text-[13px] font-semibold text-[#F2D680] hover:text-[#FFF8E3] flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3 h-3" />
                <span>Paylaş</span>
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => {
                playOrbChime();
                onAskDailyCard(dailyName, dailyMeaning);
              }}
              className="text-[13px] font-semibold text-[#6EE7B7] hover:text-[#F2D680] flex items-center gap-0.5 cursor-pointer"
            >
              <span>Yorumlat</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* 2. Ay Fazı — Real Astronomical Phase */}
      <button
        type="button"
        onClick={() => {
          hapticTick();
          onOpenChart?.();
        }}
        className="glass-card rounded-2xl p-3 flex flex-col justify-between gap-2 text-left min-w-0 cursor-pointer hover:border-[#D4AF37]/40 transition-colors"
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[13px] font-semibold text-[#F2D680] truncate">Ay Fazı</span>
          <span className="text-[13px] font-mono text-[#6EE7B7] shrink-0">%{illuminationPct}</span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <MoonOrb ratio={dossier.liveSky.moonPhaseRatio} />
          <div className="min-w-0">
            <span className="font-retro text-[13px] sm:text-sm font-semibold text-[#F4EFE0] block truncate">
              {dossier.liveSky.moonPhaseName.split('·')[0].trim()}
            </span>
            <span className="text-[13px] text-[#B9B2A0] leading-snug line-clamp-2 block mt-0.5">
              {dossier.liveSky.planetaryHourLordTr} saati · {dossier.liveSky.planetaryHourTheme}
            </span>
          </div>
        </div>
      </button>

      {/* 3. Retro Takvimi — Real Live Retrograde Transits */}
      <div className="glass-card rounded-2xl p-3 flex flex-col justify-between gap-1.5 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[13px] font-semibold text-[#F2D680] truncate">Retro Takvimi</span>
          <span
            className={`text-[13px] font-mono font-semibold shrink-0 ${
              liveRetros.length > 0 ? 'text-[#FB7185]' : 'text-[#6EE7B7]'
            }`}
          >
            {liveRetros.length > 0 ? `${liveRetros.length} Aktif` : 'Temiz'}
          </span>
        </div>

        {liveRetros.length > 0 ? (
          <div className="space-y-0.5 min-w-0">
            <p className="text-[13px] font-semibold text-[#F4EFE0] truncate">
              {liveRetros.slice(0, 3).map((r) => `${r.glyph} ${r.nameTr}`).join(' · ')}
            </p>
            <p className="text-[13px] text-[#B9B2A0] line-clamp-2 leading-snug">
              {retroText}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            <p className="text-[13px] font-semibold text-[#6EE7B7]">Tüm Gezegenler Düz</p>
            <p className="text-[13px] text-[#B9B2A0] leading-snug">
              Bugün geri hareket eden gezegen yok.
            </p>
          </div>
        )}
      </div>

      {/* 4. Burç Uyumu — Quick Synastry Launcher */}
      <button
        type="button"
        onClick={() => {
          hapticTick();
          playOrbChime();
          onOpenSynastry();
        }}
        className="glass-card rounded-2xl p-3 flex flex-col justify-between gap-1.5 text-left min-w-0 cursor-pointer hover:border-[#D4AF37]/45 transition-colors bg-gradient-to-br from-[#312E81]/22 via-transparent to-[#D4AF37]/10"
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[13px] font-semibold text-[#F2D680] truncate">Burç Uyumu</span>
          <Heart className="w-3.5 h-3.5 text-[#FB7185] shrink-0" />
        </div>
        <div>
          <span className="font-retro text-sm font-semibold text-[#F4EFE0] block truncate">
            {dossier.sunSignTr} · {dossier.moonSignTr}
          </span>
          <span className="text-[13px] text-[#B9B2A0] flex items-center gap-0.5 mt-0.5">
            <span className="truncate">2 kişi uyumunu test et</span>
            <ChevronRight className="w-3 h-3 text-[#D4AF37] shrink-0" />
          </span>
        </div>
      </button>
    </div>
  );
};
