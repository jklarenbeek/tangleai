/**
 * The stored trace total of a budgeted run equals the measure it replaces — the UTF-8 bytes of the whole trace's
 * JSON — after every kind of write a run takes, a rolled-back one included, and between two programs writing one
 * run on one file. A run without a byte budget keeps no total.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { utf8ByteLength } from '@jarenjs/core/string';
import type { CommitCompletionPlan, MasRun, MasStore, MasWorkflow, StoreOutcome } from '@tangleai/mas';
import { openStore } from '@jarenjs/db';
import { openTangleDb, createMasStore, pickDriver, TANGLE_DB_MODEL, type TangleDb } from '@tangleai/store';

const workflow = (JSON.parse(await readFile('benchmark/fixtures/mas/positive/sequential.json', 'utf8')) as { workflow: MasWorkflow }).workflow;
const dir = await mkdtemp(join(tmpdir(), 'mas-trace-total-'));
const ARRAYS = ['attempts', 'messages', 'stateRevisions', 'interactions', 'artifacts'] as const;
type Total = { runId: string; revision: number } & Record<typeof ARRAYS[number], { count: number; bytes: number }>;

function value<T>(outcome: StoreOutcome<T>): T { assert.ok(outcome.ok, JSON.stringify(outcome)); return outcome.value; }
const bytes = (json: unknown) => utf8ByteLength(JSON.stringify(json));
/** The measure the total replaces. */
const oracle = async (store: MasStore, runId: string) => bytes(await store.readTrace(runId));
/** What the stored total says, computed here from its row and the run row, independently of the store's own sum. */
async function stored(db: TangleDb, runId: string): Promise<{ size: number; revision: number; runRevision: number } | undefined> {
  const total = await db.collection<Total>('mas_trace_totals').get(runId);
  const run = (await db.collection<MasRun>('mas_runs').get(runId))!;
  if (total === undefined) return undefined;
  let size = bytes({ run, attempts: [], messages: [], stateRevisions: [], interactions: [], artifacts: [] });
  // each array's rows and the commas between them
  for (const array of ARRAYS) size += total[array].bytes + Math.max(total[array].count - 1, 0);
  return { size, revision: total.revision, runRevision: run.revision };
}
/** After a write: the budgeted run's total is present, current and exact; the unbudgeted run has none. */
async function exact(db: TangleDb, store: MasStore, step: string) {
  const total = await stored(db, 'budgeted');
  assert.ok(total !== undefined, `${step}: the budgeted run keeps a total`);
  assert.equal(total.revision, total.runRevision, `${step}: the total is stamped with the run's revision`);
  assert.equal(total.size, await oracle(store, 'budgeted'), `${step}: the stored total equals the measured trace`);
  assert.equal(await db.collection('mas_trace_totals').get('unbudgeted'), undefined, `${step}: no total without a byte budget`);
}

const PAYLOAD = { text: 'Grüße, 東京 😀 — "q" \\ b\nc\td\u0001  ', zero: -0, nested: { list: ['é', { deep: 1.5e-7 }], none: null, gone: undefined } };
const completion = (runId: string, attemptId: string, claimSeq: number, from: string, to: string): CommitCompletionPlan => ({
  runId, attemptId, claimSeq, output: { value: PAYLOAD },
  messages: [{ edgeId: `${from}-${to}`, from: { path: from, port: 'value' }, to: { path: to, port: 'value' }, adapter: 'json-schema', aggregation: 'one', index: 0, payload: PAYLOAD }],
  state: { namespace: '', value: { visible: PAYLOAD }, members: ['/visible'] },
  spend: { turns: 1, tokens: 8, ms: 5 }, usage: { calls: 1, toolCalls: 0, contextReads: 0, promptTokens: 5, completionTokens: 3 },
  stopReason: 'stop', transcript: { state: 'retained', text: '[paid] Grüße', size: 13, artifact: null }, toolSteps: [], contextReads: [],
  artifacts: [{ kind: 'transcript', state: 'retained', size: 13, bytes: '[paid] Grüße' }], restored: false,
});
const receiptOf = ({ spend, usage, stopReason, transcript, toolSteps, contextReads }: CommitCompletionPlan) =>
  ({ spend, usage, stopReason, transcript, toolSteps, contextReads });
