/**
 * The PostgreSQL leg: Tangle's store, outcome and desktop-state tests, unchanged, on PostgreSQL. A preload
 * (`test/postgres/register.mjs`) opens every SQLite store a test opens on PostgreSQL instead, each file path its
 * own schema; the tests keep only SQLite's own pragmas and plan text off this leg (`TANGLE_TEST_POSTGRES`).
 *
 *   npm run test:postgres     a throwaway postgres:17-alpine container (docker run --rm, on the host's network,
 *                             listening on 127.0.0.1 only), stopped afterwards
 *   TANGLE_TEST_POSTGRES=postgres://user:pass@host:port/db npm run test:postgres     an existing server
 *   npm run test:postgres -- test/store/x.test.ts …     other test files instead of the leg's own (to measure one)
 *
 * Either way the run takes a database of its own on the server, and a second for migrations' shadow replays (which
 * PostgreSQL runs in another database than their target), and drops both at the end. The `pg` client comes from
 * the Jaren checkout (`vendor/jarenjs`), or from the package `TANGLE_PG_PACKAGE` names.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

/**
 * The tests the leg runs: those that open Tangle's store or the desktop state through `@jarenjs/db`. Not here:
 * SQLite's own file work (backups, native and physical migrations of a host's SQLite file), the graph-vector column
 * migration (it plans in SQLite's dialect), and the experiential, forecast and research tests, not yet measured here.
 */
export const POSTGRES_TESTS = [
  'test/store/db-store.test.ts',
  'test/store/consolidation-store.test.ts',
  'test/store/corpus-promotion.test.ts',
  'test/store/gc.test.ts',
  'test/store/graph-vector-rank.test.ts',
  'test/store/graph-vector-retrieval.test.ts',
  'test/store/graph-vector-stage.test.ts',
  'test/store/grounding-store.test.ts',
  'test/store/hera-store.test.ts',
  'test/store/host-namespaces.test.ts',
  'test/store/host-store.test.ts',
  'test/store/identities.test.ts',
  'test/store/ledger-storage.test.ts',
  'test/store/lessons-refiner-store.test.ts',
  'test/store/lightrag-example.test.ts',
  'test/store/lightrag-persistence.test.ts',
  'test/store/lightrag-store.test.ts',
  'test/store/mas-jobs.test.ts',
  'test/store/mas-segment-driver.test.ts',
  'test/store/mas-store.test.ts',
  'test/store/mas-terminal.test.ts',
  'test/store/mas-trace-budget.test.ts',
  'test/store/mas-trace-index.test.ts',
  'test/store/mas-trace-total.test.ts',
  'test/store/place-store.test.ts',
  'test/store/runs-frames.test.ts',
  'test/store/runs-identity.test.ts',
  'test/store/supervised.test.ts',
  'test/store/temporal-backfill.test.ts',
  'test/store/temporal-native.test.ts',
  'test/store/temporal-preparation.test.ts',
  'test/store/temporal-store.test.ts',
  'test/store/trace2skill-store.test.ts',
  'test/store/trading-store.test.ts',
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

/** A port on loopback nobody listens on now. */
function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer().once('error', reject);
    probe.listen(0, '127.0.0.1', () => { const { port } = probe.address() as { port: number }; probe.close(() => resolve(port)); });
  });
}

async function main() {
  const { Client } = createRequire(pgPackage)('pg');
  let container: string | undefined;
  let server = process.env.TANGLE_TEST_POSTGRES;
  const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
  try {
    if (!server) {
      container = `tangleai-pg-leg-${process.pid}`;
      // on the host's network, listening on loopback only: a container on a bridge adds and removes an interface,
      // and every browser on the machine then fails the requests it has in flight
      const port = await freePort();
      // and with a password even from 127.0.0.1, which the image would otherwise trust: a refused password stays refused
      docker('run', '--rm', '-d', '--name', container, '--network', 'host', '-e', 'POSTGRES_PASSWORD=tangle',
        '-e', 'POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256', POSTGRES_IMAGE,
        '-c', 'listen_addresses=127.0.0.1', '-c', `port=${port}`);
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
    await admin.query(`create database ${database}_shadow`);
    await admin.end();
    const url = new URL(server); url.pathname = `/${database}`;
    const shadow = new URL(server); shadow.pathname = `/${database}_shadow`;
    let status = 1;
    try {
      const files = process.argv.slice(2).length ? process.argv.slice(2) : POSTGRES_TESTS;
      // a store a failed test leaves open holds a PostgreSQL connection: force each file to end, and bound each test
      const run = spawnSync(process.execPath, ['--test', '--test-concurrency=1', '--test-force-exit', '--test-timeout=180000', ...files], {
        cwd: root, stdio: 'inherit',
        env: { ...process.env, TANGLE_TEST_POSTGRES: url.href, TANGLE_TEST_POSTGRES_SHADOW: shadow.href, TANGLE_TEST_CACHE: '0',
          NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import ${new URL('../test/postgres/register.mjs', import.meta.url).href}`.trim() },
      });
      status = run.status ?? 1;
    } finally {
      const cleanup = new Client({ connectionString: server });
      await cleanup.connect();
      await cleanup.query(`drop database if exists ${database} with (force)`);
      await cleanup.query(`drop database if exists ${database}_shadow with (force)`);
      await cleanup.end();
    }
    console.log(status === 0 ? `PostgreSQL leg passed: ${process.argv.slice(2).length || POSTGRES_TESTS.length} test files on ${container ? POSTGRES_IMAGE : 'the given server'}.` : 'PostgreSQL leg failed.');
    process.exitCode = status;
  } finally {
    if (container) { try { docker('stop', container); } catch { /* already gone */ } }
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
