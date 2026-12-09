/**
 * The committed research report reproduces by re-execution, and a rehashed forgery
 * of it does not; validation re-executes these inputs once per process.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canonicalSha256 } from '@jarenjs/json/canonical';
import { researchContext, validateResearchReport } from '../../benchmark/lib/research.ts';
import { validateResearchReportShape } from '../../benchmark/lib/research-validation.ts';
import type { ResearchReport, ResearchMeasuredRow } from '../../benchmark/lib/research.types.ts';

const context = await researchContext();
const report = JSON.parse(await readFile('benchmark/results/research.json', 'utf8')) as ResearchReport;
function measured(value: ResearchReport, index: number): ResearchMeasuredRow {
  const row = value.rows[index]; assert.equal(row.state, 'measured');
  if (row.state !== 'measured' || row.scope !== 'full-lifecycle') throw new Error('expected a measured full-lifecycle row'); return row;
}
async function rehash(value: ResearchReport): Promise<void> {
  const { reportId: _id, ...body } = value; value.reportId = await canonicalSha256(body);
}
describe('the committed research report', () => {
  it('reproduces by re-executing its registered inputs', async () => {
    assert.equal(await validateResearchReport(report, context), true);
  });
  it('a fully rehashed and internally reconciled forged quality score fails re-execution', async () => {
    const forged = structuredClone(report), row = measured(forged, 1), topic = row.topics[0];
    topic.claimSupport.passed++; topic.claimSupport.value = topic.claimSupport.passed / topic.claimSupport.total;
    row.claimSupport.passed++; row.claimSupport.value = row.claimSupport.passed / row.claimSupport.total;
    await rehash(forged); assert.equal(validateResearchReportShape(forged).valid, true);
    assert.equal(await validateResearchReport(forged, context), false);
    const registration = structuredClone(report); registration.registration.revision = '0'.repeat(64); await rehash(registration);
    assert.equal(await validateResearchReport(registration, context), false);
  });
});
