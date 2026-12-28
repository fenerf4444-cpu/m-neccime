import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BirthInput } from '../src/types';

const channel = vi.hoisted(() => ({ state: vi.fn(async () => 'on'), enable: vi.fn(async () => undefined), update: vi.fn(async () => undefined), disable: vi.fn(async () => undefined) }));
vi.mock('../src/services/notesChannel', () => ({ pickChannel: () => channel }));

import { buildDailyNotes, loadNoteSettings, refreshDailyNotes, turnOffDailyNotes, turnOnDailyNotes } from '../src/services/dailyNotes';

const input: BirthInput = {
  name: 'Deniz Kaya', birthDate: '1991-05-12', birthTime: '07:15',
  location: { city: 'İzmir', country: 'Türkiye', latitude: 38.42, longitude: 27.14, timezone: 3, timeZoneId: 'Europe/Istanbul' },
  houseSystem: 'placidus', ayanamsa: 'lahiri',
};
const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.clearAllMocks();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

describe('Daily notes', () => {
  const from = new Date(2026, 11, 28, 11, 40);

  it('writes one possibility a day at the chosen hour', () => {
    const notes = buildDailyNotes({ input, from, days: 14, hour: 9 });
    expect(notes).toHaveLength(14);
    expect(notes.map((n) => new Date(n.at).getDate())).toEqual([29, 30, 31, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const n of notes) {
      expect(new Date(n.at).getHours()).toBe(9);
      expect(n.title).toMatch(/^Bugün/);
      expect(n.body).toMatch(/(ebilir|abilir|uygun)(sin)?\.$/);
      // A locked phone shows this to anyone.
      expect(`${n.title} ${n.body}`).not.toContain('Deniz');
    }
    expect(new Set(notes.map((n) => n.body)).size).toBeGreaterThan(9);
  });

  it('starts today when the hour is still ahead and tells about tomorrow in the evening', () => {
    const notes = buildDailyNotes({ input, from, days: 3, hour: 20, dueDates: ['2026-12-29'] });
    expect(new Date(notes[0].at).getDate()).toBe(28);
    expect(notes[0].title).toMatch(/^Yarın/);
    expect(notes[1].title).toBe('Takip ettiğin tahminin günü geldi');
  });

  it('is renewed only when something changed, and only for its owner', async () => {
    await turnOnDailyNotes(input, 9, []);
    expect(channel.enable).toHaveBeenCalledOnce();
    await refreshDailyNotes(input, []);
    await refreshDailyNotes({ ...input, name: 'Bir Arkadaş' }, []);
    expect(channel.update).not.toHaveBeenCalled();
    await refreshDailyNotes(input, ['2027-01-05']);
    expect(channel.update).toHaveBeenCalledOnce();
    await refreshDailyNotes({ ...input, timeUnknown: true }, ['2027-01-05']);
    expect(channel.update).toHaveBeenCalledTimes(2);
    await turnOffDailyNotes();
    expect(channel.disable).toHaveBeenCalledOnce();
    expect(loadNoteSettings().on).toBe(false);
    await refreshDailyNotes(input, ['2027-01-06']);
    expect(channel.update).toHaveBeenCalledTimes(2);
  });

  it('stays off when the phone refuses', async () => {
    channel.enable.mockRejectedValueOnce(new Error('izin yok'));
    await expect(turnOnDailyNotes(input, 9, [])).rejects.toThrow('izin yok');
    expect(loadNoteSettings().on).toBe(false);
  });
});
