import { apiUrl } from './platform';

/** Adds the local time at which a used-up daily AI quota starts again. */
function describeFailure(failure: { error?: string; retryAt?: string }, fallback: string): string {
  const message = failure.error || fallback;
  const retryAt = failure.retryAt ? new Date(failure.retryAt) : null;
  if (!retryAt || Number.isNaN(retryAt.getTime())) return message;
  const when = retryAt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const day = retryAt.toDateString() === new Date().toDateString() ? 'Bugün' : 'Yarın';
  return `${message} ${day} saat ${when} civarında yenilenir.`;
}

const RETRY_DELAYS_MS = [1_000, 3_000];

/** A dropped connection is usually over in a moment, so the request is sent again before giving up. */
async function postWithRetry(url: string, payload: unknown, signal?: AbortSignal): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(apiUrl(url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify(payload),
        signal,
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      if (attempt >= RETRY_DELAYS_MS.length) {
        throw new Error(
          'Yapay zekâ sunucusuna ulaşılamadı. İnternet bağlantını, VPN ya da reklam engelleyiciyi kontrol et.'
        );
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
}

/** Sends one request and returns its JSON answer; a failure carries the server's own message. */
export async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await postWithRetry(url, payload);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    throw new Error(describeFailure(body ?? {}, 'Sunucu yanıt vermekte gecikti. Lütfen tekrar dene.'));
  }
  return body as T;
}

export interface SseCallbacks<TMeta = Record<string, unknown>> {
  onDelta: (textChunk: string, accumulated: string) => void;
  onDone: (fullText: string, meta: TMeta) => void;
  onError: (message: string) => void;
}

/**
 * Consumes Server-Sent Events (SSE) emitted by /api/oracle-stream,
 * /api/mirror-stream, and /api/tarot-life-stream on Node, Vercel, and Netlify.
 */
export async function fetchSseStream<TMeta = Record<string, unknown>>(
  url: string,
  payload: unknown,
  callbacks: SseCallbacks<TMeta>,
  signal?: AbortSignal
): Promise<void> {
  const res = await postWithRetry(url, payload, signal);

  if (!res.ok) {
    let errMsg = 'Sunucu yanıt vermekte gecikti. Lütfen tekrar dene.';
    try {
      const txt = await res.text();
      errMsg = describeFailure(JSON.parse(txt) ?? {}, errMsg);
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(errMsg);
  }

  if (!res.body) {
    throw new Error('Canlı akış bu tarayıcıda desteklenmiyor.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let accumulated = '';
  let doneFired = false;

  const processBlock = (rawBlock: string) => {
    const lines = rawBlock.split('\n');
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      let evt: { type?: string; text?: string; fullText?: string; meta?: TMeta; error?: string; retryAt?: string };
      try {
        evt = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (evt.type === 'delta' && typeof evt.text === 'string' && evt.text.length > 0) {
        accumulated += evt.text;
        callbacks.onDelta(evt.text, accumulated);
      } else if (evt.type === 'reset') {
        accumulated = '';
      } else if (evt.type === 'done') {
        doneFired = true;
        callbacks.onDone(
          typeof evt.fullText === 'string' ? evt.fullText : accumulated,
          (evt.meta || {}) as TMeta
        );
      } else if (evt.type === 'error') {
        doneFired = true;
        callbacks.onError(describeFailure(evt, 'Akış sırasında beklenmedik bir hata oluştu.'));
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';
    for (const part of parts) {
      processBlock(part);
    }
  }

  if (buffer.trim()) {
    processBlock(buffer);
  }

  if (!doneFired) {
    callbacks.onDone(accumulated, {} as TMeta);
  }
}
