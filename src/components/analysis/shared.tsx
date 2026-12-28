import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BellPlus, Check, Share2 } from 'lucide-react';
import type { BirthInput, FortuneDossier, LocationCoordinates, OracleTimeHorizon, SavedBirthProfile } from '../../types';
import { getActiveAccount } from '../../services/accountStorage';
import { hapticTick } from '../../services/hapticService';
import {
  PRESET_LOCATIONS,
  formatLocationDisplay,
  resolveTypedLocation,
  searchLocations,
} from '../../services/locationService';
import type { ShareCardPayload } from '../../services/shareCardGenerator';
import type { AreaTheme, YearMonth } from '../../services/analysis/yearMap';
import type { WorkspaceTabId } from '../BottomNavBar';
import { FIELD } from '../ReadingParts';

export type AnalysisModuleId = 'week' | 'month' | 'year' | 'relationship' | 'horary' | 'child' | 'time' | 'cycles' | 'days';

export interface AnalysisActions {
  isThinking: boolean;
  /** `facts` go to the AI only; the chat shows the question alone. */
  onAsk: (question: string, facts: string, horizon?: OracleTimeHorizon) => void;
  onShare: (payload: ShareCardPayload) => void;
  onRemind: (params: { title: string; text: string; date: Date }) => void;
  onOpenTab: (tab: WorkspaceTabId) => void;
  onOpenModule: (module: AnalysisModuleId) => void;
  /** Keeps a horary answer in the archive of this person. */
  onRemember: (question: string, answer: string, basis: string) => void;
}

export interface ModuleProps {
  input: BirthInput;
  dossier: FortuneDossier;
  people: SavedBirthProfile[];
  actions: AnalysisActions;
}

/**
 * What was typed stays while the page is open, so visiting another tab loses nothing. It is
 * tied to the account and the person, and is never written to storage.
 */
const drafts = new Map<string, unknown>();
export function useDraft<T>(name: string, input: BirthInput, initial: T): [T, (next: T) => void] {
  const key = [getActiveAccount() ?? 'guest', input.name, input.birthDate, input.birthTime, name].join('|');
  const [value, setValue] = useState<T>(() => (drafts.has(key) ? (drafts.get(key) as T) : initial));
  return [
    value,
    (next: T) => {
      drafts.set(key, next);
      setValue(next);
    },
  ];
}

export const Lead: React.FC<{ kicker: string; title: string; children?: React.ReactNode }> = ({ kicker, title, children }) => (
  <header className="space-y-3">
    <p className="text-[15px] text-[#B9B2A0]">{kicker}</p>
    <h2 className="font-retro text-[32px] leading-[1.14] font-semibold text-[#FFF8E3] text-balance">{title}</h2>
    {children && <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{children}</p>}
  </header>
);

export const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-sm leading-relaxed text-[#B9B2A0] max-w-prose">{children}</p>
);

export const Reflect: React.FC<{ question: string }> = ({ question }) => (
  <div className="border-l-2 border-[var(--accent)] pl-5 space-y-1.5">
    <p className="text-sm font-semibold text-[var(--accent)]">Kendine sor</p>
    <p className="font-retro text-[19px] leading-snug text-[#F4EFE0] max-w-prose">{question}</p>
  </div>
);

/** The chart in one breath, so it can be skipped or trusted before it is studied. */
export const Takeaway: React.FC<{ easiest?: YearMonth; hardest?: YearMonth }> = ({ easiest, hardest }) => {
  const month = (m: YearMonth) => <strong className="text-[#FFF8E3]">{m.start.toLocaleDateString('tr-TR', { month: 'long' })}</strong>;
  return (
    <>
      {easiest && <>En rahat ayın {month(easiest)}. </>}
      {hardest && <>En çok dikkat isteyen ayın {month(hardest)}. </>}
      Bir aya dokun, gününü gör.
    </>
  );
};

