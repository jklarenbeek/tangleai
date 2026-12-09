/** A fault injected into the registered research fixture fails its gate: two full builds. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { researchContext, buildReport } from '../../benchmark/lib/research.ts';
import { requireResearchGate } from '../../benchmark/research.ts';
import type { ResearchReport, ResearchMeasuredRow } from '../../benchmark/lib/research.types.ts';

const context = await researchContext();
function measured(value: ResearchReport, index: number): ResearchMeasuredRow {
  const row = value.rows[index]; assert.equal(row.state, 'measured');
  if (row.state !== 'measured' || row.scope !== 'full-lifecycle') throw new Error('expected a measured full-lifecycle row'); return row;
}
describe('research gates under injected faults', () => {
  it('dropping a required supported proposition lowers the oracle and refuses the required gate', async () => {
    const oracles = new Map(context.loaded.oracles), bundle = structuredClone(oracles.get('kmeans-seeding')!);
    bundle.claims.shift(); bundle.claimLedger.claims.shift(); oracles.set(bundle.topicId, bundle);
    const degraded = await buildReport({ context: { ...context, loaded: { ...context.loaded, oracles } } });
    assert.equal(measured(degraded, 0).topics[0].claimSupport.total, 4);
    assert.equal(measured(degraded, 0).topics[0].claimSupport.passed, 3);
    assert.equal(degraded.gate.oracle, false); assert.equal(degraded.decision, 'drift');
    assert.throws(() => requireResearchGate(degraded, 'oracle'), /gate failed/);
  });
  it('an incorrectly accepted adversarial bundle records no invented refusal code', async () => {
    const invalid = [...context.loaded.invalid];
    invalid[0] = { ...invalid[0], bundle: context.loaded.oracles.get('kmeans-seeding')! };
    const broken = await buildReport({ context: { ...context, loaded: { ...context.loaded, invalid } } });
    assert.equal(broken.decision, 'drift'); assert.equal(broken.gate.bundles, false);
    assert.equal(broken.bundles[0].refusedAsRegistered, false); assert.equal(broken.bundles[0].observed, null);
    assert.throws(() => requireResearchGate(broken, 'bundles'), /gate failed/);
  });
});
