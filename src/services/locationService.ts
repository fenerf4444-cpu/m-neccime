import { LocationCoordinates } from '../types';
import { apiUrl } from './platform';

export const PRESET_LOCATIONS: LocationCoordinates[] = [
  { district: 'Fatih / Merkez', city: 'İstanbul', country: 'Türkiye', latitude: 41.0082, longitude: 28.9784, timezone: 3 },
  { district: 'Kadıköy', city: 'İstanbul', country: 'Türkiye', latitude: 40.9927, longitude: 29.0277, timezone: 3 },
  { district: 'Beşiktaş', city: 'İstanbul', country: 'Türkiye', latitude: 41.0422, longitude: 29.0067, timezone: 3 },
  { district: 'Üsküdar', city: 'İstanbul', country: 'Türkiye', latitude: 41.0266, longitude: 29.0156, timezone: 3 },
  { district: 'Bakırköy', city: 'İstanbul', country: 'Türkiye', latitude: 40.9808, longitude: 28.8772, timezone: 3 },
  { district: 'Çankaya', city: 'Ankara', country: 'Türkiye', latitude: 39.9208, longitude: 32.8541, timezone: 3 },
  { district: 'Keçiören', city: 'Ankara', country: 'Türkiye', latitude: 39.9833, longitude: 32.8667, timezone: 3 },
  { district: 'Konak / Merkez', city: 'İzmir', country: 'Türkiye', latitude: 38.4192, longitude: 27.1287, timezone: 3 },
  { district: 'Karşıyaka', city: 'İzmir', country: 'Türkiye', latitude: 38.4561, longitude: 27.1103, timezone: 3 },
  { district: 'Bornova', city: 'İzmir', country: 'Türkiye', latitude: 38.4622, longitude: 27.2169, timezone: 3 },
  { district: 'Muratpaşa', city: 'Antalya', country: 'Türkiye', latitude: 36.8841, longitude: 30.7056, timezone: 3 },
  { district: 'Alanya', city: 'Antalya', country: 'Türkiye', latitude: 36.5444, longitude: 31.9954, timezone: 3 },
  { district: 'Nilüfer', city: 'Bursa', country: 'Türkiye', latitude: 40.2116, longitude: 28.9553, timezone: 3 },
  { district: 'Bodrum', city: 'Muğla', country: 'Türkiye', latitude: 37.0344, longitude: 27.4305, timezone: 3 },
  { district: 'Fethiye', city: 'Muğla', country: 'Türkiye', latitude: 36.6213, longitude: 29.1164, timezone: 3 },
  { district: 'Seyhan', city: 'Adana', country: 'Türkiye', latitude: 36.9914, longitude: 35.3308, timezone: 3 },
  { district: 'Ortahisar', city: 'Trabzon', country: 'Türkiye', latitude: 41.0027, longitude: 39.7168, timezone: 3 },
  { district: 'Şahinbey', city: 'Gaziantep', country: 'Türkiye', latitude: 37.0662, longitude: 37.3833, timezone: 3 },
  { district: 'Selçuklu', city: 'Konya', country: 'Türkiye', latitude: 37.8746, longitude: 32.4932, timezone: 3 },
  { district: 'Odunpazarı', city: 'Eskişehir', country: 'Türkiye', latitude: 39.7667, longitude: 30.5256, timezone: 3 },
  { district: 'Westminster', city: 'Londra', country: 'Birleşik Krallık', latitude: 51.5074, longitude: -0.1278, timezone: 0 },
  { district: 'Mitte', city: 'Berlin', country: 'Almanya', latitude: 52.52, longitude: 13.405, timezone: 1 },
  { district: 'Paris', city: 'Paris', country: 'Fransa', latitude: 48.8566, longitude: 2.3522, timezone: 1 },
  { district: 'Centrum', city: 'Amsterdam', country: 'Hollanda', latitude: 52.3676, longitude: 4.9041, timezone: 1 },
  { district: 'Manhattan', city: 'New York', country: 'ABD', latitude: 40.7128, longitude: -74.006, timezone: -5, timeZoneId: 'America/New_York' },
];

export function formatLocationDisplay(loc: LocationCoordinates): string {
  if (loc.district && !loc.district.toLowerCase().includes(loc.city.toLowerCase())) {
    return `${loc.district}, ${loc.city} (${loc.country})`;
  }
  return loc.city ? `${loc.city} (${loc.country})` : '';
}

