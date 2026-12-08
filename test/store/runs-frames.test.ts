/**
 * The persisted frame stream: one address space per run, read from the
 * store inside the appending transaction, replayable by the same
 * numbers a subscriber resumes with.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { nodeDriver } from '@jarenjs/db/node';
import { nodeWorkerDriver } from '@jarenjs/db/node-worker';
import { asyncLive } from '@jarenjs/db/async-live';
import { openStore, planMigration, migrate } from '@jarenjs/db';
import { isSubscriptionLike } from '@jarenjs/contract/stream';

import { openTangleDb, createRunLog, frameIdOf, MAX_FRAME_BODY_BYTES, wellFormedBody, TANGLE_DB_MODEL, type TangleDb } from '@tangleai/store';
import legacyModel from '../fixtures/desktop-0.27.3-model.json' with { type: 'json' };

const clock = (): (() => string) => {
  let tick = 0;
  return () => new Date(Date.UTC(2026, 8, 14, 0, 0, 0) + (tick++) * 1000).toISOString();
};

const open = (options: Record<string, unknown> = {}): Promise<TangleDb> =>
  openTangleDb({ driver: nodeDriver(), capture: { mode: 'auto' }, ...options });

/** Wait until `done()` answers true, or give up — a fixed sleep loses races. */
const settle = async (done: () => boolean, deadlineMs = 4000): Promise<void> => {
  const start = Date.now();
  while (!done() && Date.now() - start < deadlineMs) await new Promise((resolve) => setTimeout(resolve, 5));
};

