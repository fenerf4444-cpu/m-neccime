import React, { useMemo, useState } from 'react';
import type { BirthInput } from '../../types';
import { buildRelationship, describeRelationshipForAi } from '../../services/analysis/relationship';
import { PRIMARY, Section } from '../ReadingParts';
import { InviteLinks } from './InviteLinks';
import { RelationshipReport, bondHighlights } from './RelationshipReport';
import { AskRow, Chips, GoOn, Lead, ModuleProps, Note, PersonDraft, PersonFields, Reflect, ShareButton, emptyPerson, toBirthInput, useDraft } from './shared';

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
        <InviteLinks input={input} onOpen={setOther} />
        <Section title="Bilgilerini sen yaz">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setOther(toBirthInput(draft, 'O'));
          }}
        >
          <PersonFields value={draft} onChange={setDraft} nameLabel="Adı" />
          <button type="submit" className={PRIMARY}>İlişkimizi göster</button>
          <Note>Buraya yazdıkların kaydedilmez, sayfayı kapatınca silinir. Müneccime’ye soru sorarsan adı ve hesap sonuçları cevap için gönderilir.</Note>
        </form>
        </Section>
      </article>
    );
  }

  const { strongest, hardest } = bondHighlights(report);

  return (
    <article className="space-y-11">
      <RelationshipReport report={report} />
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
