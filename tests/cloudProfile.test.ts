import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/firebase', () => ({ db: {}, handleFirestoreError: vi.fn(), OperationType: {} }));

import { buildProfilePayload } from '../src/services/cloudSyncService';
import { SAMPLE_INPUT } from './fixtures/person';

const london = {
  id: 'p1',
  createdAt: '',
  input: {
    ...SAMPLE_INPUT,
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
    const legacy = buildProfilePayload('u', london, 'legacy');
    expect(legacy).not.toHaveProperty('timeUnknown');
    expect(legacy.location).not.toHaveProperty('timeZoneId');
  });
});