describe('run frames: appending', () => {
  it('allocates one address space per run under concurrent appends', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const [a, b] = await Promise.all([log.startRun('chat'), log.startRun('sync')]);

    const appends = [];
    for (let i = 0; i < 8; i++) {
      appends.push(log.appendFrame(a.id, { kind: 'delta', body: { text: `a${i}`, chars: 2 } }));
      appends.push(log.appendFrame(b.id, { kind: 'delta', body: { text: `b${i}`, chars: 2 } }));
    }
    const outcomes = await Promise.all(appends);
    assert.equal(outcomes.every((outcome) => outcome.ok), true, 'every append was admitted');

    const aFrames = await log.frames(a.id);
    const bFrames = await log.frames(b.id);
    assert.deepEqual(aFrames.map((frame) => frame.seq), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(bFrames.map((frame) => frame.seq), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(new Set([...aFrames, ...bFrames].map((frame) => frame.id)).size, 16, 'no two frames share an address');
    assert.equal(aFrames[0].id, frameIdOf(a.id, 1));
    assert.match(aFrames[0].id, /:00000001$/, 'the seq pads to eight digits');
    assert.equal(aFrames.every((frame) => frame.runId === a.id), true);
    await db.close();
  });

  it('refuses an unknown run, a terminal run and a body nobody declared — as values', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');

    assert.deepEqual(await log.appendFrame('r-nope', { kind: 'delta', body: { text: 'x', chars: 1 } }),
      { ok: false, code: 'TDSK1001', reason: "run 'r-nope' does not exist" });

    const badBody = await log.appendFrame(run.id, { kind: 'delta', body: { text: 'x' } });
    assert.equal(badBody.ok, false);
    assert.equal(badBody.ok === false && badBody.code, 'TDSK1003');

    const unknownMember = await log.appendFrame(run.id, { kind: 'identity', body: { identityId: 'f'.repeat(64), secret: 'k' } });
    assert.equal(unknownMember.ok === false && unknownMember.code, 'TDSK1003', 'the per-kind body shape is closed');

    const oversized = await log.appendFrame(run.id, { kind: 'delta', body: { text: 'x'.repeat(MAX_FRAME_BODY_BYTES), chars: MAX_FRAME_BODY_BYTES } });
    assert.equal(oversized.ok === false && oversized.code, 'TDSK1003', 'a frame no page could carry is refused at the write');

    assert.equal((await log.finishRun(run.id, 'ok', { done: true })).ok, true);
    const afterTerminal = await log.appendFrame(run.id, { kind: 'delta', body: { text: 'x', chars: 1 } });
    assert.equal(afterTerminal.ok, false);
    assert.equal(afterTerminal.ok === false && afterTerminal.code, 'TDSK1002');
    await db.close();
  });

  it('writes the run row and its terminal frame in one transaction', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    await log.appendFrame(run.id, { kind: 'usage', body: { usage: null } });

    assert.equal((await log.finishRun(run.id, 'cancelled', { at: 'generation' })).ok, true);
    const detail = await log.getRun(run.id);
    assert.equal(detail?.run.status, 'cancelled');
    const frames = await log.frames(run.id);
    assert.deepEqual(frames.map((frame) => frame.kind), ['usage', 'status']);
    assert.deepEqual(frames[1].body, { status: 'cancelled', summary: { at: 'generation' } });

    assert.deepEqual(await log.finishRun(run.id, 'ok'),
      { ok: false, reason: `run '${run.id}' already finished as 'cancelled'` });
    assert.equal((await log.frames(run.id)).length, 2, 'a refused finish writes no second terminal frame');
    await db.close();
  });

  it('rolls the run row back when the terminal frame cannot be written', async () => {
    const db = await open();
    // the frame write fails inside the finishing transaction; the row
    // update that preceded it must not survive on its own
    const broken = {
      collection: <T,>(name: string) => db.collection<T>(name),
      transaction: <R,>(fn: (tx: any) => R | Promise<R>, options?: unknown) => db.transaction((tx: any) => fn({
        collection: (name: string) => (name === 'run_frames'
          ? { ...tx.collection(name), put: () => { throw new Error('disk full'); } }
          : tx.collection(name)),
      }), options as never),
    } as unknown as TangleDb;
    const log = createRunLog(broken, { now: clock() });
    const run = await log.startRun('chat');

    await assert.rejects(log.finishRun(run.id, 'ok', { files: 1 }), /disk full/);
    const reader = createRunLog(db);
    const detail = await reader.getRun(run.id);
    assert.equal(detail?.run.status, 'running', 'the finish rolled back whole');
    assert.equal(detail?.frames, 0);
    await db.close();
  });

  it('keeps recordEvent working over frames, and answers the union of both sources', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('sync');
    await log.recordEvent(run.id, { id: 'observations', status: 'ok', ms: 3 });
    const second = await log.recordEvent(run.id, { id: 'embed', status: 'ok', ms: 1 });
    assert.equal(second.node, 'embed');
    assert.equal(second.seq, 2);
    await log.appendFrame(run.id, { kind: 'retrieval', body: { memories: 2, documentChunks: 0, skippedDocuments: 0, candidates: ['m-1', 'm-2'] } });
    await log.finishRun(run.id, 'ok', { files: 1 });

    const detail = await log.getRun(run.id);
    assert.deepEqual(detail?.events.map((event) => event.node), ['observations', 'embed'], 'only node frames project to events');
    assert.equal(detail?.frames, 4, 'two nodes, one retrieval, one terminal status');

    await assert.rejects(log.recordEvent('r-nope', { id: 'embed', status: 'ok', ms: 1 }), /TDSK1001/);
    await db.close();
  });

  it('closes the sync frame body: the counted pass, and nothing else', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('sync');
    const counted = {
      trigger: 'change', scanned: 9, ingested: 2, skipped: 7,
      removed: 1, truncated: 1, orphanedUnits: 3,
    };

    const admitted = await log.appendFrame(run.id, { kind: 'sync', body: counted });
    assert.equal(admitted.ok, true, 'every counted value of a pass is a declared member');
    assert.deepEqual(admitted.ok === true && admitted.frame.body, counted);

    const extra = await log.appendFrame(run.id, { kind: 'sync', body: { ...counted, extra: 1 } });
    assert.equal(extra.ok === false && extra.code, 'TDSK1003', 'a member nobody declared is refused');

    const unknownTrigger = await log.appendFrame(run.id, { kind: 'sync', body: { ...counted, trigger: 'guess' } });
    assert.equal(unknownTrigger.ok === false && unknownTrigger.code, 'TDSK1003', 'a pass names one of the five triggers');

    const { orphanedUnits: _dropped, ...short } = counted;
    const missing = await log.appendFrame(run.id, { kind: 'sync', body: short });
    assert.equal(missing.ok === false && missing.code, 'TDSK1003', 'a pass that leaves a count out is not a report');
    await db.close();
  });

  it('bounds the progress frame body: eight short lines, one stream, a counted remainder', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('report');

    const body = { lines: ['building…', 'done'], stream: 'out', suppressed: 0 };
    const admitted = await log.appendFrame(run.id, { kind: 'progress', body });
    assert.equal(admitted.ok, true);
    assert.deepEqual(admitted.ok === true && admitted.frame.body, body);

    const refusals: Array<[string, Record<string, unknown>]> = [
      ['an empty batch is not progress', { lines: [], stream: 'out', suppressed: 0 }],
      ['a batch past eight lines', { lines: Array.from({ length: 9 }, (_, i) => `l${i}`), stream: 'out', suppressed: 0 }],
      ['a line past 240 characters', { lines: ['x'.repeat(241)], stream: 'out', suppressed: 0 }],
      ['a stream nobody declared', { lines: ['x'], stream: 'both', suppressed: 0 }],
      ['a negative remainder', { lines: ['x'], stream: 'out', suppressed: -1 }],
      ['a remainder left out', { lines: ['x'], stream: 'out' }],
    ];
    for (const [why, candidate] of refusals) {
      const refused = await log.appendFrame(run.id, { kind: 'progress', body: candidate });
      assert.equal(refused.ok === false && refused.code, 'TDSK1003', why);
    }

    const carried = await log.appendFrame(run.id, { kind: 'progress', body: { lines: ['tail'], stream: 'err', suppressed: 412 } });
    assert.equal(carried.ok, true, 'what a producer had to drop is a number the frame carries');
    await db.close();
  });

  it('closes the report frame body: the identity, where it came from and whether it was already held', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('report');
    const body = {
      reportId: 'a'.repeat(64), instrument: 'config-conformance',
      schemaId: 'https://tangleai.dev/schemas/config-conformance',
      bytes: 4096, stored: 'new', files: 1, runId: run.id,
    };

    const admitted = await log.appendFrame(run.id, { kind: 'report', body });
    assert.equal(admitted.ok, true);
    assert.deepEqual(admitted.ok === true && admitted.frame.body, body);

    // a second pass over an unchanged tree recomputes the same identity
    // and stores nothing, so its frame names the run that did store it
    const unchanged = await log.appendFrame(run.id, { kind: 'report', body: { ...body, stored: 'unchanged', runId: 'r-earlier' } });
    assert.equal(unchanged.ok, true, 'an already-held document names the run that stored it');

    const refusals: Array<[string, Record<string, unknown>]> = [
      ['an identity that is not a digest', { ...body, reportId: 'not-a-digest' }],
      ['a disposition nobody declared', { ...body, stored: 'maybe' }],
      ['a member nobody declared', { ...body, verdict: 'better' }],
      ['a run nobody named', { ...body, runId: '' }],
    ];
    for (const [why, candidate] of refusals) {
      const refused = await log.appendFrame(run.id, { kind: 'report', body: candidate });
      assert.equal(refused.ok === false && refused.code, 'TDSK1003', why);
    }
    const { schemaId: _dropped, ...short } = body;
    const missing = await log.appendFrame(run.id, { kind: 'report', body: short });
    assert.equal(missing.ok === false && missing.code, 'TDSK1003', 'a stored report always says what shape it claims');
    await db.close();
  });
});

