/** Encrypts and signs one web push message (RFC 8291 and RFC 8292) with the crypto every runtime has. */

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface VapidKeys {
  /** Uncompressed P-256 point, base64url. The browser subscribes with the same one. */
  publicKey: string;
  /** The private number `d`, base64url. */
  privateKey: string;
  /** Where a push service can find the sender. */
  subject: string;
}

const utf8 = new TextEncoder();

export function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, ''));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, secret: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number) {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

const P256 = { name: 'ECDH', namedCurve: 'P-256' } as const;

/** `fixed` replaces the random parts, so the example in the standard can be checked. */
export async function encryptPayload(
  text: string,
  target: Pick<PushTarget, 'p256dh' | 'auth'>,
  fixed?: { salt: Uint8Array<ArrayBuffer>; keys: CryptoKeyPair }
): Promise<Uint8Array<ArrayBuffer>> {
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const own = fixed?.keys ?? ((await crypto.subtle.generateKey(P256, true, ['deriveBits'])) as CryptoKeyPair);
  const ownPublic = new Uint8Array((await crypto.subtle.exportKey('raw', own.publicKey)) as ArrayBuffer);
  const theirPublic = fromBase64Url(target.p256dh);
  const theirKey = await crypto.subtle.importKey('raw', theirPublic, P256, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, own.privateKey, 256));

  const secret = await hkdf(fromBase64Url(target.auth), shared, join(utf8.encode('WebPush: info\0'), theirPublic, ownPublic), 32);
  const key = await hkdf(salt, secret, join(utf8.encode('Content-Encoding: aes128gcm\0')), 16);
  const nonce = await hkdf(salt, secret, join(utf8.encode('Content-Encoding: nonce\0')), 12);

  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
  // The byte 2 marks the last and only record.
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, join(utf8.encode(text), new Uint8Array([2])));
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return join(salt, recordSize, new Uint8Array([ownPublic.length]), ownPublic, new Uint8Array(sealed));
}

export async function signVapid(endpoint: string, vapid: VapidKeys, now = Date.now()): Promise<string> {
  const point = fromBase64Url(vapid.publicKey);
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: toBase64Url(point.slice(1, 33)), y: toBase64Url(point.slice(33, 65)), d: vapid.privateKey },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const part = (value: unknown) => toBase64Url(utf8.encode(JSON.stringify(value)));
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: vapid.subject,
  })}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8.encode(unsigned));
  return `vapid t=${unsigned}.${toBase64Url(new Uint8Array(signature))}, k=${vapid.publicKey}`;
}

export async function sendPush(target: PushTarget, payload: unknown, vapid: VapidKeys, send: typeof fetch = fetch): Promise<number> {
  const res = await send(target.endpoint, {
    method: 'POST',
    headers: {
      Authorization: await signVapid(target.endpoint, vapid),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      // A note about the day is of no use the day after.
      TTL: String(6 * 3600),
      Urgency: 'normal',
      Topic: 'gunun-notu',
    },
    body: await encryptPayload(JSON.stringify(payload), target),
    redirect: 'manual',
  });
  await res.body?.cancel();
  return res.status;
}
