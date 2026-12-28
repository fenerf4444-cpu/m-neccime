import type { ApiHandlerResult } from './apiApp.ts';
import { sha256, type Database } from './database.ts';
import { asRecord, cleanText } from './requestGuard.ts';

/** Relationship invitations and the daily notes: the only things the server keeps, and for a limited time. */

export const LINK_ROUTES = /^\/api\/(invite(\/[\w-]{22}(\/(reply|collect))?)?|push(\/stop)?)$/;

const DAY = 86_400_000;
const INVITE_DAYS = 30;
const BOX = /^[\w-]{40,4000}$/;
const TOKEN = /^[\w-]{22}$/;
const MAX_NOTES = 14;
/** Only the push services of the browsers, so this server cannot be made to call other addresses. */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w-]+\.push\.apple\.com|[\w-]+\.notify\.windows\.com)$/;

const PRIVATE = 'no-store';
const ok = (json: unknown = { ok: true }): ApiHandlerResult => ({ status: 200, json, cacheControl: PRIVATE });
const fail = (status: number, error: string): ApiHandlerResult => ({ status, json: { error }, cacheControl: PRIVATE });
const GONE = 'Bu davetin süresi dolmuş ya da silinmiş.';

const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function handleInvite(db: Database, method: string, path: string[], body: Record<string, unknown>, now: number) {
  const [id, action] = path;
  if (!id) {
    if (method !== 'POST') return fail(405, 'Geçersiz istek.');
    const box = cleanText(body.box, 4001);
    if (!BOX.test(box)) return fail(400, 'Davet hazırlanamadı.');
    const invite = { id: randomToken(), owner: randomToken() };
    await db.prepare('DELETE FROM invites WHERE expires_at < ?').bind(now).run();
    await db
      .prepare('INSERT INTO invites (id, owner_hash, box, expires_at) VALUES (?, ?, ?, ?)')
      .bind(invite.id, await sha256(invite.owner), box, now + INVITE_DAYS * DAY)
      .run();
    return ok({ ...invite, expiresAt: now + INVITE_DAYS * DAY });
  }
  if (method === 'GET' && !action) {
    const row = await db
      .prepare('SELECT box, reply IS NOT NULL AS answered FROM invites WHERE id = ? AND expires_at > ?')
      .bind(id, now)
      .first<{ box: string; answered: number }>();
    return row ? ok({ box: row.box, answered: row.answered === 1 }) : fail(404, GONE);
  }
  if (method === 'POST' && action === 'reply') {
    const box = cleanText(body.box, 4001);
    if (!BOX.test(box)) return fail(400, 'Cevabın gönderilemedi.');
    const { meta } = await db
      .prepare('UPDATE invites SET reply = ? WHERE id = ? AND reply IS NULL AND expires_at > ?')
      .bind(box, id, now)
      .run();
    if (meta.changes > 0) return ok();
    const row = await db.prepare('SELECT id FROM invites WHERE id = ? AND expires_at > ?').bind(id, now).first();
    return row ? fail(409, 'Bu davet daha önce cevaplanmış.') : fail(404, GONE);
  }
  const owner = cleanText(body.owner, 40);
  if (!TOKEN.test(owner)) return fail(400, 'Geçersiz istek.');
  if (method === 'POST' && action === 'collect') {
    // Only the sender may see the answer: the link alone is not enough.
    const row = await db
      .prepare('SELECT reply FROM invites WHERE id = ? AND owner_hash = ? AND expires_at > ?')
      .bind(id, await sha256(owner), now)
      .first<{ reply: string | null }>();
    return row ? ok(row) : fail(404, GONE);
  }
  if (method === 'DELETE' && action === 'reply') {
    // The sender has it now. The empty text keeps the invitation marked as answered.
    await db
      .prepare("UPDATE invites SET reply = '' WHERE id = ? AND owner_hash = ? AND reply IS NOT NULL")
      .bind(id, await sha256(owner))
      .run();
    return ok();
  }
  if (method === 'DELETE' && !action) {
    await db.prepare('DELETE FROM invites WHERE id = ? AND owner_hash = ?').bind(id, await sha256(owner)).run();
    return ok();
  }
  return fail(405, 'Geçersiz istek.');
}

async function handlePush(db: Database, method: string, stop: boolean, body: Record<string, unknown>, now: number) {
  if (method !== 'POST') return fail(405, 'Geçersiz istek.');
  const subscription = asRecord(body.subscription);
  const keys = asRecord(subscription.keys);
  const endpoint = cleanText(subscription.endpoint, 1000);
  if (!URL.canParse(endpoint)) return fail(400, 'Bildirim adresi geçersiz.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.port || !PUSH_HOSTS.test(url.hostname)) return fail(400, 'Bildirim adresi geçersiz.');
  const id = await sha256(endpoint);
  if (stop) {
    await db.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(id).run();
    return ok();
  }
  const p256dh = cleanText(keys.p256dh, 200);
  const auth = cleanText(keys.auth, 60);
  if (!/^[\w-]{86,88}=?$/.test(p256dh) || !/^[\w-]{22}(==)?$/.test(auth)) return fail(400, 'Bildirim anahtarı geçersiz.');
  const notes = (Array.isArray(body.notes) ? body.notes : [])
    .slice(0, MAX_NOTES)
    .map((raw) => {
      const n = asRecord(raw);
      return { at: Number(n.at), title: cleanText(n.title, 80), body: cleanText(n.body, 240) };
    })
    .filter((n) => Number.isInteger(n.at) && n.at > now && n.at < now + 32 * DAY && n.title && n.body)
    .sort((a, b) => a.at - b.at);
  if (notes.length === 0) return fail(400, 'Gönderilecek bildirim yok.');
  await db
    .prepare(
      `INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, notes, next_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth, notes = excluded.notes, next_at = excluded.next_at`
    )
    .bind(id, endpoint, p256dh, auth, JSON.stringify(notes), notes[0].at)
    .run();
  return ok({ ok: true, count: notes.length });
}

export async function handleLinks(
  db: Database | undefined,
  method: string,
  pathname: string,
  raw: unknown,
  now = Date.now()
): Promise<ApiHandlerResult> {
  if (!db) return fail(503, 'Bu özellik bu adreste kapalı.');
  const [, , route, ...path] = pathname.split('/');
  const body = asRecord(raw);
  return route === 'invite' ? handleInvite(db, method, path, body, now) : handlePush(db, method, path[0] === 'stop', body, now);
}
