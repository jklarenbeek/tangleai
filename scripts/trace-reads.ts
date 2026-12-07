/**
 * A preload that records which repository paths a test file reads, for
 * `scripts/trace-audit.ts`: `NODE_OPTIONS="--import ./scripts/trace-reads.ts"`
 * with `TANGLE_TRACE_DIR` set. It records module loads, file reads, directory
 * listings, globs and the pathspecs of `git ls-files` / `git show`, attributed
 * to the test file the process runs (or its parent's, inherited through
 * `TANGLE_TRACE_TEST`, since Node children inherit the preload). It sees no
 * native file open (`node:sqlite`), no Bun process and no other non-Node child:
 * those reads stay the static walk's and `DECLARED`'s to claim. Without
 * `TANGLE_TRACE_DIR` it does nothing.
 */
import childProcess from 'node:child_process';
import fs from 'node:fs';
import { registerHooks, syncBuiltinESMExports } from 'node:module';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = process.env.TANGLE_TRACE_DIR;
const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

if (DIR) {
  // a process belongs to the test file it runs (not to one a runner was merely given as an argument)
  const ownFile = process.argv[1] && /[\\/]test[\\/].+\.test\.ts$/.test(process.argv[1]) ? resolve(process.argv[1]) : undefined;
  const test = ownFile ? relative(ROOT, ownFile).split(sep).join('/') : process.env.TANGLE_TRACE_TEST;
  if (test) process.env.TANGLE_TRACE_TEST = test;
  // the test runner a test starts reads the whole tree to key its receipts: those are the runner's reads (its code is
  // an input of every test), not the test's; the files the runner then runs inherit the test as usual
  const runner = !!process.argv[1] && /[\\/]scripts[\\/]test\.ts$/.test(process.argv[1]);
  const reads = new Set<string>();
  const skip = /^(node_modules|vendor|\.git)(\/|$)/;
  /** A repository path as the gate names it: files plain, directories with a trailing `/`. */
  const note = (target: unknown, directory = false) => {
    if (!test || runner) return;
    let path = target instanceof URL ? (target.protocol === 'file:' ? fileURLToPath(target) : '') : typeof target === 'string' ? (target.startsWith('file:') ? fileURLToPath(target) : target) : '';
    if (!path) return;
    const absolute = isAbsolute(path) ? path : resolve(path);
    if (absolute.startsWith(resolve(DIR))) return;
    const rel = relative(ROOT, absolute).split(sep).join('/');
    if (!rel || rel.startsWith('..') || skip.test(rel)) return;
    reads.add(directory ? rel.replace(/\/?$/, '/') : rel);
  };
  const wrap = (object: any, name: string, directory = false) => {
    const original = object[name];
    if (typeof original !== 'function') return;
    object[name] = function (this: unknown, target: unknown, ...rest: unknown[]) { note(target, directory); return original.call(this, target, ...rest); };
  };
  for (const name of ['readFileSync', 'readFile', 'createReadStream']) wrap(fs, name);
  for (const name of ['readdirSync', 'readdir', 'opendirSync', 'opendir']) wrap(fs, name, true);
  wrap(fs.promises, 'readFile'); wrap(fs.promises, 'readdir', true); wrap(fs.promises, 'opendir', true);
  // a glob reads every directory under its static prefix
  const globbing = (object: any, name: string) => {
    const original = object[name];
    if (typeof original !== 'function') return;
    object[name] = function (this: unknown, pattern: string | string[], options?: { cwd?: string | URL }, ...rest: unknown[]) {
      const cwd = options?.cwd instanceof URL ? fileURLToPath(options.cwd) : options?.cwd ?? process.cwd();
      for (const each of [pattern].flat()) note(resolve(cwd, String(each).slice(0, Math.max(0, String(each).search(/[*?{[]/))).replace(/[^/]*$/, '') || '.'), true);
      return original.call(this, pattern, options, ...rest);
    };
  };
  globbing(fs, 'globSync'); globbing(fs, 'glob'); globbing(fs.promises, 'glob');
  // `git ls-files` / `git show` read the tree through a child Node cannot see into: their pathspecs are the read
  const git = (object: any, name: string) => {
    const original = object[name];
    if (typeof original !== 'function') return;
    object[name] = function (this: unknown, command: string, args?: unknown, ...rest: unknown[]) {
      if (/(^|[\\/])git$/.test(String(command)) && Array.isArray(args)) {
        const options = rest.find(item => item && typeof item === 'object') as { cwd?: string } | undefined;
        const cwd = options?.cwd ?? process.cwd(), verb = args.find(arg => typeof arg === 'string' && !arg.startsWith('-'));
        if (verb === 'ls-files' || verb === 'ls-tree' || verb === 'grep') {
          const at = args.indexOf('--'), specs = (at >= 0 ? args.slice(at + 1) : []).filter((arg): arg is string => typeof arg === 'string');
          for (const spec of specs.length ? specs : ['.']) note(resolve(cwd, spec), true);
        } else if (verb === 'show' || verb === 'cat-file') for (const arg of args) {
          const path = typeof arg === 'string' && /^[^:]*:(.+)$/.exec(arg)?.[1];
          if (path) note(resolve(cwd, path));
        }
      }
      return original.call(this, command, args, ...rest);
    };
  };
  for (const name of ['execFileSync', 'execFile', 'spawnSync', 'spawn']) git(childProcess, name);
  syncBuiltinESMExports();
  // every module the process loads from the repository
  registerHooks({ load(url, context, nextLoad) { if (url.startsWith('file:')) note(url); return nextLoad(url, context); } });
  process.on('exit', () => {
    if (!reads.size || !test) return;
    try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(resolve(DIR, `${process.pid}.json`), JSON.stringify({ test, reads: [...reads].sort() })); } catch { /* a trace that cannot be written is reported missing by the audit */ }
  });
}