describe('run frames: replay', () => {
  it('pages by (runId, seq), advances next, and never asks for a reset', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    for (let i = 0; i < 5; i++) await log.appendFrame(run.id, { kind: 'delta', body: { text: `d${i}`, chars: 2 } });

    const first = await log.replayPage(run.id, 0, { limit: 2, maxBytes: 65536 });
    assert.ok(first);
    assert.deepEqual(first.items.map((item) => item.seq), [1, 2]);
    assert.equal(first.hasMore, true);
    assert.equal(first.next, 2);
    assert.equal(first.earliestAvailable, 1);
    assert.equal(first.highWatermark, 5);
    assert.equal(first.resetRequired, false);
    assert.deepEqual(first.items[0].patch[0].op, 'add');
    assert.deepEqual(first.items[0].patch[0].path, '/rows/-');

    const last = await log.replayPage(run.id, 4, { limit: 2, maxBytes: 65536 });
    assert.ok(last);
    assert.deepEqual(last.items.map((item) => item.seq), [5]);
    assert.equal(last.hasMore, false);
    assert.equal(last.next, 5);

    const beyond = await log.replayPage(run.id, 5, { limit: 2, maxBytes: 65536 });
    assert.ok(beyond);
    assert.deepEqual(beyond.items, []);
    assert.equal(beyond.next, 5, 'an exhausted cursor stays where it was');
    assert.equal(beyond.hasMore, false);

    assert.equal(await log.replayPage('r-nope', 0, { limit: 2, maxBytes: 65536 }), null);
    await db.close();
  });

  it('cuts a page at the byte bound and reports the rest as more', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    for (let i = 0; i < 4; i++) await log.appendFrame(run.id, { kind: 'delta', body: { text: 'x'.repeat(400), chars: 400 } });

    const page = await log.replayPage(run.id, 0, { limit: 50, maxBytes: 700 });
    assert.ok(page);
    assert.equal(page.items.length, 1, 'the byte bound cut before the second frame');
    assert.equal(page.hasMore, true);
    assert.equal(page.next, 1);
    await db.close();
  });
});

