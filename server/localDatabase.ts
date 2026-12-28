import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Database, Statement } from './database.ts';

/** An in-memory database with the real tables, for `npm run dev` and the tests. */
export function openLocalDatabase(): Database {
  const db = new DatabaseSync(':memory:');
  const dir = path.resolve(import.meta.dirname, '../migrations');
  for (const file of fs.readdirSync(dir).sort()) db.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
  const statement = (sql: string, values: (string | number | null)[] = []): Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T>() => (db.prepare(sql).get(...values) as T) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...values) as T[] }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
  });
  return { prepare: (sql) => statement(sql) };
}
