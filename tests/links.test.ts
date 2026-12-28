import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createHmac, webcrypto } from 'node:crypto';
import { handleWebApiRequest } from '../server/apiApp';
import { openLocalDatabase } from '../server/localDatabase';
import { handleLinks } from '../server/linkApi';
import { sendDueNotes } from '../server/push/sendDue';
import { encryptPayload, fromBase64Url, signVapid, toBase64Url } from '../server/push/webPush';
import {
  answerInvite,
  collectAnswers,
  createInvite,
  deleteInvite,
  inviteUrl,
  isOwnInvite,
  loadInvites,
  openInvite,
  openPerson,
  parseInviteUrl,
  sealPerson,
} from '../src/services/inviteService';
import type { BirthInput } from '../src/types';

const place = { city: 'İzmir', district: 'Bornova', country: 'Türkiye', latitude: 38.46, longitude: 27.22, timezone: 3, timeZoneId: 'Europe/Istanbul' };
const person = (name: string, birthDate: string): BirthInput => ({
  name, birthDate, birthTime: '07:15', location: place, houseSystem: 'placidus', ayanamsa: 'lahiri',
});
const ayse = person('Ayşe Yılmaz', '1991-05-12');
const can = person('Can Demir', '1989-11-02');

let db = openLocalDatabase();
const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});
let visitor = 0;
const sentBodies: string[] = [];

beforeEach(() => {
  db = openLocalDatabase();
  store.clear();
  sentBodies.length = 0;
  visitor += 1;
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (init?.body) sentBodies.push(String(init.body));
    return handleWebApiRequest(new Request(`https://muneccime.test${path}`, init), `10.1.0.${visitor}`, db);
  });
});

describe('Relationship invitation', () => {
  it('goes to the other phone and back without the server reading anything', async () => {
    const invite = await createInvite(ayse);
    const link = parseInviteUrl(inviteUrl(invite))!;
    expect(link).toEqual({ id: invite.id, key: invite.key });
    expect(isOwnInvite(link.id)).toBe(true);

    const { from, answered } = await openInvite(link);
    expect(answered).toBe(false);
    // The surname stays on the sender's phone.
    expect(from).toMatchObject({ name: 'Ayşe', birthDate: '1991-05-12', birthTime: '07:15', location: place });
    expect(await collectAnswers(ayse)).toEqual([invite]);

    await answerInvite(link, can);
    expect((await collectAnswers(ayse))[0].answer).toMatchObject({ name: 'Can', birthDate: '1989-11-02' });
    expect(loadInvites(can)).toEqual([]);

    // Once fetched, the answer is wiped; the link still opens, but takes no second answer.
    const row = await db.prepare('SELECT reply FROM invites').first<{ reply: string }>();
    expect(row!.reply).toBe('');
    expect((await openInvite(link)).answered).toBe(true);
    await expect(answerInvite(link, can)).rejects.toMatchObject({ status: 409 });

    const seen = sentBodies.join(' ') + JSON.stringify(await db.prepare('SELECT * FROM invites').all());
    for (const secret of ['Ayşe', 'Can', '1991-05-12', '1989-11-02', 'Bornova', invite.key]) expect(seen).not.toContain(secret);
  });

  it('is closed by its sender only, and ends after 30 days', async () => {
    const invite = await createInvite(ayse);
    const stranger = toBase64Url(new Uint8Array(16));
    await fetch(`/api/invite/${invite.id}`, { method: 'DELETE', body: JSON.stringify({ owner: stranger }) });
    expect((await fetch(`/api/invite/${invite.id}/collect`, { method: 'POST', body: JSON.stringify({ owner: stranger }) })).status).toBe(404);
    await expect(openInvite(invite)).resolves.toBeTruthy();
    expect((await handleLinks(db, 'GET', `/api/invite/${invite.id}`, null, invite.expiresAt + 1)).status).toBe(404);
    await deleteInvite(invite);
    await expect(openInvite(invite)).rejects.toMatchObject({ status: 404 });
    expect(loadInvites(ayse)).toEqual([]);
  });

  it('refuses a wrong key, a swapped box and made-up content', async () => {
    const key = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
    const other = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
    const box = await sealPerson(ayse, key, 'soran');
    expect(await openPerson(box, other, 'soran')).toBeNull();
    expect(await openPerson(box, key, 'cevap')).toBeNull();
    expect(await openPerson(await sealPerson({ ...ayse, birthDate: 'dün' }, key, 'soran'), key, 'soran')).toBeNull();
    expect(await openPerson(await sealPerson({ ...ayse, location: { ...place, latitude: 400 } }, key, 'soran'), key, 'soran')).toBeNull();
    expect(parseInviteUrl('https://muneccime.pages.dev/')).toBeNull();
    expect(parseInviteUrl('https://muneccime.pages.dev/davet/kısa#anahtar')).toBeNull();
    expect((await fetch('/api/invite', { method: 'POST', body: JSON.stringify({ box: '<script>' }) })).status).toBe(400);
  });

  it('says so where there is no database', async () => {
    const res = await handleWebApiRequest(new Request('https://muneccime.test/api/invite', { method: 'POST', body: '{}' }), '10.2.0.1');
    expect(res.status).toBe(503);
  });
});

