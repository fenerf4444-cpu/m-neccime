import type { BirthInput } from '../types';

/** Everything name-based reads: the full name, and which part of it is the surname. */
export type NameInput = Pick<BirthInput, 'name' | 'surname' | 'birthSurname'>;

export interface PersonName {
  given: string[];
  /** The surname used today. */
  surname: string[];
  /** The surname at birth, only when it is another one. */
  birthSurname: string[];
  /** False when the person never said which word is the surname and the name leaves it open. */
  isSplitKnown: boolean;
}

/** Stand-ins that older versions stored when no name was typed. Nothing may be read from them. */
const PLACEHOLDERS = new Set(['misafir', 'isimsiz harita', 'harita', 'bugünkü gökyüzü']);

/** Letters that no accent rule turns into a plain one. */
const PLAIN_LETTERS: Record<string, string> = { Ə: 'E', Æ: 'E', Ø: 'O', Œ: 'O', Ł: 'L', Đ: 'D', Ð: 'D', Þ: 'T', ẞ: 'S' };

/** One letter as the plain capital the tables know: Ç → C, İ and I → I, Â → A. */
export function plainLetter(ch: string): string {
  const base = (ch === 'ß' ? 'ẞ' : ch.toLocaleUpperCase('tr-TR')).normalize('NFD').replace(/\p{M}/gu, '');
  return PLAIN_LETTERS[base] ?? base;
}

const lower = (text: string) => text.toLocaleLowerCase('tr-TR');
const upper = (text: string) => text.toLocaleUpperCase('tr-TR');
export const wordsOf = (text = ''): string[] => text.normalize('NFC').trim().split(/\s+/).filter(Boolean);

export function readName({ name, surname, birthSurname }: NameInput): PersonName {
  const all = PLACEHOLDERS.has(lower(name.trim())) ? [] : wordsOf(name);
  const last = wordsOf(surname);
  const matches = last.length < all.length && last.every((w, i) => all[all.length - last.length + i] === w);
  // Two words can only be a name and a surname. With more, the last one is the best guess.
  const isSplitKnown = surname !== undefined && matches ? true : all.length === 2;
  const size = surname !== undefined && matches ? last.length : all.length > 1 ? 1 : 0;
  const current = all.slice(all.length - size);
  const atBirth = wordsOf(birthSurname);
  return {
    given: all.slice(0, all.length - size),
    surname: current,
    birthSurname: lower(atBirth.join(' ')) === lower(current.join(' ')) ? [] : atBirth,
    isSplitKnown,
  };
}

/** Tidies spaces, and the capitals of a name typed all in small or all in capital letters. */
export function tidyName(text: string): string {
  const words = wordsOf(text);
  const joined = words.join(' ');
  if (joined !== lower(joined) && joined !== upper(joined)) return joined;
  return lower(joined).replace(/(^|[\s'’-])(\p{L})/gu, (_, before: string, letter: string) => before + upper(letter));
}

/** What to fix in one name field, or null. */
export function checkNamePart(text: string, label: 'Ad' | 'Soyad' | 'Doğumdaki soyad'): string | null {
  const words = wordsOf(text);
  if (words.length === 0) return `${label} boş kaldı.`;
  if (/[^\p{L}\p{M}\s'’.-]/u.test(text)) return `${label} alanında yalnız harf kullan.`;
  if (/[^\p{Script=Latin}\p{M}\s'’.-]/u.test(text)) return `${label} alanını Latin harfleriyle yaz.`;
  if (text.includes('.') || words.some((w) => (w.match(/\p{L}/gu) ?? []).length < 2)) {
    return `${label} alanında kısaltma kullanma, tamamını yaz.`;
  }
  if (/(\p{L})\1\1/iu.test(text)) return `${label} alanında üst üste aynı harf var. Yazımı kontrol et.`;
  return null;
}

/**
 * Whether `earlier` is how the same person was written before: a shorter form of the name, or
 * the name with the surname at birth. Used to keep records when a name is completed.
 */
export function isEarlierName(earlier: string, person: NameInput): boolean {
  const now = readName(person);
  const old = wordsOf(lower(earlier));
  const isShorter = (full: string[], allowEqual: boolean) => {
    const target = full.map(lower);
    if (old.length === 0 || old[0] !== target[0]) return false;
    if (old.length > target.length || (old.length === target.length && !allowEqual)) return false;
    let at = 0;
    for (const word of target) if (word === old[at]) at++;
    return at === old.length;
  };
  return (
    isShorter([...now.given, ...now.surname], false) ||
    (now.birthSurname.length > 0 && isShorter([...now.given, ...now.birthSurname], true))
  );
}
