/**
 * The browser runtime's pure parts: a held OPFS handle is a handover in
 * progress (retried), never "unavailable"; forgetting deletes the pool's
 * directory and the IndexedDB snapshot; a queue whose runtime does not answer
 * yet is starting (OS0195), not missing; the page's task contract carries the
 * job. The worker, the lock and the handover are measured in a browser
 * (`.e2e/migration/ops-twin.spec.mjs`).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { compileContract } from '@jarenjs/contract';
import { accessHandleHeld, forgetBrowserOps, browserJobQueue, desktopTaskContract, startTwin } from '@tangleai/ops/browser';
import { JOB_CODES } from '@tangleai/os/jobs';

const named = (name: string, cause?: unknown) => Object.assign(new Error(name), { name, ...(cause ? { cause } : {}) });

describe('the browser runtime', () => {
  it('reads a held OPFS handle anywhere in the cause chain as a handover, and nothing else', () => {
    assert.equal(accessHandleHeld(named('NoModificationAllowedError')), true);
    assert.equal(accessHandleHeld(new Error('install failed', { cause: new Error('open', { cause: named('NoModificationAllowedError') }) })), true);
    assert.equal(accessHandleHeld(new Error('Missing required OPFS APIs.')), false);
    assert.equal(accessHandleHeld(named('NotAllowedError')), false);
    const loop: any = new Error('loop'); loop.cause = loop;
    assert.equal(accessHandleHeld(loop), false);
    assert.equal(accessHandleHeld('NoModificationAllowedError'), false);
  });

  it('forgets the pool directory and the IndexedDB snapshot, and counts a missing directory as forgotten', async () => {
    const removed: [string, unknown][] = [], deleted: string[] = [];
    const idb = (outcome: 'success' | 'blocked') => ({ deleteDatabase(name: string) { deleted.push(name); const request: any = {}; queueMicrotask(() => request[`on${outcome}`]?.()); return request; } });
    const storage = { getDirectory: async () => ({ removeEntry: async (name: string, options: unknown) => { removed.push([name, options]); } }) };
    assert.deepEqual(await forgetBrowserOps({ databaseName: 'ops.db', pool: 'ops', storage, indexedDB: idb('success') }), { opfs: true, indexedDB: true });
    assert.deepEqual(removed, [['.ops', { recursive: true }]]);
    assert.deepEqual(deleted, ['ops.db-snapshot']);
    const missing = { getDirectory: async () => ({ removeEntry: async () => { throw named('NotFoundError'); } }) };
    assert.deepEqual(await forgetBrowserOps({ databaseName: 'ops.db', pool: 'ops', storage: missing, indexedDB: idb('blocked') }), { opfs: true, indexedDB: false });
  });

  it('answers OS0195 while no runtime answers on the channel: starting, not missing', async () => {
    const silent = { postMessage() {}, addEventListener() {}, removeEventListener() {} };
    const queue = browserJobQueue({ channelName: 'unused', channel: silent, timeoutMs: 30 });
    await assert.rejects(queue.counts(), { code: JOB_CODES.starting });
    assert.equal(JOB_CODES.starting, 'OS0195');
  });

  it('gives each page task a command that takes the job, its key and its input', () => {
    const contract: any = desktopTaskContract({ 'ping.send': { doc: 'Send one ping.' } });
    assert.doesNotThrow(() => compileContract(contract));
    const op = contract.operations['ping.send'];
    assert.equal(op.kind, 'command');
    assert.deepEqual(op.input.required, ['job', 'input']);
    assert.deepEqual(Object.keys(op.input.properties.job.properties), ['id', 'attempt', 'kind']);
  });
});

describe('a tab on a page outside a secure context', () => {
  it('still names itself when the page has no crypto.randomUUID (plain http on a LAN address)', () => {
    const urls: URL[] = [];
    class FakeWorker { constructor(url: URL) { urls.push(url); } addEventListener() {} terminate() {} }
    const scope = { location: { href: 'http://192.168.1.20:4715/' }, Worker: FakeWorker, crypto: {} };
    const twin = startTwin({ workerUrl: 'ops-worker.js', channelName: 'c', lockName: 'l', scope } as any);
    assert.match(twin.tab, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(urls[0].searchParams.get('tab'), twin.tab);
    twin.stop();
  });
});

describe('a damaged store', () => {
  it('is recognised by the error the browser gave when a reload cut a write, and nothing else is', async () => {
    const { damaged } = await import('../../packages/ops/src/browser.ts');
    const seen = new Error('JD0002: the store could not be opened (the database file is corrupt or not a database): SQLITE_CORRUPT: sqlite3 result code 11: database disk image is malformed');
    assert.equal(damaged(seen), true);
    assert.equal(damaged(Object.assign(new Error('the store could not be opened'), { cause: new Error('SQLITE_NOTADB: file is not a database') })), true);
    assert.equal(damaged(new Error('SQLITE_BUSY: database is locked')), false);
    assert.equal(damaged(new Error('NoModificationAllowedError: access handle held')), false);
    assert.equal(damaged(undefined), false);
  });

  it('is discarded and booted once more whether the open or the first read finds it damaged', async () => {
    const { openRecovering } = await import('../../packages/ops/src/browser.ts');
    // the closed owner tab's worker left a file that opens, then fails the runtime's first read (seen in Chromium)
    const corrupt = new Error('JD2085: the database file is corrupt or not a database: SQLITE_CORRUPT: sqlite3 result code 11: database disk image is malformed at /jobs');
    const steps = (failures: unknown[]) => {
      const log: string[] = [];
      return { log, steps: {
        boot: async (recovered?: string) => { log.push(`boot ${recovered ?? 'fresh'}`); const failure = failures.shift(); if (failure) throw failure; return { runtime: 'started' }; },
        discard: async () => { log.push('discard'); },
        now: () => '2026-11-29T01:00:00.000Z',
      } };
    };
    const healthy = steps([]);
    assert.deepEqual(await openRecovering(healthy.steps), { runtime: 'started' });
    assert.deepEqual(healthy.log, ['boot fresh']);
    const once = steps([corrupt]);
    assert.deepEqual(await openRecovering(once.steps), { runtime: 'started', recovered: '2026-11-29T01:00:00.000Z' });
    assert.deepEqual(once.log, ['boot fresh', 'discard', 'boot 2026-11-29T01:00:00.000Z']);
    // any other failure is not damage: nothing is discarded
    const busy = steps([new Error('SQLITE_BUSY: database is locked')]);
    await assert.rejects(openRecovering(busy.steps), /SQLITE_BUSY/);
    assert.deepEqual(busy.log, ['boot fresh']);
    // a fresh file that fails too is reported, not discarded again
    const twice = steps([corrupt, corrupt]);
    await assert.rejects(openRecovering(twice.steps), /JD2085/);
    assert.deepEqual(twice.log, ['boot fresh', 'discard', 'boot 2026-11-29T01:00:00.000Z']);
  });
});
