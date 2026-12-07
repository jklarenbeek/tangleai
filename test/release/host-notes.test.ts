/**
 * A release's host notes, as data: the changeset sentence that says what a
 * host does, the English catalogue keys, the theme tokens, and the notes read
 * from the repository between two refs.
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { osMessagesEn } from '@tangleai/os';
import { assistantMessagesEn } from '@tangleai/assistant/messages';
import { catalogue, hostAction, hostNotes, membersOf, releaseBase, storesOf, summaryOf, tokensOf } from '../../scripts/release/host-notes.ts';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('../../', import.meta.url).pathname;
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

it('reads every key of both English catalogues from their sources', () => {
  assert.deepEqual([...catalogue(read('components/os/src/messages.ts'), 'osMessagesEn').keys()].sort(), Object.keys(osMessagesEn).sort());
  assert.deepEqual([...catalogue(read('components/assistant/src/messages.ts'), 'assistantMessagesEn').keys()].sort(), Object.keys(assistantMessagesEn).sort());
});

it('reads the theme tokens', () => {
  const tokens = tokensOf(read('components/os/src/theme.ts'));
  assert.ok(tokens.has('--bg') && tokens.has('--font') && tokens.has('--control-border'), [...tokens].join(' '));
});

it('takes the first sentence after "What a host does", and nothing from a changeset without one', () => {
  assert.equal(hostAction('A notice opens its screen. **What a host does:** nothing; a notice without `screen` opens the module as before. No text keys changed.'),
    'nothing; a notice without `screen` opens the module as before.');
  assert.equal(hostAction('**What a host does:** pass `createKernel({ authoring })` when its assistant writes applications'), 'pass `createKernel({ authoring })` when its assistant writes applications.');
  assert.equal(hostAction('Build on Jaren 0.260.0.'), null);
});

it('compares the working tree with a release: an unchanged base reports nothing', () => {
  const notes = hostNotes(ROOT, 'HEAD', '9.9.9', [{ id: 'x', summary: '**What a host does:** nothing.', releases: [{ name: '@tangleai/os' }] }]);
  assert.equal(notes.schemaVersion, 1);
  assert.equal(Object.keys(notes)[1], 'summary', 'the summary line comes first');
  assert.match(notes.summary, new RegExp(`It stands on Jaren ${notes.jaren.to!.replace(/\./g, '\\.')}\\.$`));
  assert.equal(notes.jaren.to, JSON.parse(read('jaren/foundations.json')).source.version);
  assert.ok(notes.packages['@tangleai/os'], Object.keys(notes.packages).join(' '));
  assert.deepEqual(notes.actions, [{ changeset: 'x', packages: ['@tangleai/os'], text: 'nothing.' }]);
  for (const changes of Object.values(notes.messages)) for (const list of [changes.added, changes.changed, changes.removed]) assert.ok(Array.isArray(list));
});

it('reads what a host passes: an option added to createKernel and a context method whose type changed', () => {
  const before = "export function createKernel(options: { now?: () => number, jobs?: JobQueue } = {}) {}\nexport type ShippedContext = {\n  /** a notice */\n  notify(notice: { title: string } | null): void;\n};";
  const after = "export function createKernel(options: { now?: () => number, jobs?: JobQueue, authoring?: AuthoringLoader } = {}) {}\nexport type ShippedContext = {\n  notify(notice: { title: string, screen?: string } | null): void;\n};";
  const kernelBefore = membersOf(before, 'param', 'createKernel'), kernelAfter = membersOf(after, 'param', 'createKernel');
  assert.deepEqual([...kernelAfter.keys()].filter(k => !kernelBefore.has(k)), ['authoring']);
  assert.notEqual(membersOf(before, 'type', 'ShippedContext').get('notify'), membersOf(after, 'type', 'ShippedContext').get('notify'));
  // the live sources carry the members hosts use
  assert.ok(membersOf(read('components/os/src/kernel.ts'), 'param', 'createKernel').has('authoring'));
  assert.ok(membersOf(read('components/os/src/shell.ts'), 'type', 'ShippedContext').has('notify'));
  assert.ok(membersOf(read('components/os/src/module.ts'), 'type', 'ConnectOptions').has('origins'));
});

it('reads a store format a changeset declares, and whether it is one way', () => {
  assert.deepEqual(storesOf('The jobs move. **Store:** `tangle_os_jobs` 3 → 4 (one way: 0.89 cannot open it). **What a host does:** nothing.'),
    [{ store: 'tangle_os_jobs', from: '3', to: '4', oneWay: true }]);
  assert.deepEqual(storesOf('**Store:** desktop-state 1 -> 2.'), [{ store: 'desktop-state', from: '1', to: '2', oneWay: false }]);
  assert.deepEqual(storesOf('Nothing stored changes.'), []);
});

