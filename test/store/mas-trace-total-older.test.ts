/**
 * A store Tangle 0.97.1 wrote (test/fixtures/mas-trace-0.97.1.db: synthetic runs, no trace totals) under this
 * release: a read-only open is refused until one writable open adds the totals' table; the first write of a
 * budgeted run counts its total from the trace, exactly; and the known gap — an earlier release's interaction request
 * or attempt failure without a receipt leaves the total short — lasts until the run's next segment claim, which
 * counts it again. SQLite only: the fixture is a SQLite file.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nodeDriver } from '@jarenjs/db/node';
import { utf8ByteLength } from '@jarenjs/core/string';
import type { CommitCompletionPlan, MasInteraction, MasNodeAttempt, MasRun, MasStore, StoreOutcome } from '@tangleai/mas';
import { openTangleDb, createMasStore, type TangleDb } from '@tangleai/store';

const FIXTURE = 'test/fixtures/mas-trace-0.97.1.db';
const FIXTURE_SHA256 = '87d3c3585c635fe34a4ee5fd0d71923d33c7afc92fffd4462e5b88fb567ba930';
/** The trace sizes 0.97.1 measured when it wrote the fixture, and the edge runs' size after their next completion. */
const WRITTEN = { done: 3387, mid: 3141, nobudget: 2279, 'edge-at': 1885, 'edge-over': 1905 } as const;
const NEXT = { 'edge-at': { traceBytes: 3431, after: 3431 }, 'edge-over': { traceBytes: 3470, after: 3471 } } as const;
const ARRAYS = ['attempts', 'messages', 'stateRevisions', 'interactions', 'artifacts'] as const;
type Total = { runId: string; revision: number } & Record<typeof ARRAYS[number], { count: number; bytes: number }>;
const dir = await mkdtemp(join(tmpdir(), 'mas-trace-older-'));

function value<T>(outcome: StoreOutcome<T>): T { assert.ok(outcome.ok, JSON.stringify(outcome)); return outcome.value; }
const bytes = (json: unknown) => utf8ByteLength(JSON.stringify(json));
const oracle = async (store: MasStore, runId: string) => bytes(await store.readTrace(runId));
async function stored(db: TangleDb, runId: string): Promise<number | undefined> {
  const total = await db.collection<Total>('mas_trace_totals').get(runId);
  if (total === undefined) return undefined;
  const run = (await db.collection<MasRun>('mas_runs').get(runId))!;
  let size = bytes({ run, attempts: [], messages: [], stateRevisions: [], interactions: [], artifacts: [] });
  for (const array of ARRAYS) size += total[array].bytes + Math.max(total[array].count - 1, 0);
  return size;
}
let copies = 0;
async function copy() { const path = join(dir, `copy-${copies++}.db`); await copyFile(FIXTURE, path); return path; }
async function open(path: string) {
  const db = await openTangleDb({ driver: nodeDriver(), path });
  let tick = 0;
  return { db, store: createMasStore(db, { now: () => `tick-${String(tick++).padStart(4, '0')}` }) };
}
const RICH = { text: 'Grüße, 東京 😀 — "quoted" \\ back\nslash\ttab\u0001', nested: { list: ['é', { deep: '  line separator' }], n: 1.5 } };
const richCompletion = (runId: string, attemptId: string, claimSeq: number): CommitCompletionPlan => ({
  runId, attemptId, claimSeq, output: { value: RICH },
  messages: [{ edgeId: 'second-third', from: { path: 'second', port: 'value' }, to: { path: 'third', port: 'value' }, adapter: 'json-schema', aggregation: 'one', index: 0, payload: RICH }],
  state: { namespace: '', value: { visible: RICH }, members: ['/visible'] },
  spend: { turns: 1, tokens: 8, ms: 5 }, usage: { calls: 1, toolCalls: 0, contextReads: 0, promptTokens: 5, completionTokens: 3 },
  stopReason: 'stop', transcript: { state: 'retained', text: '[paid] hello', size: 12, artifact: null }, toolSteps: [], contextReads: [],
  artifacts: [{ kind: 'transcript', state: 'retained', size: 12, bytes: '[paid] hello' }], restored: false,
});

it('the fixture is the file 0.97.1 wrote, and this release reads its traces at the sizes 0.97.1 measured', async () => {
  assert.equal(createHash('sha256').update(await readFile(FIXTURE)).digest('hex'), FIXTURE_SHA256);
  const { db, store } = await open(await copy());
  for (const [runId, size] of Object.entries(WRITTEN)) {
    assert.equal(await oracle(store, runId), size, runId);
    assert.equal(await stored(db, runId), undefined, `${runId}: reading counts nothing`);
  }
  await db.close();
});

