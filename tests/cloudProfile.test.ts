import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/firebase', () => ({ db: {}, handleFirestoreError: vi.fn(), OperationType: {} }));

import { buildProfilePayload } from '../src/services/cloudSyncService';
import { DEFAULT_BIRTH_INPUT } from '../src/services/profileStorage';

const london = {
  id: 'p1',
  createdAt: '',
  input: {
    ...DEFAULT_BIRTH_INPUT,
    timeUnknown: true,
    location: {
      city: 'Londra',
      country: 'Birleşik Krallık',
      latitude: 51.5,
      longitude: 0,
      timezone: 0,
      timeZoneId: 'Europe/London',
    },
  },
};

describe('cloud profile payload', () => {
  it('keeps zero offset and longitude', () => {
    expect(buildProfilePayload('u', london).location).toMatchObject({ timezone: 0, longitude: 0 });
  });

  it('adds new fields only in the extended shape', () => {
    expect(buildProfilePayload('u', london)).toMatchObject({
      timeUnknown: true,
      location: { timeZoneId: 'Europe/London' },
    });
    const legacy = buildProfilePayload('u', london, false);
    expect(legacy).not.toHaveProperty('timeUnknown');
    expect(legacy.location).not.toHaveProperty('timeZoneId');
  });
});
