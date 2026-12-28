import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BirthInput, FortuneDossier } from '../../types';
import { buildLifeCycles } from '../../services/analysis/lifeCycles';
import { areaOf } from '../../services/analysis/lifeAreas';
import { getPeriodReading } from '../../services/analysis/periodReading';
import { getYearMap } from '../../services/analysis/yearMap';
import { formatDayTr } from '../../services/personalSignalEngine';
import type { WorkspaceTabId } from '../BottomNavBar';
import type { AnalysisModuleId } from './shared';

interface LinkFact {
  title: string;
  text: string;
  module: AnalysisModuleId;
}

/** One calculated fact that belongs to the tab it is shown in. */
function factFor(tab: WorkspaceTabId, input: BirthInput, dossier: FortuneDossier): LinkFact | null {
  if (tab === 'stage' || tab === 'systems') {
    const { current, season } = buildLifeCycles(input, dossier.westernChart);
    return current
      ? { title: `Şu anki dönemin: ${current.title}`, text: current.plain, module: 'cycles' }
      : { title: `Yaşam mevsimin: ${season.name}`, text: season.plain, module: 'cycles' };
  }
  const map = getYearMap(input, dossier);
  const top = map.themes[0];
  if (!top) return null;
  if (tab === 'tarot') return { title: 'Kartlara bunu sorabilirsin', text: top.question, module: 'year' };
  if (tab === 'magazine') {
    const love = map.themes.find((t) => t.id === 'love');
    return { title: 'Şimdi hayatındaki biriyle dene', text: love ? `Bu yıl ilişkide: ${love.plain}` : 'İki haritayı altı ayrı konuda karşılaştır.', module: 'relationship' };
  }
  if (tab === 'archive') {
    const month = map.months[0];
    return { title: `${month.label}${month.area ? `: ${areaOf(month.area).label}` : ''}`, text: `${month.text} Eski cevaplarını şimdi bir daha oku.`, module: 'year' };
  }
  if (tab === 'today') {
    const week = getPeriodReading(dossier, 'week');
    return { title: `Bu hafta: ${week.headline}`, text: `${week.advice} ${week.plain}`, module: 'week' };
  }
  if (tab === 'reminders') {
    const next = map.months.flatMap((m) => m.events)[0];
    return next ? { title: `${formatDayTr(next.date)}: ${next.what}`, text: `${next.topic}. ${next.act}`, module: 'year' } : null;
  }
  return { title: `Yılının ana konusu: ${top.label.toLocaleLowerCase('tr-TR')}`, text: top.plain, module: 'year' };
}

export const AnalysisLink: React.FC<{
  tab: WorkspaceTabId;
  input: BirthInput;
  dossier: FortuneDossier;
  onOpen: (module: AnalysisModuleId) => void;
}> = ({ tab, input, dossier, onOpen }) => {
  const [fact, setFact] = useState<LinkFact | null>(null);
  useEffect(() => {
    setFact(null);
    // The tab itself comes first; the search over twelve months can wait for a quiet moment.
    const timer = setTimeout(() => setFact(factFor(tab, input, dossier)), 400);
    return () => clearTimeout(timer);
  }, [tab, input, dossier]);
  if (!fact) return null;
  return (
    <aside className="max-w-3xl mx-auto px-5 sm:px-2 pb-8">
      <button type="button" onClick={() => onOpen(fact.module)} className="group w-full py-4 flex items-center gap-4 text-left border-y border-[#D4AF37]/25 cursor-pointer">
        <span className="flex-1 min-w-0 space-y-1">
          <span className="block text-sm text-[#B9B2A0]">Analizinden</span>
          <span className="block font-retro text-lg leading-snug font-semibold text-[#FFF8E3]">{fact.title}</span>
          <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{fact.text}</span>
        </span>
        <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
      </button>
    </aside>
  );
};
