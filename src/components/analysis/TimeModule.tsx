import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DatePrecision, EVENT_KINDS, EventKind, LifeEvent, MIN_EVENTS, RectificationResult, rectify } from '../../services/analysis/rectification';
import { FIELD, More, PRIMARY, Section } from '../ReadingParts';
import { TimeCurve } from './AnalysisCharts';
import { Chips, GoOn, Label, Lead, ModuleProps, Note, useDraft } from './shared';

const RANGES = [
  { id: 'all', label: 'Hiç bilmiyorum', from: '00:00', to: '23:59' },
  { id: 'morning', label: 'Sabah', from: '05:00', to: '12:00' },
  { id: 'noon', label: 'Öğleden sonra', from: '12:00', to: '18:00' },
  { id: 'night', label: 'Akşam, gece', from: '18:00', to: '23:59' },
  { id: 'custom', label: 'Saat aralığı yazayım', from: '', to: '' },
] as const;
type RangeId = (typeof RANGES)[number]['id'];

const PRECISION: { id: DatePrecision; label: string }[] = [
  { id: 'day', label: 'Günü belli' },
  { id: 'month', label: 'Ayı belli' },
  { id: 'year', label: 'Yılı belli' },
];

let nextId = 0;
const newEvent = (kind: EventKind): LifeEvent => ({ id: `e${++nextId}`, date: '', precision: 'day', kind, importance: 2 });

const eventDate = (e: LifeEvent) => {
  const [y, m, d] = e.date.split('-');
  if (e.precision === 'year') return y;
  return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', ...(e.precision === 'day' && { day: 'numeric' }) });
};

