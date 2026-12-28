import { SITE_URL } from '../config/site';
import type { BirthInput } from '../types';
import { INVITES_KEY, accountKey } from './accountStorage';
import { LinkError, callLinkApi } from './linkClient';
import { readName } from './nameService';

/**
 * Relationship match by link. Birth data is encrypted on the phone; the key travels only behind the
 * "#" of the link, which browsers never send to a server. The server keeps two locked boxes.
 */

export interface InviteLink {
  id: string;
  key: string;
}

export interface SentInvite extends InviteLink {
  owner: string;
  createdAt: number;
  expiresAt: number;
  /** Whose chart it was sent for. */
  person: string;
  answer?: BirthInput;
}

const LINK = /\/davet\/([\w-]{22})\/?#([\w-]{43})$/;

export function parseInviteUrl(url: string): InviteLink | null {
  const match = LINK.exec(url);
  return match && { id: match[1], key: match[2] };
}

const OPEN_KEY = 'muneccime_open_invite_v1';

/**
 * The invitation this page was opened with. Its key is taken out of the address bar and the history,
 * and kept for this tab only, so a page the phone reloads in the background still knows it.
 */
export function takeOpenInvite(): InviteLink | null {
  const link = parseInviteUrl(window.location.href);
  if (link) window.history.replaceState(window.history.state, '', '/');
  try {
    if (link) sessionStorage.setItem(OPEN_KEY, JSON.stringify(link));
    return link ?? JSON.parse(sessionStorage.getItem(OPEN_KEY) || 'null');
  } catch {
    return link;
  }
}

export function forgetOpenInvite(): void {
  try {
    sessionStorage.removeItem(OPEN_KEY);
  } catch {
    // Nothing was kept.
  }
}

export const inviteUrl = ({ id, key }: InviteLink) => `${SITE_URL}/davet/${id}#${key}`;

const personKey = (input: BirthInput) => `${input.name.trim().toLocaleLowerCase('tr-TR')}|${input.birthDate}`;

function toText(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function toBytes(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
}

const importKey = (key: string) => crypto.subtle.importKey('raw', toBytes(key), 'AES-GCM', false, ['encrypt', 'decrypt']);

/** `role` is sealed in as well, so the answer cannot be swapped for the question. */
type Role = 'soran' | 'cevap';
const label = (role: Role) => new TextEncoder().encode(`muneccime-davet-${role}`);

/** Only what the calculation needs: no surname and nothing else from the profile. */
export async function sealPerson(input: BirthInput, key: string, role: Role): Promise<string> {
  const { district, city, country, latitude, longitude, timezone, timeZoneId } = input.location;
  const person = {
    name: readName(input).given.join(' ') || input.name,
    birthDate: input.birthDate,
    birthTime: input.birthTime,
    timeUnknown: Boolean(input.timeUnknown),
    location: { district, city, country, latitude, longitude, timezone, timeZoneId },
  };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: label(role) },
    await importKey(key),
    new TextEncoder().encode(JSON.stringify(person))
  );
  const box = new Uint8Array(12 + sealed.byteLength);
  box.set(iv);
  box.set(new Uint8Array(sealed), 12);
  return toText(box);
}

/** Null when the key does not fit or the content is not a person: it was written on someone else's phone. */
export async function openPerson(box: string, key: string, role: Role): Promise<BirthInput | null> {
  try {
    const bytes = toBytes(box);
    const text = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: label(role) },
      await importKey(key),
      bytes.slice(12)
    );
    return readPerson(JSON.parse(new TextDecoder().decode(text)));
  } catch {
    return null;
  }
}

function readPerson(raw: Record<string, unknown> | null): BirthInput | null {
  const place = raw?.location as Record<string, unknown> | undefined;
  const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const within = (value: unknown, limit: number) => typeof value === 'number' && Math.abs(value) <= limit;
  if (!raw || !place) return null;
  const birthDate = text(raw.birthDate, 10);
  const birthTime = text(raw.birthTime, 5);
  if (!/^(19|20)\d\d-\d\d-\d\d$/.test(birthDate) || Number.isNaN(Date.parse(birthDate))) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) return null;
  if (!within(place.latitude, 90) || !within(place.longitude, 180) || !within(place.timezone, 15)) return null;
  return {
    name: text(raw.name, 40) || 'O',
    birthDate,
    birthTime,
    timeUnknown: raw.timeUnknown === true,
    location: {
      district: text(place.district, 80) || undefined,
      city: text(place.city, 80),
      country: text(place.country, 80),
      latitude: place.latitude as number,
      longitude: place.longitude as number,
      timezone: place.timezone as number,
      timeZoneId: text(place.timeZoneId, 60) || undefined,
    },
    houseSystem: 'placidus',
    ayanamsa: 'lahiri',
  };
}