/** What a browser does with a push message, written with other tools than the sender uses. */
async function decrypt(body: Uint8Array, keys: webcrypto.CryptoKeyPair, auth: Uint8Array) {
  const hmac = (key: Uint8Array, ...data: Uint8Array[]) => new Uint8Array(createHmac('sha256', key).update(Buffer.concat(data)).digest());
  const text = (s: string) => new TextEncoder().encode(s);
  const [salt, senderPublic, sealed] = [body.slice(0, 16), body.slice(21, 86), body.slice(86)];
  const sender = await webcrypto.subtle.importKey('raw', senderPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await webcrypto.subtle.deriveBits({ name: 'ECDH', public: sender }, keys.privateKey, 256));
  const own = new Uint8Array(await webcrypto.subtle.exportKey('raw', keys.publicKey));
  const one = new Uint8Array([1]);
  const ikm = hmac(hmac(auth, shared), text('WebPush: info\0'), own, senderPublic, one);
  const prk = hmac(salt, ikm);
  const key = await webcrypto.subtle.importKey('raw', hmac(prk, text('Content-Encoding: aes128gcm\0'), one).slice(0, 16), 'AES-GCM', false, ['decrypt']);
  const iv = hmac(prk, text('Content-Encoding: nonce\0'), one).slice(0, 12);
  const plain = new Uint8Array(await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, sealed));
  expect(plain.at(-1)).toBe(2);
  return new TextDecoder().decode(plain.slice(0, -1));
}

const P256 = { name: 'ECDH', namedCurve: 'P-256' };

