import { handleWebApiRequest } from '../../server/apiApp.ts';

/** Cloudflare Pages: every /api/* request. All other paths are served from dist. */
export const onRequest = ({ request }: { request: Request }) =>
  handleWebApiRequest(request, request.headers.get('cf-connecting-ip') || undefined);
