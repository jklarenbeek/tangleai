/**
 * The retained trace byte budget refuses at exactly the byte it always did — one under, at and one
 * over the trace's own size — and counts what every writer to the file stored, not what one program
 * holds in memory.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nodeDriver } from '@jarenjs/db/node';
import { utf8ByteLength } from '@jarenjs/core/string';
import type { CommitCompletionPlan, MasStore, MasWorkflow } from '@tangleai/mas';
import { openTangleDb, createMasStore } from '@tangleai/store';

const workflow = (JSON.parse(await readFile('benchmark/fixtures/mas/positive/sequential.json', 'utf8')) as { workflow: MasWorkflow }).workflow;
const dir = await mkdtemp(join(tmpdir(), 'mas-trace-budget-'));

async function open(path: string) {
  const db = await openTangleDb({ driver: nodeDriver(), path });
  let tick = 0;
  return { db, store: createMasStore(db, { now: () => `tick-${String(tick++).padStart(4, '0')}` }) };
}
/** The oracle: the budget's measure before it stopped cloning — UTF-8 bytes of the whole detached trace's JSON. */
const sizeOf = async (store: MasStore) => utf8ByteLength(JSON.stringify(await store.readTrace('run-1')));

/** Start a run with the budget, claim it and begin its first attempt. */
async function started(store: MasStore, traceBytes: number) {
  assert.ok((await store.createRun({ runId: 'run-1', workflowId: workflow.workflowId, workflowVersionId: workflow.versionId,
    registryRevision: 'b'.repeat(64), executableRevision: 'c'.repeat(64), configRegistryRevision: null, profile: 'scripted',
    input: { text: 'hello' }, limits: { calls: 10, traceBytes } })).ok);
  const claimed = await store.claimRunSegment('run-1', 'w1'); assert.ok(claimed.ok);
  const begun = await store.beginNodeAttempt({ runId: 'run-1', idempotencyKey: 'run-1/dag0//0/first', path: 'first', invocationId: 'first', kind: 'task', claimSeq: claimed.value.claim.seq });
  assert.equal(begun.kind, 'started');
  return { attemptId: begun.kind === 'started' ? begun.attempt.id : '', claimSeq: claimed.value.claim.seq };
}
/** ASCII, and text that serializes unlike its length: multi-byte characters, a 4-byte one, escapes, a control character, nesting. */
const PAYLOADS = {
  ascii: 'hello',
  rich: { text: 'Grüße, 東京 😀 — "quoted" \\ back\nslash\ttab\u0001', nested: { list: ['é', { deep: '\u2028 line separator' }], n: 1.5 } },
} as const;
type Payload = keyof typeof PAYLOADS;
const completion = (attemptId: string, claimSeq: number, kind: Payload = 'ascii'): CommitCompletionPlan => ({
  runId: 'run-1', attemptId, claimSeq, output: { value: PAYLOADS[kind] },
  messages: [{ edgeId: 'first-second', from: { path: 'first', port: 'value' }, to: { path: 'second', port: 'value' }, adapter: 'json-schema', aggregation: 'one', index: 0, payload: PAYLOADS[kind] }],
  state: { namespace: '', value: { visible: PAYLOADS[kind] }, members: ['/visible'] },
  spend: { turns: 1, tokens: 8, ms: 5 }, usage: { calls: 1, toolCalls: 0, contextReads: 0, promptTokens: 5, completionTokens: 3 },
  stopReason: 'stop', transcript: { state: 'retained', text: '[paid] hello', size: 12, artifact: null }, toolSteps: [], contextReads: [],
  artifacts: [{ kind: 'transcript', state: 'retained', size: 12, bytes: '[paid] hello' }], restored: false,
});

/** The trace's size after the completion, measured with a budget of the same digit count (the budget is part of the trace). */
async function completedSize(name: string, digitsLike: number, kind: Payload): Promise<number> {
  const { db, store } = await open(join(dir, `${name}.db`));
  const { attemptId, claimSeq } = await started(store, digitsLike);
  assert.ok((await store.commitNodeCompletion(completion(attemptId, claimSeq, kind))).ok);
  if (kind === 'rich') assert.ok((await sizeOf(store)) > JSON.stringify(await store.readTrace('run-1')).length, 'the rich trace has characters of more than one byte');
  const size = await sizeOf(store); await db.close();
  return size;
}

for (const kind of Object.keys(PAYLOADS) as Payload[]) it(`a completion of ${kind} text is refused one byte over the budget the oracle measures, and admitted at it and one under`, async () => {
  const size = await completedSize(`reference-${kind}`, 5000, kind);
  assert.ok(size - 1 >= 1000 && size + 1 <= 9999, `the size ${size} keeps the budget's four digits`);
  for (const [budget, admitted] of [[size + 1, true], [size, true], [size - 1, false]] as const) {
    const { db, store } = await open(join(dir, `budget-${kind}-${budget}.db`));
    const { attemptId, claimSeq } = await started(store, budget);
    const before = await sizeOf(store);
    const outcome = await store.commitNodeCompletion(completion(attemptId, claimSeq, kind));
    assert.equal(outcome.ok, admitted, `budget ${budget} against a trace of ${size} bytes`);
    if (!outcome.ok) {
      assert.equal(outcome.issue.code, 'TMAS2009'); assert.equal(outcome.issue.path, '/limits/traceBytes');
      assert.equal(await sizeOf(store), before, 'the refused completion left nothing behind');
    } else assert.equal(await sizeOf(store), size);
    await db.close();
  }
});

it('the budget counts what a second program wrote to the same run on the same file', async () => {
  // what the trace weighs after the first program's completion and the second program's control write
  const reference = join(dir, 'two-reference.db');
  let both: number;
  {
    const { db, store } = await open(reference);
    const { attemptId, claimSeq } = await started(store, 5000);
    assert.ok((await store.commitNodeCompletion(completion(attemptId, claimSeq, 'rich'))).ok);
    assert.ok((await store.putRunFsm('run-1', 'control', { state: 'ready', context: { note: 'zweites Programm ✓' } })).ok);
    both = await sizeOf(store); await db.close();
  }
  assert.ok(both - 1 >= 1000 && both <= 9999);
  for (const [budget, admitted] of [[both + 1, true], [both, true], [both - 1, false]] as const) {
    const path = join(dir, `two-${budget}.db`);
    const first = await open(path), second = await open(path);
    const { attemptId, claimSeq } = await started(first.store, budget);
    assert.ok((await first.store.commitNodeCompletion(completion(attemptId, claimSeq, 'rich'))).ok, 'the first program completes within the budget');
    // the second program never saw the first one's rows in its own memory: only the file holds them
    const outcome = await second.store.putRunFsm('run-1', 'control', { state: 'ready', context: { note: 'zweites Programm ✓' } });
    assert.equal(outcome.ok, admitted, `budget ${budget} against both programs' ${both} bytes`);
    if (!outcome.ok) assert.equal(outcome.issue.code, 'TMAS2009');
    await first.db.close(); await second.db.close();
  }
});
