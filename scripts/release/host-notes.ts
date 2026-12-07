/**
 * What a host must do to take a release, as data: `releases/<version>.host.json`,
 * written by `release:prepare` beside the release record. A product suite's pin
 * move reads it instead of the release notes' prose:
 *
 * - `summary`: one line first: whether a host on the base release has a reason to move (what changed for it),
 *   and which Jaren the release stands on;
 * - `sourceChanged`: whether any published package's source differs from the
 *   base release (false: only versions, changelogs and artifacts moved);
 * - `jaren`: the Jaren version before and after;
 * - per public package: whether its source changed and the export subpaths
 *   added or removed;
 * - `messages`: the English catalogue keys added, changed and removed (every
 *   language pack follows English), for a host that keeps its own wording;
 * - `options`: the members added, changed or removed in what a host passes or
 *   receives: `createKernel`'s options, `mountDesktop`'s, a shipped module's
 *   context, a framed page's `connectToOs` options and connection;
 * - `messages`, per package, also whether every shipped language pack carries
 *   each key (`complete`, and the keys a pack lacks), so a host that lays its own
 *   wording over Tangle's knows whether a fallback exists;
 * - `tokens`: the theme tokens added or removed;
 * - `stores`: each store format a changeset declares changed
 *   (`**Store:** <store> <from> → <to>`, "one way" when an older release cannot
 *   open it afterwards);
 * - `pack`: the Node and npm range a plain `npm pack` gives byte-identical archives on (measured), and the exact
 *   Node and npm the release route (`jaren:bootstrap`, `release:build`) runs on;
 * - `actions`: each changeset's own "**What a host does:**" sentence.
 *
 *   node scripts/release/host-notes.ts [--base <ref>]   prints the notes from a ref to the working tree
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { ROOT, config, git, isMain } from './common.ts';

export type HostNotes = {
  schemaVersion: 1,
  summary: string,
  version: string,
  base: string,
  sourceChanged: boolean,
  jaren: { from: string | null, to: string | null },
  packages: Record<string, { sourceChanged: boolean, exportsAdded: string[], exportsRemoved: string[] }>,
  options: Record<string, { added: string[], changed: string[], removed: string[] }>,
  messages: Record<string, { added: string[], changed: string[], removed: string[], complete: boolean, missing: Record<string, string[]> }>,
  tokens: { added: string[], removed: string[] },
  stores: Array<{ store: string, from: string, to: string, oneWay: boolean }>,
  pack: { node: string, npm: string, releaseBuild: { node: string | null, npm: string | null } },
  actions: Array<{ changeset: string, packages: string[], text: string }>,
};

/** The English catalogues a host may carry its own wording for: package, file, exported constant. */
const CATALOGUES = [
  ['@tangleai/os', 'components/os/src/messages.ts', 'osMessagesEn', 'components/os/src/messages'],
  ['@tangleai/assistant', 'components/assistant/src/messages.ts', 'assistantMessagesEn', 'components/assistant/src/messages'],
] as const;
/**
 * What a host passes or receives, by the type that declares it: a named type,
 * or the first parameter of a named function.
 */
const SURFACES = [
  ['createKernel', 'components/os/src/kernel.ts', 'param', 'createKernel'],
  ['mountDesktop', 'components/os/src/shell.ts', 'type', 'DesktopOptions'],
  ['DesktopHandle', 'components/os/src/shell.ts', 'return', 'mountDesktop'],
  ['ShippedContext', 'components/os/src/shell.ts', 'type', 'ShippedContext'],
  ['connectToOs', 'components/os/src/module.ts', 'type', 'ConnectOptions'],
  ['OsConnection', 'components/os/src/module.ts', 'type', 'OsConnection'],
] as const;
/**
 * Measured 2026-12-04: `npm pack` of a package's directory gives byte-identical archives on Node 24.14.0 to 25.5.0 with
 * npm 11.8.0 to 11.19.1. The release route (`jaren:bootstrap`, `npm ci`, `release:build`) runs on the Node Jaren's
 * foundation records and the npm `packageManager` names, which `releaseBuild` gives.
 */
const PACK = { node: '>=24.14', npm: '11.x' };
const STORE = /\*\*Store:\*\*\s*`?([\w@/.-]*[\w-])`?\s+`?([\w-]+(?:\.[\w-]+)*)`?\s*(?:→|->)\s*`?([\w-]+(?:\.[\w-]+)*)`?([^.\n]*)/g;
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

