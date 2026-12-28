import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { buildLifeCycles } from '../../services/analysis/lifeCycles';
import { describeYearForAi, getYearMap, yearHighlights } from '../../services/analysis/yearMap';
import { playAstrolabeTick } from '../../services/ambientAudioService';
import { hapticTick } from '../../services/hapticService';
import type { DecisionTopic } from '../../services/decisionEngine';
import { formatDayTr } from '../../services/personalSignalEngine';
import { ChartSigil } from '../ChartSigil';
import { YearStrip } from './AnalysisCharts';
import { ChildModule } from './ChildModule';
import { CyclesModule } from './CyclesModule';
import { DaysModule } from './DaysModule';
import { HoraryModule } from './HoraryModule';
import { ModuleArt } from './ModuleArt';
import { PrintReport } from './PrintReport';
import { RelationshipModule } from './RelationshipModule';
import { TimeModule } from './TimeModule';
import { YearModule } from './YearModule';
import { AskRow, Takeaway, type AnalysisActions, type AnalysisModuleId, type ModuleProps } from './shared';

type View = 'overview' | AnalysisModuleId;

const MODULES: { id: AnalysisModuleId; name: string; asks: string; line: string }[] = [
  { id: 'year', name: 'Yıl', asks: 'Önümdeki 12 ay nasıl?', line: 'Ay ay önemli tarihler ve öne çıkan konular.' },
  { id: 'days', name: 'Uygun gün', asks: 'Bunu hangi gün yapsam?', line: 'İmza, taşınma, buluşma için önündeki ay.' },
  { id: 'relationship', name: 'İlişki', asks: 'Biz birbirimize nasıl geliyoruz?', line: 'İki harita, altı ayrı konu.' },
  { id: 'horary', name: 'Soru haritası', asks: 'Aklımdaki bu iş olur mu?', line: 'Sorduğun anın haritasıyla tek soruya yön.' },
  { id: 'cycles', name: 'Yaşam döngüleri', asks: 'Hangi dönemdeyim?', line: 'Çocukluktan ileri yaşa uzun dönemlerin.' },
  { id: 'child', name: 'Çocuk', asks: 'Çocuğumu nasıl daha iyi anlarım?', line: 'İhtiyacı, öğrenme biçimi ve sana öneriler.' },
  { id: 'time', name: 'Doğum saati', asks: 'Saatimi bilmiyorum, bulunur mu?', line: 'Hayatındaki tarihlerle olası saatler.' },
];

interface AnalysisViewProps extends Omit<ModuleProps, 'actions'> {
  view: View;
  onView: (view: View) => void;
  /** Subject of the day calendar. */
  topic: DecisionTopic;
  onTopic: (topic: DecisionTopic) => void;
  actions: Omit<AnalysisActions, 'onOpenModule'>;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({ view, onView, topic, onTopic, actions, ...person }) => {
  const [printing, setPrinting] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const { input, dossier } = person;

  useEffect(() => {
    const tabs = tabsRef.current;
    const active = tabs?.querySelector<HTMLElement>('[aria-current="page"]');
    if (tabs && active) tabs.scrollLeft = active.offsetLeft - (tabs.clientWidth - active.clientWidth) / 2;
  }, [view]);

  const open = (next: View) => {
    hapticTick();
    playAstrolabeTick('house');
    onView(next);
    const top = topRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top: top - 72, behavior: 'instant' });
  };

  const props: ModuleProps = { ...person, actions: { ...actions, onOpenModule: open } };

  return (
    <div ref={topRef} className="max-w-3xl mx-auto pb-12">
      <div className="px-5 sm:px-2 pt-5 pb-3">
        <h1 className="text-sm font-semibold text-[#B9B2A0]">Analiz</h1>
      </div>
      <nav ref={tabsRef} className="relative flex overflow-x-auto no-scrollbar gap-2 px-5 sm:px-2 pb-7" aria-label="Analizler">
        {[{ id: 'overview' as const, name: 'Özet' }, ...MODULES].map((m) => (
          <button
            key={m.id}
            type="button"
            aria-current={view === m.id ? 'page' : undefined}
            onClick={() => open(m.id)}
            className={`h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              view === m.id ? 'bg-[#D4AF37] text-[#060A0E]' : 'border border-[#D4AF37]/30 text-[#D8D2C2] hover:border-[#D4AF37]/60'
            }`}
          >
            {m.name}
          </button>
        ))}
      </nav>
      <div className="px-5 sm:px-2">
        {view === 'overview' && <Overview {...props} />}
        {view === 'year' && <YearModule {...props} onPrint={() => setPrinting(true)} />}
        {view === 'days' && <DaysModule {...props} topic={topic} onTopic={onTopic} />}
        {view === 'relationship' && <RelationshipModule {...props} />}
        {view === 'horary' && <HoraryModule {...props} />}
        {view === 'cycles' && <CyclesModule {...props} />}
        {view === 'child' && <ChildModule {...props} />}
        {view === 'time' && <TimeModule {...props} />}
      </div>
      {printing && <PrintReport input={input} dossier={dossier} onDone={() => setPrinting(false)} />}
    </div>
  );
};