async function open(path: string, applyProbe?: (step: string) => void) {
  const db = await openTangleDb({ path });
  let tick = 0;
  return { db, store: createMasStore(db, { now: () => `tick-${String(tick++).padStart(4, '0')}`, applyProbe }) };
}
const create = (store: MasStore, runId: string, traceBytes?: number) => store.createRun({ runId, workflowId: workflow.workflowId,
  workflowVersionId: workflow.versionId, registryRevision: 'b'.repeat(64), executableRevision: 'c'.repeat(64), configRegistryRevision: null,
  profile: 'scripted', input: { text: 'hello' }, limits: traceBytes === undefined ? { calls: 10 } : { calls: 10, traceBytes } });
async function begin(store: MasStore, runId: string, claimSeq: number, path: string) {
  const begun = await store.beginNodeAttempt({ runId, idempotencyKey: `${runId}/dag0//0/${path}`, path, invocationId: path, kind: 'task', claimSeq });
  assert.equal(begun.kind, 'started'); return begun.kind === 'started' ? begun.attempt.id : '';
}

it('the stored total equals the measured trace after every kind of write, a refused and a rolled-back one included', async () => {
  let failAt = '';
  const { db, store } = await open(join(dir, 'sequence.db'), (step) => { if (step === failAt) throw new Error(`injected at ${step}`); });
  for (const runId of ['budgeted', 'unbudgeted']) {
    value(await create(store, runId, runId === 'budgeted' ? 900000 : undefined));
    const claim = value(await store.claimRunSegment(runId, 'w1')).claim.seq;
    if (runId === 'unbudgeted') { const id = await begin(store, runId, claim, 'first'); value(await store.commitNodeCompletion(completion(runId, id, claim, 'first', 'second'))); }
  }
  await exact(db, store, 'claim');
  let claim = (await store.getRun('budgeted'))!.claim.seq;
  // a completion: attempt, message, state revision, artifact and the run's budget in one transaction
  const first = await begin(store, 'budgeted', claim, 'first'); await exact(db, store, 'begin');
  value(await store.commitNodeCompletion(completion('budgeted', first, claim, 'first', 'second'))); await exact(db, store, 'complete');
  // a completion that throws between its writes leaves the total as it was
  const second = await begin(store, 'budgeted', claim, 'second');
  const before = await stored(db, 'budgeted');
  for (const step of ['attempt', 'messages', 'state', 'artifacts', 'budget']) {
    failAt = step;
    await assert.rejects(store.commitNodeCompletion(completion('budgeted', second, claim, 'second', 'third')), /injected/);
    assert.deepEqual(await stored(db, 'budgeted'), before, `rolled back at ${step}`);
  }
  failAt = '';
  await exact(db, store, 'rolled back');
  // a failure with a receipt (the run's budget moves too), then a begin that closes a crashed attempt as aborted
  value(await store.failNodeAttempt({ runId: 'budgeted', attemptId: second, claimSeq: claim, status: 'failed',
    error: { code: 'TMAS2004', detail: 'Fehler — ✗', cause: null }, receipt: receiptOf(completion('budgeted', second, claim, 'second', 'third')) }));
  await exact(db, store, 'failed with a receipt');
  await begin(store, 'budgeted', claim, 'third');
  await begin(store, 'budgeted', claim, 'third'); await exact(db, store, 'a crashed attempt closed as aborted');
  const third = (await store.readTrace('budgeted'))!.attempts.at(-1)!.id;
  // a failure without a receipt writes the attempt alone; the run row does not move
  const revision = (await store.getRun('budgeted'))!.revision;
  value(await store.failNodeAttempt({ runId: 'budgeted', attemptId: third, claimSeq: claim, status: 'uncertain',
    error: { code: 'TMAS2006', detail: 'unknown outcome', cause: null } }));
  assert.equal((await store.getRun('budgeted'))!.revision, revision);
  await exact(db, store, 'failed without a receipt');
  // control state, an interaction and its answer, a new segment
  value(await store.putRunFsm('budgeted', 'control', { state: 'ready', context: { note: 'zweites Programm ✓' } })); await exact(db, store, 'fsm');
  const asked = value(await store.createInteraction({ runId: 'budgeted', node: 'human', path: 'fourth/human', prompt: 'Wählen ✓',
    responseSchema: { type: 'object', properties: { choice: { type: 'string' } } }, expiry: null, segment: 0 }));
  await exact(db, store, 'interaction requested');
  value(await store.transitionRun('budgeted', { kind: 'wait' })); await exact(db, store, 'waiting');
  value(await store.respondInteraction(asked.id, { choice: 'ja — 東京' }, 0, 'key-1')); await exact(db, store, 'answered');
  value(await store.transitionRun('budgeted', { kind: 'queue-segment' })); await exact(db, store, 'queued');
  claim = value(await store.claimRunSegment('budgeted', 'w2')).claim.seq; await exact(db, store, 'claimed again');
  const fourth = await begin(store, 'budgeted', claim, 'fourth');
  value(await store.commitNodeCompletion(completion('budgeted', fourth, claim, 'fourth', 'fifth'))); await exact(db, store, 'complete after resume');
  // a second interaction cancelled with an attribution
  const gate = value(await store.createInteraction({ runId: 'budgeted', node: 'gate', path: 'fifth/gate', prompt: 'Weiter?',
    responseSchema: { type: 'string' }, expiry: null, segment: 1 }));
  value(await store.transitionRun('budgeted', { kind: 'wait' }));
  value(await store.resolveInteraction(gate.id, 'cancelled', 0, { response: 'nein', responseKey: 'stop-1' }));
  await exact(db, store, 'cancelled');
  assert.equal((await store.getRun('budgeted'))!.status, 'failed');
  await db.close();
});