describe('Web push', () => {
  it('matches the example of RFC 8291', async () => {
    const jwk = (x: string, y: string, d?: string) => ({ kty: 'EC', crv: 'P-256', x, y, d });
    const pub = fromBase64Url('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8');
    const [x, y] = [toBase64Url(pub.slice(1, 33)), toBase64Url(pub.slice(33))];
    const keys = {
      publicKey: await crypto.subtle.importKey('jwk', jwk(x, y), P256, true, []),
      privateKey: await crypto.subtle.importKey('jwk', jwk(x, y, 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), P256, true, ['deriveBits']),
    };
    const body = await encryptPayload(
      'When I grow up, I want to be a watermelon',
      { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
      { salt: fromBase64Url('DGv6ra1nlYgDCS1FRnbzlw'), keys: keys as CryptoKeyPair }
    );
    expect(toBase64Url(body)).toBe(
      'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
    );
  });

  async function vapidKeys() {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const publicKey = toBase64Url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
    return { pair, vapid: { publicKey, privateKey: jwk.d!, subject: 'https://muneccime.test' } };
  }

  async function browser() {
    const keys = await webcrypto.subtle.generateKey(P256, true, ['deriveBits']);
    const auth = webcrypto.getRandomValues(new Uint8Array(16));
    const p256dh = toBase64Url(new Uint8Array(await webcrypto.subtle.exportKey('raw', keys.publicKey)));
    return { keys, auth, json: { p256dh, auth: toBase64Url(auth) } };
  }

  it('signs for the push service it calls', async () => {
    const { pair, vapid } = await vapidKeys();
    const [, jwt] = /^vapid t=([^,]+), k=/.exec(await signVapid('https://fcm.googleapis.com/fcm/send/abc', vapid, 1_000_000))!;
    const [head, claims, signature] = jwt.split('.');
    expect(JSON.parse(atob(claims))).toEqual({ aud: 'https://fcm.googleapis.com', exp: 1000 + 43200, sub: 'https://muneccime.test' });
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, fromBase64Url(signature), new TextEncoder().encode(`${head}.${claims}`));
    expect(ok).toBe(true);
  });

  const HOUR = 3_600_000;
  const endpoint = 'https://fcm.googleapis.com/fcm/send/abc';
  const save = async (notes: unknown, at = endpoint, keys?: object, now = Date.now()) =>
    handleLinks(db, 'POST', '/api/push', { subscription: { endpoint: at, keys: keys ?? (await browser()).json }, notes }, now);
  const count = async () => (await db.prepare('SELECT COUNT(*) AS n FROM push_subscriptions').first<{ n: number }>())!.n;

  it('sends each note once, at its time, and only the browser can read it', async () => {
    const { vapid } = await vapidKeys();
    const phone = await browser();
    const now = Date.now();
    const notes = [1, 25].map((h) => ({ at: now + h * HOUR, title: `Bugün: ${h}`, body: 'Bir haber gelebilir.' }));
    expect((await save(notes, endpoint, phone.json, now)).json).toEqual({ ok: true, count: 2 });
    const posted: { url: string; init: RequestInit }[] = [];
    const send = (async (url: string, init: RequestInit) => {
      posted.push({ url, init });
      return new Response(null, { status: 201 });
    }) as unknown as typeof fetch;

    expect(await sendDueNotes(db, vapid, now, send)).toEqual([]);
    // Two runs at the same moment must not send it twice.
    const both = await Promise.all([1, 2].map(() => sendDueNotes(db, vapid, now + HOUR, send)));
    expect(both.flat().filter((o) => o === 'sent')).toHaveLength(1);
    expect(posted).toHaveLength(1);
    expect(posted[0].url).toBe(endpoint);
    expect(JSON.parse(await decrypt(posted[0].init.body as Uint8Array, phone.keys, phone.auth))).toEqual({ title: 'Bugün: 1', body: 'Bir haber gelebilir.' });
    expect(await sendDueNotes(db, vapid, now + 25 * HOUR, send)).toEqual(['sent']);
    // The last one is out, so nothing about this phone is kept.
    expect(await count()).toBe(0);
  });

  it('forgets a dead address, tries again after a fault and drops what is too late', async () => {
    const { vapid } = await vapidKeys();
    const now = Date.now();
    const notes = [1, 25].map((h) => ({ at: now + h * HOUR, title: 'Bugün', body: 'Not' }));
    const answer = (status: number) => (async () => new Response(null, { status })) as unknown as typeof fetch;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await save(notes, endpoint, undefined, now);
    expect(await sendDueNotes(db, vapid, now + HOUR, answer(503))).toEqual(['failed']);
    expect(await sendDueNotes(db, vapid, now + HOUR + 60_000, answer(201))).toEqual([]);
    expect(await sendDueNotes(db, vapid, now + HOUR + 11 * 60_000, answer(201))).toEqual(['sent']);
    expect(await sendDueNotes(db, vapid, now + 30 * HOUR, answer(201))).toEqual(['skipped']);
    expect(await count()).toBe(0);
    await save(notes, endpoint, undefined, now);
    expect(await sendDueNotes(db, vapid, now + HOUR, answer(410))).toEqual(['gone']);
    expect(await count()).toBe(0);
    vi.restoreAllMocks();
  });

  it('keeps notes that were renewed while one was being sent', async () => {
    const { vapid } = await vapidKeys();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const status of [201, 503]) {
      const now = Date.now();
      await save([{ at: now + HOUR, title: 'Bugün', body: 'Eski' }], endpoint, undefined, now);
      const send = (async () => {
        await save([{ at: now + 25 * HOUR, title: 'Bugün', body: 'Yeni' }], endpoint, undefined, now);
        return new Response(null, { status });
      }) as unknown as typeof fetch;
      await sendDueNotes(db, vapid, now + HOUR, send);
      const row = await db.prepare('SELECT notes FROM push_subscriptions').first<{ notes: string }>();
      expect(JSON.parse(row!.notes)).toMatchObject([{ body: 'Yeni' }]);
    }
    vi.restoreAllMocks();
  });

  it('takes only push services and forgets a phone on request', async () => {
    const notes = [{ at: Date.now() + HOUR, title: 'Bugün', body: 'Not' }];
    for (const bad of ['http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'https://127.0.0.1/x', 'yok'])
      expect((await save(notes, bad)).status).toBe(400);
    expect((await save([{ at: 5, title: 'Eski', body: 'Not' }])).status).toBe(400);
    expect((await save(notes)).status).toBe(200);
    expect((await save(notes)).status).toBe(200);
    expect(await count()).toBe(1);
    await handleLinks(db, 'POST', '/api/push/stop', { subscription: { endpoint } });
    expect(await count()).toBe(0);
  });
});