/** The members of a host-facing type and their declared types, read from source text with TypeScript's parser. */
export function membersOf(source: string | null, kind: 'type' | 'param' | 'return', name: string): Map<string, string> {
  const members = new Map<string, string>();
  if (source === null) return members;
  const file = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest, true);
  let literal: ts.TypeLiteralNode | ts.InterfaceDeclaration | ts.ObjectLiteralExpression | undefined;
  const visit = (node: ts.Node) => {
    if (literal) return;
    if (kind === 'type' && ts.isTypeAliasDeclaration(node) && node.name.text === name && ts.isTypeLiteralNode(node.type)) literal = node.type;
    else if (kind === 'type' && ts.isInterfaceDeclaration(node) && node.name.text === name) literal = node;
    else if (kind === 'return' && ts.isFunctionDeclaration(node) && node.name?.text === name && node.body) {
      // the object the function returns last at its own level: a handle's methods and their parameters
      const returned = [...node.body.statements].reverse().find(s => ts.isReturnStatement(s) && s.expression && ts.isObjectLiteralExpression(s.expression)) as ts.ReturnStatement | undefined;
      if (returned) literal = returned.expression as ts.ObjectLiteralExpression;
    } else if (kind === 'param' && ts.isFunctionDeclaration(node) && node.name?.text === name) {
      const type = node.parameters[0]?.type;
      if (type && ts.isTypeLiteralNode(type)) literal = type;
    } else ts.forEachChild(node, visit);
  };
  visit(file);
  const entries = literal ? (ts.isObjectLiteralExpression(literal) ? literal.properties : literal.members) : [];
  for (const member of entries) {
    const key = member.name && (ts.isIdentifier(member.name) || ts.isStringLiteral(member.name)) ? member.name.text : null;
    if (!key) continue;
    // a returned method is compared by its signature (name and parameters), not its body
    const text = ts.isObjectLiteralExpression(literal!) ? signatureOf(member as ts.ObjectLiteralElementLike, file) : member.getText(file);
    members.set(key, text.replace(/\/\*\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/[;,]$/, '').trim());
  }
  return members;
}

/** A returned member's signature: a method's or arrow's parameters, or, for a shorthand, the function it names. */
function signatureOf(member: ts.ObjectLiteralElementLike, file: ts.SourceFile): string {
  const parameters = (fn: ts.SignatureDeclaration) => `(${fn.parameters.map(p => p.getText(file)).join(', ')})`;
  if (ts.isMethodDeclaration(member)) return parameters(member);
  if (ts.isPropertyAssignment(member) && (ts.isArrowFunction(member.initializer) || ts.isFunctionExpression(member.initializer))) return parameters(member.initializer);
  if (ts.isShorthandPropertyAssignment(member)) {
    let found = '';
    const visit = (node: ts.Node) => { if (!found && ts.isFunctionDeclaration(node) && node.name?.text === member.name.text) found = parameters(node); else ts.forEachChild(node, visit); };
    visit(file);
    return found || member.name.text;
  }
  return member.getText(file);
}

/** The store formats a changeset declares changed. */
export function storesOf(summary: string): HostNotes['stores'] {
  return [...summary.matchAll(STORE)].map(m => ({ store: m[1], from: m[2], to: m[3], oneWay: /one[ -]way/i.test(m[4]) }));
}

/** The keys a pack file lacks among `keys`: a key is there when its pack names it as an entry. */
function missingIn(root: string, dir: string, keys: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!keys.length || !existsSync(resolve(root, dir))) return out;
  for (const file of readdirSync(resolve(root, dir)).filter(f => f.endsWith('.ts')).sort()) {
    const text = readFileSync(resolve(root, dir, file), 'utf8');
    const lacks = keys.filter(key => !text.includes(`'${key}':`));
    if (lacks.length) out[file.replace(/\.ts$/, '')] = lacks;
  }
  return out;
}

/**
 * The commit a release is compared with: the previous release's own tag (`v<version>`) when it exists. A release
 * record's base is the main commit it was prepared on, which may carry unreleased work already pushed; comparing
 * with that would hide the work from the notes.
 */
export function releaseBase(root: string, ref: string): string {
  const version = JSON.parse(atRef(root, ref, 'package.json') ?? '{}').version;
  if (!version) return ref;
  try { return git(root, 'rev-parse', '--verify', '--quiet', `v${version}^{commit}`) || ref; }
  catch { return ref; }
}

