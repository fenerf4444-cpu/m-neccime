import type { BirthInput } from '../../src/types';

export const SAMPLE_INPUT: BirthInput = {
  name: 'Deniz Örnek',
  birthDate: '1995-05-15',
  birthTime: '14:30',
  location: {
    district: 'Fatih',
    city: 'İstanbul',
    country: 'Türkiye',
    latitude: 41.0082,
    longitude: 28.9784,
    timezone: 3,
  },
  houseSystem: 'placidus',
  ayanamsa: 'lahiri',
};
