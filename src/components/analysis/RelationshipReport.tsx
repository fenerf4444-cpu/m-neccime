import React from 'react';
import type { BondTone, RelationshipReport as Report } from '../../services/analysis/relationship';
import { Facts, More, Section } from '../ReadingParts';
import { BalanceBars } from './AnalysisCharts';
import { Lead, Note } from './shared';

const WORD: Record<BondTone, string> = { easy: 'kolay', mixed: 'inişli çıkışlı', effort: 'emek ister', faint: 'sessiz' };

const wordOf = (t: Report['themes'][number]) =>
  t.id === 'friction' ? { easy: 'düşük', mixed: 'orta', effort: 'yüksek', faint: 'düşük' }[t.tone] : WORD[t.tone];

export function bondHighlights(report: Report) {
  const themes = report.themes.filter((t) => t.id !== 'friction');
  const strongest = [...themes].sort((a, b) => b.support - b.effort - (a.support - a.effort))[0];
  const hardest = [...themes].sort((a, b) => b.effort - b.support - (a.effort - a.support))[0];
  return { strongest, hardest };
}

/** What two charts say about each other. Shown to both sides of an invitation as well. */
export const RelationshipReport: React.FC<{ report: Report }> = ({ report }) => {
  const { strongest, hardest } = bondHighlights(report);
  const differ = strongest.id !== hardest.id;
  const carries = strongest.evidence.find((e) => e.tone > 0)?.plain;
  const wears = hardest.evidence.find((e) => e.tone < 0 && e.plain !== carries)?.plain;
  const summary = [
    { term: `Sizi taşıyan: ${strongest.label}`, text: carries ?? strongest.plain, color: '#7FD6CB' },
    ...(differ ? [{ term: `En çok emek isteyen: ${hardest.label}`, text: wears ?? hardest.plain, color: '#F0B088' }] : []),
    { term: 'İlk deneyeceğiniz şey', text: (differ ? hardest : strongest).tip, color: '#F2D680' },
  ];
  // The same contact can speak about two subjects; its sentence is told once.
  const told = new Set<string>([carries, differ ? wears : undefined].filter((line): line is string => Boolean(line)));
  const pick = (lines: Report['themes'][number]['evidence'], sign: 1 | -1) => {
    const chosen = lines.filter((e) => Math.sign(e.tone) === sign && !told.has(e.plain)).slice(0, 2).map((e) => e.plain);
    chosen.forEach((line) => told.add(line));
    return chosen;
  };
  const themes = report.themes.map((t) => ({ ...t, good: pick(t.evidence, 1), hard: pick(t.evidence, -1) }));
  return (
    <>
      <Lead kicker={`${report.nameA} ve ${report.nameB}`} title={report.headline}>
        Altı konuya tek tek baktım. Önce kısa hali:
      </Lead>
      <dl className="space-y-4">
        {summary.map((row) => (
          <div key={row.term} className="border-l-2 pl-4 space-y-0.5" style={{ borderColor: row.color }}>
            <dt className="text-sm font-semibold" style={{ color: row.color }}>{row.term}</dt>
            <dd className="text-base leading-[1.65] text-[#FFF8E3] max-w-prose">{row.text}</dd>
          </div>
        ))}
      </dl>
      {report.notes.map((n) => <Note key={n}>{n}</Note>)}
      <BalanceBars rows={report.themes.map((t) => ({ label: t.label, word: wordOf(t), support: t.support, effort: t.effort }))} />

      {themes.map((t) => (
        <Section key={t.id} title={t.headline}>
          <p className="text-sm font-semibold text-[#B9B2A0]">{t.label}: {wordOf(t)}</p>
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{t.plain}</p>
          {([['İyi gelen', 'text-[#7FD6CB]', t.good], ['Zorlayabilen', 'text-[#F0B088]', t.hard]] as const).map(
            ([title, color, lines]) =>
              lines.length > 0 && (
                <div key={title} className="space-y-1.5">
                  <h4 className={`text-sm font-semibold ${color}`}>{title}</h4>
                  <ul className="space-y-2 text-[15px] leading-[1.65] text-[#E5DFD0] max-w-prose">
                    {lines.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                </div>
              )
          )}
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#F2D680]">Deneyin: </strong>{t.tip}</p>
          <div>
            <More label="Bu yorum neye dayanıyor?">
              {t.evidence.length > 0 ? (
                <ul className="space-y-2">
                  {t.evidence.map((e) => (
                    <li key={`${e.text}|${e.aspectTr}`}>{e.text}: {e.aspectTr} ({e.orb.toFixed(1).replace('.', ',')}°), {e.tone > 0 ? 'kolaylaştırır' : 'emek ister'}</li>
                  ))}
                </ul>
              ) : (
                <p>İki harita arasında bu konuya değen yakın bir açı yok.</p>
              )}
            </More>
          </div>
        </Section>
      ))}

      <Section title="İlişkinizin karakteri">
        <Facts
          items={[
            { term: 'İki haritanın ortası', value: `Güneş ${report.composite.sunSignTr}`, text: `${report.composite.text} ${report.composite.basis}` },
            { term: 'Zamanın ve yerin ortası', value: `Güneş ${report.davison.sunSignTr}`, text: report.davison.text === report.composite.text ? `Aynı sonuç çıktı. ${report.davison.basis}` : `${report.davison.text} ${report.davison.basis}` },
          ]}
        />
      </Section>
      {report.overlays.length > 0 && (
        <div>
          <More label="Birbirinizin hayatında neyi harekete geçiriyorsunuz?">
            <ul className="space-y-2">{report.overlays.map((o) => <li key={o.text}>{o.text}</li>)}</ul>
          </More>
        </div>
      )}
    </>
  );
};
