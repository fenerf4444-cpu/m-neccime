import React, { useMemo } from 'react';
import { BirthInput, FortuneDossier } from '../types';
import {
  CelebrityTwinMatch,
  computeMagazineTwinReport,
} from '../services/magazineTwinEngine';
import { NotableProfileEntry } from '../data/notables';
import { playOrbChime } from '../services/ambientAudioService';
import iconCelebrityImg from '../assets/images/nav_icon_celebrity_1797925646627.jpg';
import { Sparkles, Heart, Briefcase, Flame, ChevronRight, Share2 } from 'lucide-react';
import { ShareCardPayload } from '../services/shareCardGenerator';

interface MagazineTwinsViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  isThinking: boolean;
  onStartNotableSynastry: (notable: NotableProfileEntry) => void;
  onAskOracle: (prompt: string) => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

export const MagazineTwinsView: React.FC<MagazineTwinsViewProps> = ({
  birthInput,
  dossier,
  isThinking,
  onStartNotableSynastry,
  onAskOracle,
  onShareCard,
}) => {
  const report = useMemo(
    () => computeMagazineTwinReport(birthInput, dossier),
    [birthInput, dossier]
  );

  const renderHighlightCard = (
    kicker: string,
    icon: React.ReactNode,
    match: CelebrityTwinMatch
  ) => (
    <div className="glass-card p-4 rounded-xl flex flex-col justify-between gap-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#F2D680] flex items-center gap-1.5">
            {icon}
            <span>{kicker}</span>
          </span>
          <span className="font-mono text-sm font-bold text-[#6EE7B7]">
            %{match.similarityScore}
          </span>
        </div>
        <h3 className="font-retro italic text-lg font-bold text-[#F4EFE0]">
          {match.notable.name}
        </h3>
        <p className="text-xs text-[#B9B2A0] leading-relaxed">{match.magazineVerdict}</p>
      </div>

      <button
        type="button"
        disabled={isThinking}
        onClick={() => {
          playOrbChime();
          onAskOracle(
            `Benim haritam neden %${match.similarityScore} oranında ${match.notable.name} ile benziyor? Ortak karanlık yanımız ve kader çizgimiz ne?`
          );
        }}
        className="text-xs font-semibold text-[#F2D680] hover:text-[#6EE7B7] flex items-center gap-1 cursor-pointer pt-2 border-t border-[#D4AF37]/14 disabled:opacity-45"
      >
        <span>Neden Benziyoruz?</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 flex items-center gap-2.5">
        <img
          src={iconCelebrityImg}
          alt="Ünlü İkizin"
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full border border-[#D4AF37]/60 object-cover shrink-0"
        />
        <div className="min-w-0">
          <h2 className="font-retro italic text-base sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
            Ünlü Kader İkizin
          </h2>
          <p className="text-[11px] text-[#9AA2A5] truncate">
            Gerçek doğum haritanın ünlü isimlerle eşleşmesi
          </p>
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-5">
        <div className="glass-card p-4 sm:p-5 rounded-2xl border-[#D4AF37]/42 bg-gradient-to-br from-[#D4AF37]/14 via-transparent to-[#0F766E]/14 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-[#F2D680] block">
                1 Numaralı Kader İkizin
              </span>
              <h3 className="font-retro italic text-2xl sm:text-3xl font-bold text-[#F4EFE0] mt-0.5">
                {report.overallTwin.notable.name}
              </h3>
              <p className="text-xs text-[#9AA2A5] mt-0.5">
                {report.overallTwin.notable.eraAndRole}
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-3xl font-bold text-[#F2D680] block leading-none">
                %{report.overallTwin.similarityScore}
              </span>
              <span className="text-[11px] text-[#9AA2A5]">Benzerlik</span>
            </div>
          </div>

          <p className="text-sm text-[#E5DFD0] leading-relaxed">
            {report.overallTwin.magazineVerdict}
          </p>

          <div className="text-xs text-[#6EE7B7] font-medium">
            {report.overallTwin.sharedTraits.join(' · ')}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={isThinking}
              onClick={() => {
                playOrbChime();
                onAskOracle(
                  `Haritam %${report.overallTwin.similarityScore} oranında ${report.overallTwin.notable.name} ile eşleşti. Bu ünlü isimle hangi huyum, aşk zaafım ve hayat sınavım tıpatıp aynı?`
                );
              }}
              className="h-10 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <Sparkles className="w-4 h-4" />
              <span>Müneccime’ye Sor</span>
            </button>

            <button
              type="button"
              disabled={isThinking}
              onClick={() => {
                playOrbChime();
                onStartNotableSynastry(report.overallTwin.notable);
              }}
              className="h-10 px-4 rounded-xl bg-[#10B981] hover:bg-[#34D399] text-[#060A0E] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <Heart className="w-4 h-4" />
              <span>Uyumumuza Bak</span>
            </button>

            {onShareCard && (
              <button
                type="button"
                onClick={() => {
                  onShareCard({
                    kind: 'celebrity_twin',
                    kicker: 'Ünlü Kader İkizim',
                    headline: report.overallTwin.notable.name,
                    badgeText: `%${report.overallTwin.similarityScore}`,
                    body: report.overallTwin.magazineVerdict,
                    footerNote: report.overallTwin.sharedTraits.slice(0, 3).join(' · '),
                    accentColor: '#F2D680',
                  });
                }}
                className="h-10 px-4 rounded-xl bg-[#0C171E] border border-[#D4AF37]/38 text-[#F2D680] hover:bg-[#D4AF37]/15 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Kartı Paylaş</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {renderHighlightCard(
            'Aşk & Kalp İkizin',
            <Heart className="w-3.5 h-3.5 text-[#FB7185]" />,
            report.loveTwin
          )}
          {renderHighlightCard(
            'Hırs & Kariyer İkizin',
            <Briefcase className="w-3.5 h-3.5 text-[#34D399]" />,
            report.ambitionTwin
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="font-retro italic text-lg font-bold text-[#F4EFE0]">
              Özel Magazin Dosyaların
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {report.magazineCards.map((card) => (
              <div key={card.id} className="glass-card p-4 rounded-xl flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-[#F2D680] block">
                    {card.kicker}
                  </span>
                  <h4 className="font-retro italic text-base font-bold text-[#F4EFE0]">
                    {card.title}
                  </h4>
                  <p className="text-xs text-[#E5DFD0] leading-relaxed">{card.body}</p>
                  <p className="text-[11px] text-[#FDA4AF] pt-1">
                    <strong>Sert Not:</strong> {card.bluntTip}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isThinking}
                  onClick={() => {
                    playOrbChime();
                    onAskOracle(card.askPrompt);
                  }}
                  className="h-9 w-full px-3 rounded-lg bg-[#0D1A20] border border-[#D4AF37]/25 hover:bg-[#D4AF37] text-[#F2D680] hover:text-[#060A0E] text-xs font-semibold flex items-center justify-between cursor-pointer disabled:opacity-45 transition-colors"
                >
                  <span>Bu Dosyayı Derinleştir</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-[#9AA2A5] block">
            Tüm Benzerlik Sıralaması
          </span>
          <div className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
            {report.allMatches.map((m) => (
              <div
                key={m.notable.id}
                className="p-3 sm:px-4 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-retro italic text-sm font-bold text-[#F4EFE0] truncate">
                      {m.notable.name}
                    </span>
                    <span aria-hidden="true" className="text-[#5C666B]">·</span>
                    <span className="font-mono text-xs font-bold text-[#F2D680]">
                      %{m.similarityScore}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9AA2A5] truncate mt-0.5">
                    {m.sharedTraits[0] || m.notable.eraAndRole}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isThinking}
                  onClick={() => {
                    playOrbChime();
                    onStartNotableSynastry(m.notable);
                  }}
                  className="h-8 px-3 rounded-lg bg-[#0C171E] border border-[#D4AF37]/25 hover:border-[#34D399] text-xs font-semibold text-[#F4EFE0] cursor-pointer shrink-0 disabled:opacity-45"
                >
                  Uyum
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