describe('run frames: subscriptions', () => {
  it('emits one run\'s frames under its own seq and never another run\'s', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const a = await log.startRun('chat');
    const b = await log.startRun('sync');
    const watched = await log.subscribeRun(a.id);
    assert.equal(isSubscriptionLike(watched), true);

    const seen: Array<{ patch: any[], seq: number }> = [];
    const stop = watched.subscribe((emission: any) => seen.push(emission));

    await log.appendFrame(a.id, { kind: 'delta', body: { text: 'a1', chars: 2 } });
    await log.appendFrame(b.id, { kind: 'delta', body: { text: 'b1', chars: 2 } });
    await log.appendFrame(a.id, { kind: 'delta', body: { text: 'a2', chars: 2 } });
    await log.appendFrame(b.id, { kind: 'delta', body: { text: 'b2', chars: 2 } });
    await log.appendFrame(a.id, { kind: 'usage', body: { usage: { tokens: 4 } } });
    await settle(() => seen.length >= 3);

    assert.deepEqual(seen.map((emission) => emission.seq), [1, 2, 3],
      'the emission seq is the frame seq, not the store-wide capture seq');
    const rows = seen.flatMap((emission) => emission.patch.map((op: any) => op.value));
    assert.equal(rows.every((row: any) => row.runId === a.id), true, 'no emission carried the other run\'s frame');
    assert.deepEqual((watched.snapshot().rows as any[]).map((row) => row.seq), [1, 2, 3]);

    stop();
    watched.close();
    await db.close();
  });

  it('emits each frame under its own seq on a host whose live queries re-read, however close the appends', async () => {
    // a worker driver, like PostgreSQL, keeps live queries by re-reading: an empty pass and several frames in one pass
    const scratch = await mkdtemp(join(tmpdir(), 'tangle-frames-async-'));
    const db = await openTangleDb({ driver: nodeWorkerDriver(), path: join(scratch, 'tangle.db'),
      capture: { mode: 'journal', log: true }, live: asyncLive({ pollMs: 20 }) });
    try {
      const log = createRunLog(db, { now: clock() });
      const run = await log.startRun('chat');
      const watched = await log.subscribeRun(run.id);
      const seen: any[] = [];
      const stop = watched.subscribe((emission: any) => seen.push(emission));
      for (let i = 0; i < 5; i++) await log.appendFrame(run.id, { kind: 'delta', body: { text: `d${i}`, chars: 2 } });
      await settle(() => seen.length >= 5);
      assert.deepEqual(seen.filter(e => e.error !== undefined), [], 'a pass that found nothing new is no error');
      assert.deepEqual(seen.map(e => e.seq), [1, 2, 3, 4, 5]);
      assert.deepEqual(seen.map(e => e.patch.length), [1, 1, 1, 1, 1]);
      stop(); watched.close();
    } finally { await db.close(); await rm(scratch, { recursive: true, force: true }); }
  });

  it('shows a run starting as an add and its finish as a replace, with the identity status', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock(), configAwareKinds: ['sync'] });
    const watched = await log.subscribeRuns({ limit: 10 });
    assert.equal(isSubscriptionLike(watched), true);
    const seen: any[] = [];
    const stop = watched.subscribe((emission: any) => seen.push(emission));

    const run = await log.startRun('sync', { identityId: 'a'.repeat(64) });
    await settle(() => seen.length >= 1);
    await log.finishRun(run.id, 'ok', { files: 1 });
    await settle(() => seen.length >= 2);

    assert.equal(seen[0].patch[0].op, 'add');
    assert.equal(seen[0].patch[0].value.status, 'running');
    assert.equal(seen[0].patch[0].value.identityStatus, 'run', 'an emission carries the same projection the list does');
    assert.equal(seen[1].patch[0].op, 'replace');
    assert.equal(seen[1].patch[0].value.status, 'ok');
    assert.deepEqual((watched.snapshot().rows as any[]).map((row) => row.status), ['ok']);

    stop();
    watched.close();
    await db.close();
  });

  it('maps the store\'s maintained-entry ceiling to the declared overflow', async () => {
    const db = await open({ live: { maxMaintained: 2 } });
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    const watched = await log.subscribeRun(run.id);
    const seen: any[] = [];
    watched.subscribe((emission: any) => seen.push(emission));

    for (let i = 0; i < 4; i++) await log.appendFrame(run.id, { kind: 'delta', body: { text: `d${i}`, chars: 2 } });
    await settle(() => seen.some((emission) => emission.error !== undefined));

    const failure = seen.find((emission) => emission.error !== undefined);
    assert.ok(failure, 'the ceiling reached the subscriber');
    assert.equal(failure.error.code, 'overflow');
    assert.equal((failure.error.cause as { code?: string }).code, 'JD2060', 'the store\'s own cause rides along');

    watched.close();
    await db.close();
  });
});

