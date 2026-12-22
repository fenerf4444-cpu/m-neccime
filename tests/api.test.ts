import { beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.hoisted(() => vi.fn());
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create };
  },
}));

import { handleWebApiRequest, resetModelCooldowns } from '../server/apiApp';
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
  resetModelCooldowns();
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

  it('does not spend Netlify team credits unless allowed', async () => {
    vi.stubEnv('NETLIFY_AI_GATEWAY_KEY', 'k');
    vi.stubEnv('GOOGLE_GEMINI_BASE_URL', 'https://gateway.example');
    create.mockResolvedValue(answer);
    const ask = () => post('/api/oracle', { mode: 'chat', dossierText: 'x' });
    expect((await ask()).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
    vi.stubEnv('ALLOW_NETLIFY_AI_GATEWAY', 'true');
    expect((await ask()).status).toBe(200);
    vi.unstubAllEnvs();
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

  it('streams text, then metadata, and falls through missing models', async () => {
    const chunk = (text: string) => ({ event_type: 'step.delta', delta: { type: 'text', text } });
    create.mockRejectedValueOnce(new Error('404 NOT_FOUND model')).mockResolvedValueOnce(
      (async function* () {
        yield chunk('Bugün sakin ');
        yield chunk('kal.\n---ME');
        yield chunk('TA---\n{"mood":"smiling"}');
      })()
    );
    const res = await post('/api/oracle-stream', { dossierText: 'x', history: 'bad' });
    expect(res.headers.get('content-type')).toContain('text/event-stream');
    const events = (await res.text())
      .split('\n\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line.slice(6)));
    const shown = events.filter((e) => e.type === 'delta').map((e) => e.text).join('');
    expect(shown.trim()).toBe('Bugün sakin kal.');
    expect(events.at(-1)).toMatchObject({
      type: 'done',
      fullText: 'Bugün sakin kal.',
      meta: { mood: 'smiling' },
    });
  });

  it('asks for an opening from the person\'s own signal and sends the whole chart file', async () => {
    create.mockResolvedValue(answer);
    const dossierText = `${'a'.repeat(30_000)}SON`;
    await post('/api/oracle', { mode: 'welcome', dossierText });
    await post('/api/oracle-stream', { mode: 'welcome', dossierText });
    expect(create.mock.calls.length).toBeGreaterThanOrEqual(2);
    for (const [request] of create.mock.calls) {
      expect(request.input).toContain('AÇILIŞ SİNYALİ');
      expect(request.input).toContain('aSON');
      expect(request.input).not.toMatch(/hayal kırıklığını, yorgunluğu|nereden bildin/);
      expect(request.system_instruction).toContain('KANIT KURALLARI');
    }
  });

  it('reports an answer that was cut off instead of showing half of it', async () => {
    create.mockResolvedValueOnce(
      (async function* () {
        yield {
          event_type: 'step.delta',
          delta: { type: 'text', text: 'Başak yükselenin analitik ve detaycı' },
        };
      })()
    );
    const text = await (await post('/api/oracle-stream', { dossierText: 'x' })).text();
    expect(text).toContain('"error"');
    expect(text).not.toContain('"done"');
  });

  it('lets another model start over when one stops half-way', async () => {
    const stream = (events: object[]) =>
      (async function* () {
        yield* events;
      })();
    const delta = (text: string) => ({ event_type: 'step.delta', delta: { type: 'text', text } });
    create
      .mockResolvedValueOnce(stream([delta('Uzun bir cümlenin yarısında kesilen ilk cevap')]))
      .mockResolvedValueOnce(stream([delta('Tam cevap burada.'), { event_type: 'interaction.completed' }]));
    const text = await (await post('/api/oracle-stream', { dossierText: 'x' })).text();
    const events = text.split('\n\n').filter(Boolean).map((line) => JSON.parse(line.slice(6)));
    expect(events.map((e) => e.type)).toContain('reset');
    expect(events.at(-1)).toMatchObject({ type: 'done', fullText: 'Tam cevap burada.' });
  });

  it('asks another model when an answer rests on invented dates', async () => {
    const stream = async function* (text: string) {
      yield { event_type: 'step.delta', delta: { type: 'text', text } };
      yield { event_type: 'interaction.completed' };
    };
    create
      .mockImplementationOnce(async () => stream('5 Haziran 2027 günü terfi alacaksın.'))
      .mockImplementationOnce(async () => stream('3 Mart 2027 sonrası rahatlarsın.'));
    const text = await (
      await post('/api/oracle-stream', { dossierText: 'etkin olduğu dönem 3 Mart 2027' })
    ).text();
    const events = text.split('\n\n').filter(Boolean).map((line) => JSON.parse(line.slice(6)));
    expect(events.map((e) => e.type)).toContain('reset');
    expect(events.at(-1)).toMatchObject({ type: 'done', fullText: '3 Mart 2027 sonrası rahatlarsın.' });
  });

  it('moves on from a model that never starts answering, then skips it', async () => {
    vi.useFakeTimers();
    try {
      const stream = async function* () {
        yield { event_type: 'step.delta', delta: { type: 'text', text: 'Selam.' } };
        yield { event_type: 'interaction.completed' };
      };
      create.mockImplementation(({ model }) =>
        model === 'gemini-helium' ? new Promise(() => {}) : Promise.resolve(stream())
      );
      const ask = async () => {
        const text = (await post('/api/oracle-stream', { dossierText: 'x' })).text();
        await vi.advanceTimersByTimeAsync(9_500);
        return text;
      };
      expect(await ask()).toContain('"done"');
      expect(await ask()).toContain('"done"');
      expect(create.mock.calls.map(([req]) => req.model)).toEqual([
        'gemini-helium',
        'gemini-3.5-flash-lite',
        'gemini-3.5-flash-lite',
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops asking models whose daily quota is used up and says when it renews', async () => {
    create.mockRejectedValue(
      Object.assign(new Error('429 You exceeded your current quota'), {
        error: { details: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] },
      })
    );
    const ask = async () => (await post('/api/oracle-stream', { dossierText: 'x' })).text();
    const first = await ask();
    expect(first).toContain('AI_QUOTA');
    const { retryAt } = JSON.parse(first.trim().slice(6));
    const wait = new Date(retryAt).getTime() - Date.now();
    expect(wait).toBeGreaterThan(0);
    expect(wait).toBeLessThanOrEqual(25 * 3600_000);
    // Each of the four models once, no second round, and nothing for the next question.
    expect(create).toHaveBeenCalledTimes(4);
    expect(await ask()).toContain('AI_QUOTA');
    expect((await post('/api/oracle', { dossierText: 'x' })).status).toBe(503);
    expect(create).toHaveBeenCalledTimes(4);
  });

  it('keeps answering with the other models when one has used up its day', async () => {
    create
      .mockRejectedValueOnce(new Error('429 quota exceeded: requests per day'))
      .mockResolvedValue(answer);
    for (let i = 0; i < 2; i++) {
      expect((await post('/api/oracle', { dossierText: 'x' })).status).toBe(200);
    }
    expect(create.mock.calls.map(([r]) => r.model)).toEqual([
      'gemini-helium',
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash-lite',
    ]);
  });

  it('tries only one model when the account has no credit left', async () => {
    create.mockRejectedValue(new Error('402 Your prepayment credits are depleted.'));
    const text = await (await post('/api/oracle-stream', { dossierText: 'x' })).text();
    expect(text).toContain('AI_CREDIT');
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('counts streaming routes against the same limit', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      statuses.push((await post('/api/mirror-stream', { dossierText: 'x' })).status);
    }
    expect(statuses[0]).toBe(503);
    expect(statuses[10]).toBe(429);
  });

  it('blocks other websites', async () => {
    const res = await post('/api/tts', { text: 'x' }, { 'sec-fetch-site': 'cross-site' });
    expect(res.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('limits AI requests per client', async () => {
    create.mockResolvedValue(answer);
    const send = (ip: string) =>
      handleWebApiRequest(
        new Request('http://localhost/api/oracle', { method: 'POST', body: '{"dossierText":"x"}' }),
        ip
      );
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