/** The notes' first line: whether a host on the base release has a reason to move, and the Jaren it stands on. */
export function summaryOf(notes: Omit<HostNotes, 'summary' | 'schemaVersion'>): string {
  const reasons = [
    ...Object.entries(notes.packages).filter(([, p]) => p.sourceChanged).length
      ? [`source changed in ${Object.entries(notes.packages).filter(([, p]) => p.sourceChanged).map(([name]) => name).join(', ')}`] : [],
    ...notes.jaren.from !== notes.jaren.to ? [`Jaren ${notes.jaren.from ?? 'none'} → ${notes.jaren.to ?? 'none'}`] : [],
    ...notes.stores.map(s => `store ${s.store} ${s.from} → ${s.to}${s.oneWay ? ' (one way)' : ''}`),
  ];
  const todo = notes.actions.filter(a => !/^nothing\b/i.test(a.text.trim())).length;
  const stands = `It stands on Jaren ${notes.jaren.to ?? 'none'}.`;
  if (!reasons.length) return `A host on ${notes.base} has no reason to move: only versions, changelogs and artifacts changed. ${stands}`;
  return `A host on ${notes.base} has a reason to move: ${reasons.join('; ')}. ${todo ? `${todo} host action${todo > 1 ? 's' : ''} below.` : 'It needs to do nothing.'} ${stands}`;
}

export function hostNotes(root: string, ref: string, version: string, changesets: Array<{ id: string, summary: string, releases: Array<{ name: string }> }>): HostNotes {
  const cfg = config(root);
  const base = releaseBase(root, ref);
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
  for (const [name, file, constant, packs] of CATALOGUES) {
    const before = catalogue(atRef(root, base, file), constant), after = catalogue(now(root, file), constant);
    const added = sorted([...after.keys()].filter(key => !before.has(key)));
    const changed = sorted([...after.keys()].filter(key => before.has(key) && before.get(key) !== after.get(key)));
    const missing = missingIn(root, packs, [...added, ...changed]);
    messages[name] = { added, changed, removed: sorted([...before.keys()].filter(key => !after.has(key))), complete: Object.keys(missing).length === 0, missing };
  }
  const options: HostNotes['options'] = {};
  for (const [label, file, kind, name] of SURFACES) {
    const before = membersOf(atRef(root, base, file), kind, name), after = membersOf(now(root, file), kind, name);
    options[label] = {
      added: sorted([...after.keys()].filter(key => !before.has(key))),
      changed: sorted([...after.keys()].filter(key => before.has(key) && before.get(key) !== after.get(key))),
      removed: sorted([...before.keys()].filter(key => !after.has(key))),
    };
  }
  const tokensBefore = tokensOf(atRef(root, base, THEME)), tokensNow = tokensOf(now(root, THEME));
  const jarenOf = (text: string | null) => text ? (JSON.parse(text).source?.version ?? null) : null;
  const body = {
    version, base: baseVersion,
    sourceChanged: Object.values(packages).some(p => p.sourceChanged),
    jaren: { from: jarenOf(atRef(root, base, 'jaren/foundations.json')), to: jarenOf(now(root, 'jaren/foundations.json')) },
    packages, options, messages,
    tokens: { added: sorted([...tokensNow].filter(t => !tokensBefore.has(t))), removed: sorted([...tokensBefore].filter(t => !tokensNow.has(t))) },
    stores: changesets.flatMap(change => storesOf(change.summary)),
    pack: { ...PACK, releaseBuild: {
      node: (() => { try { return JSON.parse(now(root, 'jaren/foundations.json') ?? '{}').source?.node ?? null; } catch { return null; } })(),
      npm: (JSON.parse(now(root, 'package.json') ?? '{}').packageManager ?? '').replace(/^npm@/, '') || null,
    } },
    actions: changesets.flatMap(change => {
      const text = hostAction(change.summary);
      return text ? [{ changeset: change.id, packages: change.releases.map(r => r.name).sort(), text }] : [];
    }),
  };
  return { schemaVersion: 1, summary: summaryOf(body), ...body };
}

if (isMain(import.meta.url)) {
  // `--release <version>` rewrites that release's notes from its record (its base and changesets); otherwise print
  // the notes from `--base <ref>` (default: the newest v* tag) to the working tree
  const at = (flag: string) => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : undefined; };
  const release = at('--release');
  if (release) {
    const record = JSON.parse(readFileSync(resolve(ROOT, `releases/${release}.json`), 'utf8'));
    const notes = hostNotes(ROOT, record.baseCommit, release, record.changesets);
    writeFileSync(resolve(ROOT, `releases/${release}.host.json`), JSON.stringify(notes, null, 2) + '\n');
    console.log(`releases/${release}.host.json against ${notes.base}`);
  } else {
    const base = at('--base') ?? git(ROOT, 'describe', '--tags', '--abbrev=0', '--match', 'v*');
    const version = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')).version;
    console.log(JSON.stringify(hostNotes(ROOT, base, version, []), null, 2));
  }
}
