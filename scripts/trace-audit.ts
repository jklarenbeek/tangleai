/**
 * The tracer as auditor (the change gate's authority is the static walk plus
 * `DECLARED`; this checks it): runs test files under `scripts/trace-reads.ts`
 * and fails on every repository path a test read that `inputs(test)` does not
 * claim. Reads of `node_modules/`, `vendor/` and the inputs of every test are
 * not reported. A test that wrote no trace (it never started, or exited
 * without running its exit hooks) is reported too.
 *
 *   node scripts/trace-audit.ts [file pattern …]     the release suite, or those files
 */
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EVERY_TEST, NO_TEST, claims, inputs } from './gate.ts';
import { ROOT, isMain } from './release/common.ts';

export type Unclaimed = { test: string, reads: string[] };

/** The reads each traced test made that its reach does not claim, per test. */
export function unclaimed(traces: Array<{ test: string, reads: string[] }>): Unclaimed[] {
  const byTest = new Map<string, Set<string>>();
  for (const { test, reads } of traces) for (const read of reads) (byTest.get(test) ?? byTest.set(test, new Set()).get(test)!).add(read);
  const out: Unclaimed[] = [];
  for (const [test, reads] of [...byTest].sort(([a], [b]) => a < b ? -1 : 1)) {
    const reach = inputs(test);
    const outside = [...reads].filter(read => {
      const path = read.replace(/\/$/, '');
      if (/^(node_modules|vendor|\.git)(\/|$)/.test(path)) return false;
      if ([...EVERY_TEST, ...NO_TEST].some(entry => path === entry.replace(/\/$/, '') || path.startsWith(entry.replace(/\/$/, '') + '/'))) return false;
      // a listing of a directory is claimed by that directory or one above it; a file by itself, a directory or a glob
      return read.endsWith('/') ? !claims(reach, read) && !reach.has(read) : !claims(reach, path);
    }).sort();
    if (outside.length) out.push({ test, reads: outside });
  }
  return out;
}

/** Run test files under the tracer and read back the traces. */
export function trace(files: string[]): Array<{ test: string, reads: string[] }> {
  const dir = mkdtempSync(join(tmpdir(), 'tangle-trace-'));
  try {
    const preload = `--import ${join(ROOT, 'scripts/trace-reads.ts')}`;
    try {
      execFileSync(process.execPath, [join(ROOT, 'scripts/test.ts'), ...files], {
        cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'],
        // a run started from inside a test is a run of its own, not that test's child (node:test marks its children),
        // and an audit traces every file: no receipt may skip one
        env: { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== 'NODE_TEST_CONTEXT')), TANGLE_TRACE_DIR: dir, TANGLE_TEST_CACHE: '0', NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} ${preload}`.trim() },
      });
    } catch { /* a failing test still read what it read; the suite's own result is not this audit's */ }
    return readdirSync(dir).map(name => JSON.parse(readFileSync(join(dir, name), 'utf8')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (isMain(import.meta.url)) {
  const patterns = process.argv.slice(2);
  const files = [...new Set(patterns.flatMap(pattern => globSync(pattern, { cwd: ROOT })))].sort();
  const traces = trace(files);
  const seen = new Set(traces.map(t => t.test)), expected = files.length ? files : globSync('test/**/*.test.ts', { cwd: ROOT });
  const missing = expected.filter(file => !seen.has(file));
  const found = unclaimed(traces);
  for (const { test, reads } of found) console.log(`${test} reads what its reach does not claim:\n  ${reads.join('\n  ')}`);
  if (missing.length && files.length) console.log(`No trace from: ${missing.join(', ')}`);
  console.log(found.length ? `${found.length} test file(s) read outside their reach: add each to DECLARED in scripts/gate.ts.` : `Every traced read is claimed (${traces.length} processes).`);
  if (found.length || (missing.length && files.length)) process.exitCode = 1;
}
