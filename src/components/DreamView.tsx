import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, Trash2 } from 'lucide-react';
import type { FortuneDossier } from '../types';
import type { ArchiveRecord } from '../services/archiveMemoryService';
import { crisisNote } from '../services/decisionEngine';
import { DREAM_MAX, dreamsOf, readDreamNight, recurringThemes, type DreamNight, type DreamReading } from '../services/dreamService';
import { hapticTick } from '../services/hapticService';
import { formatIsoDateTr, getTodayIsoDate } from '../services/predictionReminderService';
import { MoonDisc } from './MoonDisc';
import { More, PRIMARY, Section } from './ReadingParts';
import { AskRow, Label, Lead, Note, Reflect } from './analysis/shared';

interface DreamViewProps {
  dossier: FortuneDossier;
  records: ArchiveRecord[];
  isThinking: boolean;
  /** Reads the dream and keeps it. `replaces` is the record a second try takes the place of. */
  onTell: (dream: string, night: DreamNight, replaces?: string) => Promise<{ reading: DreamReading; id?: string }>;
  onDelete: (id: string) => void;
  onAsk: (question: string, facts: string) => void;
}

type Shown = { dream: string; night: DreamNight; reading?: DreamReading; id?: string };

/** Drafts survive a visit to another tab, but are never written to storage before the person sends them. */
const drafts = new Map<string, string>();

