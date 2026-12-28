import { handleWebApiRequest } from '../../server/apiApp.ts';
import type { Database } from '../../server/database.ts';

/** Cloudflare Pages: every /api/* request. All other paths are served from dist. */
export const onRequest = ({ request, env }: { request: Request; env: { DB?: Database } }) =>
  handleWebApiRequest(request, request.headers.get('cf-connecting-ip') || undefined, env.DB);
