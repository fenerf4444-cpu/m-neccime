import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

import {
  declineGuestRecords,
  getPendingGuestRecords,
  moveGuestRecordsToAccount,
  setActiveAccount,
} from '../src/services/accountStorage';
import { loadSavedEnneagram, saveEnneagram } from '../src/services/enneagramEngine';
import {
  createReminderItem,
  loadReminders,
  saveReminders,
} from '../src/services/predictionReminderService';
import {
  loadSavedProfiles,
  replaceSavedProfiles,
  saveBirthProfile,
} from '../src/services/profileStorage';
import { SAMPLE_INPUT } from './fixtures/person';

const person = (name: string) => ({ ...SAMPLE_INPUT, name });
const names = () => loadSavedProfiles().map((p) => p.input.name);
const addReminder = () =>
  saveReminders([
    createReminderItem({
      title: 'Test',
      predictionText: 'Test',
      dueDate: '2030-01-01',
      timeframeLabel: 'Takip',
      source: 'custom',
    }),
  ]);

beforeEach(() => {
  store.clear();
  setActiveAccount(null);
});

describe('account storage', () => {
  it('starts empty and hides the sample charts older versions stored', () => {
    expect(loadSavedProfiles()).toEqual([]);
    store.set(
      'kozmik_portal_profiles_v2',
      JSON.stringify([{ id: 'default-istanbul', createdAt: '', input: person('Harita A') }])
    );
    expect(loadSavedProfiles()).toEqual([]);
  });

  it('never shows one account the records of another', () => {
    setActiveAccount('a');
    saveBirthProfile(person('Ayşe'));
    saveEnneagram(person('Ayşe'), 4, 5);
    addReminder();

    for (const next of [null, 'b']) {
      setActiveAccount(next);
      expect(names()).not.toContain('Ayşe');
      expect(loadSavedEnneagram(person('Ayşe'))).toBeNull();
      expect(loadReminders()).toEqual([]);
      expect(getPendingGuestRecords()).toBeNull();
    }

    setActiveAccount('a');
    expect(names()).toContain('Ayşe');
    expect(loadReminders()).toHaveLength(1);
  });

  it('leaves guest records alone until the account accepts them', () => {
    saveBirthProfile(person('Misafir Kişi'));
    addReminder();
    setActiveAccount('a');
    expect(names()).not.toContain('Misafir Kişi');
    expect(getPendingGuestRecords()).toEqual({ profiles: 1, archive: 0, reminders: 1 });

    declineGuestRecords();
    expect(getPendingGuestRecords()).toBeNull();
    setActiveAccount('b');
    expect(getPendingGuestRecords()).not.toBeNull();
  });

  it('moves accepted records so the next account is not offered them', () => {
    saveBirthProfile(person('Ayşe'));
    saveEnneagram(person('Ayşe'), 4, 5);
    setActiveAccount('a');
    moveGuestRecordsToAccount();
    expect(names()).toEqual(['Ayşe']);
    expect(loadSavedEnneagram(person('Ayşe'))).toEqual({ type: 4, wing: 5 });

    setActiveAccount('b');
    expect(getPendingGuestRecords()).toBeNull();
    setActiveAccount(null);
    expect(names()).not.toContain('Ayşe');
    expect(loadSavedEnneagram(person('Ayşe'))).toBeNull();
  });

  it('claims only the listed records', () => {
    replaceSavedProfiles([
      { id: 'mine', createdAt: '', input: person('Ayşe') },
      { id: 'theirs', createdAt: '', input: person('Mehmet') },
    ]);
    setActiveAccount('a');
    moveGuestRecordsToAccount(new Set(['mine']));
    expect(names()).toEqual(['Ayşe']);
    expect(getPendingGuestRecords()).toMatchObject({ profiles: 1 });
  });

  it('keeps the guest copy when storage is full', () => {
    saveBirthProfile(person('Ayşe'));
    setActiveAccount('a');
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    moveGuestRecordsToAccount();
    setItem.mockRestore();
    setActiveAccount(null);
    expect(names()).toContain('Ayşe');
  });
});
