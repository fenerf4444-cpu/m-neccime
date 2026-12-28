export type AstrologicalSystem = 'western' | 'vedic' | 'both';

export interface LocationCoordinates {
  district?: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: number; // current standard UTC offset in hours; natal math uses getBirthUtcOffset()
  timeZoneId?: string; // IANA zone, e.g. Europe/Istanbul
}

export interface BirthInput {
  /** The full name in use today, surname included. */
  name: string;
  /** The words of `name` that are the surname; '' when there is none, undefined when never asked. */
  surname?: string;
  /** The surname at birth, when it was another one. */
  birthSurname?: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string; // HH:mm
  timeUnknown?: boolean; // birthTime is a noon placeholder
  location: LocationCoordinates;
  houseSystem: 'placidus' | 'whole_sign' | 'equal';
  ayanamsa: 'lahiri' | 'raman' | 'kp';
}

export type ProfileRelationTag = 'self' | 'partner' | 'friend' | 'family';

export interface SavedBirthProfile {
  id: string;
  createdAt: string;
  input: BirthInput;
  relationTag?: ProfileRelationTag;
}

export type ZodiacSignId =
  | 'aries' | 'taurus' | 'gemini' | 'cancer'
  | 'leo' | 'virgo' | 'libra' | 'scorpio'
  | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces';

export interface ZodiacSignInfo {
  id: ZodiacSignId;
  index: number; // 0..11
  name: string;
  nameTr: string;
  symbol: string;
  element: 'Ateş' | 'Toprak' | 'Hava' | 'Su';
  modality: 'Öncü' | 'Sabit' | 'Değişken';
  ruler: string;
  rulerTr: string;
  startDegree: number;
  endDegree: number;
  color: string;
}

export type PlanetId =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'mars'
  | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto'
  | 'rahu' | 'ketu' | 'chiron';

export type DignityStatus = 'Yönetici' | 'Yücelim' | 'Düşüş' | 'Zararlı' | 'Dost' | 'Nötr';

export interface PlanetPosition {
  id: PlanetId;
  name: string;
  nameTr: string;
  glyph: string;
  tropicalLongitude: number; // 0..360
  siderealLongitude: number; // 0..360
  speed: number;
  isRetrograde: boolean;

  // Western
  tropicalSign: ZodiacSignInfo;
  tropicalDegreeInSign: number; // 0..29
  tropicalMinutes: number;
  tropicalSeconds: number;
  house: number; // 1..12
  dignity: DignityStatus;

  // Vedic
  siderealSign: ZodiacSignInfo;
  siderealDegreeInSign: number;
  siderealMinutes: number;
  vedicDignity: DignityStatus;
  nakshatraIndex: number; // 1..27
  nakshatraName: string;
  nakshatraLord: string;
  nakshatraPada: number; // 1..4

  // KP
  starLord: string;
  subLord: string;
}

export interface HouseCusp {
  house: number; // 1..12
  tropicalLongitude: number;
  siderealLongitude: number;
  sign: ZodiacSignInfo;
  siderealSign: ZodiacSignInfo;
  degreeInSign: number;
  minutes: number;
  siderealDegreeInSign: number;
  siderealMinutes: number;
}

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export interface AspectData {
  planet1: PlanetPosition;
  planet2: PlanetPosition;
  type: AspectType;
  typeTr: string;
  symbol: string;
  angle: number;
  exactAngle: number;
  orb: number;
  isApplying: boolean;
  color: string;
  nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
}

export interface AstronomicalTelemetry {
  julianDay: number;
  gmstDeg: number;
  lstDeg: number;
  obliquityDeg: number;
  ayanamsaDeg: number;
  ayanamsaLabel: string;
  houseSystemLabel: string;
}

export interface WesternChartResult {
  telemetry: AstronomicalTelemetry;
  ascendant: HouseCusp;
  midheaven: HouseCusp;
  houses: HouseCusp[];
  planets: PlanetPosition[];
  aspects: AspectData[];
  elementDistribution: { fire: number; earth: number; air: number; water: number };
  modalityDistribution: { cardinal: number; fixed: number; mutable: number };
}

