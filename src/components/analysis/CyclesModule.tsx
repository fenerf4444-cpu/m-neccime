import React, { useMemo } from 'react';
import { LifeCycle, buildLifeCycles, describeCyclesForAi } from '../../services/analysis/lifeCycles';
import { More, Section } from '../ReadingParts';
import { LifeArc } from './AnalysisCharts';
import { AskRow, GoOn, Lead, ModuleProps, Note, Reflect, RemindButton, ShareButton } from './shared';

const month = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
const span = (c: LifeCycle) => (c.dates.length === 1 ? month(c.dates[0]) : `${month(c.dates[0])} – ${month(c.dates.at(-1)!)}`);

const CycleList: React.FC<{ cycles: LifeCycle[] }> = ({ cycles }) => (
  <ol className="relative border-l border-[#D4AF37]/30 ml-1.5 space-y-6">
    {cycles.map((c) => (
      <li key={c.id} className="relative pl-6">
        <span className={`absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[#060A0E] ${c.state === 'now' ? 'bg-[#6EE7B7]' : c.state === 'past' ? 'bg-[#7F878B]' : 'bg-[#D4AF37]'}`} />
        <p className="text-sm text-[#B9B2A0]">{c.age} yaş · {span(c)}{c.state === 'now' ? ' · şimdi' : ''}</p>
        <p className="font-retro text-lg font-semibold text-[#FFF8E3]">{c.title}</p>
        <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{c.plain} {c.advice}</p>
        <p className="mt-1 text-[13px] text-[#9AA2A5]">{c.basis}</p>
      </li>
    ))}
  </ol>
);

export const CyclesModule: React.FC<ModuleProps> = ({ input, dossier, actions }) => {
  const report = useMemo(() => buildLifeCycles(input, dossier.westernChart), [input, dossier]);
  const lead = report.current ?? report.next;
  if (!lead) return <Lead kicker="Yaşam döngülerin" title="Sırada hesaplanan bir döngü yok" />;
  const age = (Date.now() - new Date(input.birthDate).getTime()) / (365.2425 * 86400000);
  const past = report.cycles.filter((c) => c.state === 'past');
  const ahead = report.cycles.filter((c) => c.state !== 'past');
  const ask = report.current ? `${lead.title} dönemindeyim. Bu benim haritamda ne demek, ne yapmalıyım?` : `${lead.title} dönemine nasıl hazırlanmalıyım?`;

  return (
    <article className="space-y-11">
      <Lead kicker={report.current ? 'Şu an içinde olduğun dönem' : `Sıradaki dönem · ${span(lead)}`} title={lead.title}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{lead.plain} {lead.advice}
      </Lead>
      {lead.personal && <p className="border-l-2 border-[var(--accent)] pl-5 text-base leading-relaxed text-[#EDE7D8] max-w-prose">{lead.personal}</p>}
      <div className="flex flex-wrap gap-2.5">
        {!report.current && <RemindButton onClick={() => actions.onRemind({ title: `Analiz · ${lead.title}`, text: `${lead.plain} ${lead.advice}`, date: lead.dates[0] })} />}
        <ShareButton onClick={() => actions.onShare({ kind: 'analysis', kicker: report.current ? 'Şu anki dönemim' : 'Sıradaki dönemim', headline: lead.title, body: `${lead.plain} ${lead.advice}`, footerNote: span(lead), scene: { type: 'life', age, points: report.cycles.map((c) => ({ age: c.age, lead: c.id === lead.id })) } })} />
      </div>
      <Section title="Hayatının uzun yolu">
        <LifeArc age={age} cycles={report.cycles} lead={lead} />
        <CycleList cycles={ahead.slice(0, 4)} />
        <div>
          {past.length > 0 && <More label={`Geride kalan ${past.length} dönem`}><CycleList cycles={past} /></More>}
          {ahead.length > 4 && <More label="Daha ileri yaşların"><CycleList cycles={ahead.slice(4)} /></More>}
        </div>
      </Section>
      <Section title="Kuşağınla paylaştığın yanın">
        <Note>Bu üç gezegen yavaş ilerler. Burçları seni değil, seninle yakın yıllarda doğan herkesi anlatır. Kişisel olan, haritandaki yeridir.</Note>
        <ul className="divide-y divide-[#D4AF37]/16">
          {report.generation.map((g) => (
            <li key={g.planetTr} className="py-3.5 space-y-1.5">
              <p className="text-sm font-semibold text-[#F2D680]">{g.planetTr} {g.signTr}</p>
              <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{g.text} {g.personal}</p>
              <p className="text-[13px] text-[#9AA2A5]">{g.basis}</p>
            </li>
          ))}
        </ul>
        {report.notes.map((n) => <Note key={n}>{n}</Note>)}
      </Section>
      <Reflect question="Bir önceki dönemden bugüne taşıdığın en değerli şey ne?" />
      <AskRow question={ask} disabled={actions.isThinking} onAsk={() => actions.onAsk(ask, describeCyclesForAi(report), 'future')} />
      <div>
        <More label="Nasıl hesaplandı?">
          <p>Her gezegenin doğduğun andaki yerine kavuşum, kare ve karşıt açı yaptığı günler tek tek arandı. Bir gezegen geri döndüğünde aynı noktadan üç kez geçebilir, bu yüzden bazı dönemler aylar sürer.</p>
        </More>
      </div>
      <GoOn items={[{ label: 'Bu yılın haritası', onClick: () => actions.onOpenModule('year') }, { label: 'Gezegenleri haritada gör', onClick: () => actions.onOpenTab('stage') }]} />
    </article>
  );
};
