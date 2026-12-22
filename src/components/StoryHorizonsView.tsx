import React, { useState } from 'react';
import { AstrologicalChapterFact, FortuneDossier } from '../types';
import { ArrowRight } from 'lucide-react';

interface StoryHorizonsViewProps {
  dossier: FortuneDossier;
  onAskOracleAboutChapter: (fact: AstrologicalChapterFact) => void;
}

type HorizonFilter = 'past' | 'today' | 'future' | 'love_career';

export const StoryHorizonsView: React.FC<StoryHorizonsViewProps> = ({
  dossier,
  onAskOracleAboutChapter,
}) => {
  const [activeFilter, setActiveFilter] = useState<HorizonFilter>('past');

  const sections: {
    id: HorizonFilter;
    label: string;
    heading: string;
    subtitle: string;
    items: AstrologicalChapterFact[];
  }[] = [
    {
      id: 'past',
      label: 'Geçen Sene Ne Oldu?',
      heading: 'Geçmiş Yılın Sahneleri',
      subtitle: 'Geride bıraktığın yılda seni sarsan, dönüştüren ve gizlice koruyan gerçek gökyüzü olayları.',
      items: dossier.pastYearThemes,
    },
    {
      id: 'today',
      label: 'Bugün Ne Olacak?',
      heading: 'Bugünün Havası ve İşaretleri',
      subtitle: 'Şu an gökyüzünün kalbine fısıldadığı ruh hali, fırsatlar ve dikkat etmen gereken anlar.',
      items: dossier.todayThemes,
    },
    {
      id: 'future',
      label: 'Gelecekte Ne Bekliyor?',
      heading: 'Yaklaşan Mevsimlerin Kapısı',
      subtitle: 'Önündeki süreçte değişecek dönem rüzgarı ve hayatında açılacak yeni başlıklar.',
      items: dossier.futureThemes,
    },
    {
      id: 'love_career',
      label: 'Aşk & Kısmet',
      heading: 'Kalp Bağları ve İş Yolu',
      subtitle: 'Haritandaki kalıcı aşk dokusu ile mesleki bereketinin aktığı yön.',
      items: [...dossier.loveThemes, ...dossier.careerThemes],
    },
  ];

  const currentSection = sections.find((s) => s.id === activeFilter) || sections[0];

  const vibeLabel = (vibe: AstrologicalChapterFact['vibe']) => {
    if (vibe === 'fırsat') return 'Açılan Kapı';
    if (vibe === 'dönüştürücü') return 'Dönüm Noktası';
    if (vibe === 'dikkat') return 'İncelik İsteyen Alan';
    return 'Doğal Akış';
  };

  return (
    <div className="space-y-6">
      {/* Editorial Intro Header */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-xs text-[#D4A359] block">
            {dossier.personName} · {dossier.coreAuraTitle}
          </span>
          <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-[#F6E3BC]">
            Zaman Perdeleri
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            {dossier.currentPeriodTheme}
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap gap-1.5">
          {sections.map((sec) => {
            const isActive = activeFilter === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveFilter(sec.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#D4A359] text-[#07090E] font-semibold'
                    : 'bg-[#07090E] text-slate-300 hover:text-slate-100 border border-[#1E2638]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Horizon Narrative Cards */}
      <div className="space-y-4">
        <div className="px-1">
          <h2 className="font-cinzel text-lg font-bold text-slate-100">
            {currentSection.heading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {currentSection.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {currentSection.items.map((item) => (
            <article
              key={item.id}
              className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="text-[#D4A359]">{item.kicker}</span>
                  <span>{vibeLabel(item.vibe)}</span>
                </div>

                <h3 className="font-cinzel text-lg font-bold text-slate-100 leading-snug">
                  {item.title}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed max-w-prose">
                  {item.story}
                </p>

                <p className="text-xs text-[#E5B869] pt-2 border-t border-[#1E2638] leading-relaxed">
                  Müneccime Notu: {item.advice}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#1E2638]">
                <span className="text-[11px] text-slate-500 truncate">
                  Dayanak: {item.astrologicalBasis}
                </span>

                <button
                  type="button"
                  onClick={() => onAskOracleAboutChapter(item)}
                  className="px-3.5 py-2 rounded-lg bg-[#121826] hover:bg-[#D4A359] text-[#E5B869] hover:text-[#07090E] border border-[#D4A359]/40 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Bunu Falcıya Sor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
