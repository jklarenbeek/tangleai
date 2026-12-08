/**
 * The desktop state's repository on a `@jarenjs/db` store: the same compare-and-set as the memory repository, on
 * SQLite always and on PostgreSQL when `TANGLE_TEST_POSTGRES` names a database (a connection string; the `pg`
 * client comes from the Jaren checkout). Each run takes a schema of its own and drops it afterwards.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openStore } from '@jarenjs/db';
import { nodeDriver } from '@jarenjs/db/node';
import { postgresDriver } from '@jarenjs/db/postgres';
import { DESKTOP_STATE_MODEL, dbStateRepository, memoryStateRepository, type StateRepository, type StateStore } from '@tangleai/os/state-server';

const ann = { person: 'ann', application: 'acme' }, bob = { person: 'bob', application: 'acme' }, cy = { person: 'cy', application: 'other' };

async function conforms(repository: StateRepository) {
  assert.deepEqual(await repository.list(ann), []);
  assert.deepEqual(await repository.swap(ann, { scope: 'person', key: 'dock', value: { a: 1 } }, 0), { revision: 1 });
  assert.deepEqual(await repository.swap(ann, { scope: 'application', key: 'tiles', value: { t: [1, 'two', null] } }, 0), { revision: 1 });
  assert.deepEqual(await repository.list(bob), [{ scope: 'application', key: 'tiles', value: { t: [1, 'two', null] }, revision: 1 }], "Bob reads the application's documents, not Ann's");
  assert.deepEqual(await repository.list(cy), [], 'another application reads nothing of this one');
  const stale = await repository.swap(bob, { scope: 'application', key: 'tiles', value: { t: 2 } }, 0);
  assert.deepEqual(stale, { conflict: { scope: 'application', key: 'tiles', value: { t: [1, 'two', null] }, revision: 1 } }, 'a save from an old revision gets the kept document back');
  const missing = await repository.swap(ann, { scope: 'person', key: 'nothing', value: 1 }, 3);
  assert.deepEqual(missing, { conflict: { scope: 'person', key: 'nothing', value: null, revision: 0 } });
  assert.deepEqual(await repository.swap(bob, { scope: 'application', key: 'tiles', value: { t: 2 } }, 1), { revision: 2 });
  assert.deepEqual(await repository.swap(ann, { scope: 'person', key: 'dock', value: null }, 1), { revision: 2 }, 'null deletes');
  assert.deepEqual((await repository.list(ann)).map(d => [d.scope, d.key, d.revision]), [['application', 'tiles', 2]]);
  assert.deepEqual(await repository.swap(ann, { scope: 'person', key: 'dock', value: { a: 3 } }, 0), { revision: 1 }, 'a deleted document starts again from nothing');
  // two saves from the same revision at once: exactly one wins, the other gets the winner back
  const both = await Promise.all([
    repository.swap(ann, { scope: 'person', key: 'dock', value: 'left' }, 1),
    repository.swap(ann, { scope: 'person', key: 'dock', value: 'right' }, 1),
  ]);
  const won = both.filter(r => 'revision' in r), lost = both.filter(r => 'conflict' in r) as Array<{ conflict: { value: unknown, revision: number } }>;
  assert.equal(won.length, 1);
  assert.equal(lost.length, 1);
  assert.equal(lost[0].conflict.revision, 2);
  assert.ok(['left', 'right'].includes(lost[0].conflict.value as string));
}

describe('the desktop state in a database', () => {
  it('the memory repository keeps the contract every repository keeps', async () => {
    await conforms(memoryStateRepository());
  });

  it('keeps it on SQLite through @jarenjs/db, comparing and setting in one transaction', async () => {
    const store = await openStore(DESKTOP_STATE_MODEL as any, { driver: nodeDriver(), path: ':memory:' });
    try { await conforms(dbStateRepository(store as unknown as StateStore)); }
    finally { await store.close(); }
  });

  const url = process.env.TANGLE_TEST_POSTGRES;
  if (url) it('keeps it on PostgreSQL through @jarenjs/db, in a schema of its own', async () => {
    const { Pool } = createRequire(new URL('../../vendor/jarenjs/package.json', import.meta.url))('pg');
    const schema = `tangle_state_${process.pid}_${Date.now()}`;
    const admin = new Pool({ connectionString: url, max: 1 });
    await admin.query(`create schema ${schema}`);
    const pool = new Pool({ connectionString: url, max: 2, options: `-c search_path=${schema}` });
    try {
      const store = await openStore(DESKTOP_STATE_MODEL as any, { driver: postgresDriver(pool) });
      try { await conforms(dbStateRepository(store as unknown as StateStore)); }
      finally { await store.close(); }
    } finally {
      await pool.end();
      await admin.query(`drop schema ${schema} cascade`);
      await admin.end();
    }
  });
});
