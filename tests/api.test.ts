import { beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create };
  },
}));

import { handleWebApiRequest } from '../server/apiApp';
import { resetRateLimits, takeRateLimitSlot } from '../server/requestGuard';

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  handleWebApiRequest(
    new Request(`http://localhost${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );

const answer = { output_text: JSON.stringify({ narration: 'Merhaba', mood: 'smiling' }) };

beforeEach(() => {
  resetRateLimits();
  create.mockReset();
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('API', () => {
  it('returns the model answer', async () => {
    create.mockResolvedValue(answer);
    const res = await post('/api/oracle', { mode: 'chat', dossierText: 'x' });
    expect(res.status).toBe(200);
    expect((await res.json()).narration).toBe('Merhaba');
  });

  it('falls through to the next model when one is missing or returns broken JSON', async () => {
    create
      .mockRejectedValueOnce(new Error('404 NOT_FOUND model'))
      .mockResolvedValueOnce({ output_text: '{"narration": "yar' })
      .mockResolvedValueOnce(answer);
    const res = await post('/api/oracle', { mode: 'chat', dossierText: 'x' });
    expect(res.status).toBe(200);
    expect(create).toHaveBeenCalledTimes(3);
  });

  it('hides configuration details when the key is missing', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const res = await post('/api/oracle', { mode: 'chat', dossierText: 'x' });
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain('GEMINI');
  });

  it('survives wrongly typed and malformed bodies', async () => {
    create.mockResolvedValue(answer);
    const typed = await post('/api/oracle', { dossierText: 'x', history: 'x', coveredTopics: 5 });
    expect(typed.status).toBe(200);
    expect((await post('/api/mirror', { focus: 5, dossierText: {} })).status).toBe(400);
    expect((await post('/api/oracle', '{bad')).status).toBe(400);
  });

  it('blocks other websites', async () => {
    const res = await post('/api/tts', { text: 'x' }, { 'sec-fetch-site': 'cross-site' });
    expect(res.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('limits AI requests per client', async () => {
    create.mockResolvedValue(answer);
    const send = (ip: string) =>
      post('/api/oracle', { dossierText: 'x' }, { 'x-nf-client-connection-ip': ip });
    for (let i = 0; i < 10; i++) expect((await send('1.1.1.1')).status).toBe(200);
    const blocked = await send('1.1.1.1');
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await send('2.2.2.2')).status).toBe(200);
  });

  it('frees the slot after the window', () => {
    for (let i = 0; i < 10; i++) expect(takeRateLimitSlot('a', 'ai', 1000)).toBe(0);
    expect(takeRateLimitSlot('a', 'ai', 2000)).toBe(59);
    expect(takeRateLimitSlot('a', 'ai', 61_001)).toBe(0);
  });
});