export const TimeModule: React.FC<ModuleProps> = ({ input, actions }) => {
  const [rangeId, setRangeId] = useDraft<RangeId>('rect-range', input, 'all');
  const [custom, setCustom] = useDraft('rect-custom', input, { from: '08:00', to: '10:00' });
  const [events, setEvents] = useDraft<LifeEvent[]>('rect-events', input, [newEvent('marriage'), newEvent('work'), newEvent('move')]);
  const [result, setResult] = useDraft<{ result: RectificationResult; events: LifeEvent[] } | null>('rect-result', input, null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const edit = (id: string, part: Partial<LifeEvent>) => setEvents(events.map((e) => (e.id === id ? { ...e, ...part } : e)));

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const dated = events.filter((x) => x.date);
    if (dated.length < MIN_EVENTS) return setProblem(`En az ${MIN_EVENTS} olay yaz. Beş ve üzeri daha iyi sonuç verir.`);
    if (dated.some((x) => x.date <= input.birthDate)) return setProblem('Olay tarihleri doğum gününden sonra olmalı.');
    setProblem(null);
    setBusy(true);
    const range = rangeId === 'custom' ? custom : RANGES.find((r) => r.id === rangeId)!;
    // Lets the button show that it is working before the search takes the thread.
    setTimeout(() => {
      setResult({ result: rectify(input, range, dated), events: dated });
      setBusy(false);
    }, 40);
  };

  const uncertain = (
    <p className="border-l-2 border-[#FDA4AF] pl-5 text-[15px] leading-relaxed text-[#EDE7D8] max-w-prose">
      Bu bir tahmindir, doğum saatini kanıtlamaz. Önce doğum belgene, hastane kaydına ve ailene bak.
    </p>
  );

  if (!result) {
    return (
      <article className="space-y-9">
        <Lead kicker="Doğum saati arama" title="Hayatındaki tarihler saati daraltabilir">
          Bildiğin birkaç önemli olayı yaz. Hangi doğum saatlerinin bu olaylara daha iyi uyduğunu birlikte arayalım.
        </Lead>
        {uncertain}
        <form onSubmit={run} className="space-y-8">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#D8D2C2]">Doğduğun saat hakkında ne biliyorsun?</p>
            <Chips label="Saat aralığı" items={RANGES.map(({ id, label }) => ({ id, label }))} value={rangeId} onPick={setRangeId} />
            {rangeId === 'custom' && (
              <div className="grid grid-cols-2 gap-3">
                <Label text="En erken"><input type="time" required value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={FIELD} /></Label>
                <Label text="En geç"><input type="time" required value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={FIELD} /></Label>
              </div>
            )}
          </div>
          <div className="space-y-6">
            {events.map((ev, i) => (
              <fieldset key={ev.id} className="space-y-3 border-t border-[#D4AF37]/20 pt-4">
                <legend className="sr-only">{i + 1}. olay</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Label text={`${i + 1}. olay`}>
                    <select value={ev.kind} onChange={(e) => edit(ev.id, { kind: e.target.value as EventKind })} className={`${FIELD} [&>option]:bg-[#0B141A]`}>
                      {EVENT_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                    </select>
                  </Label>
                  <Label text="Tarihi">
                    <input type="date" min={input.birthDate} max={new Date().toISOString().slice(0, 10)} value={ev.date} onChange={(e) => edit(ev.id, { date: e.target.value })} className={FIELD} />
                  </Label>
                </div>
                <Chips label="Tarih ne kadar kesin?" items={PRECISION} value={ev.precision} onPick={(precision) => edit(ev.id, { precision })} />
                <div className="flex items-center justify-between gap-3">
                  <label className="min-h-11 inline-flex items-center gap-2.5 text-sm text-[#D8D2C2] cursor-pointer">
                    <input type="checkbox" checked={ev.importance === 3} onChange={(e) => edit(ev.id, { importance: e.target.checked ? 3 : 2 })} className="w-5 h-5 accent-[#D4AF37]" />
                    Hayatımı çok değiştirdi
                  </label>
                  {events.length > MIN_EVENTS && (
                    <button type="button" aria-label={`${i + 1}. olayı sil`} onClick={() => setEvents(events.filter((x) => x.id !== ev.id))} className="w-11 h-11 grid place-items-center text-[#B9B2A0] hover:text-[#FDA4AF] cursor-pointer"><Trash2 className="w-5 h-5" /></button>
                  )}
                </div>
              </fieldset>
            ))}
            {events.length < 10 && (
              <button type="button" onClick={() => setEvents([...events, newEvent('other')])} className="min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold text-[#F2D680] cursor-pointer"><Plus className="w-4 h-4" /> Olay ekle</button>
            )}
          </div>
          {problem && <p role="alert" className="text-[15px] text-[#FDA4AF]">{problem}</p>}
          <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Saatler taranıyor…' : 'Olası saatleri bul'}</button>
          <Note>Olayların yalnız bu cihazda hesaplanır, kaydedilmez ve gönderilmez.</Note>
        </form>
      </article>
    );
  }

  const { result: r, events: used } = result;
  const best = r.candidates[0];
  return (
    <article className="space-y-11">
      <Lead kicker={`Güven düzeyi: ${r.reliability}`} title={r.reliability === 'düşük' ? 'Tek bir saat öne çıkmıyor' : `Öne çıkan aralık ${best.time} civarı`}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>{r.message}
      </Lead>
      {uncertain}
      <Section title="Saatlere göre uyum">
        <TimeCurve curve={r.curve} marks={r.candidates} />
        <Note>Şans payı {r.chance <= 0.05 ? 'düşük' : r.chance <= 0.2 ? 'orta' : 'yüksek'}. Rastgele tarihlerle 60 kontrol yaptık, {Math.round(r.chance * 60)} tanesi de bu kadar uydu.</Note>
      </Section>
      <Section title="Olası saatler">
        <ol className="divide-y divide-[#D4AF37]/16">
          {r.candidates.map((c, i) => (
            <li key={c.time} className="py-4 first:pt-0">
              <div className="flex items-center justify-between gap-4 pb-3">
                <span className="font-retro text-2xl font-semibold text-[#FFF8E3]">{i + 1}. {c.time}</span>
                <span className="text-right text-sm text-[#D8D2C2]">Yükselen {c.ascendantTr}<br />en iyiye göre {Math.round(c.relative * 100)}/100</span>
              </div>
              <More label="Hangi olayla eşleşti?">
                <ul className="space-y-3">
                  {c.matches.map((m) => {
                    const ev = used.find((e) => e.id === m.eventId)!;
                    return (
                      <li key={m.eventId}>
                        <span className="block text-sm font-semibold text-[#F2D680]">{EVENT_KINDS.find((k) => k.id === ev.kind)!.label}, {eventDate(ev)}</span>
                        {m.text}
                      </li>
                    );
                  })}
                </ul>
              </More>
            </li>
          ))}
        </ol>
      </Section>
      {r.ascendants.length > 1 && (
        <Note>Aradığın aralıkta {r.ascendants.length} farklı yükselen burç geçiyor: {r.ascendants.join(', ')}. Hangisinin seni anlattığını da düşün.</Note>
      )}
      <button type="button" onClick={() => setResult(null)} className="min-h-11 text-[15px] font-semibold text-[#F2D680] cursor-pointer">Olayları düzenle</button>
      <GoOn items={[{ label: 'Haritana bak', onClick: () => actions.onOpenTab('stage') }, { label: 'Yaşam döngülerin', onClick: () => actions.onOpenModule('cycles') }]} />
    </article>
  );
};
