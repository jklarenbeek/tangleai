/**
 * The tracer as auditor: a traced test records the repository files it loads,
 * and the audit reports a read its reach does not claim, never one of
 * `node_modules/`, `vendor/` or an input of every test.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { trace, unclaimed } from '../scripts/trace-audit.ts';

const TEST = 'test/pages/storage-engine.test.ts';

it('records the repository modules a traced test loads, all claimed by its reach', () => {
  const traces = trace([TEST]);
  const reads = traces.filter(t => t.test === TEST).flatMap(t => t.reads);
  assert.ok(reads.includes('apps/pages/src/demos/storage-engine.ts'), reads.join(' '));
  assert.deepEqual(unclaimed(traces), []);
});

it('fails on a planted read the reach does not claim, and passes reads of dependencies and of every test', () => {
  const planted = [{ test: TEST, reads: ['apps/pages/src/demos/storage-engine.ts', 'docs/ROADMAP.md', 'package.json', 'node_modules/x/index.js', 'vendor/jarenjs/package.json'] }];
  assert.deepEqual(unclaimed(planted), [{ test: TEST, reads: ['docs/ROADMAP.md'] }]);
  // a directory listing is claimed only by that directory or one above it
  assert.deepEqual(unclaimed([{ test: TEST, reads: ['apps/pages/src/demos/'] }]), [{ test: TEST, reads: ['apps/pages/src/demos/'] }]);
});
