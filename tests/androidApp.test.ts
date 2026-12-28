import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleWebApiRequest } from '../server/apiApp';
import { handleReport } from '../server/reports';
import type { ReportDatabase } from '../server/reports';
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
    const rows: unknown[][] = [];
    const db: ReportDatabase = {
      prepare: () => ({ run: async () => undefined, bind: (...v) => ({ run: async () => void rows.push(v) }) }),
    };
    return { db, rows };
  };
  const report = (db: ReportDatabase | undefined, body: unknown, headers: Record<string, string> = fromApp) =>
    handleReport(new Request('https://x/api/report', { method: 'POST', headers, body: JSON.stringify(body) }), db, 'client');

  it('stores the reason, the answer and the note, and nothing else', async () => {
    const { db, rows } = makeDb();
    const res = await report(db, { reason: 'harmful', answer: ' Metin ', note: 'not', name: 'Deniz' });
    expect(res.status).toBe(200);
    expect(rows).toHaveLength(1);
    expect(rows[0].slice(1)).toEqual(['harmful', 'Metin', 'not']);
  });

  it('refuses broken, foreign and too many reports', async () => {
    const { db, rows } = makeDb();
    expect((await report(db, { reason: 'x', answer: 'a' })).status).toBe(400);
    expect((await report(db, { reason: 'wrong', answer: '' })).status).toBe(400);
    expect((await report(db, { reason: 'wrong', answer: 'a' }, { ...fromApp, origin: 'https://evil.example' })).status).toBe(403);
    expect(rows).toHaveLength(0);
    for (let i = 0; i < 8; i++) expect((await report(db, { reason: 'wrong', answer: 'a' })).status).toBe(200);
    expect((await report(db, { reason: 'wrong', answer: 'a' })).status).toBe(429);
  });

  it('says so when it cannot store a report', async () => {
    expect((await report(undefined, { reason: 'wrong', answer: 'a' })).status).toBe(503);
  });
});
