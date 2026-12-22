import { BirthInput, FortuneDossier } from '../types';
import { getCosmicWeatherForDate } from './dailyTransits';
import {
  HOUSE_AREA,
  describeWindowAdvice,
  describeWindowArea,
  describeWindowBasis,
  describeWindowClause,
  describeWindowHeadline,
  describeWindowPrediction,
  findTransitWindows,
  formatDayTr,
  getNatalPoints,
  windowWeight,
  type PersonalSignal,
  type TransitWindow,
} from './personalSignalEngine';

export type TimeframeForecastId = 'today' | 'week' | 'month' | 'year';

export interface TimeframeForecast {
  id: TimeframeForecastId;
  label: string;
  dateRangeLabel: string;
  energyTone: 'akışkan' | 'dikkat' | 'dönüşüm' | 'fırsat';
  headline: string;
  everydayMeaning: string;
  opportunity: string;
  watchOut: string;
  luckyWindow: string;
  trackablePrediction: string;
  suggestedDaysAhead: number;
  askPrompt: string;
  /** Calculated transits the forecast is built on. */
  basis: string[];
}

type Tense = 'now' | 'future';

const HOUR_MS = 3600000;
const DAY_MS = 86400000;

function toneOf(w: TransitWindow | undefined): TimeframeForecast['energyTone'] {
  if (!w) return 'akışkan';
  if (w.kind === 'conj') return 'dönüşüm';
  return w.kind === 'hard' ? 'dikkat' : 'fırsat';
}

const isHard = (w: TransitWindow) =>
  w.kind === 'hard' ||
  (w.kind === 'conj' && ['mars', 'saturn', 'uranus', 'neptune', 'pluto'].includes(w.transitId));

const isActive = (w: TransitWindow, now: Date) => w.start <= now && w.end >= now;

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);
}

const dayLabel = (d: Date, now: Date) =>
  d.toDateString() === now.toDateString() ? 'Bugün' : formatDayTr(d);

