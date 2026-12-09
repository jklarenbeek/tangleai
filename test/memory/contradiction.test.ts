// Mechanism tests opt in explicitly; the selected runtime default is tested separately.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  createMemoryUnitStore,
  planContradictionPairs,
  resolveContradictions,
  contradictionMessages,
  CONTRADICTION_VERDICT_SCHEMA,
} from '@tangleai/memory';
import type { MemoryUnit } from '@tangleai/core/schemas/memory';

const EARLY = '2026-08-24T10:00:00Z';
const LATE = '2026-08-24T12:00:00Z';
const NOW = '2026-08-24T13:00:00Z';
const now = () => NOW;

function unit(id: string, text: string, at: string, embedding: number[]): MemoryUnit {
  return {
    id, text, evidence: `evidence for ${id}`, tags: [id], at, kind: 'fact',
    embedding, embeddedBy: { model: 'test', dims: embedding.length },
  };
}

describe('planContradictionPairs', () => {
  it('never compares vectors from different or unknown embedding spaces', () => {
    const a = unit('a', 'office in Arnhem', EARLY, [1, 0]);
    const b = unit('b', 'office in Nijmegen', LATE, [1, 0]);
    assert.equal(planContradictionPairs([a, b], { threshold: 0.75 }).length, 1);
    b.embeddedBy = { model: 'another-model', dims: 2 };
    assert.equal(planContradictionPairs([a, b], { threshold: 0.75 }).length, 0);
    delete b.embeddedBy;
    assert.equal(planContradictionPairs([a, b], { threshold: 0.75 }).length, 0);
  });

  it('selects only similar-enough live pairs, most similar first, capped', () => {
    const units = [
      unit('a', 'office is in Arnhem', EARLY, [1, 0, 0]),
      unit('b', 'office is in Nijmegen', LATE, [0.99, 0.01, 0]),
      unit('c', 'coffee is free', LATE, [0, 1, 0]),
      { ...unit('d', 'office is on Mars', LATE, [0.999, 0.001, 0]), supersededBy: 'b' },
    ];
    const pairs = planContradictionPairs(units, { threshold: 0.8, maxPairs: 5 });
    assert.deepEqual(pairs.map((p) => [p.a.id, p.b.id]), [['a', 'b']]);
  });

  it('honours maxPairs', () => {
    const units = [
      unit('a', 'x', EARLY, [1, 0]),
      unit('b', 'y', LATE, [0.99, 0.01]),
      unit('c', 'z', LATE, [0.98, 0.02]),
    ];
    assert.equal(planContradictionPairs(units, { threshold: 0.8, maxPairs: 1 }).length, 1);
  });
});

