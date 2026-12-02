/**
 * A stand-in for a spending instrument, spawned by the desktop's
 * child-process runner exactly as a live one is:
 * `<runtime> <entry> [--live] [fixed args] --out <file>`.
 *
 * It reports back, in the document it writes, the arguments and the
 * environment it was actually handed (names only, and whether the key
 * was there), so the runner's handover is proven by the child. It prints
 * its key once, as a careless instrument might, so the runner's line
 * screen is exercised on a spending child too, and it writes a working
 * file under `--cache` that must not be taken for what it produced.
 * Like the live instruments, it files no identity of its own.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const argv = process.argv.slice(2);
const value = (flag) => { const at = argv.indexOf(flag); return at < 0 ? undefined : argv[at + 1]; };
const out = value('--out');
if (out === undefined) { console.error('no --out'); process.exit(64); }
const cache = value('--cache');
if (cache !== undefined) { await mkdir(cache, { recursive: true }); await writeFile(join(cache, 'usage.json'), '[]\n'); }

const live = argv.includes('--live');
const key = process.env.OPENROUTER_AI_KEY;
if (live && key) console.log(`using key ${key}`);

const names = Object.keys(process.env)
  .filter((name) => name.startsWith('TANGLE_AI_') || name.endsWith('_KEY') || name.endsWith('_TOKEN') || name.endsWith('_SECRET'))
  .sort();
const document = {
  argv,
  live,
  env: { names, hasKey: key !== undefined, model: process.env.TANGLE_AI_MODEL ?? null, ceiling: process.env.TANGLE_AI_MAX_CALLS ?? null },
  generated: { model: process.env.TANGLE_AI_MODEL ?? 'keyless' },
  summary: { calls: live ? 1 : 0 },
};
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify(document)}\n`);
