/**
 * `@jarenjs/db` on the PostgreSQL leg: `openStore` with a marked driver opens on PostgreSQL. A store at a file path
 * is the schema that path names, so a reopen, or a second handle on the same file, meets the same store; `:memory:`
 * or no path is a schema of its own.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { openStore as openReal } from '@jarenjs/db';
import { postgresDriver } from '@jarenjs/db/postgres';

export * from '@jarenjs/db';
const { Pool } = createRequire(process.env.TANGLE_PG_PACKAGE ?? new URL('../../vendor/jarenjs/package.json', import.meta.url))('pg');
const url = process.env.TANGLE_TEST_POSTGRES;
let fresh = 0;

export async function openStore(model, options = {}) {
  const { driver, path, ...rest } = options;
  if (!driver?.postgresLeg) return openReal(model, options);
  if (!url) throw new Error('the PostgreSQL leg needs TANGLE_TEST_POSTGRES');
  const schema = !path || path === ':memory:' ? `leg_${process.pid}_${++fresh}` : `leg_${createHash('sha256').update(String(path)).digest('hex').slice(0, 24)}`;
  const admin = new Pool({ connectionString: url, max: 1 });
  try { await admin.query(`create schema if not exists ${schema}`); } finally { await admin.end(); }
  const pool = new Pool({ connectionString: url, max: 4, idleTimeoutMillis: 500, allowExitOnIdle: true, options: `-c search_path=${schema}` });
  return openReal(model, { ...rest, driver: postgresDriver(pool, { ...driver.options }) });
}