describe('resolveContradictions', () => {
  it('supersedes the OLDER record and writes an evidenced resolution', async () => {
    const store = createMemoryUnitStore();
    const older = unit('a', 'office is in Arnhem', EARLY, [1, 0]);
    const newer = unit('b', 'office is in Nijmegen', LATE, [0.99, 0.01]);
    await store.put(older);
    await store.put(newer);

    const outcome = await resolveContradictions(store, planContradictionPairs([older, newer], { threshold: 0.8 }), {
      judge: async () => ({ contradiction: true, reason: 'the office moved', resolution: 'the office is in Nijmegen since August' }),
      now,
    });

    assert.equal(outcome.contradictions, 1);
    const loser = await store.get('a');
    assert.equal(loser?.supersededBy, 'b');
    assert.equal(loser?.supersededAt, NOW);
    assert.equal(loser?.supersededReason, 'the office moved');
    // the winner is untouched
    assert.equal((await store.get('b'))?.supersededBy, undefined);

    assert.equal(outcome.resolutions.length, 1);
    const resolution = outcome.resolutions[0];
    assert.equal(resolution.kind, 'summary');
    assert.equal(resolution.text, 'the office is in Nijmegen since August');
    assert.ok(resolution.evidence.includes('a') && resolution.evidence.includes('b'));
    assert.ok(resolution.tags.includes('resolution'));
    assert.ok(await store.get(resolution.id));
  });

  it('a resolution equal to the winner text creates NO new record — the winner stands', async () => {
    const store = createMemoryUnitStore();
    const older = unit('a', 'limit is 100', EARLY, [1, 0]);
    const newer = unit('b', 'limit is 500', LATE, [0.99, 0.01]);
    await store.put(older);
    await store.put(newer);

    const outcome = await resolveContradictions(store, planContradictionPairs([older, newer], { threshold: 0.8 }), {
      judge: async () => ({ contradiction: true, reason: 'figures differ', resolution: 'limit is 500' }),
      now,
    });

    assert.equal(outcome.contradictions, 1);
    assert.equal(outcome.resolutions.length, 0);
    // the winner keeps its embedding — it was not overwritten by an
    // un-embedded summary with the same content-addressed id
    const winner = await store.get('b');
    assert.deepEqual(winner?.embedding, [0.99, 0.01]);
    assert.equal(winner?.kind, 'fact');
    assert.equal((await store.get('a'))?.supersededBy, 'b');
  });

  it('a judge that says no changes nothing; a judge that throws skips the pair AND is counted', async () => {
    const store = createMemoryUnitStore();
    const a = unit('a', 'x', EARLY, [1, 0]);
    const b = unit('b', 'y', LATE, [0.99, 0.01]);
    await store.put(a);
    await store.put(b);
    const pairs = planContradictionPairs([a, b], { threshold: 0.8 });

    const noVerdict = await resolveContradictions(store, pairs, {
      judge: async () => ({ contradiction: false }), now,
    });
    assert.deepEqual(
      { ...noVerdict, resolutions: noVerdict.resolutions.length },
      { attempted: 1, judged: 1, judgeFailures: 0, confirmed: 0, contradictions: 0, applicationSkips: 0, alreadyResolved: 0, resolutions: 0 },
    );

    const thrown = await resolveContradictions(store, pairs, {
      judge: async () => { throw new Error('provider down'); }, now,
    });
    assert.deepEqual(
      { ...thrown, resolutions: thrown.resolutions.length },
      { attempted: 1, judged: 0, judgeFailures: 1, confirmed: 0, contradictions: 0, applicationSkips: 0, alreadyResolved: 0, resolutions: 0 },
      'a pass that could not reach the judge is not a pass that found nothing',
    );
    // and the pass survives the failure: the pair after it is still judged
    const c = unit('c', 'x', EARLY, [1, 0]);
    const d = unit('d', 'y', LATE, [0.99, 0.01]);
    for (const u of [c, d]) await store.put(u);
    let call = 0;
    const mixed = await resolveContradictions(store, planContradictionPairs([a, b, c, d], { threshold: 0.8, maxPairs: 4 }), {
      judge: async () => { if (call++ === 0) throw new Error('provider down'); return { contradiction: false }; },
      now,
    });
    assert.equal(mixed.judgeFailures, 1);
    assert.ok(mixed.judged > 0, 'one failure never kills the pass');
    assert.equal(mixed.attempted, mixed.judged + mixed.judgeFailures);
  });

  it('a confirmed verdict whose older record vanished is an application skip, not a silent nothing', async () => {
    const store = createMemoryUnitStore();
    const older = unit('a', 'limit is 100', EARLY, [1, 0]);
    const newer = unit('b', 'limit is 500', LATE, [0.99, 0.01]);
    const pairs = planContradictionPairs([older, newer], { threshold: 0.8 });
    // only the winner reaches the store: a prior pass or a host raced the loser away
    await store.put(newer);

    const outcome = await resolveContradictions(store, pairs, {
      judge: async () => ({ contradiction: true, reason: 'the limit changed', resolution: 'the limit is 500' }),
      now,
    });
    assert.deepEqual(
      { ...outcome, resolutions: outcome.resolutions.length },
      { attempted: 1, judged: 1, judgeFailures: 0, confirmed: 1, contradictions: 0, applicationSkips: 1, alreadyResolved: 0, resolutions: 0 },
    );
    assert.equal(outcome.confirmed, outcome.contradictions + outcome.applicationSkips + outcome.alreadyResolved);
  });
});

describe('judge contract', () => {
  it('messages cite both records with their evidence', () => {
    const messages = contradictionMessages(
      unit('a', 'sky is blue', EARLY, [1]),
      unit('b', 'sky is green', LATE, [1]),
    );
    assert.equal(messages[0].role, 'system');
    assert.ok(messages[1].content.includes('sky is blue'));
    assert.ok(messages[1].content.includes('evidence for b'));
  });
  it('the verdict schema requires the boolean and forbids extras', () => {
    assert.deepEqual(CONTRADICTION_VERDICT_SCHEMA.required, ['contradiction']);
    assert.equal(CONTRADICTION_VERDICT_SCHEMA.additionalProperties, false);
  });
});

