import React, { useMemo, useState } from 'react';
import { BirthInput, FortuneDossier } from '../types';
import {
  CelebrityTwinMatch,
  buildTwinFacts,
  computeMagazineTwinReport,
} from '../services/magazineTwinEngine';
import { NOTABLE_FIELDS, NOTABLE_PROFILES, NotableField, NotableProfileEntry } from '../data/notables';
import { NOTABLE_PHOTOS } from '../data/notablePhotos';
import { NotablePortrait, PhotoCredit, portraitUrl } from './NotablePortrait';
import { generateWesternChart } from '../services/astronomyEngine';
import { TwinSky } from './TwinSky';
import { playOrbChime } from '../services/ambientAudioService';
import iconCelebrityImg from '../assets/optimized/nav_icon_celebrity.webp';
import { Sparkles, Heart, Briefcase, Flame, ChevronRight, Share2 } from 'lucide-react';
import { ShareCardPayload } from '../services/shareCardGenerator';

interface MagazineTwinsViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  isThinking: boolean;
  onStartNotableSynastry: (notable: NotableProfileEntry) => void;
  /** `facts` go to the AI only; the chat shows the question alone. */
  onAskOracle: (prompt: string, facts?: string) => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

const birthLine = ({ input }: NotableProfileEntry) => {
  const [year, month, day] = input.birthDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return `${date} · ${input.location.city}`;
};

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

  const [field, setField] = useState<NotableField | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const top = report.overallTwin;
  const photo = NOTABLE_PHOTOS[top.notable.id];
  const topPlanets = useMemo(() => generateWesternChart(top.notable.input).planets, [top]);
  const listed = field === 'all' ? report.allMatches.slice(0, 6) : report.byField[field];

  const ask = (match: CelebrityTwinMatch) => {
    playOrbChime();
    onAskOracle(`${match.notable.name} ile en çok hangi yönümüz benziyor? Kısa anlat.`, buildTwinFacts(match));
  };

  const renderStory = ({ story }: CelebrityTwinMatch, large = false) => (
    <div className="space-y-3">
      <p className={`font-retro font-semibold text-[#F4EFE0] leading-snug text-pretty ${large ? 'text-xl sm:text-2xl' : 'text-lg'}`}>
        {story.text}
      </p>
      {story.common && (
        <div className="rounded-xl bg-[#6EE7B7]/12 px-3.5 py-3">
          <p className="text-[13px] font-bold text-[#6EE7B7]">Sende de var</p>
          <p className="text-base font-semibold text-[#F4EFE0] leading-snug mt-0.5">{story.common.line}</p>
          <p className="text-[13px] text-[#B9B2A0] mt-1">{story.common.basis}</p>
        </div>
      )}
    </div>
  );

  const renderComparisons = (match: CelebrityTwinMatch) => (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-[13px] text-[#9AA2A5]">
          <th className="py-1.5 font-medium"><span className="sr-only">Yerleşim</span></th>
          <th className="py-1.5 font-medium text-[#F2D680]">Sen</th>
          <th className="py-1.5 font-medium text-[#6EE7B7]">{match.notable.name}</th>
        </tr>
      </thead>
      <tbody>
        {match.comparisons.map((c) => (
          <tr
            key={c.id}
            className={`border-t border-[#D4AF37]/12 ${c.match === 'same' ? 'font-bold text-[#F4EFE0]' : 'text-[#9AA2A5]'}`}
          >
            <td className="py-2 pr-2">{c.label}</td>
            <td className="py-2 pr-2">{c.mine}</td>
            <td className="py-2">
              {c.theirs}
              {c.match === 'same' && <span className="ml-1.5 text-[13px] text-[#6EE7B7]">aynı</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderHighlightCard = (
    kicker: string,
    icon: React.ReactNode,
    match: CelebrityTwinMatch
  ) => (
    <div className="glass-card p-4 rounded-xl flex flex-col justify-between gap-3">
      <div className="space-y-1.5">
        <span className="text-[13px] font-semibold text-[#F2D680] flex items-center gap-1.5">
          {icon}
          <span>{kicker}</span>
        </span>
        <div className="flex items-center gap-3.5 py-1">
          <NotablePortrait notable={match.notable} className="w-24 h-24 text-3xl" />
          <div className="min-w-0">
            <h3 className="font-retro text-xl font-bold text-[#F4EFE0] leading-tight">
              {match.notable.name}
            </h3>
            <p className="text-[13px] text-[#9AA2A5] mt-0.5">{match.notable.shortHook}</p>
          </div>
        </div>
        <p className="text-base font-semibold text-[#F4EFE0] leading-snug">{match.magazineVerdict}</p>
        <p className="text-sm text-[#E5DFD0] leading-relaxed">{match.story.text}</p>
      </div>

      <button
        type="button"
        disabled={isThinking}
        onClick={() => ask(match)}
        className="min-h-11 text-sm font-semibold text-[#F2D680] hover:text-[#6EE7B7] flex items-center gap-1 cursor-pointer border-t border-[#D4AF37]/14 disabled:opacity-45"
      >
        <span>Neden benziyoruz?</span>
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70 flex items-center gap-2.5">
        <img
          src={iconCelebrityImg}
          alt=""
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-full border border-[#D4AF37]/60 object-cover shrink-0"
        />
        <div className="min-w-0">
          <h2 className="font-retro text-lg sm:text-xl font-bold text-[#F4EFE0] leading-tight">
            Ünlü ikizin
          </h2>
          <p className="text-[13px] text-[#9AA2A5]">
            Dünyadan {report.allMatches.length} isim, gerçek doğum tarihleri
          </p>
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-6">
        <div className="glass-card p-4 sm:p-6 rounded-2xl space-y-6">
          <div className="grid gap-5 md:grid-cols-[auto_1fr] md:gap-8 md:items-center">
            <NotablePortrait
              notable={top.notable}
              className="w-36 h-36 sm:w-52 sm:h-52 md:w-64 md:h-64 mx-auto text-7xl shadow-[0_0_60px_-12px_rgba(242,214,128,0.55)]"
            />
            <div className="space-y-4">
              <div className="text-center md:text-left">
                <p className="text-sm font-semibold text-[#F2D680]">Ünlü ikizin · %{top.similarityScore} benzerlik</p>
                <h3 className="font-retro text-3xl sm:text-5xl font-bold text-[#F4EFE0] mt-1 leading-tight text-balance">
                  {top.notable.name}
                </h3>
                <p className="text-base text-[#E5DFD0] mt-1.5">{top.notable.shortHook}</p>
                <p className="text-[13px] text-[#9AA2A5] mt-1">{birthLine(top.notable)}</p>
                {top.notable.dateNote && <p className="text-[13px] text-[#9AA2A5] mt-1">{top.notable.dateNote}</p>}
              </div>
              {renderStory(top, true)}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isThinking}
                onClick={() => ask(top)}
                className="h-11 px-4 flex-1 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                <Sparkles className="w-4 h-4" />
                <span>Neden benziyoruz?</span>
              </button>
              <button
                type="button"
                disabled={isThinking}
                onClick={() => onStartNotableSynastry(top.notable)}
                className="h-11 px-4 flex-1 rounded-xl bg-[#0C171E] border border-[#6EE7B7]/45 hover:bg-[#6EE7B7]/12 text-[#6EE7B7] text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                <Heart className="w-4 h-4" />
                <span>Uyumumuz</span>
              </button>
              {onShareCard && (
                <button
                  type="button"
                  onClick={() =>
                    onShareCard({
                      kind: 'celebrity_twin',
                      kicker: `Haritama göre ünlü ikizim, %${top.similarityScore}`,
                      headline: top.notable.name,
                      body: top.story.text,
                      footerNote: top.story.common?.ours,
                      accentColor: '#F2D680',
                      scene: photo && {
                        type: 'portrait',
                        image: portraitUrl(top.notable),
                        credit: `Fotoğraf: ${photo.author}, ${photo.license}`,
                      },
                    })
                  }
                  className="h-11 px-4 flex-1 rounded-xl bg-[#0C171E] border border-[#D4AF37]/38 text-[#F2D680] hover:bg-[#D4AF37]/15 text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Paylaş</span>
                </button>
              )}
            </div>
          </div>

          </div>

          <div className="grid gap-5 md:grid-cols-2 md:items-center border-t border-[#D4AF37]/14 pt-5">
            <div className="space-y-2">
              <TwinSky
                match={top}
                myPlanets={dossier.westernChart.planets}
                theirPlanets={topPlanets}
                className="w-full max-w-[20rem] mx-auto"
              />
              <p className="flex justify-center gap-4 text-[13px] text-[#B9B2A0]">
                <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#F2D680]" />Sen</span>
                <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-full bg-[#6EE7B7]" />{top.notable.name}</span>
              </p>
            </div>
            <div className="space-y-3">
              <p className="text-base text-[#F4EFE0] leading-relaxed">{top.magazineVerdict}</p>
              {renderComparisons(top)}
              <p className="text-xs text-[#9AA2A5]"><PhotoCredit notable={top.notable} /></p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {renderHighlightCard(
            'Aşkta ikizin',
            <Heart className="w-3.5 h-3.5 text-[#FB7185]" />,
            report.loveTwin
          )}
          {renderHighlightCard(
            'İşte ikizin',
            <Briefcase className="w-3.5 h-3.5 text-[#34D399]" />,
            report.ambitionTwin
          )}
        </div>

        <section className="space-y-3" aria-labelledby="twin-fields">
          <h3 id="twin-fields" className="font-retro text-xl font-bold text-[#F4EFE0]">
            Her alandaki ikizin
          </h3>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:flex-wrap">
            {[{ id: 'all' as const, label: 'Hepsi' }, ...NOTABLE_FIELDS].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={field === f.id}
                onClick={() => {
                  setField(f.id);
                  setOpenId(null);
                }}
                className={`h-11 px-4 rounded-full border text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  field === f.id
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#060A0E]'
                    : 'bg-[#0C171E] border-[#D4AF37]/25 text-[#E5DFD0]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <ul className="divide-y divide-[#D4AF37]/12 border border-[#D4AF37]/16 rounded-xl overflow-hidden bg-[#060C12]/60">
            {listed.map((m) => {
              const open = openId === m.notable.id;
              return (
                <li key={m.notable.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : m.notable.id)}
                    className="w-full p-3.5 sm:px-4 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <NotablePortrait notable={m.notable} className="w-16 h-16 text-xl" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-retro text-lg font-bold text-[#F4EFE0] leading-tight">
                        {m.notable.name}
                      </span>
                      <span className="block text-[13px] text-[#9AA2A5] mt-0.5">{m.notable.shortHook}</span>
                    </span>
                    <span className="font-mono text-base font-bold text-[#F2D680] shrink-0">
                      %{m.similarityScore}
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 text-[#D4AF37] transition-transform ${open ? 'rotate-90' : ''}`} />
                  </button>
                  {open && (
                    <div className="px-3.5 sm:px-4 pb-4 space-y-3">
                      {renderStory(m)}
                      <p className="text-[13px] text-[#9AA2A5]">
                        {birthLine(m.notable)}
                        {m.notable.dateNote && ` · ${m.notable.dateNote}`}
                      </p>
                      {renderComparisons(m)}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isThinking}
                          onClick={() => ask(m)}
                          className="h-11 px-3 flex-1 rounded-xl border border-[#D4AF37]/38 text-sm font-semibold text-[#F2D680] whitespace-nowrap cursor-pointer disabled:opacity-45"
                        >
                          Neden benziyoruz?
                        </button>
                        <button
                          type="button"
                          disabled={isThinking}
                          onClick={() => onStartNotableSynastry(m.notable)}
                          className="h-11 px-3 flex-1 rounded-xl border border-[#6EE7B7]/45 text-sm font-semibold text-[#6EE7B7] whitespace-nowrap cursor-pointer disabled:opacity-45"
                        >
                          Uyumumuz
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-[13px] text-[#9AA2A5] leading-relaxed">
            Yüzde, haritalarınızda aynı burca düşen yerleşimlerin payıdır. Doğum saati bilinmeyen
            isimlerde yükselen ve kesin olmayan Ay sayılmaz. Sonucun değişmez.
          </p>
          <details className="text-[13px] text-[#9AA2A5]">
            <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-[#F2D680]">
              Fotoğraf kaynakları
            </summary>
            <p className="pb-2">Fotoğraflar Wikimedia Commons'tan alındı, kırpıldı ve küçültüldü.</p>
            <ul className="space-y-1.5">
              {NOTABLE_PROFILES.filter((n) => NOTABLE_PHOTOS[n.id]).map((n) => (
                <li key={n.id}><PhotoCredit notable={n} named /></li>
              ))}
            </ul>
          </details>
        </section>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#D4AF37]" />
            <h3 className="font-retro text-lg font-bold text-[#F4EFE0]">
              Özel Magazin Dosyaların
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {report.magazineCards.map((card) => (
              <div key={card.id} className="glass-card p-4 rounded-xl flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="text-[13px] font-semibold text-[#F2D680] block">
                    {card.kicker}
                  </span>
                  <h4 className="font-retro text-base font-bold text-[#F4EFE0]">
                    {card.title}
                  </h4>
                  <p className="text-[13px] text-[#E5DFD0] leading-relaxed">{card.body}</p>
                  <p className="text-[13px] text-[#FDA4AF] pt-1">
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
                  className="h-11 w-full px-4 rounded-full bg-[#0D1A20] border border-[#D4AF37]/25 hover:bg-[#D4AF37] text-[#F2D680] hover:text-[#060A0E] text-[13px] font-semibold flex items-center justify-between cursor-pointer disabled:opacity-45 transition-colors"
                >
                  <span>Bu Dosyayı Derinleştir</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
