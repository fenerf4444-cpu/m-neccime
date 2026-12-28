import type { BirthInput } from '../types';
import { generateWesternChart } from './astronomyEngine';
import { rankDays, type Expectation } from './dailyPulseEngine';
import { pickChannel } from './notesChannel';

/** One short note a day, written ahead on the device so it can arrive while the app is closed. */

export interface DailyNote {
  /** Milliseconds. */
  at: number;
  title: string;
  body: string;
}

export const NOTE_HOURS = [8, 9, 12, 20];
const NOTE_DAYS = 14;
/** From this hour on, the note tells about the next day. */
const EVENING = 18;

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function buildDailyNotes({ input, from, days, hour, dueDates = [] }: {
  input: BirthInput;
  from: Date;
  days: number;
  hour: number;
  /** Days (YYYY-MM-DD) on which a prediction the person follows is due. */
  dueDates?: string[];
}): DailyNote[] {
  const ahead = hour >= EVENING ? 1 : 0;
  const firstAt = new Date(from.getFullYear(), from.getMonth(), from.getDate(), hour);
  if (firstAt <= from) firstAt.setDate(firstAt.getDate() + 1);
  const dayAt = (i: number) => new Date(firstAt.getFullYear(), firstAt.getMonth(), firstAt.getDate() + i, hour);
  const chart = { westernChart: generateWesternChart(input), isTimeApproximate: Boolean(input.timeUnknown) };
  const ranked = rankDays(chart, new Date(firstAt.getFullYear(), firstAt.getMonth(), firstAt.getDate() + ahead), days);

  const told: string[] = [];
  return ranked.map((events, i) => {
    const at = dayAt(i).getTime();
    const day = ahead ? 'Yarın' : 'Bugün';
    // The due prediction is not named: anyone can read a locked screen.
    if (dueDates.includes(isoOf(dayAt(i)))) {
      return { at, title: 'Takip ettiğin tahminin günü geldi', body: 'Oldu mu, olmadı mı? Gir, işaretle.' };
    }
    // Not what is almost over when the note comes, nor what passes while the person sleeps.
    const waking = new Date(at).setHours(24 * ahead + 9, 0, 0, 0);
    const left = events.filter((e) => e.end > Math.max(at + 3_600_000, waking + 3_600_000));
    const lastTold = (e: Expectation) => told.lastIndexOf(e.text);
    // Among the strongest few, the one that was told longest ago.
    const event = [...left.slice(0, 5)].sort((a, b) => lastTold(a) - lastTold(b))[0];
    if (!event) return { at, title: `${day} sakin bir gün`, body: 'Haritana değen güçlü bir etki yok. Yarım kalan işlerin için uygun.' };
    const goesOn = told.at(-1) === event.text;
    told.push(event.text);
    const hours = goesOn ? 'Aynı konu sürüyor. ' : event.when === 'Gün boyu' ? '' : `${event.when} arası: `;
    return { at, title: `${day}: ${event.area}`, body: `${hours}${event.text}` };
  });
}

const SETTINGS_KEY = 'muneccime_daily_notes_v1';

export interface NoteSettings {
  on: boolean;
  hour: number;
  /** Whose notes they are. */
  name: string;
  /** What was handed over last, so opening the app again does not send the same. */
  sent?: string;
  /** The offer on the first page was turned down. */
  dismissed?: boolean;
}

export function loadNoteSettings(): NoteSettings {
  const fallback: NoteSettings = { on: false, hour: 9, name: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return { ...fallback, ...saved, hour: NOTE_HOURS.includes(saved.hour) ? saved.hour : 9 };
  } catch {
    return fallback;
  }
}

export function saveNoteSettings(settings: NoteSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Asked again next time.
  }
}

const nameOf = (input: BirthInput) => input.name.trim().toLocaleLowerCase('tr-TR');

/** A corrected name keeps its notes; without this they would stop as if another chart were open. */
export function renameNotesOwner(from: BirthInput, to: BirthInput): void {
  const settings = loadNoteSettings();
  if (settings.name && settings.name === nameOf(from)) saveNoteSettings({ ...settings, name: nameOf(to) });
}

const signature = (input: BirthInput, hour: number, dueDates: string[]) =>
  [isoOf(new Date()), input.name, input.birthDate, input.birthTime, Boolean(input.timeUnknown), input.location.latitude, input.location.longitude, hour, ...dueDates].join('|');

const notesFor = (input: BirthInput, hour: number, dueDates: string[]) =>
  buildDailyNotes({ input, from: new Date(), days: NOTE_DAYS, hour, dueDates });

/** Asks the phone for permission, so it has to be called from a tap. */
export async function turnOnDailyNotes(input: BirthInput, hour: number, dueDates: string[]): Promise<void> {
  await pickChannel().enable(notesFor(input, hour, dueDates));
  saveNoteSettings({ ...loadNoteSettings(), on: true, hour, name: nameOf(input), sent: signature(input, hour, dueDates) });
}

export async function turnOffDailyNotes(): Promise<void> {
  const settings = loadNoteSettings();
  if (!settings.on) return;
  await pickChannel().disable();
  saveNoteSettings({ ...settings, on: false, sent: undefined });
}

/** Writes the next two weeks again when the app is opened. Looking at a friend's chart changes nothing. */
export async function refreshDailyNotes(input: BirthInput, dueDates: string[]): Promise<void> {
  const settings = loadNoteSettings();
  if (!settings.on || settings.name !== nameOf(input)) return;
  const sent = signature(input, settings.hour, dueDates);
  if (settings.sent === sent) return;
  const channel = pickChannel();
  if ((await channel.state()) === 'denied') {
    saveNoteSettings({ ...settings, on: false, sent: undefined });
    return;
  }
  await channel.update(notesFor(input, settings.hour, dueDates));
  if (loadNoteSettings().on) saveNoteSettings({ ...loadNoteSettings(), sent });
}