function readAll(storage = accountKey(INVITES_KEY)): SentInvite[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(storage) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(invites: SentInvite[]): void {
  localStorage.setItem(accountKey(INVITES_KEY), JSON.stringify(invites));
}

/** An answered one stays; an unanswered one is of no use once its link has died. */
export const loadInvites = (input: BirthInput, now = Date.now()): SentInvite[] =>
  readAll().filter((i) => i.person === personKey(input) && (i.answer || i.expiresAt > now));

export const isOwnInvite = (id: string): boolean => readAll().some((i) => i.id === id);

export async function createInvite(input: BirthInput): Promise<SentInvite> {
  const key = toText(crypto.getRandomValues(new Uint8Array(32)));
  const made = await callLinkApi<{ id: string; owner: string; expiresAt: number }>('POST', '/api/invite', {
    box: await sealPerson(input, key, 'soran'),
  });
  const invite: SentInvite = { id: made.id, owner: made.owner, expiresAt: made.expiresAt, key, createdAt: Date.now(), person: personKey(input) };
  try {
    writeAll([invite, ...readAll()]);
  } catch {
    // Without its record the answer could never be opened, so the link must not go out.
    await callLinkApi('DELETE', `/api/invite/${invite.id}`, { owner: invite.owner }).catch(() => undefined);
    throw new Error('Telefonunda yer kalmadığı için link hazırlanamadı.');
  }
  return invite;
}

/** Fetches the answers that have come in. Offline it changes nothing. */
export async function collectAnswers(input: BirthInput): Promise<SentInvite[]> {
  const waiting = loadInvites(input).filter((i) => !i.answer);
  await Promise.all(
    waiting.map(async ({ id, key, owner }) => {
      const storage = accountKey(INVITES_KEY);
      try {
        const { reply } = await callLinkApi<{ reply: string | null }>('POST', `/api/invite/${id}/collect`, { owner });
        if (!reply) return;
        const answer = await openPerson(reply, key, 'cevap');
        // Another account may have been opened meanwhile.
        if (!answer || storage !== accountKey(INVITES_KEY)) return;
        writeAll(readAll().map((i) => (i.id === id ? { ...i, answer } : i)));
        await callLinkApi('DELETE', `/api/invite/${id}/reply`, { owner });
      } catch (err) {
        if (!(err instanceof LinkError)) console.error('Invitation could not be read:', err);
      }
    })
  );
  return loadInvites(input);
}

export async function deleteInvite({ id, owner }: SentInvite): Promise<void> {
  try {
    await callLinkApi('DELETE', `/api/invite/${id}`, { owner });
  } catch (err) {
    // Gone from the server already is as good as deleted.
    if (!(err instanceof LinkError && err.status === 404)) throw err;
  }
  writeAll(readAll().filter((i) => i.id !== id));
}

/**
 * For someone who deletes their data: the invitations of the open account, or of everyone on this
 * device. Offline ones are left to run out; without the key kept here nobody can read them.
 */
export async function deleteAllInvites(ofEveryone = false): Promise<void> {
  const invites = ofEveryone
    ? Object.keys(localStorage).filter((key) => key.startsWith(INVITES_KEY)).flatMap((key) => readAll(key))
    : readAll();
  await Promise.allSettled(invites.map(deleteInvite));
}

export async function openInvite({ id, key }: InviteLink): Promise<{ from: BirthInput; answered: boolean }> {
  const { box, answered } = await callLinkApi<{ box: string; answered: boolean }>('GET', `/api/invite/${id}`);
  const from = await openPerson(box, key, 'soran');
  if (!from) throw new Error('Link eksik kopyalanmış. Tamamını yeniden aç.');
  return { from, answered };
}

export async function answerInvite({ id, key }: InviteLink, input: BirthInput): Promise<void> {
  await callLinkApi('POST', `/api/invite/${id}/reply`, { box: await sealPerson(input, key, 'cevap') });
}
