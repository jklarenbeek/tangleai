/** The trading command checks without writing, detects drift and refuses malformed or unavailable requests before output. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { canonicalSha256 } from '@jarenjs/json/canonical';
import { renderReport, renderDocument } from '../../benchmark/lib/trading-report.ts';
import { runTradingCli } from '../../benchmark/lib/trading-cli.ts';
import type { Trading } from '../../benchmark/lib/trading.types.ts';

const exec = promisify(execFile);
async function rehash(value: Trading): Promise<Trading> { const { reportId: _, ...body } = value; value.reportId = await canonicalSha256(body); return value; }
describe('the trading command', () => {
  it('CLI detects drift without writing and refuses malformed or unavailable requests before output', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'trading-cli-'));
    try {
      // Each invocation uses the real instrument; shared measurements are immutable copies.
      const fetch = globalThis.fetch;
      const run = async (...args: string[]) => {
        try { await runTradingCli(args, () => {}); }
        finally { assert.equal(globalThis.fetch, fetch); }
      };
      await run('--out-dir', dir, '--require', 'complete'); assert.deepEqual((await readdir(dir)).sort(), ['TRADING_BENCHMARK.md', 'trading.json']);
      const file = join(dir, 'trading.json'), bytes = await readFile(file, 'utf8'), before = await stat(file);
      // Independently reproduce the result once through the actual process entry point.
      await exec(process.execPath, ['benchmark/trading.ts', '--out-dir', dir, '--profile', 'paper', '--check'], { maxBuffer: 1024 * 1024 });
      assert.equal((await stat(file)).mtimeMs, before.mtimeMs);
      await run('--out-dir', dir, '--profile', 'paper', '--check');
      assert.equal((await stat(file)).mtimeMs, before.mtimeMs);
      const retained = JSON.parse(bytes) as Trading;
      retained.source.head = 'b'.repeat(40); retained.source.clean = false;
      retained.source.sha256 = await canonicalSha256({ head: retained.source.head, files: retained.source.files });
      await rehash(retained);
      await writeFile(file, renderReport(retained)); await writeFile(join(dir, 'TRADING_BENCHMARK.md'), renderDocument(retained));
      await run('--out-dir', dir, '--check');
      retained.source.files[0].sha256 = '0'.repeat(64);
      retained.source.sha256 = await canonicalSha256({ head: retained.source.head, files: retained.source.files });
      await rehash(retained);
      await writeFile(file, renderReport(retained)); await writeFile(join(dir, 'TRADING_BENCHMARK.md'), renderDocument(retained));
      await assert.rejects(run('--out-dir', dir, '--check'), /source drift/);
      await writeFile(file, bytes + ' '); const drifted = await stat(file);
      await assert.rejects(run('--out-dir', dir, '--check'), /drift/); assert.equal((await stat(file)).mtimeMs, drifted.mtimeMs);
      for (const capability of ['unknown']) { await assert.rejects(run('--require', capability, '--out-dir', join(dir, 'absent'))); await assert.rejects(stat(join(dir, 'absent'))); }
      for (const args of [['--check=yes'], ['--json'], ['--json', '--check'], ['--unknown'], ['positional'], ['--out-dir=x'], ['--json', file, '--md', file]]) await assert.rejects(run(...args));
      const alt = join(dir, 'explicit'); await run('--json', join(alt, 'report.json'), '--md', join(alt, 'report.md'));
      assert.deepEqual((await readdir(alt)).sort(), ['report.json', 'report.md']);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});
