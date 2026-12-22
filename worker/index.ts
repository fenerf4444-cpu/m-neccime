import { handleWebApiRequest } from '../server/apiApp.ts';

// Everything outside /api is served straight from the static assets (see wrangler.jsonc).
export default {
  fetch: (req: Request) =>
    handleWebApiRequest(req, req.headers.get('cf-connecting-ip') || undefined),
};
