/**
 * What a host must do to take a release, as data: `releases/<version>.host.json`,
 * written by `release:prepare` beside the release record. A product suite's pin
 * move reads it instead of the release notes' prose:
 *
 * - `sourceChanged`: whether any published package's source differs from the
 *   base release (false: only versions, changelogs and artifacts moved);
 * - `jaren`: the Jaren version before and after;
 * - per public package: whether its source changed and the export subpaths
 *   added or removed;
 * - `messages`: the English catalogue keys added, changed and removed (every
 *   language pack follows English), for a host that keeps its own wording;
 * - `tokens`: the theme tokens added or removed;
 * - `actions`: each changeset's own "**What a host does:**" sentence.
 *
 *   node scripts/release/host-notes.ts [--base <ref>]   prints the notes from a ref to the working tree
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, config, git, isMain } from './common.ts';

export type HostNotes = {
  schemaVersion: 1,
  version: string,
  base: string,
  sourceChanged: boolean,
  jaren: { from: string | null, to: string | null },
  packages: Record<string, { sourceChanged: boolean, exportsAdded: string[], exportsRemoved: string[] }>,
  messages: Record<string, { added: string[], changed: string[], removed: string[] }>,
  tokens: { added: string[], removed: string[] },
  actions: Array<{ changeset: string, packages: string[], text: string }>,
};

/** The English catalogues a host may carry its own wording for: package, file, exported constant. */
const CATALOGUES = [
  ['@tangleai/os', 'components/os/src/messages.ts', 'osMessagesEn'],
  ['@tangleai/assistant', 'components/assistant/src/messages.ts', 'assistantMessagesEn'],
] as const;
const THEME = 'components/os/src/theme.ts';
/** A catalogue entry's first line: its key, and the start of its value (a literal or a function over its parameters). */
const ENTRY = /^ {2}'([^']+)':\s?(.*)$/;
/** Files of a package that move with every release without changing what it does. */
const RELEASE_ONLY = /(^|\/)(package\.json|CHANGELOG\.md)$/;

/** A file at a ref, or null where it did not exist. */
function atRef(root: string, ref: string, path: string): string | null {
  try { return execFileSync('git', ['show', `${ref}:${path}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }); }
  catch { return null; }
}
const now = (root: string, path: string) => existsSync(resolve(root, path)) ? readFileSync(resolve(root, path), 'utf8') : null;

/** Every key of an English catalogue and its literal, read from its source text. */
export function catalogue(source: string | null, name: string): Map<string, string> {
  const entries = new Map<string, string>();
  if (source === null) return entries;
  const start = source.indexOf(`export const ${name} = {`);
  if (start < 0) return entries;
  let key: string | null = null;
  for (const line of source.slice(start).split('\n').slice(1)) {
    if (/^\}/.test(line)) break;
    const match = ENTRY.exec(line);
    // a value that runs over several lines belongs to the key above it; a changed line anywhere in it is a changed text
    if (match) { key = match[1]; entries.set(key, match[2]); }
    else if (key !== null && /^ {3,}\S/.test(line)) entries.set(key, `${entries.get(key)}\n${line.trim()}`);
  }
  return entries;
}

/** The theme's token names (`--name`). */
export const tokensOf = (source: string | null) => new Set([...(source ?? '').matchAll(/'(--[a-z0-9-]+)'\s*:/g)].map(m => m[1]));

/** A changeset summary's "**What a host does:**" sentence, or null. */
export function hostAction(summary: string): string | null {
  const match = /\*\*What a host does:\*\*\s*([\s\S]*?)(?:\.(?=\s|$)|\n\n|$)/.exec(summary);
  return match && match[1].trim() ? `${match[1].trim()}.` : null;
}

const sorted = (values: Iterable<string>) => [...values].sort();

export function hostNotes(root: string, base: string, version: string, changesets: Array<{ id: string, summary: string, releases: Array<{ name: string }> }>): HostNotes {
  const cfg = config(root);
  const baseVersion = JSON.parse(atRef(root, base, 'package.json') ?? '{}').version ?? base;
  const packages: HostNotes['packages'] = {};
  for (const dir of cfg.packages) {
    const manifest = JSON.parse(now(root, `${dir}/package.json`)!);
    const before = JSON.parse(atRef(root, base, `${dir}/package.json`) ?? '{}');
    const changed = git(root, 'diff', '--name-only', base, '--', dir).split('\n').filter(Boolean)
      .concat(git(root, 'ls-files', '--others', '--exclude-standard', '--', dir).split('\n').filter(Boolean))
      .filter(path => !RELEASE_ONLY.test(path));
    const exportsNow = Object.keys(manifest.exports ?? {}), exportsBefore = Object.keys(before.exports ?? {});
    packages[manifest.name] = {
      sourceChanged: changed.length > 0,
      exportsAdded: sorted(exportsNow.filter(key => !exportsBefore.includes(key))),
      exportsRemoved: sorted(exportsBefore.filter(key => !exportsNow.includes(key))),
    };
  }
  const messages: HostNotes['messages'] = {};
  for (const [name, file, constant] of CATALOGUES) {
    const before = catalogue(atRef(root, base, file), constant), after = catalogue(now(root, file), constant);
    messages[name] = {
      added: sorted([...after.keys()].filter(key => !before.has(key))),
      changed: sorted([...after.keys()].filter(key => before.has(key) && before.get(key) !== after.get(key))),
      removed: sorted([...before.keys()].filter(key => !after.has(key))),
    };
  }
  const tokensBefore = tokensOf(atRef(root, base, THEME)), tokensNow = tokensOf(now(root, THEME));
  const jarenOf = (text: string | null) => text ? (JSON.parse(text).source?.version ?? null) : null;
  return {
    schemaVersion: 1, version, base: baseVersion,
    sourceChanged: Object.values(packages).some(p => p.sourceChanged),
    jaren: { from: jarenOf(atRef(root, base, 'jaren/foundations.json')), to: jarenOf(now(root, 'jaren/foundations.json')) },
    packages, messages,
    tokens: { added: sorted([...tokensNow].filter(t => !tokensBefore.has(t))), removed: sorted([...tokensBefore].filter(t => !tokensNow.has(t))) },
    actions: changesets.flatMap(change => {
      const text = hostAction(change.summary);
      return text ? [{ changeset: change.id, packages: change.releases.map(r => r.name).sort(), text }] : [];
    }),
  };
}

if (isMain(import.meta.url)) {
  const at = process.argv.indexOf('--base');
  const base = at > 0 ? process.argv[at + 1] : git(ROOT, 'describe', '--tags', '--abbrev=0', '--match', 'v*');
  const version = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version;
  console.log(JSON.stringify(hostNotes(ROOT, base, version, []), null, 2));
}
