/**
 * Tangle in namespaces of a host's one SQLite file (Jaren store namespaces):
 * the host keeps its own namespace, Tangle's stores (the MAS store, the run
 * log) another, and the background runtime a third, in its own worker
 * thread, all under the host's ownership of the file. Each namespace starts
 * at today's model with its zero-step document, keeps its own rows under its
 * model's names, and reopens at its own migration; no second file is opened.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DatabaseSync } from 'node:sqlite';

import { migrate, migrationStatus, openStore } from '@jarenjs/db';
import { nodeDriver } from '@jarenjs/db/node';
import { jobSchedules } from '@jarenjs/db/schedules';
import type { MasWorkflow } from '@tangleai/mas';
import { createMasStore, createRunLog, namespaceStart, openTangleDb, tangleNamespaceStart } from '@tangleai/store';
import { OPS_STORE_MODEL } from '@tangleai/ops';
import { superviseOps } from '@tangleai/ops/supervisor';

const workflow = (JSON.parse(await readFile('benchmark/fixtures/mas/positive/sequential.json', 'utf8')) as { workflow: MasWorkflow }).workflow;
const HOST_MODEL = { $model: '0.1', collections: { orders: { key: '/id', schema: { type: 'object', required: ['id'], properties: { id: { type: 'string' }, total: { type: 'number' } } } } } };
const owner = { held: true as const, id: `host-${process.pid}` };
const ids = (rows: unknown) => (rows as Array<{ id: string }>).map(row => row.id);

describe('Tangle in namespaces of a host\'s file', () => {
  it('keeps the host\'s rows, Tangle\'s stores and the runtime\'s queue apart in one file, each reopening at its own migration', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'tangle-namespaces-'));
    const path = join(dir, 'suite.sqlite');
    try {
      // the host's own namespace
      const hostStart = namespaceStart(HOST_MODEL, 'shop-0000-start');
      const host: any = await openStore(HOST_MODEL as any, { driver: nodeDriver(), path, namespace: 'shop', owner } as any);
      await host.collection('orders').put({ id: 'o1', total: 5 });
      assert.deepEqual(((await migrate({ driver: nodeDriver(), path, namespace: 'shop' } as any, [hostStart.migration], { baseline: HOST_MODEL, model: HOST_MODEL } as any)) as any).applied, ['shop-0000-start']);

      // Tangle's stores in theirs
      const tangle = tangleNamespaceStart();
      const db: any = await openTangleDb({ driver: nodeDriver(), path, namespace: 'tangle', owner } as any);
      assert.deepEqual(((await migrate({ driver: nodeDriver(), path, namespace: 'tangle' } as any, [tangle.migration], { baseline: tangle.model, model: tangle.model } as any)) as any).applied, ['tangle-0000-start']);
      const mas = createMasStore(db);
      assert.ok((await mas.putWorkflowVersion(workflow)).ok);
      assert.ok((await mas.createRun({ runId: 'run-1', workflowId: workflow.workflowId, workflowVersionId: workflow.versionId, registryRevision: 'b'.repeat(64),
        executableRevision: 'c'.repeat(64), configRegistryRevision: null, profile: 'scripted', input: { text: 'hello' }, limits: { calls: 10 } } as any)).ok);
      const runs = createRunLog(db);
      const started = await runs.startRun('host');
      assert.deepEqual(await runs.finishRun(started.id, 'ok'), { ok: true });

      // the runtime in a third, from its own worker thread under the host's ownership
      const ops = namespaceStart(OPS_STORE_MODEL, 'tangle-ops-0000-start');
      const seed: any = await openStore(OPS_STORE_MODEL as any, { driver: nodeDriver(), path, namespace: 'tangle_ops', owner, jobs: { schedules: jobSchedules() } } as any);
      await seed.close();
      assert.deepEqual(((await migrate({ driver: nodeDriver(), path, namespace: 'tangle_ops' } as any, [ops.migration], { baseline: ops.model, model: ops.model } as any)) as any).applied, ['tangle-ops-0000-start']);
      const side = join(dir, 'side.log');
      const sup = superviseOps({ workerUrl: new URL('../ops/fixtures/supervisor-worker.ts', import.meta.url), workerData: { storePath: path, namespace: 'tangle_ops', owner, side, heartbeatMs: 200 }, restart: { minMs: 100, maxMs: 1000 }, staleAfterMs: 60_000 });
      try {
        for (let i = 0; i < 1500 && sup.state().state !== 'running'; i++) await new Promise(r => setTimeout(r, 10));
        assert.equal(sup.state().state, 'running', 'the worker opened its namespace of the host\'s file');
        assert.equal(typeof (await sup.queue().counts()).pending, 'number');
      } finally { await sup.stop(); }

      // the host's rows are its own, and Tangle's are Tangle's
      assert.deepEqual(ids(await host.collection('orders').execute([{ $for: { r: '$[*]' }, $return: '$r' }])), ['o1']);
      assert.equal((await mas.getRun('run-1'))?.id, 'run-1');
      await db.close(); await host.close();

      // each reopens at its own migration
      for (const [namespace, start] of [['shop', hostStart], ['tangle', tangle], ['tangle_ops', ops]] as const) {
        const status: any = await migrationStatus({ driver: nodeDriver(), path, namespace } as any, [start.migration], { model: start.model } as any);
        assert.equal(status.upToDate, true, namespace);
        assert.equal(status.drift, null, namespace);
      }
      const again: any = await openTangleDb({ driver: nodeDriver(), path, namespace: 'tangle', owner } as any);
      assert.equal((await createMasStore(again).getRun('run-1'))?.id, 'run-1');
      assert.equal((await createRunLog(again).getRun(started.id))?.run.status, 'ok');
      await again.close();
      // in the file itself every table sits behind its namespace's prefix, and nothing of Tangle's is unprefixed
      // (a SQLite file's own catalog: the PostgreSQL leg, `npm run test:postgres`, keeps the same store in a schema)
      if (process.env.TANGLE_TEST_POSTGRES) return;
      const file = new DatabaseSync(path, { readOnly: true });
      const tables = (file.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as Array<{ name: string }>).map(row => row.name);
      file.close();
      assert.ok(tables.includes('shop__orders') && tables.includes('tangle__runs') && tables.includes('tangle__mas_runs') && tables.includes('tangle_ops__ops_events'), tables.join(' '));
      assert.deepEqual(tables.filter(name => !/^(shop|tangle|tangle_ops)__/.test(name) && !name.startsWith('sqlite_') && name !== '_jaren_owner'), [], 'only the file-wide owner table is outside a namespace');
      assert.deepEqual((await readdir(dir)).filter(name => !/-(wal|shm|journal)$/.test(name) && name !== 'side.log').sort(), ['suite.sqlite'], 'no second database is opened');
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