export interface PanchangaResult {
  tithiNumber: number; // 1..30
  tithiName: string;
  paksha: 'Shukla (Aydınlık)' | 'Krishna (Karanlık)';
  nakshatraNumber: number; // 1..27
  nakshatraName: string;
  nakshatraLord: string;
  nakshatraPada: number;
  yogaNumber: number; // 1..27
  yogaName: string;
  karanaNumber: number; // 1..60
  karanaName: string;
  vaara: string;
  sunrise: string;
  sunset: string;
  brahmaMuhurta: string;
  abhijitMuhurta: string;
  rahuKalam: string;
  gulikaKalam: string;
  yamagandam: string;
  chandraBalam: string;
  pushkaraYoga: boolean;
}

export interface VimshottariPeriod {
  lord: string;
  lordTr: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  years: number;
  isActive: boolean;
  progressPercent: number;
  subPeriods: {
    bhuktiLord: string;
    bhuktiLordTr: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
  }[];
}

export interface ShadbalaPlanetScore {
  planet: string;
  planetTr: string;
  sthanaBala: number;
  digBala: number;
  kalaBala: number;
  chestaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalVirupas: number;
  totalRupas: number;
  requiredRupas: number;
  requiredVirupas: number;
  strengthPercentage: number;
  isStrong: boolean;
}

export interface AshtakavargaData {
  sarvashtakavarga: number[]; // 12 houses bindus
  planetBindus: { [planetName: string]: number[] }; // 12 signs bindus per planet
  totalBindus: number;
}

export interface VedicYogaInfo {
  id: string;
  name: string;
  type: 'Raja Yoga' | 'Dhana Yoga' | 'Mahapurusha' | 'Viparita' | 'Özel Kombinasyon';
  isPresent: boolean;
  planetsInvolved: string[];
  description: string;
  result: string;
}

export interface VedicDoshaInfo {
  id: string;
  name: string;
  isPresent: boolean;
  isCancelled: boolean;
  severity: 'Yok' | 'Hafif' | 'Orta' | 'Yüksek';
  description: string;
  remedy: string;
}

export interface KPSystemResult {
  cuspSubLords: {
    house: number;
    degree: number;
    sign: string;
    signLord: string;
    starLord: string;
    subLord: string;
  }[];
  planetSignificators: {
    planet: string;
    planetTr: string;
    starLord: string;
    subLord: string;
    levelA: number[];
    levelB: number[];
    levelC: number[];
    levelD: number[];
    signifyingHouses: number[];
  }[];
}

export interface DivisionalChartEntry {
  planetId: PlanetId;
  planet: string;
  glyph: string;
  sign: ZodiacSignInfo;
  house: number;
}

export interface VedicChartResult {
  panchanga: PanchangaResult;
  lagna: HouseCusp;
  ayanamsaDeg: number;
  ayanamsaLabel: string;
  d1Chart: PlanetPosition[];
  d9Chart: DivisionalChartEntry[];
  d9LagnaSign: ZodiacSignInfo;
  d10Chart: DivisionalChartEntry[];
  d10LagnaSign: ZodiacSignInfo;
  vimshottariDasa: VimshottariPeriod[];
  shadbala: ShadbalaPlanetScore[];
  ashtakavarga: AshtakavargaData;
  yogas: VedicYogaInfo[];
  doshas: VedicDoshaInfo[];
  kpSystem: KPSystemResult;
}

export interface SynastryAspect {
  personAPlanet: PlanetPosition;
  personBPlanet: PlanetPosition;
  aspectNameTr: string;
  aspectSymbol: string;
  angle: number;
  orb: number;
  nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
  color: string;
  interpretation: string;
  isKarmic?: boolean;
}

export interface SynastryHouseOverlay {
  owner: 'A_in_B' | 'B_in_A';
  planet: PlanetPosition;
  targetHouse: number;
  domainTitle: string;
  meaning: string;
}

