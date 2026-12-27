import React, { useMemo, useState } from 'react';
import { ageOn, buildChildReport } from '../../services/analysis/childChart';
import { More, PRIMARY, Section } from '../ReadingParts';
import { GoOn, Lead, ModuleProps, Note, PersonDraft, PersonFields, Reflect, emptyPerson, toBirthInput } from './shared';

/** Plain component state on purpose: a child's data is gone as soon as this page is left. */
export const ChildModule: React.FC<ModuleProps> = ({ input, actions }) => {
  const [draft, setDraft] = useState<PersonDraft>(() => emptyPerson(input.location));
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [shown, setShown] = useState<PersonDraft | null>(null);
  const report = useMemo(() => (shown ? buildChildReport(toBirthInput(shown, 'Çocuğun')) : null), [shown]);

  if (!report) {
    return (
      <article className="space-y-9">
        <Lead kicker="Çocuk haritası" title="Çocuğunun ihtiyacını birlikte okuyalım">
          Bu bölüm anne, baba ve veliler içindir. Çocuğuna etiket koymaz, geleceğini söylemez. Onu daha iyi dinlemen için küçük öneriler verir.
        </Lead>
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            const tooOld = ageOn(draft.birthDate, new Date()) >= 18;
            setProblem(tooOld ? 'Bu bölüm 18 yaşından küçükler içindir. Yetişkinler için kendi profilini açabilirsin.' : null);
            if (!tooOld) setShown(draft);
          }}
        >
          <PersonFields value={draft} onChange={setDraft} nameLabel="Adı ya da takma adı" />
          <label className="flex items-start gap-3 text-[15px] leading-relaxed text-[#E5DFD0] cursor-pointer">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-5 h-5 shrink-0 accent-[#D4AF37]" />
            Bu çocuğun annesi, babası ya da yasal velisiyim.
          </label>
          {problem && <p role="alert" className="text-[15px] text-[#F0B088]">{problem}</p>}
          <button type="submit" className={PRIMARY}>Haritasını aç</button>
          <Note>Hesap bu cihazda yapılır. Bilgiler kaydedilmez, yapay zekâya gönderilmez, bu sayfadan çıkınca silinir.</Note>
        </form>
      </article>
    );
  }

  return (
    <article className="space-y-11">
      <Lead kicker={`Çocuk haritası · ${report.name}, ${report.age} yaş`} title="Onu anlamak için küçük ipuçları">
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{report.summary}
      </Lead>
      {report.notes.map((n) => <Note key={n}>{n}</Note>)}
      {report.traits.length > 0 && (
        <Section title="Onu farklı kılan">
          <ul className="space-y-4">
            {report.traits.map((t) => (
              <li key={t.basis} className="space-y-1">
                <p className="font-retro text-lg leading-snug text-[#FFF8E3] max-w-prose">{t.text}</p>
                <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{t.tip}</p>
                <p className="text-[13px] text-[#9AA2A5]">{t.basis}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {report.sections.map((s) => (
        <Section key={s.id} title={s.title}>
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{s.text}</p>
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#7FD6CB]">Bunu dene: </strong>{s.tryThis}</p>
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#F0B088]">Bundan kaçın: </strong>{s.avoid}</p>
          <p className="text-[13px] text-[#9AA2A5]">{s.basis}</p>
        </Section>
      ))}
      <Section title={report.talkTitle}>
        <ul className="space-y-2 font-retro text-lg leading-snug text-[#F4EFE0]">{report.talk.map((t) => <li key={t}>“{t}”</li>)}</ul>
      </Section>
      <Reflect question="Bugün onu düzeltmeden, sadece dinlediğin bir an oldu mu?" />
      <div>
        <More label="Bu yazı neyi söylemez?">
          <p>Bir çocuğun zekâsını, sağlığını, mesleğini ya da geleceğini söylemez. Gelişimi ya da ruh hâli seni düşündürüyorsa çocuk doktoruna veya rehber öğretmenine danış.</p>
        </More>
      </div>
      <button type="button" onClick={() => { setShown(null); setDraft(emptyPerson(input.location)); setConsent(false); }} className="min-h-11 text-[15px] font-semibold text-[#F2D680] cursor-pointer">
        Bilgileri sil ve kapat
      </button>
      <GoOn items={[{ label: 'Kendi yıl haritan', onClick: () => actions.onOpenModule('year') }]} />
    </article>
  );
};
