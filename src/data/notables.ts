import { BirthInput } from '../types';

export interface NotableProfileEntry {
  id: string;
  name: string;
  eraTag: string;
  shortHook: string;
  input: BirthInput;
}

/**
 * Birth data of well-known people. `timeUnknown` marks the ones without a published birth
 * time, so houses and the ascendant are not read for them.
 */
export const NOTABLE_PROFILES: NotableProfileEntry[] = [
  {
    id: 'ataturk',
    name: 'Mustafa Kemal Atatürk',
    eraTag: '1881 · Selanik',
    shortHook: 'Liderlik, devlet kuruculuğu ve tarihi dönüşüm haritası',
    input: {
      name: 'Mustafa Kemal Atatürk',
      birthDate: '1881-05-19',
      birthTime: '06:00',
      timeUnknown: true,
      location: {
        city: 'Selanik',
        country: 'Yunanistan',
        latitude: 40.6401,
        longitude: 22.9444,
        timezone: 2,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'frida',
    name: 'Frida Kahlo',
    eraTag: '1907 · Coyoacán',
    shortHook: 'Acıyı sanata çeviren Tutku, Mars/Satürn ve aşk sınavı',
    input: {
      name: 'Frida Kahlo',
      birthDate: '1907-07-06',
      birthTime: '08:30',
      location: {
        district: 'Coyoacán',
        city: 'Mexico City',
        country: 'Meksika',
        latitude: 19.3467,
        longitude: -99.1617,
        timezone: -6,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'tesla',
    name: 'Nikola Tesla',
    eraTag: '1856 · Smiljan',
    shortHook: 'Deha, izolasyon, maddi kayıp ve Uranüs kırılmaları',
    input: {
      name: 'Nikola Tesla',
      birthDate: '1856-07-10',
      birthTime: '00:00',
      location: {
        city: 'Smiljan',
        country: 'Hırvatistan',
        latitude: 44.5667,
        longitude: 15.3167,
        timezone: 1,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'jung',
    name: 'Carl Gustav Jung',
    eraTag: '1875 · Kesswil',
    shortHook: 'Derin bilinçaltı, gölge arketipleri ve Akrep/Balık ekseni',
    input: {
      name: 'Carl Gustav Jung',
      birthDate: '1875-07-26',
      birthTime: '19:29',
      location: {
        city: 'Kesswil',
        country: 'İsviçre',
        latitude: 47.5944,
        longitude: 9.3228,
        timezone: 1,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'dali',
    name: 'Salvador Dalí',
    eraTag: '1904 · Figueres',
    shortHook: 'Sürreal vizyon, Boğa stelyumu ve ego/sanat çarpışması',
    input: {
      name: 'Salvador Dalí',
      birthDate: '1904-05-11',
      birthTime: '08:45',
      location: {
        city: 'Figueres',
        country: 'İspanya',
        latitude: 42.2667,
        longitude: 2.9617,
        timezone: 0,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'monroe',
    name: 'Marilyn Monroe',
    eraTag: '1926 · Los Angeles',
    shortHook: 'Parıltılı şöhret altında Neptün/Satürn yalnızlığı ve krizleri',
    input: {
      name: 'Marilyn Monroe',
      birthDate: '1926-06-01',
      birthTime: '09:30',
      location: {
        city: 'Los Angeles',
        country: 'ABD',
        latitude: 34.0522,
        longitude: -118.2437,
        timezone: -8,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'manco',
    name: 'Barış Manço',
    eraTag: '1943 · Üsküdar',
    shortHook: 'Evrensel bilgelik, gezgin ruh ve kalıcı halk sevgisi',
    input: {
      name: 'Barış Manço',
      birthDate: '1943-01-02',
      birthTime: '12:00',
      timeUnknown: true,
      location: {
        district: 'Üsküdar',
        city: 'İstanbul',
        country: 'Türkiye',
        latitude: 41.0233,
        longitude: 29.0156,
        timezone: 2,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'aksu',
    name: 'Sezen Aksu',
    eraTag: '1954 · Sarayköy',
    shortHook: 'Aşk acısını şarkıya döken derin Yengeç duygusallığı ve keskin söz gücü',
    input: {
      name: 'Sezen Aksu',
      birthDate: '1954-07-13',
      birthTime: '12:00',
      timeUnknown: true,
      location: {
        district: 'Sarayköy',
        city: 'Denizli',
        country: 'Türkiye',
        latitude: 37.9219,
        longitude: 28.9225,
        timezone: 2,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'soray',
    name: 'Türkan Şoray',
    eraTag: '1945 · Eyüpsultan',
    shortHook: 'Manyetik bakış, güçlü irade ve ulaşılmaz zarafet',
    input: {
      name: 'Türkan Şoray',
      birthDate: '1945-06-28',
      birthTime: '12:00',
      timeUnknown: true,
      location: {
        district: 'Eyüpsultan',
        city: 'İstanbul',
        country: 'Türkiye',
        latitude: 41.0478,
        longitude: 28.9336,
        timezone: 2,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'sunal',
    name: 'Kemal Sunal',
    eraTag: '1944 · Fatih',
    shortHook: 'Keskin gözlem, sessiz ciddiyet ve halkın kalbine dokunan mizah',
    input: {
      name: 'Kemal Sunal',
      birthDate: '1944-11-11',
      birthTime: '12:00',
      timeUnknown: true,
      location: {
        district: 'Fatih',
        city: 'İstanbul',
        country: 'Türkiye',
        latitude: 41.0186,
        longitude: 28.9497,
        timezone: 2,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
  {
    id: 'tarkan',
    name: 'Tarkan',
    eraTag: '1972 · Alzey',
    shortHook: 'Sahne karizması, Terazi çekiciliği ve titiz mükemmeliyetçilik',
    input: {
      name: 'Tarkan',
      birthDate: '1972-10-17',
      birthTime: '12:00',
      timeUnknown: true,
      location: {
        city: 'Alzey',
        country: 'Almanya',
        latitude: 49.7475,
        longitude: 8.1131,
        timezone: 1,
      },
      houseSystem: 'placidus',
      ayanamsa: 'lahiri',
    },
  },
];
