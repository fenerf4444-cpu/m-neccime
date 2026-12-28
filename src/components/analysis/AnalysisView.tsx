import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { buildLifeCycles } from '../../services/analysis/lifeCycles';
import { describePeriodForAi, getPeriodReading } from '../../services/analysis/periodReading';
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
import { AREA_ICON, PeriodModule, TONE_INK } from './PeriodModule';
import { PrintReport } from './PrintReport';
import { RelationshipModule } from './RelationshipModule';
import { TimeModule } from './TimeModule';
import { YearModule } from './YearModule';
import { AskRow, Takeaway, type AnalysisActions, type AnalysisModuleId, type ModuleProps } from './shared';

type View = 'overview' | AnalysisModuleId;

const MODULES: { id: AnalysisModuleId; name: string; asks: string; line: string }[] = [
  { id: 'week', name: 'Hafta', asks: 'Bu hafta ruh halim nasıl?', line: 'Yedi gün, altı konu.' },
  { id: 'month', name: 'Ay', asks: 'Bu ay beni ne bekliyor?', line: 'Aşk, para, iş, çevre ve sağlık.' },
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
        {view === 'week' && <PeriodModule key="week" {...props} kind="week" />}
        {view === 'month' && <PeriodModule key="month" {...props} kind="month" />}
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

const TODAY_TITLE = { open: 'Rahat bir gün', mixed: 'İnişli çıkışlı bir gün', tense: 'Hassas bir gün', quiet: 'Sakin bir gün' };

const Overview: React.FC<ModuleProps> = ({ input, dossier, actions }) => {
  const map = useMemo(() => getYearMap(input, dossier), [input, dossier]);
  const cycles = useMemo(() => buildLifeCycles(input, dossier.westernChart), [input, dossier]);
  const week = useMemo(() => getPeriodReading(dossier, 'week'), [dossier]);
  const month = useMemo(() => getPeriodReading(dossier, 'month'), [dossier]);
  const top = map.themes[0];
  const { easiest, hardest, chance, care } = yearHighlights(map);
  const [picked, setPicked] = useState(0);
  const shown = map.months[picked];
  const today = week.days.find((d) => d.date.toDateString() === new Date().toDateString()) ?? week.days[0];
  const age = (Date.now() - new Date(input.birthDate).getTime()) / (365.2425 * 86400000);
  const { season, current } = cycles;
  const scales: { id: AnalysisModuleId; when: string; title: string; text: string }[] = [
    { id: 'week', when: 'Bu hafta', title: week.headline, text: week.advice },
    { id: 'month', when: `Bu ay · ${month.range}`, title: month.headline, text: month.advice },
    ...(top ? [{ id: 'year' as const, when: 'Bu yıl', title: top.headline, text: top.plain }] : []),
    current
      ? { id: 'cycles', when: 'Hayatının bu dönemi', title: current.title, text: current.plain }
      : { id: 'cycles', when: 'Hayatının bu dönemi', title: `${season.name} mevsimindesin`, text: season.plain },
  ];

  return (
    <article className="space-y-11">
      <div className="grid gap-7 sm:grid-cols-[1fr_240px] sm:items-center">
        <header className="space-y-3">
          <p className="text-[15px] text-[#B9B2A0]">Bugün · {formatDayTr(today.date)}</p>
          <h2 className="font-retro text-[40px] leading-[1.08] font-semibold text-[#FFF8E3] text-balance">{TODAY_TITLE[today.tone]}</h2>
          <p className="text-lg leading-relaxed text-[#EDE7D8]">{today.text}{today.topic && ` Günün konusu: ${today.topic}.`}</p>
        </header>
        <ChartSigil dossier={dossier} className="w-[min(56vw,240px)] mx-auto" />
      </div>

      <section className="space-y-4">
        <h3 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">Bu hafta altı konuda</h3>
        <ul className="divide-y divide-[#D4AF37]/16">
          {week.areas.map((a) => {
            const Icon = AREA_ICON[a.id];
            return (
              <li key={a.id}>
                <button type="button" onClick={() => actions.onOpenModule('week')} className="w-full py-3.5 flex gap-3.5 text-left cursor-pointer">
                  <Icon className="w-5 h-5 mt-0.5 shrink-0" style={{ color: TONE_INK[a.tone] }} aria-hidden="true" />
                  <span className="flex-1 min-w-0">
                    <span className="flex justify-between gap-3 text-[15px] font-semibold">
                      <span className="text-[#FFF8E3]">{a.label}</span>
                      <span style={{ color: TONE_INK[a.tone] }}>{a.word}</span>
                    </span>
                    <span className="block text-[15px] leading-relaxed text-[#E5DFD0]">{a.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-4">
        <h3 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">Yakından uzağa</h3>
        <ol className="relative border-l border-[#D4AF37]/30 ml-1.5 space-y-5">
          {scales.map((x) => (
            <li key={x.id} className="relative pl-6">
              <span aria-hidden="true" className="absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[#060A0E] bg-[#D4AF37]" />
              <button type="button" onClick={() => actions.onOpenModule(x.id)} className="group w-full flex items-center gap-3 text-left cursor-pointer">
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-[#B9B2A0]">{x.when}</span>
                  <span className="block font-retro text-lg leading-snug font-semibold text-[#FFF8E3]">{x.title}</span>
                  <span className="block text-[15px] leading-relaxed text-[#E5DFD0]">{x.text}</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-4">
        <h3 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">Yılın tek bakışta</h3>
        <p className="text-base leading-[1.7] text-[#EDE7D8]"><Takeaway easiest={easiest} hardest={hardest} /></p>
        <YearStrip map={map} selected={picked} onSelect={setPicked} />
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
                <span className="block text-[15px] leading-relaxed text-[#D8D2C2]">{m.line}</span>
              </span>
              <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
            </button>
          </li>
        ))}
      </ul>
      <AskRow question={OVERVIEW_QUESTION} disabled={actions.isThinking} onAsk={() => actions.onAsk(OVERVIEW_QUESTION, `${describePeriodForAi(week)}\n\n${describeYearForAi(map)}`, 'overview')} />
    </article>
  );
};