describe('run frames: a database written before frames existed', () => {
  // a SQLite file an earlier desktop wrote: no PostgreSQL database was ever written before frames existed
  it('preserves every legacy row through an explicit native migration and then appends frames', { skip: !!process.env.TANGLE_TEST_POSTGRES }, async () => {
    // Frozen legacy data has the three-state run enum, events, empty skill
    // tables and no frame collection or MAS run indexes. Its independent
    // model includes those empty tables; it is not derived from today's model.
    const scratch = await mkdtemp(join(tmpdir(), 'tangle-reopen-'));
    const path = join(scratch, 'tangle.db');
    const fixture = 'test/fixtures/desktop-0.27.3.db', original = await readFile(fixture);
    const driver = nodeDriver(), query = { $for: { r: '$[*]' }, $orderby: '$r.id', $return: '$r' };
    const retained: Record<string, unknown> = {};
    let db: TangleDb | undefined;
    try {
      await copyFile(fixture, path);
      const legacy = await openStore(legacyModel, { driver, path });
      try {
        for (const name of Object.keys(legacyModel.collections)) retained[name] = await legacy.collection(name).execute(query);
      } finally { await legacy.close(); }
      const planned = planMigration(legacyModel, TANGLE_DB_MODEL, { dialect: driver.dialect, id: 'legacy-desktop-trace-indexes' }) as {
        migration: { steps: ReadonlyArray<{ draft?: boolean }> };
        report: { destructive: boolean; schemaChanged: string[]; drafts: string[] };
      };
      assert.equal(planned.report.destructive, false);
      assert.deepEqual(planned.report.schemaChanged, ['runs', 'chats', 'document_chunks']);
      assert.deepEqual(planned.report.drafts, ['runs', 'chats', 'document_chunks']);
      // The fixture's retained documents need no transform for these reviewed
      // schema changes. Native migration still validates every stored document
      // against the target and refuses an incompatible value before committing.
      const migration = { ...planned.migration, steps: planned.migration.steps.filter(step => !step.draft) };
      const options = { baseline: legacyModel, model: TANGLE_DB_MODEL, shadowDriver: driver };
      const preview = await migrate({ driver, path }, [migration], { ...options, dryRun: true });
      assert.ok('dryRun' in preview && preview.shadowValidated);
      const applied = await migrate({ driver, path }, [migration], options);
      assert.ok('applied' in applied); assert.deepEqual(applied.applied, ['legacy-desktop-trace-indexes']);
      const replay = await migrate({ driver, path }, [migration], options);
      assert.ok('applied' in replay); assert.deepEqual(replay.applied, []);
      db = await open({ path });
      for (const name of Object.keys(legacyModel.collections)) assert.deepEqual(await db.collection(name).execute(query), retained[name], name);
      assert.equal((await db.integrityCheck()).ok, true);
      const log = createRunLog(db);
      const runs = await log.listRuns();
      assert.equal(runs.length, 1);
      assert.equal(runs[0].kind, 'sync');
      assert.equal(runs[0].status, 'ok');

      const detail = await log.getRun(runs[0].id);
      assert.ok(detail);
      assert.deepEqual(detail.events.map((event) => event.node),
        ['observations', 'embed', 'novelty', 'contradiction', 'crystallize', 'report']);
      assert.deepEqual(detail.events.map((event) => event.seq), [1, 2, 3, 4, 5, 6]);
      assert.match(detail.events[0].id, /:0001$/, 'the legacy rows keep the addresses they were written with');
      assert.equal(detail.frames, 0, 'a run written before frames has none');

      const fresh = await log.startRun('chat');
      assert.equal((await log.appendFrame(fresh.id, { kind: 'delta', body: { text: 'hi', chars: 2 } })).ok, true);
      assert.equal((await log.finishRun(fresh.id, 'cancelled')).ok, true);
      assert.equal((await log.getRun(fresh.id))?.run.status, 'cancelled');
    } finally {
      await db?.close();
      await rm(scratch, { recursive: true, force: true });
      assert.deepEqual(await readFile(fixture), original, 'the historical database fixture remains unchanged');
    }
  });
});

