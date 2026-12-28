import React from 'react';
import type { BondTone, RelationshipReport as Report } from '../../services/analysis/relationship';
import { Facts, More, Section } from '../ReadingParts';
import { BalanceBars } from './AnalysisCharts';
import { Lead, Note } from './shared';

const WORD: Record<BondTone, string> = { easy: 'kolay', mixed: 'inişli çıkışlı', effort: 'emek ister', faint: 'sessiz' };

export function bondHighlights(report: Report) {
  const themes = report.themes.filter((t) => t.id !== 'friction');
  const strongest = [...themes].sort((a, b) => b.support - b.effort - (a.support - a.effort))[0];
  const hardest = [...themes].sort((a, b) => b.effort - b.support - (a.effort - a.support))[0];
  return { strongest, hardest };
}

/** What two charts say about each other. Shown to both sides of an invitation as well. */
export const RelationshipReport: React.FC<{ report: Report }> = ({ report }) => {
  const { strongest, hardest } = bondHighlights(report);
  return (
    <>
      <Lead kicker={`${report.nameA} ve ${report.nameB}`} title={report.headline}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>
        En güçlü yanınız {strongest.label.toLocaleLowerCase('tr-TR')}. {hardest.id !== strongest.id && `En çok emek isteyen yanınız ${hardest.label.toLocaleLowerCase('tr-TR')}.`}
      </Lead>
      {report.notes.map((n) => <Note key={n}>{n}</Note>)}
      <BalanceBars rows={report.themes.map((t) => ({ label: t.label, word: t.id === 'friction' ? { easy: 'düşük', mixed: 'orta', effort: 'yüksek', faint: 'düşük' }[t.tone] : WORD[t.tone], support: t.support, effort: t.effort }))} />

      {report.themes.map((t) => (
        <Section key={t.id} title={t.headline}>
          <p className="text-sm text-[#B9B2A0]">{t.label}</p>
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{t.plain}</p>
          <ul className="space-y-1.5 text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
            {[t.evidence.find((e) => e.tone > 0), t.evidence.find((e) => e.tone < 0)].map((e) => e && (
              <li key={e.plain}><strong className={e.tone > 0 ? 'text-[#7FD6CB]' : 'text-[#F0B088]'}>{e.tone > 0 ? 'Kolay yan: ' : 'Dikkat: '}</strong>{e.plain}</li>
            ))}
          </ul>
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#F2D680]">Ne yapabilirsiniz? </strong>{t.tip}</p>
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

      <Section title="İlişkinin kendi haritası">
        <Facts
          items={[
            { term: 'Kompozit, orta nokta haritası', value: `Güneş ${report.composite.sunSignTr}`, text: `${report.composite.text} ${report.composite.basis}` },
            { term: 'Davison, zamanın ve yerin ortası', value: `Güneş ${report.davison.sunSignTr}`, text: `${report.davison.text} ${report.davison.basis}` },
          ]}
        />
      </Section>
      {report.overlays.length > 0 && (
        <div>
          <More label="Birbirinizin hayatında nereye dokunuyorsunuz?">
            <ul className="space-y-2">{report.overlays.map((o) => <li key={o.text}>{o.text}</li>)}</ul>
          </More>
        </div>
      )}
    </>
  );
};
