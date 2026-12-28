import { handleReport } from '../../server/reports.ts';
import type { ReportDatabase } from '../../server/reports.ts';

/** Cloudflare Pages: reports of AI answers. More specific than [[path]].ts, so it comes first. */
export const onRequest = ({ request, env }: { request: Request; env: { DB?: ReportDatabase } }) =>
  handleReport(request, env.DB, request.headers.get('cf-connecting-ip') || 'unknown');
