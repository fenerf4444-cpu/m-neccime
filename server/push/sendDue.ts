import type { Database } from '../database.ts';
import { sendPush, type VapidKeys } from './webPush.ts';

interface Row {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  notes: string;
  next_at: number;
}

interface Note {
  at: number;
  title: string;
  body: string;
}

/** The free plan allows 50 database and outside calls in one run and each note takes three; the rest goes a minute later. */
const BATCH = 15;
/** A note this late would tell the morning in the evening. */
const LATE_MS = 4 * 3_600_000;
const RETRY_MS = 10 * 60_000;

/** Sends every note whose time has come and puts the next one in its place. */
export async function sendDueNotes(db: Database, vapid: VapidKeys, now = Date.now(), send: typeof fetch = fetch) {
  const { results } = await db
    .prepare('SELECT * FROM push_subscriptions WHERE next_at <= ? ORDER BY next_at LIMIT ?')
    .bind(now, BATCH)
    .all<Row>();
  const remove = (id: string) => db.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(id).run();

  const outcomes = await Promise.all(
    results.map(async (row): Promise<'sent' | 'skipped' | 'gone' | 'failed'> => {
      const notes = JSON.parse(row.notes) as Note[];
      const due = notes.filter((n) => n.at <= now).at(-1);
      const rest = notes.filter((n) => n.at > now);
      // Taken before sending, so two runs at once cannot send it twice. The app may have renewed the row meanwhile.
      const taken = rest.length
        ? await db.prepare('UPDATE push_subscriptions SET notes = ?, next_at = ? WHERE id = ? AND next_at = ?')
            .bind(JSON.stringify(rest), rest[0].at, row.id, row.next_at).run()
        : await db.prepare('UPDATE push_subscriptions SET next_at = ? WHERE id = ? AND next_at = ?')
            .bind(now + LATE_MS, row.id, row.next_at).run();
      if (taken.meta.changes === 0) return 'skipped';
      if (!due || now - due.at > LATE_MS) {
        if (rest.length === 0) await remove(row.id);
        return 'skipped';
      }
      let status = 0;
      try {
        status = await sendPush(row, { title: due.title, body: due.body }, vapid, send);
      } catch (err) {
        console.error('Push failed:', err instanceof Error ? err.message : err);
      }
      if (status === 404 || status === 410) {
        await remove(row.id);
        return 'gone';
      }
      if (status >= 200 && status < 300) {
        // Nothing left to send: the person has not opened the app for two weeks.
        if (rest.length === 0) await remove(row.id);
        return 'sent';
      }
      console.error('Push refused with status', status);
      const isTemporary = status === 0 || status === 429 || status >= 500;
      if (isTemporary) {
        await db.prepare('UPDATE push_subscriptions SET notes = ?, next_at = ? WHERE id = ?')
          .bind(JSON.stringify([due, ...rest]), now + RETRY_MS, row.id).run();
      } else if (rest.length === 0) {
        await remove(row.id);
      }
      return 'failed';
    })
  );
  await db.prepare('DELETE FROM invites WHERE expires_at < ?').bind(now).run();
  return outcomes;
}
