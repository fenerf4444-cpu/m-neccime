import type { BirthInput } from '../types';
import { accountKey } from './accountStorage';
import { buildProfileKey } from './archiveMemoryService';
import type { Expectation } from './dailyPulseEngine';

/** What was predicted day by day and whether the person says it came true. Kept on this device. */
export interface LoggedPrediction {
  id: string;
  profileKey: string;
  area: string;
  text: string;
  when: string;
  end: number;
  /** The contact it was calculated from; together with the day it names the prediction. */
  basis: string;
  result?: 'yes' | 'no';
}

export const LOG_KEY = 'muneccime_prediction_log_v1';
const MAX_ENTRIES = 120;

function readLog(): LoggedPrediction[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(LOG_KEY)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLog(log: LoggedPrediction[]) {
  try {
    localStorage.setItem(accountKey(LOG_KEY), JSON.stringify(log.slice(0, MAX_ENTRIES)));
  } catch {
    // Without storage the predictions cannot be checked later.
  }
}

export const loadPredictionLog = (input: BirthInput): LoggedPrediction[] =>
  readLog().filter((p) => p.profileKey === buildProfileKey(input));

/**
 * Keeps the predictions shown to the person, newest first. The same contact on the same day is one
 * prediction: its text is renewed until the person has marked it.
 */
export function logPredictions(input: BirthInput, events: Expectation[]): LoggedPrediction[] {
  const profileKey = buildProfileKey(input);
  const log = readLog();
  const before = new Map(log.map((p) => [p.id, p]));
  const shown = events.map(({ start, basis, area, text, when, end }): LoggedPrediction => {
    const id = `${profileKey}|${new Date(start).toDateString()}|${basis}`;
    const known = before.get(id);
    return known?.result ? known : { id, profileKey, area, text, when, end, basis };
  });
  const ids = new Set(shown.map((p) => p.id));
  writeLog([...shown, ...log.filter((p) => !ids.has(p.id))]);
  return loadPredictionLog(input);
}

export function markPrediction(input: BirthInput, id: string, result: 'yes' | 'no'): LoggedPrediction[] {
  writeLog(readLog().map((p) => (p.id === id ? { ...p, result } : p)));
  return loadPredictionLog(input);
}

/** Predictions whose time is over and that nobody marked yet, for the last three days. */
export function duePredictions(log: LoggedPrediction[], now = Date.now()): LoggedPrediction[] {
  return log.filter((p) => !p.result && p.end < now && now - p.end < 3 * 86400000).slice(0, 3);
}

export function describeLogForAi(log: LoggedPrediction[]): string {
  const recent = log.slice(0, 12);
  if (recent.length === 0) return '';
  const mark = { yes: ' (kişi "oldu" dedi)', no: ' (kişi "olmadı" dedi)' };
  return `DAHA ÖNCE YAZDIĞIN TAHMİNLER (bunları ve benzer cümleleri tekrarlama; "olmadı" denen konuda daha ölçülü ol):\n${recent
    .map((p) => `- ${p.area}: ${p.text}${p.result ? mark[p.result] : ''}`)
    .join('\n')}`;
}
