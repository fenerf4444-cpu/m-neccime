import { handleWebApiRequest } from '../../server/apiApp.ts';

export default (req: Request) =>
  handleWebApiRequest(req, req.headers.get('x-nf-client-connection-ip') || undefined);
