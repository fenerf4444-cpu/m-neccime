import React, { useMemo, useState } from 'react';
import type { BirthInput } from '../../types';
import { buildRelationship, describeRelationshipForAi, type BondTone } from '../../services/analysis/relationship';
import { Facts, More, PRIMARY, Section } from '../ReadingParts';
import { BalanceBars } from './AnalysisCharts';
import { AskRow, Chips, GoOn, Lead, ModuleProps, Note, PersonDraft, PersonFields, Reflect, ShareButton, emptyPerson, toBirthInput, useDraft } from './shared';

const WORD: Record<BondTone, string> = { easy: 'kolay', mixed: 'inişli çıkışlı', effort: 'emek ister', faint: 'sessiz' };
const QUESTION = 'İlişkimizde en güçlü yanımız ne ve en çok hangi konuda emek vermeliyiz?';

export const RelationshipModule: React.FC<ModuleProps> = ({ input, people, actions }) => {
  const [draft, setDraft] = useDraft<PersonDraft>('partner', input, emptyPerson(input.location));
  const [other, setOther] = useDraft<BirthInput | null>('partner-result', input, null);
  const [picked, setPicked] = useState<string>();
  const report = useMemo(() => (other ? buildRelationship(input, other) : null), [input, other]);
  const others = people.filter((p) => !(p.input.name === input.name && p.input.birthDate === input.birthDate));

  if (!report) {
    return (
      <article className="space-y-9">
        <Lead kicker="İlişki analizi" title="İki haritayı yan yana koy">
          Eşin, sevgilin, arkadaşın ya da ailenden biri olabilir. Tek bir uyum yüzdesi yerine altı ayrı konuyu göreceksin.
        </Lead>
        {others.length > 0 && (
          <Section title="Kayıtlı kişilerin">
            <Chips
              label="Kayıtlı kişiler"
              items={others.map((p) => ({ id: p.id, label: p.input.name }))}
              value={picked}
              onPick={(id) => {
                setPicked(id);
                setOther(others.find((p) => p.id === id)!.input);
              }}
            />
          </Section>
        )}
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setOther(toBirthInput(draft, 'O'));
          }}
        >
          <PersonFields value={draft} onChange={setDraft} nameLabel="Adı" />
          <button type="submit" className={PRIMARY}>İlişkimizi göster</button>
          <Note>Bu kişinin bilgileri kaydedilmez, sayfayı kapatınca silinir. Müneccime’ye soru sorarsan adı ve hesap sonuçları cevap için gönderilir.</Note>
        </form>
      </article>
    );
  }

  const strongest = [...report.themes].filter((t) => t.id !== 'friction').sort((a, b) => b.support - b.effort - (a.support - a.effort))[0];
  const hardest = report.themes.filter((t) => t.id !== 'friction').sort((a, b) => b.effort - b.support - (a.effort - a.support))[0];

  return (
    <article className="space-y-11">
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
              <li key={e.plain}><strong className={e.tone > 0 ? 'text-[#6EE7B7]' : 'text-[#FDA4AF]'}>{e.tone > 0 ? 'Kolay yan: ' : 'Dikkat: '}</strong>{e.plain}</li>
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
      <Reflect question="Bu ilişkide kendini en rahat hissettiğin an hangisiydi?" />
      <AskRow question={QUESTION} disabled={actions.isThinking} onAsk={() => actions.onAsk(QUESTION, describeRelationshipForAi(report), 'love')} />
      <div className="flex flex-wrap gap-2.5">
        <ShareButton
          onClick={() =>
            // The other person did not agree to be shared, so the picture carries no names.
            actions.onShare({
              kind: 'analysis',
              kicker: 'İlişki haritamız',
              headline: report.headline,
              body: `${strongest.plain} ${hardest.id !== strongest.id ? hardest.tip : ''}`,
              scene: {
                type: 'pair',
                strong: { label: strongest.label, note: 'bizi taşıyor', weight: strongest.support },
                heavy: hardest.id !== strongest.id && hardest.effort > 0 ? { label: hardest.label, note: 'emek istiyor', weight: hardest.effort } : undefined,
              },
            })
          }
        />
        <button type="button" onClick={() => { setPicked(undefined); setOther(null); }} className="min-h-11 px-4 text-sm font-semibold text-[#F2D680] cursor-pointer">Başka birine bak</button>
      </div>
      <Note>Haritalar ilişkinin sonucunu söylemez. Güveni, saygıyı ve güvenliği her zaman yaşadıkların gösterir.</Note>
      <GoOn items={[{ label: 'İlişki için kart çek', onClick: () => actions.onOpenTab('tarot') }, { label: 'Ünlü ikizin', onClick: () => actions.onOpenTab('magazine') }, { label: 'Bu yıl aşkta ne var?', onClick: () => actions.onOpenModule('year') }]} />
    </article>
  );
};