const OVERVIEW_QUESTION = 'Analizimde şu an en önemli konu ne ve bu ay ilk ne yapmalıyım?';

const Overview: React.FC<ModuleProps> = ({ input, dossier, actions }) => {
  const map = useMemo(() => getYearMap(input, dossier), [input, dossier]);
  const cycles = useMemo(() => buildLifeCycles(input, dossier.westernChart), [input, dossier]);
  const top = map.themes[0];
  const { easiest, hardest, next, chance, care } = yearHighlights(map);
  const [month, setMonth] = useState(0);
  const shown = map.months[month];
  const daysLeft = next && Math.max(0, Math.round((new Date(next.date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000));
  const cycle = cycles.current ?? cycles.next;
  const age = (Date.now() - new Date(input.birthDate).getTime()) / (365.2425 * 86400000);
  const known: Partial<Record<AnalysisModuleId, string>> = {
    year: top && `Ana konun ${top.label.toLocaleLowerCase('tr-TR')}. ${top.headline}.`,
    cycles: cycle && `${cycles.current ? 'Şu an' : 'Sırada'}: ${cycle.title}`,
  };

  return (
    <article className="space-y-11">
      <div className="grid gap-7 sm:grid-cols-[1fr_240px] sm:items-center">
        <header className="space-y-3">
          <p className="text-[15px] text-[#B9B2A0]">
            {next ? `${formatDayTr(next.date)} · ${daysLeft === 0 ? 'bugün' : `${daysLeft} gün kaldı`}` : 'Önündeki 12 ay'}
          </p>
          <h2 className="font-retro text-[40px] leading-[1.08] font-semibold text-[#FFF8E3] text-balance">
            {next?.what ?? top?.headline ?? 'Haritana bak'}
          </h2>
          <p className="text-lg leading-relaxed text-[#EDE7D8]">{next ? `${next.topic}. ${next.act}` : top?.plain}</p>
        </header>
        <ChartSigil dossier={dossier} className="w-[min(56vw,240px)] mx-auto" />
      </div>
      <section className="space-y-4">
        <h3 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">Yılın tek bakışta</h3>
        <p className="text-base leading-[1.7] text-[#EDE7D8]"><Takeaway easiest={easiest} hardest={hardest} /></p>
        <YearStrip map={map} selected={month} onSelect={setMonth} />
        <p aria-live="polite" className="text-base leading-relaxed text-[#EDE7D8]">
          <strong className="text-[#FFF8E3]">{shown.label}: </strong>
          {shown.events[0] ? `${formatDayTr(shown.events[0].date)}, ${shown.events[0].topic}. ${shown.events[0].what} ${shown.events[0].act}` : shown.text}
        </p>
      </section>
      <dl className="space-y-5">
        {[
          { term: 'En büyük fırsatın', event: chance, color: '#7FD6CB' },
          { term: 'En çok dikkat', event: care, color: '#F0B088' },
        ].map(({ term, event, color }) => event && (
          <div key={term} className="border-l-2 pl-5 space-y-1" style={{ borderColor: color }}>
            <dt className="text-sm font-semibold" style={{ color }}>{term} · {formatDayTr(event.date)}</dt>
            <dd className="font-retro text-xl leading-snug text-[#FFF8E3]">{event.topic}: {event.what}</dd>
            <dd className="text-[15px] text-[#E5DFD0]">{event.act}</dd>
          </div>
        ))}
      </dl>
      <ul className="divide-y divide-[#D4AF37]/16 border-y border-[#D4AF37]/16">
        {MODULES.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => actions.onOpenModule(m.id)} className="group w-full py-4 flex items-center gap-4 text-left cursor-pointer">
              <ModuleArt id={m.id} dossier={dossier} map={map} age={age} birthTime={input.birthTime} />
              <span className="flex-1 min-w-0 space-y-1">
                <span className="block text-sm font-semibold text-[var(--accent)]">{m.name}</span>
                <span className="block font-retro text-[19px] leading-snug font-semibold text-[#FFF8E3]">{m.asks}</span>
                <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{known[m.id] ?? m.line}</span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
            </button>
          </li>
        ))}
      </ul>
      <AskRow question={OVERVIEW_QUESTION} disabled={actions.isThinking} onAsk={() => actions.onAsk(OVERVIEW_QUESTION, describeYearForAi(map), 'overview')} />
    </article>
  );
};
