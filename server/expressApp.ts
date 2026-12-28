import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { MAX_BODY_BYTES, SSE_HEADERS, runApi } from './apiApp.ts';
import type { ApiHandlerResult } from './apiApp.ts';
import type { Database } from './database.ts';
import { asRecord, corsHeaders } from './requestGuard.ts';

async function pipeExpressStream(res: Response, run: NonNullable<ApiHandlerResult['stream']>) {
  res.writeHead(200, SSE_HEADERS);
  res.flushHeaders();
  const isClosed = () => res.destroyed || res.writableEnded;
  try {
    await run((evt) => {
      if (!isClosed()) res.write(`data: ${JSON.stringify(evt)}\n\n`);
    }, isClosed);
  } catch (err) {
    console.error('Stream failed:', err);
  } finally {
    if (!isClosed()) res.end();
  }
}

function sendExpressResult(res: Response, result: ApiHandlerResult) {
  if (result.contentType) {
    res.setHeader('Content-Type', result.contentType);
  }
  if (result.cacheControl) {
    res.setHeader('Cache-Control', result.cacheControl);
  }
  if (result.retryAfterSeconds) {
    res.setHeader('Retry-After', String(result.retryAfterSeconds));
  }
  if (result.stream) {
    void pipeExpressStream(res, result.stream);
    return;
  }
  if (result.empty) {
    res.status(result.status).end();
    return;
  }
  if (result.buffer) {
    res.status(result.status).send(result.buffer);
    return;
  }
  res.status(result.status).json(result.json ?? {});
}

export function createApiExpressApp(db?: Database): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.set(corsHeaders(req.get('origin')));
    if (req.method === 'OPTIONS') res.status(204).end();
    else next();
  });
  app.use('/api', express.json({ limit: MAX_BODY_BYTES }));

  app.all('/api/*', async (req: Request, res: Response) => {
    const url = new URL(req.originalUrl, 'http://localhost');
    sendExpressResult(
      res,
      await runApi({
        method: req.method,
        pathname: url.pathname,
        query: url.searchParams,
        getHeader: (name) => req.get(name),
        socketAddress: req.socket.remoteAddress,
        readBody: async () => req.body,
        db,
      })
    );
  });

  // Body parser errors (malformed or oversized JSON)
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = Number(asRecord(err).status) === 413 ? 413 : 400;
    res.status(status).json({ error: 'Geçersiz istek.' });
  });

  return app;
}
