import { accountKey } from './accountStorage';
import { cryptoRandomBool, cryptoRandomInt } from './deepSynthesisEngine';
import { TAROT_DECK } from './tarotEngine';
import type { TarotCard } from '../types';

const DAILY_CARD_KEY = 'muneccime_daily_card_v1';

export interface DailyCard {
  card: TarotCard;
  isReversed: boolean;
}

type StoredDraws = Record<string, { day: string; cardId: string; isReversed: boolean }>;

/** Used when storage is unavailable, so the card still stays the same until the page closes. */
let memoryDraws: StoredDraws = {};

function readDraws(): StoredDraws {
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey(DAILY_CARD_KEY)) || 'null');
    return parsed && typeof parsed === 'object' ? parsed : memoryDraws;
  } catch {
    return memoryDraws;
  }
}

function localDay(now: Date): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** The card this person already drew today, if any. */
export function getDailyCard(profileKey: string, now = new Date()): DailyCard | null {
  const draw = readDraws()[profileKey];
  if (draw?.day !== localDay(now)) return null;
  const card = TAROT_DECK.find((c) => c.id === draw.cardId);
  return card ? { card, isReversed: draw.isReversed } : null;
}

/** Draws one card at random, upright or reversed, and keeps it for the rest of the day. */
export function drawDailyCard(profileKey: string, now = new Date()): DailyCard {
  const existing = getDailyCard(profileKey, now);
  if (existing) return existing;
  const card = TAROT_DECK[cryptoRandomInt(TAROT_DECK.length)];
  const isReversed = cryptoRandomBool(0.5);
  const day = localDay(now);
  const today = Object.entries(readDraws()).filter(([, draw]) => draw.day === day);
  memoryDraws = { ...Object.fromEntries(today), [profileKey]: { day, cardId: card.id, isReversed } };
  try {
    localStorage.setItem(accountKey(DAILY_CARD_KEY), JSON.stringify(memoryDraws));
  } catch {
    // The in-memory copy is used instead.
  }
  return { card, isReversed };
}
