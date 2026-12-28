import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleWebApiRequest } from '../server/apiApp';
import { handleReport } from '../server/reports';
import { openLocalDatabase } from '../server/localDatabase';
import type { Database } from '../server/database';
import { resetRateLimits } from '../server/requestGuard';
import { apiUrl } from '../src/services/platform';

const APP = 'https://localhost';
const fromApp = { origin: APP, 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' };

beforeEach(() => {
  resetRateLimits();
  vi.stubEnv('GEMINI_API_KEY', '');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('requests from the Android app', () => {
  it('answers the check a browser makes before the request itself', async () => {
    const res = await handleWebApiRequest(new Request('https://x/api/daily', { method: 'OPTIONS', headers: { origin: APP } }));
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe(APP);
    expect(res.headers.get('access-control-allow-headers')).toBe('Content-Type');
  });

  it('lets the app in and keeps other websites out', async () => {
    const ask = (origin: string) =>
      handleWebApiRequest(
        new Request('https://x/api/oracle', {
          method: 'POST',
          headers: { ...fromApp, origin },
          body: JSON.stringify({ mode: 'chat', dossierText: 'x' }),
        })
      );
    const app = await ask(APP);
    expect(app.status).toBe(503); // reached the handler, which has no key in this test
    expect(app.headers.get('access-control-allow-origin')).toBe(APP);
    for (const origin of ['https://evil.example', 'http://localhost', 'https://localhost.evil.example']) {
      const other = await ask(origin);
      expect(other.status).toBe(403);
      expect(other.headers.has('access-control-allow-origin')).toBe(false);
    }
  });

  it('uses the full server address only inside the app', () => {
    expect(apiUrl('/api/daily')).toBe('/api/daily');
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    expect(apiUrl('/api/daily')).toBe('https://muneccime.pages.dev/api/daily');
    vi.unstubAllGlobals();
  });
});

describe('reported answers', () => {
  const makeDb = () => {
    const db = openLocalDatabase();
    const rows = async () => (await db.prepare('SELECT reason, answer, note FROM ai_reports').all()).results;
    return { db, rows };
  };
  const report = (db: Database | undefined, body: unknown, headers: Record<string, string> = fromApp) =>
    handleReport(new Request('https://x/api/report', { method: 'POST', headers, body: JSON.stringify(body) }), db, 'client');

  it('stores the reason, the answer and the note, and nothing else', async () => {
    const { db, rows } = makeDb();
    const res = await report(db, { reason: 'harmful', answer: ' Metin ', note: 'not', name: 'Deniz' });
    expect(res.status).toBe(200);
    expect(await rows()).toEqual([{ reason: 'harmful', answer: 'Metin', note: 'not' }]);
  });

  it('refuses broken, foreign and too many reports', async () => {
    const { db, rows } = makeDb();
    expect((await report(db, { reason: 'x', answer: 'a' })).status).toBe(400);
    expect((await report(db, { reason: 'wrong', answer: '' })).status).toBe(400);
    expect((await report(db, { reason: 'wrong', answer: 'a' }, { ...fromApp, origin: 'https://evil.example' })).status).toBe(403);
    expect(await rows()).toHaveLength(0);
    for (let i = 0; i < 8; i++) expect((await report(db, { reason: 'wrong', answer: 'a' })).status).toBe(200);
    expect((await report(db, { reason: 'wrong', answer: 'a' })).status).toBe(429);
  });

  it('says so when it cannot store a report', async () => {
    expect((await report(undefined, { reason: 'wrong', answer: 'a' })).status).toBe(503);
  });
});

describe('daily notes in the app', () => {
  it('plans them on the phone, replaces the old ones and never asks the server', async () => {
    let pending: { id: number }[] = [];
    let display = 'granted';
    const plugin = {
      checkPermissions: async () => ({ display }),
      requestPermissions: async () => ({ display }),
      createChannel: async () => undefined,
      getPending: async () => ({ notifications: pending }),
      cancel: async ({ notifications }: { notifications: { id: number }[] }) => {
        pending = pending.filter((p) => !notifications.some((n) => n.id === p.id));
      },
      schedule: async ({ notifications }: { notifications: { id: number }[] }) => void pending.push(...notifications),
    };
    vi.doMock('@capacitor/local-notifications', () => ({ LocalNotifications: plugin }));
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    try {
      const { pickChannel } = await import('../src/services/notesChannel');
      const channel = pickChannel();
      const notes = (count: number) => Array.from({ length: count }, (_, i) => ({ at: Date.now() + (i + 1) * 60_000, title: 'a', body: 'b' }));
      expect(await channel.state()).toBe('off');
      await channel.enable([{ at: Date.now() - 1000, title: 'eski', body: 'b' }, ...notes(14)]);
      expect(pending).toHaveLength(14);
      expect(await channel.state()).toBe('on');
      await channel.update(notes(3));
      expect(pending).toHaveLength(3);
      await channel.disable();
      expect(pending).toHaveLength(0);
      expect(await channel.state()).toBe('off');
      display = 'denied';
      await expect(channel.enable(notes(1))).rejects.toThrow('Bildirim izni kapalı');
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
      vi.doUnmock('@capacitor/local-notifications');
    }
  });
});
