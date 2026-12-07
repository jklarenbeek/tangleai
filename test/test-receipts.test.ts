/**
 * Verification receipts: a key moves with any input of its test and with any
 * file no test claims, and only a whole pass, on a run given no name pattern,
 * earns a receipt the next run skips on.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { keysFrom, type KeyInputs } from '../scripts/test-receipts.ts';

const ROOT = new URL('..', import.meta.url).pathname;
/** A small repository: test a reads src/a.ts and lists data/, test b reads src/b.ts; notes.md is claimed by no test. */
function world(change: Record<string, string> = {}, extra: string[] = []): KeyInputs {
  const files: Record<string, string> = { 'src/a.ts': 'a1', 'src/b.ts': 'b1', 'data/one.json': 'd1', 'notes.md': 'n1', 'package.json': 'p1', ...change };
  const universe = [...Object.keys(files), ...extra].sort();
  return {
    universe, content: path => files[path] ?? 'x', walk: directory => universe.filter(path => path.startsWith(directory)),
    reachOf: test => new Set(test === 'test/a.test.ts' ? ['test/a.test.ts', 'src/a.ts', 'data/'] : ['test/b.test.ts', 'src/b.ts']),
    every: ['package.json'], runtime: ['v24.20.0', 'linux', 'x64'],
  };
}
const TESTS = ['test/a.test.ts', 'test/b.test.ts'];
const keys = (given: KeyInputs) => keysFrom(TESTS, TESTS, given);

it('keeps a key while nothing it reads changes, and moves only the key of the test whose input changed', () => {
  const base = keys(world());
  assert.deepEqual(keys(world()), base);
  const touched = keys(world({ 'src/a.ts': 'a2' }));
  assert.notEqual(touched.get('test/a.test.ts'), base.get('test/a.test.ts'));
  assert.equal(touched.get('test/b.test.ts'), base.get('test/b.test.ts'));
  // a file added to a directory a test lists is a change to that test
  assert.notEqual(keys(world({}, ['data/two.json'])).get('test/a.test.ts'), base.get('test/a.test.ts'));
});

it('moves every key for a file no test claims, an input of every test, or another runtime', () => {
  const base = keys(world());
  for (const changed of [keys(world({ 'notes.md': 'n2' })), keys(world({ 'package.json': 'p2' })), keys({ ...world(), runtime: ['v24.22.1', 'linux', 'x64'] })])
    for (const test of TESTS) assert.notEqual(changed.get(test), base.get(test), test);
});

it('earns a receipt only for a whole pass on a run with no name pattern, and skips that file next time', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tangle-receipts-'));
  try {
    const store = join(dir, 'receipts.json');
    const run = (...args: string[]) => {
      try { return execFileSync(process.execPath, [join(ROOT, 'scripts/test.ts'), ...args], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== 'NODE_TEST_CONTEXT' && name !== 'TANGLE_TEST_CACHE')), TANGLE_TEST_RECEIPTS: store } }); }
      catch (error: any) { return String(error.stdout ?? ''); }
    };
    const receipts = () => Object.keys(JSON.parse(readFileSync(store, 'utf8')).receipts).sort();
    run('test/fixtures/receipts/pass.fixture.ts', '--test-name-pattern=passes');
    assert.throws(() => receipts(), 'a run given a name pattern issues none');
    run('test/fixtures/receipts/*.fixture.ts');
    assert.deepEqual(receipts(), ['test/fixtures/receipts/pass.fixture.ts'], 'not the failing file, not the one with a skipped test');
    assert.match(run('test/fixtures/receipts/pass.fixture.ts'), /1 of 1 test files skipped/);
    assert.doesNotMatch(run('test/fixtures/receipts/pass.fixture.ts', '--no-cache'), /test files skipped/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
