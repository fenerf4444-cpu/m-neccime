import React, { useMemo, useState } from 'react';
import { HORARY_TOPICS, HoraryReport, HoraryTopicId, castHorary, describeHoraryForAi, detectTopic, readQuestions } from '../../services/analysis/horary';
import { natalViewOf } from '../../services/analysis/horaryVoice';
import { areaOfHouse } from '../../services/analysis/lifeAreas';
import { getYearMap } from '../../services/analysis/yearMap';
import { FIELD, More, PRIMARY, Section } from '../ReadingParts';
import { BalanceBars } from './AnalysisCharts';
import { AskRow, Chips, GoOn, Label, Lead, ModuleProps, Moments, Note, PlacePicker, Reflect, ShareButton, useDraft } from './shared';

const REFLECT = { for: 'Bu işi ilerletmek için bugün atabileceğin en küçük adım ne?', mixed: 'Karar vermeden önce hangi bilgi eksik?', against: 'Bu olmazsa ikinci yolun ne olur?' };
const LEAN = { for: 'destek ağır basıyor', mixed: 'ortada', against: 'dikkat ağır basıyor' };
const houseOf = (id: HoraryTopicId) => HORARY_TOPICS.find((t) => t.id === id)!.house;

/** One answered question: the leaning, the story behind it, and what the birth chart adds. */
const Answer: React.FC<{ report: HoraryReport; many: boolean; first?: HoraryReport } & Pick<ModuleProps, 'input' | 'dossier' | 'actions'>> = ({ report, many, first, input, dossier, actions }) => {
  const house = houseOf(report.topicId);
  // Questions asked together share one chart: what the first answer already said is not said again.
  const story = report.story.filter((s) => !first?.story.some((x) => x.text === s.text && x.basis === s.basis));
  const cautions = report.cautions.filter((c) => !first?.cautions.includes(c));
  // A lost key is not a subject of the birth chart or of the year.
  const personal = report.topicId !== 'lost';
  const natal = useMemo(() => (personal ? natalViewOf(dossier, house) : null), [personal, dossier, house]);
  const theme = useMemo(
    () => (personal ? getYearMap(input, dossier).themes.find((t) => t.id === areaOfHouse(house).id) : undefined),
    [personal, input, dossier, house]
  );
  const ask = `“${report.question}” diye sordum. Soru haritam ne söylüyor, şimdi ne yapmalıyım?`;
  return (
    <div className="space-y-9">
      <Lead kicker={many ? `${report.topicLabel} · “${report.question}”` : `“${report.question}”`} title={report.headline}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{report.plain}
      </Lead>
      <div className="border-l-2 border-[#7FD6CB] pl-5 space-y-1">
        <p className="text-sm font-semibold text-[#7FD6CB]">Ne yapabilirsin?</p>
        <p className="font-retro text-xl leading-snug text-[#FFF8E3] max-w-prose">{report.step}</p>
      </div>
      <BalanceBars rows={[{ label: 'Haritanın dengesi', word: LEAN[report.lean], support: report.support, effort: report.effort }]} />
      {(story.length > 0 || report.timing) && <Section title={first ? 'Bu soruda farklı olan' : 'Harita ne anlatıyor?'}>
        <dl className="divide-y divide-[#D4AF37]/16">
          {story.map((s) => (
            <div key={s.title} className="py-3.5 first:pt-0 space-y-1">
              <dt className="text-sm font-semibold text-[#F2D680]">{s.title}</dt>
              <dd className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{s.text}</dd>
              <dd className="text-[13px] text-[#9AA2A5]">{s.basis}</dd>
            </div>
          ))}
        </dl>
        {report.timing && <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#F2D680]">Süre: </strong>{report.timing}</p>}
      </Section>}
      {(natal || theme) && (
        <Section title="Kendi haritan bu konuda ne diyor?">
          {natal && (
            <div className="space-y-1">
              <p className="text-base leading-relaxed text-[#EDE7D8] max-w-prose">{natal.text}</p>
              <p className="text-[13px] text-[#9AA2A5]">{natal.basis}</p>
            </div>
          )}
          {theme && theme.moments.length > 0 && <Moments items={theme.moments} />}
        </Section>
      )}
      {cautions.length > 0 && (
        <Section title="Okurken aklında tut">
          <ul className="space-y-2 text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{cautions.map((c) => <li key={c}>{c}</li>)}</ul>
        </Section>
      )}
      <div>
        <More label="Hangi işaretler sayıldı?">
          <ul className="space-y-3">
            {report.testimonies.map((t) => (
              <li key={t.basis}>
                <strong>{t.lean > 0 ? 'Destekliyor: ' : 'Zorluyor: '}</strong>{t.text}
                <span className="block text-[13px] text-[#9AA2A5]">{t.basis}</span>
              </li>
            ))}
          </ul>
        </More>
        <More label="Haritanın ayrıntıları">
          <ul className="space-y-2">
            <li>Sorulduğu an: {report.askedAtLocal}, {report.place} (UTC {report.askedAtUtc.slice(0, 16).replace('T', ' ')})</li>
            <li>Yükselen: {report.chart.ascendant.sign.nameTr} {Math.floor(report.chart.ascendant.tropicalLongitude % 30)}°</li>
            <li>Seni anlatan: {report.asker.planetTr}, {report.asker.signTr} burcunda, {report.asker.house}. evde</li>
            <li>Konuyu anlatan ({report.matter.ofHouse}. ev): {report.matter.planetTr}, {report.matter.signTr} burcunda, {report.matter.house}. evde</li>
            <li>Ay {report.moon.signTr} burcunda. Son açısı: {report.moon.last ?? 'yok'}. Sıradaki açısı: {report.moon.next ?? 'yok, boşlukta'}</li>
          </ul>
        </More>
        <More label="Hangi kurallar kullanıldı?"><ul className="space-y-2">{report.rules.map((r) => <li key={r}>{r}</li>)}</ul></More>
      </div>
      <Reflect question={REFLECT[report.lean]} />
      <AskRow
        question="Bu cevabı benim için yorumla, şimdi ne yapmalıyım?"
        disabled={actions.isThinking}
        onAsk={() => actions.onAsk(ask, [describeHoraryForAi(report), natal && `- Doğum haritası: ${natal.basis}. ${natal.text}`].filter(Boolean).join('\n'))}
      />
      <ShareButton
        onClick={() =>
          // The question itself is private; only the leaning goes on the picture.
          actions.onShare({ kind: 'analysis', kicker: `Soru haritam · ${report.topicLabel}`, headline: report.headline, body: `${report.plain} ${report.step}`, footerNote: report.askedAtLocal, scene: { type: 'compass', lean: report.lean } })
        }
      />
    </div>
  );
};

export const HoraryModule: React.FC<ModuleProps> = ({ input, dossier, actions }) => {
  const [question, setQuestion] = useDraft('horary-question', input, '');
  const [topic, setTopic] = useDraft<HoraryTopicId | undefined>('horary-topic', input, undefined);
  const [place, setPlace] = useDraft('horary-place', input, input.location);
  const [result, setResult] = useDraft<{ reports: HoraryReport[]; note?: string } | null>('horary-result', input, null);
  const [problem, setProblem] = useState<string | null>(null);
  const guessed = topic ?? detectTopic(question);

  const cast = (e: React.FormEvent) => {
    e.preventDefault();
    const read = readQuestions(question, topic);
    setProblem('problem' in read ? read.problem : null);
    if ('problem' in read) return;
    const askedAt = new Date();
    const reports = read.questions.map((q) => castHorary({ question: q.text, topic: q.topic, askedAt, location: place }));
    setResult({ reports, note: read.note });
    actions.onRemember(
      reports.map((r) => r.question).join(' '),
      reports.map((r) => `${reports.length > 1 ? `${r.topicLabel}: ` : ''}${r.headline}. ${r.plain} ${r.step}`).join('\n\n'),
      `Soru haritası, ${reports[0].askedAtLocal}, ${reports[0].place}`
    );
  };

  if (!result) {
    return (
      <article className="space-y-9">
        <Lead kicker="Soru haritası" title="Aklındakini sor, o anın haritası açılsın">
          İçinden geldiği gibi yaz. Birden çok sorun varsa hepsini yazabilirsin. Harita hangi yönün ağır bastığını gösterir.
        </Lead>
        <form onSubmit={cast} className="space-y-6">
          <Label text="Sorun">
            <textarea
              value={question}
              onChange={(e) => { setQuestion(e.target.value); setProblem(null); }}
              rows={4}
              maxLength={400}
              placeholder={HORARY_TOPICS.find((t) => t.id === (guessed ?? 'work'))!.example}
              className={`${FIELD.replace('h-14', 'min-h-32').replace('rounded-full', 'rounded-3xl')} py-4 leading-relaxed resize-none [field-sizing:content]`}
            />
          </Label>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#D8D2C2]">{!topic && guessed ? 'Konuyu yazdığından anladım. Yanlışsa değiştir.' : 'Soru ne hakkında?'}</p>
            <Chips label="Soru konusu" items={HORARY_TOPICS} value={guessed} onPick={setTopic} />
          </div>
          {problem && <p role="alert" className="text-[15px] leading-relaxed text-[#F0B088] max-w-prose">{problem}</p>}
          <PlacePicker label="Şu an neredesin?" value={place} onChange={setPlace} />
          <button type="submit" className={PRIMARY}>Haritayı aç</button>
          <Note>Düğmeye bastığın an ve yazdığın yer haritaya kaydolur. Cevap arşivine eklenir.</Note>
        </form>
      </article>
    );
  }

  return (
    <article className="space-y-11">
      {result.note && <Note>{result.note}</Note>}
      {result.reports.map((r, i) => (
        <div key={r.topicId} className={i > 0 ? 'border-t border-[#D4AF37]/25 pt-11' : undefined}>
          <Answer report={r} many={result.reports.length > 1} first={i > 0 ? result.reports[0] : undefined} input={input} dossier={dossier} actions={actions} />
        </div>
      ))}
      <button type="button" onClick={() => { setResult(null); setQuestion(''); setTopic(undefined); }} className={PRIMARY}>Yeni soru sor</button>
      <GoOn items={[{ label: 'Aynı konuya kart çek', onClick: () => actions.onOpenTab('tarot') }, { label: 'Arşivde gör', onClick: () => actions.onOpenTab('archive') }]} />
    </article>
  );
};
