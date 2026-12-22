import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRESET_LOCATIONS, resolveTypedLocation } from '../src/services/locationService.ts';
import type { LocationCoordinates } from '../src/types.ts';

const fatih = PRESET_LOCATIONS[0];

const place = (city: string, district: string | undefined, latitude: number, longitude: number, country = 'Türkiye'): LocationCoordinates =>
  ({ city, district, country, latitude, longitude, timezone: 3 });

function mockGeocode(results: LocationCoordinates[]) {
  const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify({ results })));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('resolveTypedLocation', () => {
  it('keeps the selected place when the typed names still match it', async () => {
    const fetchMock = mockGeocode([]);
    expect(await resolveTypedLocation(fatih, 'istanbul', 'fatih / merkez')).toBe(fatih);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses the coordinates of the typed place, not of the earlier selection', async () => {
    mockGeocode([place('Samsun', 'Atakum', 41.33, 36.27)]);
    const found = await resolveTypedLocation(fatih, 'samsun', 'atakum');
    expect(found).toMatchObject({ city: 'Samsun', district: 'Atakum', latitude: 41.33, longitude: 36.27 });
  });

  it('does not take a district of the same name in another city', async () => {
    mockGeocode([place('Yalova', 'Kadıköy', 40.6, 29.2)]);
    expect(await resolveTypedLocation(fatih, 'Aydın', 'Kadıköy')).toBeNull();
  });

  it('uses the city centre when the district is unknown', async () => {
    mockGeocode([place('Ankara', undefined, 39.9199, 32.8543)]);
    const kecioren = PRESET_LOCATIONS.find((l) => l.district === 'Keçiören')!;
    const found = await resolveTypedLocation(kecioren, 'Ankara');
    expect(found).toMatchObject({ city: 'Ankara', latitude: 39.9199 });
    expect(found?.district).toBeUndefined();
  });

  it('accepts a foreign city listed under its state, but not a Turkish district typed as a city', async () => {
    mockGeocode([place('Bavyera', 'Münih', 48.13, 11.57, 'Almanya')]);
    expect(await resolveTypedLocation(fatih, 'Münih')).toMatchObject({ city: 'Münih', latitude: 48.13 });
    mockGeocode([place('Yalova', 'Kadıköy', 40.6, 29.2)]);
    expect(await resolveTypedLocation(fatih, 'Kadıköy')).toBeNull();
  });

  it('returns null instead of old coordinates when nothing is found', async () => {
    mockGeocode([]);
    expect(await resolveTypedLocation(fatih, 'Yokşehir', 'Yokilçe')).toBeNull();
  });
});