/** Day of the peak, with the hour for the Moon because it only stays for a few hours. */
function whenLabel(w: TransitWindow, now: Date): string {
  const day = dayLabel(w.peak, now);
  if (w.transitId !== 'moon') return day === 'Bugün' ? day : `${day} civarında`;
  const hour = w.peak.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${day} saat ${hour} civarında`;
}

function describe(w: TransitWindow, now: Date): string {
  const area = describeWindowArea(w);
  if (isActive(w, now) && w.peak <= now) {
    const end = dayLabel(w.end, now);
    const until = end === 'Bugün' ? end : `${end} tarihine kadar`;
    return `${until} ${area}${describeWindowClause(w, 'now')}.`;
  }
  return `${whenLabel(w, now)} ${area}${describeWindowClause(w, 'future')}.`;
}

export function buildTimeframeForecasts(
  birthInput: BirthInput,
  dossier: FortuneDossier,
  now = new Date()
): TimeframeForecast[] {
  const { latitude, longitude, timezone } = birthInput.location;
  const timeUnknown = dossier.isTimeApproximate;
  const { numbers } = dossier.numerology;
  const points = getNatalPoints(dossier.westernChart, timeUnknown);
  const weather = getCosmicWeatherForDate(now, latitude, longitude, timezone, birthInput.ayanamsa);

  const at = (days: number) => new Date(now.getTime() + days * DAY_MS);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  // Starts before today so that an influence already running keeps its real start and peak.
  const quick = findTransitWindows(
    points,
    ['sun', 'mercury', 'venus', 'mars'],
    at(-8),
    at(38),
    0.5,
    1.5
  );
  const moon = findTransitWindows(points, ['moon'], at(-1), at(8), (2 * HOUR_MS) / DAY_MS, 2);
  const slow = [...dossier.signals.current, ...dossier.signals.upcoming].flatMap(
    (s) => s.window || []
  );

  const within = (list: TransitWindow[], end: Date) =>
    list.filter((w) => w.end >= now && w.start <= end);
  const byWeight = (a: TransitWindow, b: TransitWindow) => windowWeight(b) - windowWeight(a);
  const peaksIn = (list: TransitWindow[], end: Date) =>
    list.filter((w) => w.peak >= now && w.peak <= end);

  const moonNote = `Ay bugün ${weather.moonSign} burcunda, evresi ${weather.moonPhaseName
    .split('·')[0]
    .trim()
    .toLocaleLowerCase('tr-TR')}.`;

  const compose = (params: {
    id: TimeframeForecastId;
    label: string;
    range: string;
    windows: TransitWindow[];
    extraMeaning: string;
    extraWarning: string;
    fallbackHeadline: string;
    luckyWindow: string;
    /** Left out for the year, where the lead transit itself says when to look back. */
    dueInDays?: number;
    dueLabel: string;
    askPrompt: string;
  }): TimeframeForecast => {
    const sorted = [...params.windows].sort(byWeight);
    const lead = sorted[0];
    const good = sorted.find((w) => !isHard(w));
    const hard = sorted.find(isHard);
    const tense: Tense = lead && isActive(lead, now) ? 'now' : 'future';
    const others = sorted.filter((w) => w !== lead && w.natalId !== lead?.natalId).slice(0, 1);
    const used = [...new Set([lead, good, hard, ...others])].filter(
      (w): w is TransitWindow => Boolean(w)
    );
    return {
      id: params.id,
      label: params.label,
      dateRangeLabel: params.range,
      energyTone: toneOf(lead),
      headline: lead ? describeWindowHeadline(lead, tense) : params.fallbackHeadline,
      everydayMeaning: [lead && describe(lead, now), ...others.map((w) => describe(w, now)), params.extraMeaning]
        .filter(Boolean)
        .join(' '),
      opportunity: good
        ? `${describe(good, now)} ${describeWindowAdvice(good)}`
        : 'Bu aralıkta haritana belirgin bir destek açısı düşmüyor; yeni bir şey zorlamak yerine elindekini tamamla.',
      watchOut: [
        hard
          ? `${describe(hard, now)} ${describeWindowAdvice(hard)}`
          : 'Bu aralıkta haritana belirgin bir sert açı düşmüyor.',
        params.extraWarning,
      ]
        .filter(Boolean)
        .join(' '),
      luckyWindow: params.luckyWindow,
      trackablePrediction: lead
        ? `${params.dueLabel} ${describeWindowPrediction(lead)}.`
        : `${params.dueLabel} belirgin bir dış olay beklenmiyor; gündemin ${params.fallbackHeadline.toLocaleLowerCase('tr-TR')} etrafında dönecek.`,
      suggestedDaysAhead:
        params.dueInDays ??
        (lead ? Math.max(1, Math.min(365, Math.ceil((lead.end.getTime() - now.getTime()) / DAY_MS))) : 365),
      askPrompt: params.askPrompt,
      basis: used.length > 0 ? used.map(describeWindowBasis) : [moonNote],
    };
  };

  const peakDays = (list: TransitWindow[]) => {
    const good = [...list].filter((w) => !isHard(w)).sort(byWeight)[0];
    const hard = [...list].filter(isHard).sort(byWeight)[0];
    return (
      [
        good && `En açık gün: ${formatDayTr(good.peak)}`,
        hard && `Dikkat günü: ${formatDayTr(hard.peak)}`,
      ]
        .filter(Boolean)
        .join(' · ') || 'Bu aralıkta öne çıkan tek bir gün yok'
    );
  };

  // Shorter ranges use faster planets: slow ones would say the same thing on every tab.
  const quickToday = within(quick, endOfToday);
  const nearPeak = quickToday.filter(
    (w) => Math.abs(w.peak.getTime() - now.getTime()) <= 1.5 * DAY_MS
  );
  const moonToday = within(moon, endOfToday);
  const todayWindows =
    nearPeak.length + moonToday.length > 0 ? [...nearPeak, ...moonToday] : quickToday;
  const weekEnd = at(7);
  const weekWindows = [...peaksIn(quick, weekEnd), ...peaksIn(moon, weekEnd)];
  const monthEnd = at(30);
  const monthWindows = peaksIn(quick, monthEnd).filter((w) => w.peak > weekEnd);
  const monthSlow = slow.filter((w) => w.peak >= now && w.peak <= monthEnd);

  const profection = timeUnknown ? undefined : dossier.hellenisticProfile.profection;
  const yearNumber: PersonalSignal = dossier.signals.numerology[0];
  const yearTheme = `kişisel yıl ${numbers.personalYear}`;

  return [
    compose({
      id: 'today',
      label: 'Bugün',
      range: weather.currentDate,
      windows: todayWindows,
      extraMeaning: `${moonNote} Kişisel gün sayın ${numbers.personalDay}: ${dossier.numerology.personalDayStory}`,
      extraWarning: '',
      fallbackHeadline: dossier.numerology.personalDayTag,
      luckyWindow: `Öğle penceresi: ${weather.muhurtas.abhijit} · Dikkat saatleri: ${weather.muhurtas.rahuKalam}`,
      dueInDays: 1,
      dueLabel: 'Bugün bitmeden',
      askPrompt: `Bugünkü gerçek gökyüzüne göre (${weather.currentDate}) bugün hangi işime ve kime dikkat etmeliyim?`,
    }),
    compose({
      id: 'week',
      label: 'Bu Hafta',
      range: `${formatDayTr(now)} – ${formatDayTr(weekEnd)}`,
      windows: weekWindows,
      extraMeaning: '',
      extraWarning: '',
      fallbackHeadline: dossier.numerology.personalMonthTag,
      luckyWindow: peakDays(weekWindows),
      dueInDays: 7,
      dueLabel: `${formatDayTr(weekEnd)} tarihine kadar`,
      askPrompt: `Önümüzdeki 7 gün içinde (${formatDayTr(now)} - ${formatDayTr(weekEnd)}) aşk, para ve iş tarafında haritama düşen etkileri gün vererek anlat.`,
    }),
    compose({
      id: 'month',
      label: 'Bu Ay',
      range: `${formatDayTr(now)} – ${formatDayTr(monthEnd)}`,
      windows: [...monthSlow, ...monthWindows],
      extraMeaning: `Kişisel ay sayın ${numbers.personalMonth}: ${dossier.numerology.personalMonthStory}`,
      extraWarning: '',
      fallbackHeadline: dossier.numerology.personalMonthTag,
      luckyWindow: peakDays([...monthSlow, ...monthWindows]),
      dueInDays: 30,
      dueLabel: `${formatDayTr(monthEnd)} tarihine kadar`,
      askPrompt: 'Önümüzdeki 30 günde haritama düşen en büyük fırsat ve en büyük risk ne? Tarih vererek dürüstçe anlat.',
    }),
    compose({
      id: 'year',
      label: 'Bu Yıl',
      range: `${formatDayTr(now, true)} – ${formatDayTr(at(365), true)}`,
      windows: slow,
      extraMeaning: [
        yearNumber.story,
        profection &&
          `${profection.age} yaş döngünde ${HOUSE_AREA[profection.profectedHouse]} alanı öne çıkıyor, yılı ${profection.lordOfYearTr} yönetiyor.`,
      ]
        .filter(Boolean)
        .join(' '),
      extraWarning: dossier.numerology.numerologyShadowWarning,
      fallbackHeadline: capitalize(yearTheme),
      luckyWindow: peakDays(slow.filter((w) => w.peak >= now)),
      dueLabel: `${formatDayTr(at(365), true)} tarihine kadar`,
      askPrompt: 'Önümüzdeki 12 ayda haritama düşen en büyük kırılma, en büyük fırsat ve yapmamam gereken hata ne? Tarih ver.',
    }),
  ];
}