export function formatCoordinatesShort(loc: LocationCoordinates): string {
  const latLabel = `${Math.abs(loc.latitude).toFixed(4)}° ${loc.latitude >= 0 ? 'K' : 'G'}`;
  const lonLabel = `${Math.abs(loc.longitude).toFixed(4)}° ${loc.longitude >= 0 ? 'D' : 'B'}`;
  return `${latLabel}, ${lonLabel}`;
}

export async function searchLocations(
  query: string,
  cityHint?: string
): Promise<LocationCoordinates[]> {
  const trimmed = query.trim();
  const hint = cityHint?.trim() || '';
  if (trimmed.length < 2) return [];

  const qLower = trimmed.toLocaleLowerCase('tr-TR');
  const hintLower = hint.toLocaleLowerCase('tr-TR');
  const localMatches = PRESET_LOCATIONS.filter((loc) => {
    const cityMatch = loc.city.toLocaleLowerCase('tr-TR').includes(qLower);
    const distMatch = Boolean(loc.district && loc.district.toLocaleLowerCase('tr-TR').includes(qLower));
    if (hintLower) {
      return distMatch && loc.city.toLocaleLowerCase('tr-TR').includes(hintLower);
    }
    return cityMatch || distMatch;
  });

  const apiQuery =
    hint && !trimmed.includes(',') && !qLower.includes(hintLower)
      ? `${trimmed}, ${hint}`
      : trimmed;

  try {
    const res = await fetch(apiUrl(`/api/geocode?q=${encodeURIComponent(apiQuery)}`));
    if (!res.ok) return localMatches;
    const data = (await res.json()) as { results?: LocationCoordinates[] };
    if (Array.isArray(data.results) && data.results.length > 0) {
      const seen = new Set<string>();
      const merged: LocationCoordinates[] = [];
      for (const item of [...localMatches, ...data.results]) {
        const key = `${(item.district || '').toLocaleLowerCase('tr-TR')}|${item.city.toLocaleLowerCase('tr-TR')}|${item.country.toLocaleLowerCase('tr-TR')}`;
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(item);
      }
      return merged.slice(0, 10);
    }
    return localMatches;
  } catch {
    return localMatches;
  }
}

function normalizePlaceName(name: string | undefined): string {
  return (name || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .trim();
}

function isSamePlaceName(name: string | undefined, typed: string): boolean {
  const target = normalizePlaceName(typed);
  // Preset districts can carry two names, such as "Konak / Merkez".
  return [name || '', ...(name || '').split('/')].some((part) => normalizePlaceName(part) === target);
}

/**
 * Finds the coordinates for a city and district the person typed without picking from the list.
 * Returns null when no exact match exists, so a chart is never cast for the earlier selection.
 * Leave the district out to get the city centre.
 */
export async function resolveTypedLocation(
  selected: LocationCoordinates,
  city: string,
  district?: string
): Promise<LocationCoordinates | null> {
  const typedCity = city.trim();
  const typedDistrict = district?.trim() || '';
  if (!typedCity) return null;

  if (isSamePlaceName(selected.city, typedCity) && isSamePlaceName(selected.district, typedDistrict)) {
    return selected;
  }

  if (typedDistrict) {
    const found = await searchLocations(typedDistrict, typedCity);
    return (
      found.find(
        (loc) => isSamePlaceName(loc.city, typedCity) && isSamePlaceName(loc.district, typedDistrict)
      ) ?? null
    );
  }

  const found = await searchLocations(typedCity);
  const inCity = found.filter((loc) => isSamePlaceName(loc.city, typedCity));
  const centre =
    inCity.find((loc) => !loc.district || isSamePlaceName(loc.district, typedCity)) ??
    inCity.find((loc) => isSamePlaceName(loc.district, 'merkez')) ??
    inCity[0] ??
    // Outside Türkiye the geocoder files a city under its state, such as Münih under Bavyera.
    found.find((loc) => !loc.country.startsWith('Türkiye') && isSamePlaceName(loc.district, typedCity));
  if (!centre) return null;
  const isListedAsCity = isSamePlaceName(centre.city, typedCity);
  return { ...centre, city: isListedAsCity ? centre.city : typedCity, district: undefined };
}