it('a read-only open of a store only 0.97.1 wrote is refused until one writable open adds the totals table', async () => {
  const path = await copy();
  await assert.rejects(openTangleDb({ driver: nodeDriver(), path, readOnly: true }), (error: unknown) => (error as { code?: string }).code === 'JD0002');
  await (await openTangleDb({ driver: nodeDriver(), path })).close();
  const reader = await openTangleDb({ driver: nodeDriver(), path, readOnly: true });
  assert.equal(await oracle(createMasStore(reader), 'mid'), WRITTEN.mid);
  await reader.close();
});

it('the first write of a budgeted run counts its total from the trace: admitted at the budget, refused one byte over', async () => {
  const { db, store } = await open(await copy());
  for (const [runId, { traceBytes, after }] of Object.entries(NEXT)) {
    assert.equal((await store.getRun(runId))!.budget.limits.traceBytes, traceBytes);
    const begun = await store.beginNodeAttempt({ runId, idempotencyKey: `${runId}/dag0//0/second`, path: 'second', invocationId: 'second', kind: 'task', claimSeq: 1 });
    assert.equal(begun.kind, 'started'); if (begun.kind !== 'started') return;
    assert.equal(await stored(db, runId), await oracle(store, runId), `${runId}: counted at first use`);
    const before = await oracle(store, runId);
    const outcome = await store.commitNodeCompletion(richCompletion(runId, begun.attempt.id, 1));
    assert.equal(outcome.ok, after <= traceBytes, `${runId}: ${after} bytes against ${traceBytes}`);
    if (outcome.ok) assert.equal(await stored(db, runId), traceBytes, `${runId}: the total lands on the budget`);
    else { assert.equal(outcome.issue.code, 'TMAS2009'); assert.equal(await oracle(store, runId), before); assert.equal(await stored(db, runId), before); }
  }
  await db.close();
});

it('the known gap: an earlier release\'s interaction request and receipt-less failure leave the total short until the run\'s next segment claim', async () => {
  const path = await copy();
  const { db, store } = await open(path);
  value(await store.putRunFsm('mid', 'control', { state: 'ready', context: { note: 'this release' } }));
  assert.equal(await stored(db, 'mid'), await oracle(store, 'mid'), 'exact after this release\'s first write');
  // what 0.97.1's createInteraction and failNodeAttempt (no receipt) write: the rows alone, no total, no run row
  const older = await openTangleDb({ driver: nodeDriver(), path });
  const request: MasInteraction = { id: 'mid:i:third/human', runId: 'mid', node: 'human', path: 'third/human', status: 'waiting', revision: 0,
    prompt: 'Ältere Fassung ✓', responseSchema: { type: 'string' }, expiry: null, response: null, responseKey: null, segment: 0,
    resumeSegment: null, requestedAt: 'tick-9000', resolvedAt: null };
  await older.collection<MasInteraction>('mas_interactions').put(request);
  const running = (await store.readTrace('mid'))!.attempts.find(attempt => attempt.status === 'running')!;
  const failed: MasNodeAttempt = { ...running, status: 'failed', error: { code: 'TMAS2004', detail: 'älterer Fehler', cause: null }, finishedAt: 'tick-9001' };
  await older.collection<MasNodeAttempt>('mas_node_attempts').put(failed);
  await older.close();
  const gap = bytes(request) + 1 + bytes(failed) - bytes(running);
  assert.equal(await oracle(store, 'mid') - (await stored(db, 'mid'))!, gap, 'short by exactly the two rows the earlier release wrote');
  // this release's writes that move the run row, or add a row, do not see them
  value(await store.putRunFsm('mid', 'control', { state: 'ready', context: { note: 'still this release' } }));
  value(await store.createInteraction({ runId: 'mid', node: 'human', path: 'fourth/human', prompt: 'noch eine', responseSchema: { type: 'string' }, expiry: null, segment: 0 }));
  assert.equal(await oracle(store, 'mid') - (await stored(db, 'mid'))!, gap, 'the gap stands until the next claim');
  // the next segment claim counts the trace again
  value(await store.claimRunSegment('mid', 'w2'));
  assert.equal(await stored(db, 'mid'), await oracle(store, 'mid'), 'healed at the claim');
  await db.close();
  assert.equal(createHash('sha256').update(await readFile(FIXTURE)).digest('hex'), FIXTURE_SHA256, 'the fixture itself is untouched');
});