it('says whether every shipped pack carries the English keys, and names what a pack lacks', () => {
  const notes = hostNotes(ROOT, 'HEAD', '9.9.9', []);
  for (const name of ['@tangleai/os', '@tangleai/assistant']) {
    assert.equal(typeof notes.messages[name].complete, 'boolean');
    assert.equal(notes.messages[name].complete, Object.keys(notes.messages[name].missing).length === 0);
  }
  assert.deepEqual(notes.pack, { node: '>=24.14', npm: '11.x', releaseBuild: {
    node: JSON.parse(read('jaren/foundations.json')).source.node, npm: JSON.parse(read('package.json')).packageManager.replace('npm@', '') } });
  assert.deepEqual(Object.keys(notes.options).sort(), ['DesktopHandle', 'OsConnection', 'ShippedContext', 'connectToOs', 'createKernel', 'mountDesktop']);
});

it('compares a release with the previous release\'s tag, not with the main commit it was prepared on', () => {
  // a release record's base is the pushed main commit, which may carry unreleased work; its version names the release
  // the committed version, as the code reads it: a prepared release has bumped the working tree's already
  const version = JSON.parse(execFileSync('git', ['show', 'HEAD:package.json'], { cwd: ROOT, encoding: 'utf8' })).version;
  const tagged = (() => { try { return execFileSync('git', ['rev-parse', '--verify', '--quiet', `v${version}^{commit}`], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return null; } })();
  assert.equal(releaseBase(ROOT, 'HEAD'), tagged ?? 'HEAD');
});

it('reads the methods of the handle a function returns, by their parameters', () => {
  const before = "export function mountDesktop(node, options) {\n  function open(moduleId: string, screen?: string) { return 1; }\n  return { open, maximize: (id: string) => 1, state() { return 2; } };\n}";
  const after = "export function mountDesktop(node, options) {\n  function open(moduleId: string, screen?: string, place?: WindowPlace) { return 1; }\n  return { open, maximize: (id: string) => 2, setMaximized: (id: string, on: boolean) => 1, state() { return 3; } };\n}";
  const a = membersOf(before, 'return', 'mountDesktop'), b = membersOf(after, 'return', 'mountDesktop');
  assert.deepEqual([...b.keys()].filter(k => !a.has(k)), ['setMaximized']);
  assert.notEqual(a.get('open'), b.get('open'), 'open gained a parameter');
  assert.equal(a.get('maximize'), b.get('maximize'), 'a changed body is not a changed signature');
  assert.equal(a.get('state'), b.get('state'));
  assert.ok(membersOf(read('components/os/src/shell.ts'), 'return', 'mountDesktop').has('onRelayout'));
});

it('says in one line whether a host on the base has a reason to move, and the Jaren the release stands on', () => {
  const quiet = { version: '0.93.2', base: '0.93.1', sourceChanged: false, jaren: { from: '0.263.0', to: '0.263.0' },
    packages: { '@tangleai/os': { sourceChanged: false, exportsAdded: [], exportsRemoved: [] } }, options: {}, messages: {},
    tokens: { added: [], removed: [] }, stores: [], pack: { node: '', npm: '', releaseBuild: { node: null, npm: null } }, actions: [] };
  assert.equal(summaryOf(quiet), 'A host on 0.93.1 has no reason to move: only versions, changelogs and artifacts changed. It stands on Jaren 0.263.0.');
  assert.equal(summaryOf({ ...quiet, jaren: { from: '0.263.0', to: '0.264.0' }, actions: [{ changeset: 'j', packages: [], text: 'nothing.' }] }),
    'A host on 0.93.1 has a reason to move: Jaren 0.263.0 → 0.264.0. It needs to do nothing. It stands on Jaren 0.264.0.');
  assert.equal(summaryOf({ ...quiet, packages: { '@tangleai/os': { sourceChanged: true, exportsAdded: [], exportsRemoved: [] } },
    stores: [{ store: 'tangle_os_jobs', from: '3', to: '4', oneWay: true }], actions: [{ changeset: 'a', packages: [], text: 'pass `authoring`.' }] }),
    'A host on 0.93.1 has a reason to move: source changed in @tangleai/os; store tangle_os_jobs 3 → 4 (one way). 1 host action below. It stands on Jaren 0.263.0.');
});