describe('run frames: byte bounds', () => {
  it('keeps a lone surrogate as U+FFFD on every store, a whole pair as it is, in frames and in the summary', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    const text = 'a\uD800b\uDC00c\uD83D\uDE00';
    assert.equal((await log.appendFrame(run.id, { kind: 'delta', body: { text, chars: text.length } })).ok, true);
    assert.equal((await log.finishRun(run.id, 'ok', { note: '\uDFFF' })).ok, true);
    const page = await log.replayPage(run.id, 0, { limit: 10, maxBytes: 1 << 20 });
    const bodies = page!.items.map(item => JSON.stringify(item.patch));
    assert.ok(bodies.some(b => b.includes('a\uFFFDb\uFFFDc\uD83D\uDE00')), bodies.join('\n'));
    assert.ok(bodies.some(b => b.includes('\uFFFD') && b.includes('note')));
    assert.deepEqual(wellFormedBody({ k: ['x'] }), { k: ['x'] });
    const same = { k: ['x'] };
    assert.equal(wellFormedBody(same), same, 'a well-formed body is not copied');
    assert.deepEqual(wellFormedBody({ ['\uD800']: 1 }), { '\uFFFD': 1 });
    await db.close();
  });

  it('measures a frame body as its stored JSON text, a lone surrogate as the 3 bytes of U+FFFD, at the bound and one over', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    // '{"text":"","chars":1}' is 21 bytes; a lone surrogate is stored as U+FFFD, 3 bytes of UTF-8
    const body = (filler: number) => ({ text: '\uD800'.repeat(21838) + 'a'.repeat(filler), chars: 1 });
    assert.equal(new TextEncoder().encode(JSON.stringify(wellFormedBody(body(1)))).length, MAX_FRAME_BODY_BYTES);
    const inside = await log.appendFrame(run.id, { kind: 'delta', body: body(1) });
    assert.equal(inside.ok, true, JSON.stringify(inside));
    const over = await log.appendFrame(run.id, { kind: 'delta', body: body(2) });
    assert.equal(over.ok === false && over.code, 'TDSK1003');
    assert.equal(over.ok === false && over.reason, `a delta frame body is ${MAX_FRAME_BODY_BYTES + 1} bytes, over the ${MAX_FRAME_BODY_BYTES} one frame may carry`);
    // the measured value is always JSON text: a body that is not an object is refused before it is measured
    for (const notObject of ['text', 5, null]) {
      const refused = await log.appendFrame(run.id, { kind: 'delta', body: notObject as never });
      assert.equal(refused.ok === false && refused.code, 'TDSK1003');
      assert.doesNotMatch(refused.ok === false ? refused.reason : '', /utf8ByteLength/);
    }
    await db.close();
  });

  it('cuts a replay page at exactly the UTF-8 bytes of its patches', async () => {
    const db = await open();
    const log = createRunLog(db, { now: clock() });
    const run = await log.startRun('chat');
    for (const text of ['é'.repeat(100), '\uD800'.repeat(50) + 'ü', 'tail'])
      assert.equal((await log.appendFrame(run.id, { kind: 'delta', body: { text, chars: text.length } })).ok, true);
    const whole = await log.replayPage(run.id, 0, { limit: 50, maxBytes: 1 << 20 });
    assert.ok(whole);
    const [first, second] = whole.items.map(item => new TextEncoder().encode(JSON.stringify(item.patch)).length);
    const fits = await log.replayPage(run.id, 0, { limit: 50, maxBytes: first + second });
    assert.equal(fits?.items.length, 2, 'two frames fit a page of exactly their bytes');
    const cut = await log.replayPage(run.id, 0, { limit: 50, maxBytes: first + second - 1 });
    assert.equal(cut?.items.length, 1, 'one byte less cuts the page before the second frame');
    await db.close();
  });
});