export interface AshtakootaKoota {
  id: string;
  name: string;
  subtitle: string;
  maxPoints: number;
  points: number;
  personAValue: string;
  personBValue: string;
  description: string;
}

export interface SynastryResult {
  personAName: string;
  personBName: string;
  personAChart: WesternChartResult;
  personBChart: WesternChartResult;
  crossAspects: SynastryAspect[];
  crossOverlays: SynastryHouseOverlay[];
  karmicBonds: string[];
  challengingPatterns: string[];
  supportivePatterns: string[];
  ashtakoota: {
    kootas: AshtakootaKoota[];
    totalPoints: number;
    maxPoints: number;
    verdict: string;
    nadiDoshaPresent: boolean;
    bhakootDoshaPresent: boolean;
  };
}

// Tarot Types
export type TarotArcana = 'Major' | 'Minor';
export type TarotSuit = 'Wands' | 'Cups' | 'Swords' | 'Pentacles' | 'None';

export interface TarotCard {
  id: string;
  name: string;
  nameTr: string;
  number: number;
  arcana: TarotArcana;
  suit: TarotSuit;
  element: string;
  astrology: string;
  imageFileName?: string;
  uprightKeywords: string[];
  reversedKeywords: string[];
  uprightMeaning: string;
  reversedMeaning: string;
  advice: string;
  symbolism: string;
}

export interface TarotSpreadPosition {
  index: number;
  titleTr: string;
  descriptionTr: string;
}

export interface TarotSpreadConfig {
  id: string;
  nameTr: string;
  cardCount: number;
  descriptionTr: string;
  positions: TarotSpreadPosition[];
}

export interface DrawnCardState {
  card: TarotCard;
  isReversed: boolean;
  position: TarotSpreadPosition;
  isFlipped: boolean;
}

export interface TarotReadingResult {
  spread: TarotSpreadConfig;
  drawnCards: DrawnCardState[];
}

export interface SavedTarotReading {
  id: string;
  createdAt: string;
  question: string;
  spreadId: string;
  spreadNameTr: string;
  allowReversed: boolean;
  cards: {
    cardId: string;
    isReversed: boolean;
    positionIndex: number;
  }[];
}

// Q&A Type
export interface QnAItem {
  id: string;
  question: string;
  answer: string;
  category: 'Evler' | 'Gezegenler' | 'Açılar' | 'Vedik Astroloji' | 'Tarot' | 'Muhurta ve Ritüeller';
  tags: string[];
}

// Daily transits
export interface PersonalTransitAspect {
  transitPlanetTr: string;
  transitGlyph: string;
  natalPlanetTr: string;
  natalGlyph: string;
  aspectNameTr: string;
  aspectSymbol: string;
  nature: 'Uyumlu' | 'Zorlayıcı' | 'Nötr';
  orb: number;
  interpretation: string;
}

export interface DailyCosmicOverview {
  targetIsoDate: string;
  currentDate: string;
  currentTimeStr: string;
  sunSign: string;
  moonSign: string;
  moonNakshatra: string;
  moonPhaseName: string;
  moonPhaseAngle: number;
  moonIlluminationPercent: number;
  dominantElement: string;
  retrogradePlanets: string[];
  muhurtas: {
    sunrise: string;
    sunset: string;
    sunriseMin: number;
    sunsetMin: number;
    brahma: string;
    abhijit: string;
    rahuKalam: string;
    gulikaKalam: string;
    yamagandam: string;
  };
  dailyTransits: PlanetPosition[];
  liveAspects: AspectData[];
}

export type OracleMood = 'idle' | 'listening' | 'gazing' | 'smiling' | 'surprised' | 'mystic';

export type OracleTimeHorizon =
  | 'overview'
  | 'past'
  | 'today'
  | 'future'
  | 'love'
  | 'career'
  | 'karma'
  | 'tarot';