it('a write the budget refuses rolls back with its total, at one byte over and not at the budget', async () => {
  // the size after the completion, measured with a budget of the same digit count (the budget is part of the trace)
  let size: number;
  {
    const { db, store } = await open(join(dir, 'reference.db'));
    value(await create(store, 'budgeted', 5000)); const claim = value(await store.claimRunSegment('budgeted', 'w1')).claim.seq;
    const id = await begin(store, 'budgeted', claim, 'first');
    value(await store.commitNodeCompletion(completion('budgeted', id, claim, 'first', 'second')));
    size = await oracle(store, 'budgeted'); await db.close();
  }
  assert.ok(size - 1 >= 1000 && size + 1 <= 9999);
  for (const [budget, admitted] of [[size, true], [size - 1, false]] as const) {
    const { db, store } = await open(join(dir, `edge-${budget}.db`));
    value(await create(store, 'budgeted', budget)); value(await create(store, 'unbudgeted'));
    const claim = value(await store.claimRunSegment('budgeted', 'w1')).claim.seq;
    const id = await begin(store, 'budgeted', claim, 'first');
    const before = await stored(db, 'budgeted');
    const outcome = await store.commitNodeCompletion(completion('budgeted', id, claim, 'first', 'second'));
    assert.equal(outcome.ok, admitted, `budget ${budget} against ${size}`);
    if (!outcome.ok) { assert.equal(outcome.issue.code, 'TMAS2009'); assert.deepEqual(await stored(db, 'budgeted'), before); }
    else assert.equal((await stored(db, 'budgeted'))!.size, size);
    await exact(db, store, `budget ${budget}`);
    await db.close();
  }
});

it('two programs writing one run on one file keep one exact total', async () => {
  const path = join(dir, 'two.db');
  const a = await open(path), b = await open(path);
  value(await create(a.store, 'budgeted', 900000));
  const claim = value(await a.store.claimRunSegment('budgeted', 'w1')).claim.seq;
  const id = await begin(a.store, 'budgeted', claim, 'first');
  value(await b.store.putRunFsm('budgeted', 'control', { state: 'ready', context: { from: 'b' } })); await exact(a.db, a.store, 'b wrote');
  value(await a.store.commitNodeCompletion(completion('budgeted', id, claim, 'first', 'second'))); await exact(b.db, b.store, 'a wrote');
  const asked = value(await b.store.createInteraction({ runId: 'budgeted', node: 'human', path: 'second/human', prompt: 'b fragt',
    responseSchema: { type: 'string' }, expiry: null, segment: 0 }));
  value(await a.store.transitionRun('budgeted', { kind: 'wait' }));
  value(await a.store.respondInteraction(asked.id, 'a antwortet', 0, 'key-a')); await exact(b.db, b.store, 'both wrote');
  await a.db.close(); await b.db.close();
});

it('a store written before the totals table existed opens read-only only after one writable open adds it', async () => {
  // the model of 0.97.1: this release's, without the totals
  const { mas_trace_totals: _, ...collections } = TANGLE_DB_MODEL.collections;
  const path = join(dir, 'before-totals.db'), driver = pickDriver();
  const before = await openStore({ ...TANGLE_DB_MODEL, collections }, { driver, path });
  await before.collection('settings').put({ key: 'kept', value: 1 }); await before.close();
  await assert.rejects(openTangleDb({ driver, path, readOnly: true }), (error: unknown) => (error as { code?: string }).code === 'JD0002');
  await (await openTangleDb({ driver, path })).close();
  const reader = await openTangleDb({ driver, path, readOnly: true });
  assert.deepEqual(await reader.collection('settings').get('kept'), { key: 'kept', value: 1 });
  assert.equal(await reader.collection('mas_trace_totals').get('any'), undefined);
  await reader.close();
});
