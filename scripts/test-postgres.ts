/**
 * The PostgreSQL leg: the store, outcome and desktop-state tests, unchanged, on PostgreSQL. A preload
 * (`test/postgres/register.mjs`) opens every SQLite store a test opens on PostgreSQL instead, each file path its
 * own schema; the tests keep only SQLite's own pragmas and plan text off this leg (`TANGLE_TEST_POSTGRES`).
 *
 *   npm run test:postgres     a throwaway postgres:17-alpine container (docker run --rm), stopped afterwards
 *   TANGLE_TEST_POSTGRES=postgres://user:pass@host:port/db npm run test:postgres     an existing server
 *
 * Either way the run takes a database of its own on the server and drops it at the end. The `pg` client comes from
 * the Jaren checkout (`vendor/jarenjs`), or from the package `TANGLE_PG_PACKAGE` names.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

/** The tests the leg runs: every test that opens Tangle's store or the desktop state through `@jarenjs/db`. */
export const POSTGRES_TESTS = [
  'test/store/db-store.test.ts',
  'test/outcomes/storage.test.ts',
  'test/outcomes/history.test.ts',
  'test/outcomes/projection.test.ts',
  'test/outcomes/health.test.ts',
  'test/outcomes/recovery.test.ts',
  'test/outcomes/proposer.test.ts',
  'test/os/state-db.test.ts',
];
export const POSTGRES_IMAGE = 'postgres:17-alpine';

const root = fileURLToPath(new URL('..', import.meta.url));
const pgPackage = process.env.TANGLE_PG_PACKAGE ?? new URL('../vendor/jarenjs/package.json', import.meta.url).href;

async function main() {
  const { Client } = createRequire(pgPackage)('pg');
  let container: string | undefined;
  let server = process.env.TANGLE_TEST_POSTGRES;
  const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
  try {
    if (!server) {
      container = `tangleai-pg-leg-${process.pid}`;
      docker('run', '--rm', '-d', '--name', container, '-e', 'POSTGRES_PASSWORD=tangle', '-p', '127.0.0.1::5432', POSTGRES_IMAGE);
      const port = docker('port', container, '5432/tcp').split('\n')[0].split(':').pop();
      server = `postgres://postgres:tangle@127.0.0.1:${port}/postgres`;
      for (let attempt = 0; ; attempt++) {
        const client = new Client({ connectionString: server });
        try { await client.connect(); await client.query('select 1'); await client.end(); break; }
        catch (error) { await client.end().catch(() => {}); if (attempt > 60) throw error; await new Promise(r => setTimeout(r, 500)); }
      }
    }
    const database = `tangle_leg_${process.pid}`;
    const admin = new Client({ connectionString: server });
    await admin.connect();
    await admin.query(`create database ${database}`);
    await admin.end();
    const url = new URL(server); url.pathname = `/${database}`;
    let status = 1;
    try {
      const run = spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...POSTGRES_TESTS], {
        cwd: root, stdio: 'inherit',
        env: { ...process.env, TANGLE_TEST_POSTGRES: url.href, TANGLE_TEST_CACHE: '0',
          NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import ${new URL('../test/postgres/register.mjs', import.meta.url).href}`.trim() },
      });
      status = run.status ?? 1;
    } finally {
      const cleanup = new Client({ connectionString: server });
      await cleanup.connect();
      await cleanup.query(`drop database if exists ${database} with (force)`);
      await cleanup.end();
    }
    console.log(status === 0 ? `PostgreSQL leg passed: ${POSTGRES_TESTS.length} test files on ${container ? POSTGRES_IMAGE : 'the given server'}.` : 'PostgreSQL leg failed.');
    process.exitCode = status;
  } finally {
    if (container) { try { docker('stop', container); } catch { /* already gone */ } }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
