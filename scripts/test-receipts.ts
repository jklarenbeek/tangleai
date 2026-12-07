/**
 * Verification receipts (verify once per input): a test file that passed is not
 * run again while nothing it can read has changed. Its key hashes a global part
 * (the runtime, the inputs of every test with the vendor checkout's commit, the
 * gate's model and this code, and every file no test claims, since a change
 * there makes the change gate run everything) and the test's audited reach
 * (`inputs` in `scripts/gate.ts`, checked by `scripts/trace-audit.ts`), expanded
 * to the files it names: their list and their bytes as they are on disk,
 * tracked or not. The store is `node_modules/.cache/tangle-test-receipts.json`,
 * which no test reads.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, matchesGlob } from 'node:path';
import { EVERY_TEST, NO_TEST, claims, inputs } from './gate.ts';
import { ROOT } from './release/common.ts';

export const STORE = process.env.TANGLE_TEST_RECEIPTS ?? join(ROOT, 'node_modules/.cache/tangle-test-receipts.json');
/** The code that decides what a test reaches and how a receipt is keyed: a change to it voids every receipt. */
const MODEL = ['scripts/gate.ts', 'scripts/test-receipts.ts', 'scripts/trace-reads.ts', 'scripts/trace-audit.ts', 'test/import-specifiers.ts'];
const sha = (...parts: string[]) => { const hash = createHash('sha256'); for (const part of parts) hash.update(part).update('\0'); return hash.digest('hex'); };

/** What a key is made of: the repository's files, how to hash one, each test's reach, and the runtime. */
export type KeyInputs = { universe: string[], content: (path: string) => string, walk: (directory: string) => string[], reachOf: (test: string) => Set<string>, every: string[], runtime: string[] };

/** The keys, from their ingredients: the global part, then each test's reach expanded to the list and bytes of its files. */
export function keysFrom(tests: string[], all: string[], given: KeyInputs): Map<string, string> {
  const { universe, content, walk, reachOf } = given;
  const entryHash = new Map<string, string>();
  const entry = (input: string) => {
    let hashed = entryHash.get(input);
    if (hashed === undefined) {
      const files = input.startsWith('glob:') ? universe.filter(path => matchesGlob(path, input.slice(5)))
        : input.endsWith('/') ? walk(input) : [input];
      hashed = sha(input, ...files.flatMap(path => [path, content(path)]));
      entryHash.set(input, hashed);
    }
    return hashed;
  };
  const reaches = new Map([...new Set([...all, ...tests])].map(test => [test, reachOf(test)]));
  // a file no test claims makes the change gate run everything, so it is part of every key
  const union = new Set<string>();
  for (const reach of reaches.values()) for (const input of reach) union.add(input);
  const unclaimed = universe.filter(path => !claims(union, path) && !NO_TEST.some(entry => entry.endsWith('/') ? path.startsWith(entry) : path === entry));
  const global = sha('receipts/1', ...given.runtime, ...given.every.flatMap(path => [path, content(path)]), ...unclaimed.flatMap(path => [path, content(path)]));
  return new Map(tests.map(test => [test, sha(global, test, ...[...reaches.get(test)!].sort().flatMap(input => [input, entry(input)]))]));
}

/** Every key, from the repository as it is on disk. */
export function receiptKeys(tests: string[], root = ROOT): Map<string, string> {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  // the files a reach can name: tracked and untracked ones git does not ignore
  const universe = git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean)
    .filter(path => !path.startsWith('vendor/')).sort();
  const bytes = new Map<string, string>();
  const content = (path: string) => {
    let hashed = bytes.get(path);
    if (hashed === undefined) {
      const absolute = join(root, path);
      hashed = existsSync(absolute) && statSync(absolute).isFile() ? createHash('sha256').update(readFileSync(absolute)).digest('hex') : 'absent';
      bytes.set(path, hashed);
    }
    return hashed;
  };
  const vendor = (() => { try { return execFileSync('git', ['-C', join(root, 'vendor/jarenjs'), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'absent'; } })();
  /** The files under a directory: those git sees, or, for one it ignores (`dist/`), a walk of the disk. */
  const walk = (directory: string): string[] => {
    const seen = universe.filter(path => path.startsWith(directory));
    if (seen.length || !existsSync(join(root, directory))) return seen;
    const out: string[] = [];
    const visit = (relative: string) => {
      for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
        const path = `${relative}${entry.name}`;
        if (entry.isDirectory()) { if (entry.name !== 'node_modules' && entry.name !== '.git') visit(`${path}/`); }
        else if (entry.isFile()) out.push(path);
      }
    };
    visit(directory);
    return out.sort();
  };
  return keysFrom(tests, globSync('test/**/*.test.ts', { cwd: root }), {
    universe, content, walk, reachOf: inputs,
    every: [...EVERY_TEST.filter(path => path !== 'vendor/jarenjs'), ...MODEL],
    runtime: [process.version, process.platform, process.arch, vendor],
  });
}

/** The keys the last passing run of each file was made with. */
export function readReceipts(store = STORE): Record<string, string> {
  try { return JSON.parse(readFileSync(store, 'utf8')).receipts ?? {}; } catch { return {}; }
}

/** Record passing files' keys; a file that did not pass loses its receipt. */
export function writeReceipts(passed: Map<string, string>, failed: Iterable<string>, store = STORE) {
  const receipts = readReceipts(store);
  for (const test of failed) delete receipts[test];
  for (const [test, key] of passed) receipts[test] = key;
  mkdirSync(dirname(store), { recursive: true });
  writeFileSync(store, JSON.stringify({ version: 1, receipts }, null, 1) + '\n');
}