export const Moments: React.FC<{ items: AreaTheme['moments'] }> = ({ items }) => (
  <ul className="space-y-4">
    {items.map((m) => (
      <li key={`${m.topic}|${m.date.getTime()}`} className="grid grid-cols-[4.5rem_1fr] gap-3">
        <span className="pt-1 text-sm font-semibold text-[#F2D680]">{m.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
        <span>
          <span className="block text-[13px] text-[#B9B2A0]">{m.topic}</span>
          <span className="block font-retro text-lg leading-snug font-semibold text-[#FFF8E3]">{m.what}</span>
          <span className="block text-[15px] leading-relaxed text-[#E5DFD0]">{m.act}</span>
        </span>
      </li>
    ))}
  </ul>
);

/** One finished question that carries the calculated facts into the chat. */
export const AskRow: React.FC<{ question: string; disabled: boolean; onAsk: () => void }> = ({ question, disabled, onAsk }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onAsk}
    className="group w-full min-h-11 py-2 flex items-center justify-between gap-3 text-left border-y border-[#D4AF37]/25 cursor-pointer disabled:opacity-45"
  >
    <span>
      <span className="block text-[13px] text-[#9AA2A5]">Müneccime’ye sor</span>
      <span className="font-retro text-[15px] leading-snug text-[#F2D680]">{question}</span>
    </span>
    <ArrowRight className="w-5 h-5 shrink-0 text-[#F2D680] transition-transform group-hover:translate-x-1" />
  </button>
);

const QUIET = 'min-h-11 px-3.5 rounded-full border border-[#D4AF37]/35 text-sm font-semibold text-[#F2D680] hover:border-[#D4AF37]/70 cursor-pointer inline-flex items-center gap-2';

export const ShareButton: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label = 'Görsel paylaş' }) => (
  <button type="button" onClick={onClick} className={QUIET}>
    <Share2 className="w-4 h-4" /> {label}
  </button>
);

export const RemindButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={done}
      onClick={() => {
        hapticTick();
        onClick();
        setDone(true);
      }}
      className={QUIET}
    >
      {done ? <Check className="w-4 h-4" /> : <BellPlus className="w-4 h-4" />}
      {done ? 'Hatırlatıcı kuruldu' : 'Bana hatırlat'}
    </button>
  );
};

/** Where the same subject goes on in the rest of the app. */
export const GoOn: React.FC<{ items: { label: string; onClick: () => void }[] }> = ({ items }) => (
  <nav aria-label="Buradan devam et" className="space-y-1">
    <p className="text-sm font-semibold text-[#B9B2A0]">Buradan devam et</p>
    <div className="flex flex-wrap gap-x-6">
      {items.map((i) => (
        <button key={i.label} type="button" onClick={i.onClick} className="min-h-11 inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#F2D680] cursor-pointer">
          {i.label} <ArrowRight className="w-4 h-4" />
        </button>
      ))}
    </div>
  </nav>
);

export const Label: React.FC<{ text: string; children: React.ReactNode }> = ({ text, children }) => (
  <label className="block space-y-1.5">
    <span className="block text-sm font-semibold text-[#D8D2C2]">{text}</span>
    {children}
  </label>
);

export const Chips = <T extends string>({
  label,
  items,
  value,
  onPick,
}: {
  label: string;
  items: { id: T; label: string }[];
  value: T | undefined;
  onPick: (id: T) => void;
}) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {items.map((i) => (
      <button
        key={i.id}
        type="button"
        aria-pressed={value === i.id}
        onClick={() => {
          hapticTick();
          onPick(i.id);
        }}
        className={`min-h-11 px-4 rounded-full text-sm font-semibold cursor-pointer transition-colors ${
          value === i.id ? 'bg-[#D4AF37] text-[#060A0E]' : 'border border-[#D4AF37]/30 text-[#D8D2C2] hover:border-[#D4AF37]/60'
        }`}
      >
        {i.label}
      </button>
    ))}
  </div>
);

interface PlacePickerProps {
  label: string;
  value: LocationCoordinates;
  onChange: (place: LocationCoordinates) => void;
}