describe('resolving a contradiction as one operation', () => {
  const judge = async () => ({ contradiction: true, reason: 'moved', resolution: 'office moved from Arnhem to Nijmegen' });
  async function seeded(store = createMemoryUnitStore()) {
    const a = unit('a', 'office in Arnhem', EARLY, [1, 0]);
    const b = unit('b', 'office in Nijmegen', LATE, [1, 0]);
    await store.put(a); await store.put(b);
    return { store, pairs: [{ a, b, similarity: 1 }] as any };
  }

  it('writes the loser and its resolution together where the store can, and none of them when one is refused', async () => {
    const { store, pairs } = await seeded();
    const outcome = await resolveContradictions(store, pairs, { judge, now });
    assert.equal(outcome.contradictions, 1);
    assert.equal((await store.get('a'))?.supersededBy, 'b');
    assert.equal(outcome.resolutions.length, 1);
    assert.ok(await store.get(outcome.resolutions[0].id));
    // the atomic write refuses a unit that does not validate, having written nothing
    const before = await store.list();
    await assert.rejects(store.mutate!({ put: [{ ...before[0], text: 'changed' }, { id: 'bad' } as any] }));
    assert.deepEqual(await store.list(), before);
  });

  it('takes the resolution back when the loser cannot be written, on a store without the atomic write', async () => {
    const inner = createMemoryUnitStore();
    let failLoser = true;
    const store = { get: inner.get, list: inner.list, delete: inner.delete, put: async (u: MemoryUnit) => { if (u.id === 'a' && u.supersededBy && failLoser) throw new Error('disk full'); return inner.put(u); } };
    const { pairs } = await seeded(store as any);
    await assert.rejects(resolveContradictions(store as any, pairs, { judge, now }), /disk full/);
    const left = await inner.list();
    assert.deepEqual(left.map(u => u.id).sort(), ['a', 'b'], 'no resolution is left behind');
    assert.equal(left.find(u => u.id === 'a')?.supersededBy, undefined);
    failLoser = false;
    assert.equal((await resolveContradictions(store as any, pairs, { judge, now })).contradictions, 1, 'and a later pass applies it whole');
  });

  it('applies a replayed pass once, and leaves a loser another winner took to that winner', async () => {
    const { store, pairs } = await seeded();
    await resolveContradictions(store, pairs, { judge, now });
    const replay = await resolveContradictions(store, pairs, { judge, now });
    assert.equal(replay.contradictions, 0);
    assert.equal(replay.alreadyResolved, 1, 'a loser already superseded stands resolved; it is not a skip');
    assert.equal(replay.applicationSkips, 0);
    assert.equal((await store.list()).filter(u => u.tags.includes('resolution')).length, 1, 'one resolution, not two');

    const raced = await seeded();
    const loser = (await raced.store.get('a'))!;
    await raced.store.put({ ...loser, supersededBy: 'c', supersededAt: NOW, supersededReason: 'another pass' });
    const outcome = await resolveContradictions(raced.store, raced.pairs, { judge, now });
    assert.equal(outcome.contradictions, 0);
    assert.equal(outcome.alreadyResolved, 1);
    assert.equal((await raced.store.get('a'))?.supersededBy, 'c', 'the first winner keeps it');
  });

  it('counts a loser an earlier winner of the same pass took as already resolved, not as a skip', async () => {
    const store = createMemoryUnitStore();
    const a = unit('a', 'office in Arnhem', EARLY, [1, 0]);
    const b = unit('b', 'office in Nijmegen', LATE, [1, 0]);
    const c = unit('c', 'office in Zwolle', LATE, [1, 0]);
    await store.put(a); await store.put(b); await store.put(c);
    const outcome = await resolveContradictions(store, [{ a, b, similarity: 1 }, { a, b: c, similarity: 1 }] as any, { judge, now });
    assert.deepEqual(
      { ...outcome, resolutions: outcome.resolutions.length },
      { attempted: 2, judged: 2, judgeFailures: 0, confirmed: 2, contradictions: 1, applicationSkips: 0, alreadyResolved: 1, resolutions: 1 },
    );
    assert.equal((await store.get('a'))?.supersededBy, 'b', 'the first winner of the pass keeps it');
  });
});
