import React, { useState } from 'react';
import { HORARY_TOPICS, HoraryReport, HoraryTopicId, castHorary, checkQuestion, describeHoraryForAi } from '../../services/analysis/horary';
import { FIELD, More, PRIMARY, Section } from '../ReadingParts';
import { AskRow, Chips, GoOn, Label, Lead, ModuleProps, Note, PlacePicker, Reflect, ShareButton, useDraft } from './shared';

const REFLECT = { for: 'Bu işi ilerletmek için bugün atabileceğin en küçük adım ne?', mixed: 'Karar vermeden önce hangi bilgi eksik?', against: 'Bu olmazsa ikinci yolun ne olur?' };

export const HoraryModule: React.FC<ModuleProps> = ({ input, actions }) => {
  const [question, setQuestion] = useDraft('horary-question', input, '');
  const [topic, setTopic] = useDraft<HoraryTopicId>('horary-topic', input, 'work');
  const [place, setPlace] = useDraft('horary-place', input, input.location);
  const [report, setReport] = useDraft<HoraryReport | null>('horary-report', input, null);
  const [problem, setProblem] = useState<string | null>(null);

  const cast = (e: React.FormEvent) => {
    e.preventDefault();
    const wrong = checkQuestion(question);
    setProblem(wrong);
    if (wrong) return;
    const next = castHorary({ question, topic, askedAt: new Date(), location: place });
    setReport(next);
    actions.onRemember(
      next.question,
      `${next.headline}. ${next.plain} ${next.testimonies.slice(0, 2).map((t) => t.text).join(' ')}`,
      `Soru haritası, ${next.askedAtLocal}, ${next.place}`
    );
  };

  if (!report) {
    return (
      <article className="space-y-9">
        <Lead kicker="Soru haritası" title="Tek bir soru sor, o anın haritası açılsın">
          Aklını gerçekten meşgul eden tek bir konu yaz. Cevap kesin bir evet ya da hayır değil, göstergelerin hangi yöne baktığıdır.
        </Lead>
        <form onSubmit={cast} className="space-y-6">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#D8D2C2]">Soru ne hakkında?</p>
            <Chips label="Soru konusu" items={HORARY_TOPICS} value={topic} onPick={setTopic} />
          </div>
          <Label text="Sorun">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={160} placeholder={HORARY_TOPICS.find((t) => t.id === topic)!.example} className={FIELD} />
          </Label>
          {problem && <p role="alert" className="text-[15px] leading-relaxed text-[#F0B088] max-w-prose">{problem}</p>}
          <PlacePicker label="Şu an neredesin?" value={place} onChange={setPlace} />
          <button type="submit" className={PRIMARY}>Haritayı aç</button>
          <Note>Düğmeye bastığın an ve yazdığın yer haritaya kaydolur. Cevap arşivine eklenir.</Note>
        </form>
      </article>
    );
  }

  const ask = `“${report.question}” diye sordum. Soru haritam ne söylüyor, şimdi ne yapmalıyım?`;
  return (
    <article className="space-y-11">
      <Lead kicker={`“${report.question}”`} title={report.headline}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{report.plain}
      </Lead>
      <Section title="Harita bunu nereden çıkarıyor?">
        <ul className="divide-y divide-[#D4AF37]/16">
          {report.testimonies.map((t) => (
            <li key={t.basis} className="py-3.5 first:pt-0 space-y-1">
              <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">
                <span className="font-semibold text-[#FFF8E3]">{t.lean > 0 ? 'Destekliyor: ' : 'Zorluyor: '}</span>{t.text}
              </p>
              <p className="text-[13px] text-[#9AA2A5]">{t.basis}</p>
            </li>
          ))}
        </ul>
        {report.timing && <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#F2D680]">Süre: </strong>{report.timing}</p>}
      </Section>
      {report.cautions.length > 0 && (
        <Section title="Okurken aklında tut">
          <ul className="space-y-2 text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{report.cautions.map((c) => <li key={c}>{c}</li>)}</ul>
        </Section>
      )}
      <Reflect question={REFLECT[report.lean]} />
      <AskRow question="Bu cevabı benim için yorumla, şimdi ne yapmalıyım?" disabled={actions.isThinking} onAsk={() => actions.onAsk(ask, describeHoraryForAi(report))} />
      <div className="flex flex-wrap gap-2.5">
        <ShareButton
          onClick={() =>
            // The question itself is private; only the leaning goes on the picture.
            actions.onShare({ kind: 'analysis', kicker: `Soru haritam · ${report.topicLabel}`, headline: report.headline, body: report.plain, footerNote: report.askedAtLocal, scene: { type: 'compass', lean: report.lean } })
          }
        />
        <button type="button" onClick={() => { setReport(null); setQuestion(''); }} className="min-h-11 px-4 text-sm font-semibold text-[#F2D680] cursor-pointer">Yeni soru</button>
      </div>
      <div>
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
      <GoOn items={[{ label: 'Aynı konuya kart çek', onClick: () => actions.onOpenTab('tarot') }, { label: 'Arşivde gör', onClick: () => actions.onOpenTab('archive') }]} />
    </article>
  );
};
