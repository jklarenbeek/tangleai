/**
 * Tangle's stores on a host's OWN database: one SQLite file the host opens
 * with its own collections beside `TANGLE_DB_MODEL`'s, and no other file.
 * The MAS store, the run log and the background runtime run on the host's
 * Store; inside a host transaction, the host's row, a run's start and a MAS
 * run commit together or not at all. The run log reads before it writes,
 * so a host transaction it joins begins with `{ mode: 'immediate' }`
 * (Jaren refuses a deferred one with `JD0014`). Tangle's collection names
 * are generic (`runs`, `settings`, `documents`, …), so the host's
 * merge refuses a name both declare, as the store README's recipe does.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { openStore } from '@jarenjs/db';
import { nodeDriver } from '@jarenjs/db/node';
import { jobSchedules } from '@jarenjs/db/schedules';
import { createRuntime } from '@jarenjs/core/runtime';
import { createIntlZoneProvider } from '@jarenjs/locales/intl-zones';
import type { MasWorkflow } from '@tangleai/mas';
import { TANGLE_DB_MODEL, createMasStore, createRunLog } from '@tangleai/store';
import { createOpsRuntime, OPS_EVENTS_COLLECTIONS, type JobRegistry } from '@tangleai/ops';

const workflow = (JSON.parse(await readFile('benchmark/fixtures/mas/positive/sequential.json', 'utf8')) as { workflow: MasWorkflow }).workflow;

const HOST_COLLECTIONS = {
  host_orders: { key: '/id', schema: { type: 'object', required: ['id', 'total'], properties: { id: { type: 'string' }, total: { type: 'number' } } } },
};

/** The README's recipe: the host's collections beside Tangle's, refusing a name both declare. */
function withTangle(host: { collections: Record<string, unknown> }, ...parts: Array<Record<string, unknown>>) {
  const collections: Record<string, unknown> = { ...host.collections };
  for (const part of [TANGLE_DB_MODEL.collections, ...parts]) {
    const shared = Object.keys(part).filter(name => Object.hasOwn(collections, name));
    if (shared.length) throw new TypeError(`the host already declares ${shared.join(', ')}`);
    Object.assign(collections, part);
  }
  return { ...TANGLE_DB_MODEL, collections };
}

const plan = (runId: string) => ({
  runId, workflowId: workflow.workflowId, workflowVersionId: workflow.versionId,
  registryRevision: 'b'.repeat(64), executableRevision: 'c'.repeat(64), configRegistryRevision: null,
  profile: 'scripted', input: { text: 'hello' }, limits: { calls: 10 },
});

async function hostStore() {
  const dir = await mkdtemp(join(tmpdir(), 'tangle-host-store-'));
  const model = withTangle({ collections: HOST_COLLECTIONS }, OPS_EVENTS_COLLECTIONS);
  const db: any = await openStore(model as any, {
    driver: nodeDriver(), path: join(dir, 'host.sqlite'),
    runtime: createRuntime({ zoneProvider: createIntlZoneProvider({ revision: 'test ICU' }) as any }),
    jobs: { schedules: jobSchedules() },
  } as any);
  const mas = createMasStore(db);
  assert.ok((await mas.putWorkflowVersion(workflow)).ok);
  return { dir, db, mas, done: async () => { await db.close(); await rm(dir, { recursive: true, force: true }); } };
}

describe('Tangle on a host\'s own database', () => {
  it('runs the MAS store, the run log and the background runtime on the host\'s one file', async () => {
    const host = await hostStore();
    try {
      const run = await host.mas.createRun(plan('run-1') as any);
      assert.ok(run.ok);
      const log = createRunLog(host.db);
      const started = await log.startRun('host');
      const frame = await log.appendFrame(started.id, { kind: 'progress', body: { lines: ['one'], stream: 'out', suppressed: 0 } });
      assert.ok(frame.ok);
      assert.deepEqual(await log.finishRun(started.id, 'ok'), { ok: true });

      const registry: JobRegistry = { $registry: '0.1', name: 'host', zone: 'UTC', jobs: [
        { kind: 'host.pull', title: { en: 'Pull' }, handler: { code: 'pull' }, safety: 'safe-read' }] } as any;
      const ops = createOpsRuntime({ store: host.db, registry, id: 'host@test', heartbeatMs: 60_000, handlers: { pull: async () => ({}) } });
      await ops.start();
      await ops.stop({ graceMs: 1_000 });
      assert.equal((await host.db.jobs.counts()).pending, 0);

      assert.equal((await host.mas.getRun('run-1'))?.id, 'run-1');
      assert.equal((await log.getRun(started.id))?.frames, 2, 'the progress frame and the terminal status frame');
      const files = (await readdir(host.dir)).filter(name => !/-(wal|shm|journal)$/.test(name));
      // a SQLite file's directory: the PostgreSQL leg (`npm run test:postgres`) keeps the same store in a schema
      if (!process.env.TANGLE_TEST_POSTGRES) assert.deepEqual(files, ['host.sqlite'], 'no second database is opened');
    } finally { await host.done(); }
  });

  it('commits the host\'s row, a run\'s start and a MAS run together in one host transaction, or none of them', async () => {
    const host = await hostStore();
    try {
      const kept = await host.db.transaction(async (tx: any) => {
        await tx.collection('host_orders').put({ id: 'o1', total: 5 });
        const run = await createMasStore(tx).createRun(plan('run-kept') as any);
        assert.ok(run.ok);
        return (await createRunLog(tx).startRun('kept')).id;
      }, { mode: 'immediate' });
      assert.equal((await host.db.collection('host_orders').get('o1'))?.total, 5);
      assert.equal((await host.db.collection('runs').get(kept))?.kind, 'kept');
      assert.ok(await host.mas.getRun('run-kept'));

      let minted = '';
      await assert.rejects(host.db.transaction(async (tx: any) => {
        await tx.collection('host_orders').put({ id: 'o2', total: 7 });
        assert.ok((await createMasStore(tx).createRun(plan('run-withdrawn') as any)).ok);
        minted = (await createRunLog(tx).startRun('withdrawn')).id;
        throw new Error('the host aborts');
      }, { mode: 'immediate' }), /the host aborts/);
      assert.ok(minted, 'the run started inside the transaction before it was withdrawn');
      assert.equal(await host.db.collection('host_orders').get('o2'), undefined);
      assert.equal(await host.db.collection('runs').get(minted), undefined);
      assert.equal(await host.mas.getRun('run-withdrawn'), undefined);
    } finally { await host.done(); }
  });

  it('refuses the run log in a host transaction that did not take the writer lock', async () => {
    const host = await hostStore();
    try {
      await assert.rejects(host.db.transaction(async (tx: any) => {
        await tx.collection('host_orders').put({ id: 'o3', total: 9 });
        await createRunLog(tx).startRun('deferred');
      }), (error: any) => error?.code === 'JD0014');
      assert.equal(await host.db.collection('host_orders').get('o3'), undefined, 'the refused transaction keeps nothing');
    } finally { await host.done(); }
  });

  it('refuses a host collection that Tangle also declares', () => {
    assert.throws(() => withTangle({ collections: { ...HOST_COLLECTIONS, settings: {} } }), /already declares settings/);
  });
});
