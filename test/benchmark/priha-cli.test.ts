/** The PriHA command reproduces the committed artifacts and refuses before output: two full builds in child processes. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const committed = { json: await readFile('benchmark/results/priha.json', 'utf8'), md: await readFile('docs/PRIHA_BENCHMARK.md', 'utf8') };
describe('the PriHA command', () => {
    it('the CLI reproduces files, checks without writing and refuses unsupported gates before output', async () => {
        const root = await mkdtemp(join(tmpdir(), 'priha-cli-'));
        try {
            const a = join(root, 'a.json'), b = join(root, 'b.md');
            await exec(process.execPath, ['benchmark/priha.ts', '--json', a, '--md', b]);
            assert.equal(await readFile(a, 'utf8'), committed.json);
            assert.equal(await readFile(b, 'utf8'), committed.md);
            await exec(process.execPath, ['benchmark/priha.ts', '--check', '--json', a, '--md', b]);
            for (const flags of [['--require', 'unknown-capability'], ['--unknown']])
                await assert.rejects(exec(process.execPath, ['benchmark/priha.ts', ...flags]), (error: unknown) => { const e = error as Error & {
                    code: number;
                    stdout: string;
                }; assert.equal(e.code, 1); assert.equal(e.stdout, ''); return true; });
            await writeFile(a, 'forged');
            await assert.rejects(exec(process.execPath, ['benchmark/priha.ts', '--check', '--json', a, '--md', b]), /artifact drift/);
            assert.equal(await readFile(a, 'utf8'), 'forged');
        }
        finally {
            await rm(root, { recursive: true, force: true });
        }
    });
});