export const DreamView: React.FC<DreamViewProps> = ({ dossier, records, isThinking, onTell, onDelete, onAsk }) => {
  const today = getTodayIsoDate();
  const draftKey = dossier.personName;
  const [text, setText] = useState(() => drafts.get(draftKey) ?? '');
  const [date, setDate] = useState(today);
  const [shown, setShown] = useState<Shown | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const request = useRef(0);
  const night = useMemo(() => readDreamNight(dossier, date || today), [dossier, date, today]);
  const dreams = useMemo(() => dreamsOf(records), [records]);
  const themes = useMemo(() => recurringThemes(dreams.map((d) => d.question)), [dreams]);
  const isLoading = shown !== null && !shown.reading;
  const crisis = crisisNote(shown?.dream ?? text);

  const write = (next: string) => {
    drafts.set(draftKey, next);
    setText(next);
  };

  const tell = async (dream: string, of: DreamNight, replaces?: string) => {
    hapticTick();
    const mine = ++request.current;
    setShown({ dream, night: of });
    const answer = await onTell(dream, of, replaces);
    if (request.current === mine) setShown({ dream, night: of, ...answer });
  };

  return (
    <article className="max-w-3xl mx-auto px-5 sm:px-2 pt-6 pb-12 space-y-11">
      <div className="flex items-center gap-5">
        <MoonDisc phase={night.phase} large className="w-24 h-24 -ml-2 shrink-0" />
        <Lead kicker="Rüya günlüğü" title="Bu gece ne gördün?" />
      </div>

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const dream = text.trim();
          if (!dream || isLoading) return;
          void tell(dream, night);
          write('');
        }}
      >
        <Label text="Rüyan">
          <textarea
            value={text}
            onChange={(e) => write(e.target.value)}
            maxLength={DREAM_MAX}
            rows={5}
            placeholder="Eski evimizdeydim, kapıyı bulamıyordum…"
            className="w-full px-5 py-4 rounded-3xl bg-[#F4EFE0]/8 text-base leading-relaxed text-[#F4EFE0] placeholder:text-[#9AA2A5] outline-none focus:ring-2 focus:ring-[#D4AF37] resize-none"
          />
        </Label>
        {text.length > DREAM_MAX - 120 && <p className="text-right text-sm text-[#B9B2A0]">{DREAM_MAX - text.length} harf kaldı</p>}
        <Label text="Uyandığın sabah">
          <input
            type="date"
            required
            max={today}
            min="2000-01-01"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-12 px-5 rounded-full bg-[#F4EFE0]/8 text-base text-[#F4EFE0] outline-none focus:ring-2 focus:ring-[#D4AF37]"
          />
        </Label>
        <p className="text-[15px] leading-relaxed text-[#D8D2C2]">
          O gece {night.signTr} burcunda {night.phaseName.split(' · ')[0].toLocaleLowerCase('tr-TR')} vardı.
        </p>
        <button type="submit" disabled={!text.trim() || isLoading} className={PRIMARY}>Rüyamı oku</button>
      </form>

      {crisis && <p role="alert" className="border-l-2 border-[#F0B088] pl-5 text-base leading-[1.7] text-[#FFF8E3]">{crisis}</p>}

      {shown && (
        <section aria-live="polite" className="space-y-5">
          <p className="text-[15px] leading-relaxed text-[#B9B2A0]">“{shown.dream}”</p>
          {shown.reading ? (
            <>
              <p className="font-retro text-[22px] leading-snug text-[#FFF8E3]">{shown.reading.reading}</p>
              {shown.reading.link && <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{shown.reading.link}</p>}
              {shown.reading.question && <Reflect question={shown.reading.question} />}
              {shown.reading.isLocal && (
                <p className="text-sm text-[#B9B2A0]">
                  {shown.reading.notice} Bu okuma o gecenin göğünden hesaplandı, rüyan kaydedildi.{' '}
                  <button type="button" onClick={() => void tell(shown.dream, shown.night, shown.id)} className="min-h-11 font-semibold text-[#F2D680] cursor-pointer">Yeniden dene</button>
                </p>
              )}
              <div>
                <More label="Bu okuma neye dayanıyor?">
                  <ul className="space-y-2">{shown.night.basis.map((b) => <li key={b}>{b}</li>)}</ul>
                </More>
              </div>
            </>
          ) : (
            <div role="status" aria-label="Rüyanı okuyorum" className="space-y-3">
              <span className="reading-shimmer block h-4 w-full rounded-full" />
              <span className="reading-shimmer block h-4 w-4/5 rounded-full" />
            </div>
          )}
        </section>
      )}

      {themes.length > 0 && (
        <Section title="Rüyalarında tekrar edenler">
          <ul className="space-y-3">
            {themes.slice(0, 6).map((t) => (
              <li key={t.label} className="space-y-1.5">
                <span className="flex justify-between gap-4 text-[15px] text-[#EDE7D8]">
                  <span className="font-semibold">{t.label}</span>
                  <span className="text-[#B9B2A0]">{dreams.length} rüyanın {t.count} tanesinde</span>
                </span>
                <span aria-hidden="true" className="block h-1.5 rounded-full bg-[#F4EFE0]/10">
                  <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${(t.count / dreams.length) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <AskRow
            question="Rüyalarım bana ne anlatıyor?"
            disabled={isThinking}
            onAsk={() =>
              onAsk(
                'Rüyalarım bana ne anlatıyor?',
                `KİŞİNİN RÜYA GÜNLÜĞÜ (kendi sözleri, gelecek haberi çıkarma):\n${dreams.slice(0, 8).map((d) => `- ${d.liveSnapshot.isoDate}: ${d.question.slice(0, 240)}`).join('\n')}\nTEKRAR EDENLER: ${themes.map((t) => `${t.label} (${t.count})`).join(', ')}`
              )
            }
          />
        </Section>
      )}

      {dreams.length > 0 && (
        <Section title="Eski rüyaların">
          <ul className="divide-y divide-[#D4AF37]/16 border-y border-[#D4AF37]/16">
            {dreams.map((d) => (
              <li key={d.id}>
                <details className="group">
                  <summary className="min-h-14 py-3 flex items-center gap-3 cursor-pointer list-none">
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm text-[#F2D680]">{formatIsoDateTr(d.liveSnapshot.isoDate)}</span>
                      <span className="block text-base text-[#F4EFE0] truncate group-open:whitespace-normal">{d.question}</span>
                    </span>
                    <ChevronDown aria-hidden="true" className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="pb-4 space-y-2">
                    <p className="whitespace-pre-line text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{d.answer}</p>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirming !== d.id) {
                          setConfirming(d.id);
                          return;
                        }
                        setConfirming(null);
                        if (shown?.id === d.id) setShown(null);
                        onDelete(d.id);
                      }}
                      className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-[#F0B088] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" /> {confirming === d.id ? 'Silmek için bir daha dokun' : 'Bu rüyayı sil'}
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <Note>
        Rüyan arşivine kaydedilir; Google ile girdiysen hesabında da saklanır. Yorum için rüyan ve haritan yapay zekâya gönderilir. Rüyalar gelecekten haber vermez, sana kendini anlatır.
      </Note>
    </article>
  );
};
