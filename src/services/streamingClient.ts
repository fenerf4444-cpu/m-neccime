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
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let errMsg = 'Sunucu yanıt vermekte gecikti. Lütfen tekrar dene.';
    try {
      const txt = await res.text();
      const parsed = JSON.parse(txt) as { error?: string };
      if (parsed?.error) errMsg = parsed.error;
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
      let evt: { type?: string; text?: string; fullText?: string; meta?: TMeta; error?: string };
      try {
        evt = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (evt.type === 'delta' && typeof evt.text === 'string' && evt.text.length > 0) {
        accumulated += evt.text;
        callbacks.onDelta(evt.text, accumulated);
      } else if (evt.type === 'done') {
        doneFired = true;
        callbacks.onDone(
          typeof evt.fullText === 'string' ? evt.fullText : accumulated,
          (evt.meta || {}) as TMeta
        );
      } else if (evt.type === 'error') {
        doneFired = true;
        callbacks.onError(evt.error || 'Akış sırasında beklenmedik bir hata oluştu.');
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
