import {
  asRecord,
  cleanText,
  corsHeaders,
  isCrossSite,
  takeRateLimitSlot,
} from './requestGuard.ts';

const REASONS = new Set(['offensive', 'harmful', 'wrong', 'other']);

/** The part of a Cloudflare D1 database used here. */
export interface ReportDatabase {
  prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> }; run(): Promise<unknown> };
}

/** Stores a reported AI answer. Only the reported text is kept, never who sent it. */
export async function handleReport(request: Request, db: ReportDatabase | undefined, client: string): Promise<Response> {
  const getHeader = (name: string) => request.headers.get(name);
  const headers = corsHeaders(getHeader('origin'));
  const reply = (status: number, body: unknown) => Response.json(body, { status, headers });

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply(405, { error: 'Geçersiz istek.' });
  if (isCrossSite(getHeader)) {
    return reply(403, { error: 'Bu istek yalnızca uygulamanın içinden yapılabilir.' });
  }
  if (takeRateLimitSlot(client, 'report') > 0) {
    return reply(429, { error: 'Çok fazla bildirim gönderdin. Biraz sonra tekrar dene.' });
  }

  const text = await request.text();
  let body: Record<string, unknown>;
  try {
    if (text.length > 20_000) throw new SyntaxError('Report too large');
    body = asRecord(JSON.parse(text));
  } catch {
    return reply(400, { error: 'Geçersiz istek.' });
  }
  const reason = cleanText(body.reason, 20);
  const answer = cleanText(body.answer, 4000);
  if (!REASONS.has(reason) || !answer) return reply(400, { error: 'Geçersiz istek.' });

  if (!db) {
    console.error('No D1 database is bound as DB, so a report could not be stored.');
    return reply(503, { error: 'Bildirim şu an kaydedilemiyor. Biraz sonra tekrar dene.' });
  }
  try {
    await db
      .prepare(
        'CREATE TABLE IF NOT EXISTS ai_reports (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, reason TEXT NOT NULL, answer TEXT NOT NULL, note TEXT NOT NULL)'
      )
      .run();
    await db
      .prepare('INSERT INTO ai_reports (created_at, reason, answer, note) VALUES (?, ?, ?, ?)')
      .bind(new Date().toISOString(), reason, answer, cleanText(body.note, 1000))
      .run();
  } catch (err) {
    console.error('Report could not be stored:', err);
    return reply(503, { error: 'Bildirim şu an kaydedilemiyor. Biraz sonra tekrar dene.' });
  }
  return reply(200, { ok: true });
}
