import { apiUrl } from './platform';

export class LinkError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** One request to the invitation or notification routes. `status` 0 means the server was not reached. */
export async function callLinkApi<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new LinkError('Sunucuya ulaşamadım. İnternetini kontrol edip tekrar dene.', 0);
  }
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer) throw new LinkError(answer?.error || 'Sunucu cevap vermedi. Biraz sonra tekrar dene.', res.status);
  return answer as T;
}
