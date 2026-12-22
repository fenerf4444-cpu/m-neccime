import { describe, expect, it } from 'vitest';
import { formatUtcOffset, getBirthUtcOffset } from '../src/services/timezoneService';
import { generateWesternChart } from '../src/services/astronomyEngine';
import { DEFAULT_BIRTH_INPUT } from '../src/services/profileStorage';
import type { BirthInput } from '../src/types';

const at = (birthDate: string, birthTime: string, location = {}): BirthInput => ({
  ...DEFAULT_BIRTH_INPUT,
  birthDate,
  birthTime,
  location: { ...DEFAULT_BIRTH_INPUT.location, ...location },
});

describe('birth UTC offset', () => {
  it.each([
    ['1991-11-08', '06:45', 2], // winter time before 2016
    ['1995-05-15', '14:30', 3], // summer time
    ['2015-01-10', '12:00', 2],
    ['2020-01-10', '12:00', 3], // permanent UTC+3
  ])('Istanbul %s %s is UTC+%i', (date, time, offset) => {
    expect(getBirthUtcOffset(at(date, time))).toBe(offset);
  });

  it('uses the IANA zone of foreign cities', () => {
    const ny = { city: 'New York', country: 'ABD', timezone: -5, timeZoneId: 'America/New_York' };
    expect(getBirthUtcOffset(at('1990-07-01', '12:00', ny))).toBe(-4);
    expect(getBirthUtcOffset(at('1990-01-01', '12:00', ny))).toBe(-5);
  });

  it('keeps the stored offset when the zone is unknown', () => {
    expect(getBirthUtcOffset(at('1907-07-06', '08:30', { country: 'Meksika', timezone: -6 }))).toBe(-6);
  });

  it('feeds the offset into the chart', () => {
    // 08.11.1991 06:45 at UTC+2 is 04:45 UT
    const jd = generateWesternChart(at('1991-11-08', '06:45')).telemetry.julianDay;
    expect(jd).toBeCloseTo(2448568.69792, 4);
  });

  it('formats offsets', () => {
    expect(formatUtcOffset(3)).toBe('UTC+3');
    expect(formatUtcOffset(-3.5)).toBe('UTC-3:30');
  });
});
