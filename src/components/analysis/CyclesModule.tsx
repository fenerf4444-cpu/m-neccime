import React, { useMemo } from 'react';
import { LifeCycle, buildLifeCycles, describeCyclesForAi } from '../../services/analysis/lifeCycles';
import { SEASONS, researchFor } from '../../services/analysis/cycleGuides';
import { Facts, More, Section } from '../ReadingParts';
import { LifeArc, SeasonWheel } from './AnalysisCharts';
import { AskRow, GoOn, Lead, ModuleProps, Note, Reflect, RemindButton, ShareButton } from './shared';

const month = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
const span = (c: LifeCycle) => (c.dates.length === 1 ? month(c.dates[0]) : `${month(c.dates[0])} – ${month(c.dates.at(-1)!)}`);

const CycleList: React.FC<{ cycles: LifeCycle[] }> = ({ cycles }) => (
  <ol className="relative border-l border-[#D4AF37]/30 ml-1.5 space-y-6">
    {cycles.map((c) => (
      <li key={c.id} className="relative pl-6">
        <span className={`absolute -left-[7px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-[#060A0E] ${c.state === 'now' ? 'bg-[#7FD6CB]' : c.state === 'past' ? 'bg-[#7F878B]' : 'bg-[#D4AF37]'}`} />
        <p className="text-sm text-[#B9B2A0]">{c.age} yaş · {span(c)}{c.state === 'now' ? ' · şimdi' : ''}</p>
        <p className="font-retro text-lg font-semibold text-[#FFF8E3]">{c.title}</p>
        <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{c.plain} {c.advice}</p>
        {c.state !== 'past' && <p className="mt-1 text-[15px] leading-relaxed text-[#D8D2C2] max-w-prose">{c.guide.feel}</p>}
        <p className="mt-1 text-[13px] text-[#9AA2A5]">{c.basis}</p>
      </li>
    ))}
  </ol>
);

const Guide: React.FC<{ cycle: LifeCycle }> = ({ cycle }) => (
  <Facts
    items={[
      { term: 'Nasıl anlarsın?', text: cycle.guide.feel },
      { term: 'İyi gelir', text: cycle.guide.good, color: '#7FD6CB' },
      { term: 'Uzak dur', text: cycle.guide.avoid, color: '#F0B088' },
    ]}
  />
);

const Personal: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="border-l-2 border-[var(--accent)] pl-5 text-base leading-relaxed text-[#EDE7D8] max-w-prose">{children}</p>
);

export const CyclesModule: React.FC<ModuleProps> = ({ input, dossier, actions }) => {
  const report = useMemo(() => buildLifeCycles(input, dossier.westernChart), [input, dossier]);
  const { season, current } = report;
  const lead = current ?? report.next ?? report.cycles.at(-1)!;
  const age = (Date.now() - new Date(input.birthDate).getTime()) / (365.2425 * 86400000);
  const past = report.cycles.filter((c) => c.state === 'past');
  const ahead = report.cycles.filter((c) => c.state !== 'past');
  const research = researchFor(age);
  const ask = current ? `${lead.title} dönemindeyim. Bu benim haritamda ne demek, ne yapmalıyım?` : `${season.name} mevsimindeyim. Bu benim haritamda ne demek, ne yapmalıyım?`;

  return (
    <article className="space-y-11">
      <Lead kicker={current ? 'Şu an içinde olduğun dönem' : `Yaşam mevsimin · ${month(season.from)} – ${month(season.to)}`} title={current ? current.title : `${season.name} mevsimindesin`}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{current ? `${current.plain} ${current.advice}` : `${season.plain} ${season.advice}`}
      </Lead>
      {current && (
        <>
          <Guide cycle={current} />
          {current.personal && <Personal>{current.personal}</Personal>}
        </>
      )}
      <Section title="Yaşam mevsimin">
        <SeasonWheel index={season.index} />
        <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">
          <strong className="text-[#FFF8E3]">{season.name}: </strong>{current && `${season.plain} ${season.advice} `}{season.personal} {month(season.to)} tarihinde {season.nextName} mevsimi başlar.
        </p>
        {season.opened && <Personal>Bu turun tohumu {month(season.opened)} tarihinde atıldı. O sıralar başlayan ne varsa, bugün hangi hâlde?</Personal>}
        <div>
          <More label="Sekiz mevsim ne demek?">
            <Facts items={SEASONS.map((x) => ({ term: x.name, text: `${x.plain} ${x.advice}` }))} />
            <p>Her mevsim yaklaşık üç buçuk yıl, tam tur yaklaşık 29 yıl sürer. {season.basis}.</p>
          </More>
        </div>
      </Section>
      {!current && report.next && (
        <Section title={`Sırada: ${lead.title}`}>
          <p className="text-sm text-[#B9B2A0]">{lead.age} yaş · {span(lead)}</p>
          <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{lead.plain} {lead.advice}</p>
          <Guide cycle={lead} />
          {lead.personal && <Personal>{lead.personal}</Personal>}
        </Section>
      )}
      <div className="flex flex-wrap gap-2.5">
        {!current && report.next && <RemindButton onClick={() => actions.onRemind({ title: `Analiz · ${lead.title}`, text: `${lead.plain} ${lead.advice}`, date: lead.dates[0] })} />}
        <ShareButton onClick={() => actions.onShare({ kind: 'analysis', kicker: current ? 'Şu anki dönemim' : 'Yaşam mevsimim', headline: current ? current.title : `${season.name} mevsimi`, body: current ? `${current.plain} ${current.advice}` : `${season.plain} ${season.advice}`, footerNote: current ? span(current) : `${month(season.from)} – ${month(season.to)}`, scene: { type: 'life', age, points: report.cycles.map((c) => ({ age: c.age, lead: c.id === lead.id })) } })} />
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
      {research.length > 0 && (
        <Section title="Araştırmalar bu yaş için ne diyor?">
          <ul className="space-y-4">
            {research.map((n) => (
              <li key={n.url} className="space-y-1">
                <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{n.text}</p>
                <a href={n.url} target="_blank" rel="noreferrer" className="min-h-11 inline-flex items-center text-sm font-semibold text-[#F2D680] underline underline-offset-4">{n.source}</a>
              </li>
            ))}
          </ul>
          <Note>Bu bölüm astroloji değil, psikoloji araştırmasıdır. Haritandan bağımsızdır.</Note>
        </Section>
      )}
      <Reflect question="Bir önceki dönemden bugüne taşıdığın en değerli şey ne?" />
      <AskRow question={ask} disabled={actions.isThinking} onAsk={() => actions.onAsk(ask, describeCyclesForAi(report), 'future')} />
      <div>
        <More label="Nasıl hesaplandı?">
          <p>Her gezegenin doğduğun andaki yerine kavuşum, kare ve karşıt açı yaptığı günler tek tek arandı. Bir gezegen geri döndüğünde aynı noktadan üç kez geçebilir, bu yüzden bazı dönemler aylar sürer.</p>
          <p>Yaşam mevsimi ikincil ilerletmeyle bulundu: doğumundan sonraki her gün bir yaşına denk gelir. Ay’ın Güneş’ten uzaklığı sekiz evreye bölünür.</p>
        </More>
      </div>
      <GoOn items={[{ label: 'Bu yılın haritası', onClick: () => actions.onOpenModule('year') }, { label: 'Gezegenleri haritada gör', onClick: () => actions.onOpenTab('stage') }]} />
    </article>
  );
};
