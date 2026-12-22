/**
 * The dates in a reading are the one thing anyone can check, and a model can invent them
 * while sounding certain. Every day it names must be in the data it was given; a sentence
 * with any other day is taken out before the answer is final.
 */

const MONTHS = 'Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık';
const DATE = new RegExp(`(\\d{1,2})(?:\\s*[-–]\\s*(\\d{1,2}))?\\s+(${MONTHS})(?:\\s+(\\d{4}))?`, 'g');

interface DayMention {
  day: string;
  year?: string;
}

function datesIn(text: string): DayMention[] {
  return [...text.matchAll(DATE)].flatMap(([, first, second, month, year]) =>
    [first, second].filter(Boolean).map((d) => ({ day: `${Number(d)} ${month}`, year }))
  );
}

export function buildDateGuard(source: string) {
  const known = new Map<string, Set<string>>();
  for (const { day, year } of datesIn(source)) {
    const years = known.get(day) ?? new Set<string>();
    if (year) years.add(year);
    known.set(day, years);
  }

  const isSupported = (text: string) =>
    datesIn(text).every(({ day, year }) => {
      const years = known.get(day);
      return years && (!year || years.size === 0 || years.has(year));
    });

  /** The text without the sentences that name a day the data does not contain. */
  const clean = (text: string): string =>
    isSupported(text)
      ? text
      : text
          .split('\n')
          .map((line) => line.split(/(?<=[.!?…])\s+/).filter(isSupported).join(' '))
          .join('\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

  const cleanValue = (value: unknown): unknown => {
    if (typeof value === 'string') return clean(value);
    if (Array.isArray(value)) return value.map(cleanValue).filter((v) => v !== '');
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cleanValue(v)]));
    }
    return value;
  };

  return { clean, cleanMeta: (meta: Record<string, unknown>) => cleanValue(meta) as Record<string, unknown> };
}
