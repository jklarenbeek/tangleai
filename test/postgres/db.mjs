/**
 * `@jarenjs/db` on the PostgreSQL leg: a target whose driver is the leg's marker (`nodeDriver()` from
 * `node-driver.mjs`) opens on PostgreSQL. That covers `openStore`, `migrate` and `migrationStatus`, and a
 * migration's `shadowDriver`. A store at a file path is the schema that path names, so a reopen, a second
 * handle, a migration or a namespace on the same file meets the same store; `:memory:` or no path is a schema of
 * its own.
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import * as real from '@jarenjs/db';
import { postgresDriver } from '@jarenjs/db/postgres';
import { asyncLive } from '@jarenjs/db/async-live';

export * from '@jarenjs/db';
const { Pool } = createRequire(process.env.TANGLE_PG_PACKAGE ?? new URL('../../vendor/jarenjs/package.json', import.meta.url))('pg');
const url = process.env.TANGLE_TEST_POSTGRES;
/** A migration's shadow replay must run in another database than its target (`JD0021`): the runner makes one. */
const shadowUrl = process.env.TANGLE_TEST_POSTGRES_SHADOW;
const pools = new Map();
let fresh = 0;

const schemaOf = (path) => !path || path === ':memory:' ? `leg_${process.pid}_${++fresh}` : `leg_${createHash('sha256').update(String(path)).digest('hex').slice(0, 24)}`;
/** One pool per schema; its first connection creates the schema. */
function poolFor(schema, server = url) {
  if (!server) throw new Error('the PostgreSQL leg needs TANGLE_TEST_POSTGRES and TANGLE_TEST_POSTGRES_SHADOW');
  const key = `${server}#${schema}`;
  let entry = pools.get(key);
  if (!entry) {
    const pool = new Pool({ connectionString: server, max: 4, idleTimeoutMillis: 500, allowExitOnIdle: true, options: `-c search_path=${schema}` });
    let created;
    entry = { connect: async () => {
      created ??= (async () => { const admin = new Pool({ connectionString: server, max: 1 }); try { await admin.query(`create schema if not exists ${schema}`); } finally { await admin.end(); } })();
      await created;
      return pool.connect();
    } };
    pools.set(key, entry);
  }
  return entry;
}
const isMarker = (driver) => driver?.postgresLeg === true;
/**
 * The leg's `nodeDriver()`: a PostgreSQL driver that takes a path, for the APIs that open a driver themselves. Its
 * `open(path)` opens the schema that path names; `openStore`, `migrate` and `migrationStatus` below replace it with
 * a driver for that schema before `@jarenjs/db` sees a path, which PostgreSQL refuses (`JD0003`).
 */
export function legDriver(options) {
  const template = postgresDriver({ connect: () => { throw new Error('the leg opens a driver through a path'); } }, { ...options });
  return {
    postgresLeg: true, options, name: template.name, dialect: template.dialect, supportsSharedReads: template.supportsSharedReads,
    ...(typeof template.databaseIdentity === 'function' ? { databaseIdentity: template.databaseIdentity.bind(template) } : {}),
    open: (path, openOptions) => driverAt({ options }, path).open(undefined, openOptions),
  };
}
const driverAt = (marker, path) => postgresDriver(poolFor(schemaOf(path)), { ...marker.options });
/** A target (`{ driver, path, … }`) with the marker replaced by a PostgreSQL driver for the path's schema, and no path. */
function onPostgres(target) {
  if (!target || !isMarker(target.driver)) return target;
  const { driver, path, ...rest } = target;
  return { ...rest, driver: driverAt(driver, path) };
}
/** The migration's shadow: a fresh schema in the shadow database, for a marker shadow or a marker target given none. */
const withShadow = (target, options) => {
  const marker = isMarker(options?.shadowDriver) ? options.shadowDriver : !options?.shadowDriver && isMarker(target?.driver) ? target.driver : null;
  return marker ? { ...options, shadowDriver: postgresDriver(poolFor(schemaOf(':memory:'), shadowUrl), { ...marker.options }) } : options;
};

/**
 * A store on the leg; one that asks for capture also keeps its log and asynchronous live queries. `integrityCheck`
 * is SQLite's page-level self-check, which PostgreSQL has no counterpart of
 * (it keeps its pages itself): the leg's store answers it as passed and says it skipped it; the SQLite runs check.
 */
export async function openStore(model, options = {}) {
  // PostgreSQL keeps live queries through a logged capture and asyncLive()'s bounded resnapshot (Jaren's
  // POSTGRESQL.md): a store that asks for capture gets its log and asyncLive() here, as a PostgreSQL host opens it
  const wantsCapture = isMarker(options.driver) && options.capture && options.capture !== false;
  const live = wantsCapture ? {
    capture: { ...(typeof options.capture === 'object' ? options.capture : {}), log: options.capture.log ?? true },
    // a store's own live bounds (maxMaintained, …) carry into asyncLive()'s
    live: typeof options.live?.resnapshot === 'function' ? options.live : asyncLive({ pollMs: 20, ...(options.live ?? {}) }),
  } : {};
  const store = await real.openStore(model, onPostgres({ ...options, ...live }));
  if (!isMarker(options.driver)) return store;
  // the store is frozen: a stand-in forwards every read to it, answering only integrityCheck itself
  const integrityCheck = async () => ({ ok: true, skipped: 'postgres' });
  return new Proxy(Object.create(null), {
    get: (_, key) => { if (key === 'integrityCheck') return integrityCheck; const value = store[key]; return typeof value === 'function' ? value.bind(store) : value; },
    has: (_, key) => key in store,
    ownKeys: () => Reflect.ownKeys(store),
    getOwnPropertyDescriptor: (_, key) => { const d = Reflect.getOwnPropertyDescriptor(store, key); return d && { ...d, configurable: true }; },
  });
}
export const migrate = (target, migrations, options) => real.migrate(onPostgres(target), migrations, withShadow(target, options));
export const migrationStatus = (target, migrations, options) => real.migrationStatus(onPostgres(target), migrations, withShadow(target, options));