export interface AstrologicalChapterFact {
  id: string;
  horizon: OracleTimeHorizon;
  kicker: string;
  title: string;
  story: string;
  astrologicalBasis: string;
  advice: string;
  vibe: 'akışkan' | 'dönüştürücü' | 'dikkat' | 'fırsat';
}

export interface OracleActiveFocus {
  houseNumbers?: number[];
  planetIds?: string[];
  aspectLabel?: string;
}

export interface HouseStrengthInsight {
  house: number;
  domainTitle: string;
  band: 'Güçlü' | 'Dengeli' | 'Kırılgan';
  signTr: string;
}

export interface KarmicProfile {
  southNodeSignTr: string;
  southNodeHouse: number;
  southNodeHouseTitle: string;
  southNodeNakshatra: string;
  northNodeSignTr: string;
  northNodeHouse: number;
  northNodeHouseTitle: string;
  saturnSignTr: string;
  saturnHouse: number;
  saturnHouseTitle: string;
  saturnDignity: DignityStatus;
  saturnIsRetrograde: boolean;
  pastLifeDebtNarrative: string;
  mainLifeExamNarrative: string;
  soulCompassNarrative: string;
  karmicTraps: string[];
}

import type { HellenisticProfile, LiveMysticSky } from './services/hellenisticEngine';
import type { PersonalSignalReport } from './services/personalSignalEngine';
import type { StelliumSynthesis } from './services/stelliumEngine';
import type { NumerologyDossier } from './services/numerologyEngine';
import type { HumanDesignDossier } from './services/humanDesignEngine';
import type { EbcedResult } from './services/ebcedEngine';
import type { EnneagramDossier } from './services/enneagramEngine';

export interface FortuneDossier {
  personName: string;
  isTimeApproximate: boolean;
  sunSignTr: string;
  moonSignTr: string;
  ascendantSignTr: string;
  moonNakshatraName: string;
  dominantElement: string;
  numerologyArchetype: string;
  numerologySummary: string;
  numerology: NumerologyDossier;
  humanDesign: HumanDesignDossier;
  ebced: EbcedResult;
  enneagram: EnneagramDossier;
  coreAuraTitle: string;
  coreAuraSummary: string;
  currentPeriodTitle: string;
  currentPeriodTheme: string;
  westernChart: WesternChartResult;
  vedicChart: VedicChartResult;
  todayTransits: PlanetPosition[];
  personalTransits: PersonalTransitAspect[];
  houseStrengths: HouseStrengthInsight[];
  karmicProfile: KarmicProfile;
  hellenisticProfile: HellenisticProfile;
  stellium: StelliumSynthesis;
  liveSky: LiveMysticSky;
  shadowWarnings: string[];
  signals: PersonalSignalReport;
  astroNumerologyBridge: string;
  pastYearThemes: AstrologicalChapterFact[];
  todayThemes: AstrologicalChapterFact[];
  futureThemes: AstrologicalChapterFact[];
  loveThemes: AstrologicalChapterFact[];
  careerThemes: AstrologicalChapterFact[];
  promptDossierText: string;
}

export interface OracleMessage {
  id: string;
  sender: 'oracle' | 'user';
  text: string;
  teaserQuestion?: string;
  suggestedReplies?: string[];
  /** A question about the person's life, with answers to tap. */
  askPerson?: { id: string; text: string; options: string[]; reason?: string; isOpen?: boolean };
  horizon?: OracleTimeHorizon;
  mood?: OracleMood;
  activeFocus?: OracleActiveFocus;
  tarotConfirmationNeeded?: boolean;
  tarotConfirmationReason?: string;
  predictionCue?: string;
  predictionDaysAhead?: number;
  drawnCards?: DrawnCardState[];
  isError?: boolean;
  /** Built on the device because the AI service could not answer. */
  isLocal?: boolean;
  localNotice?: string;
  /** Calculated data the reading rests on, shown under the message. */
  basis?: string;
  isStreaming?: boolean;
  /** Points to help instead of reading the chart; nothing else is asked or offered below it. */
  isCare?: boolean;
}

