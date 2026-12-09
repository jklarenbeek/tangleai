/**
 * The research command checks without writing, reproduces both files and refuses
 * drift. It runs the registered `lessons` rows (the oracle and the no-model floor):
 * the full matrix is re-executed by research-reproduction and by the release's
 * regeneration, which runs this same command.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runResearchCli } from '../../benchmark/research.ts';

async function temporary(work: (directory: string) => Promise<void>): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), 'tangle-research-report-'));
  try { await work(directory); } finally { await rm(directory, { recursive: true, force: true }); }
}
describe('the research command', () => {
  it('CLI checks write nothing, reproduce both files, reject drift and restore fetch', async () => {
    await temporary(async directory => {
      const out = join(directory, 'report.json'), before = globalThis.fetch;
      await runResearchCli(['--out', out, '--rows', 'lessons', '--require', 'oracle']); assert.equal(globalThis.fetch, before);
      const original = await readFile(out, 'utf8'), markdown = await readFile(out + '.md', 'utf8');
      await runResearchCli(['--out', out, '--rows', 'lessons', '--check', '--require', 'bundles']);
      assert.equal(await readFile(out, 'utf8'), original); assert.equal(await readFile(out + '.md', 'utf8'), markdown);
      await writeFile(out + '.md', 'drift');
      await assert.rejects(runResearchCli(['--out', out, '--rows', 'lessons', '--check']), /output drift/);
      assert.equal(globalThis.fetch, before); assert.equal(await readFile(out, 'utf8'), original);
      assert.equal(await readFile(out + '.md', 'utf8'), 'drift');
    });
  });
});