/** Type a place, pick it from the list. Leaving the field with an exact name picks it as well. */
export const PlacePicker: React.FC<PlacePickerProps> = ({ label, value, onChange }) => {
  const [query, setQuery] = useState(formatLocationDisplay(value));
  const [results, setResults] = useState<LocationCoordinates[]>(PRESET_LOCATIONS);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => setQuery(formatLocationDisplay(value)), [value]);

  useEffect(() => {
    if (!open || query === formatLocationDisplay(value) || query.trim().length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const found = await searchLocations(query);
      if (!stale) setResults(found);
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, open, value]);

  const pick = (place: LocationCoordinates) => {
    setError(null);
    setOpen(false);
    setQuery(formatLocationDisplay(place));
    onChange(place);
  };

  const settle = async () => {
    setOpen(false);
    const typed = query.trim();
    if (!typed || typed === formatLocationDisplay(value)) return;
    const parts = typed.replace(/\s*\([^)]*\)\s*$/, '').split(',').map((p) => p.trim()).filter(Boolean);
    const place = parts.length > 1 ? await resolveTypedLocation(value, parts[1], parts[0]) : await resolveTypedLocation(value, parts[0] ?? '');
    if (place) pick(place);
    else setError(`Bu yeri bulamadım. ${value.city ? `Şimdilik ${formatLocationDisplay(value)} kullanılıyor. ` : ''}Listeden seç ya da “İlçe, şehir” yaz.`);
  };

  return (
    <div
      ref={boxRef}
      className="relative"
      onBlur={(e) => {
        if (!boxRef.current?.contains(e.relatedTarget as Node)) void settle();
      }}
    >
      <Label text={label}>
        <input
          value={query}
          onFocus={(e) => {
            setOpen(true);
            e.target.select();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          autoComplete="off"
          className={FIELD}
        />
      </Label>
      {open && results.length > 0 && (
        <ul className="absolute z-30 inset-x-0 mt-1 max-h-60 overflow-y-auto rounded-2xl bg-[#0B141A] border border-[#D4AF37]/35 shadow-2xl">
          {results.map((loc, i) => (
            <li key={`${loc.city}|${loc.district ?? ''}|${i}`}>
              <button type="button" onClick={() => pick(loc)} className="w-full min-h-11 px-5 py-2 text-left text-[15px] text-[#F4EFE0] hover:bg-[#D4AF37]/16 cursor-pointer">
                {formatLocationDisplay(loc)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-[#F0B088]">{error}</p>}
    </div>
  );
};

export interface PersonDraft {
  name: string;
  birthDate: string;
  birthTime: string;
  timeUnknown: boolean;
  location: LocationCoordinates;
}

export const emptyPerson = (location: LocationCoordinates): PersonDraft => ({
  name: '', birthDate: '', birthTime: '', timeUnknown: false, location,
});

export const toBirthInput = (p: PersonDraft, fallbackName: string): BirthInput => ({
  name: p.name.trim() || fallbackName,
  birthDate: p.birthDate,
  birthTime: p.timeUnknown ? '12:00' : p.birthTime,
  location: p.location,
  houseSystem: 'placidus',
  ayanamsa: 'lahiri',
  timeUnknown: p.timeUnknown,
});

export const PersonFields: React.FC<{ value: PersonDraft; onChange: (next: PersonDraft) => void; nameLabel: string }> = ({ value, onChange, nameLabel }) => {
  const set = (part: Partial<PersonDraft>) => onChange({ ...value, ...part });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Label text={nameLabel}>
        <input value={value.name} onChange={(e) => set({ name: e.target.value })} maxLength={40} autoComplete="off" className={FIELD} />
      </Label>
      <Label text="Doğum tarihi">
        <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={value.birthDate} onChange={(e) => set({ birthDate: e.target.value })} className={FIELD} />
      </Label>
      <div className="space-y-1">
        <Label text="Doğum saati">
          <input type="time" required={!value.timeUnknown} disabled={value.timeUnknown} value={value.timeUnknown ? '' : value.birthTime} onChange={(e) => set({ birthTime: e.target.value })} className={`${FIELD} disabled:opacity-40`} />
        </Label>
        <label className="min-h-11 inline-flex items-center gap-2.5 text-sm text-[#D8D2C2] cursor-pointer">
          <input type="checkbox" checked={value.timeUnknown} onChange={(e) => set({ timeUnknown: e.target.checked })} className="w-5 h-5 accent-[#D4AF37]" />
          Saati bilmiyorum
        </label>
      </div>
      <PlacePicker label="Doğum yeri" value={value.location} onChange={(location) => set({ location })} />
    </div>
  );
};
