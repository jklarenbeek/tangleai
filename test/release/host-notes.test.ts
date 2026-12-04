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
import { catalogue, hostAction, hostNotes, tokensOf } from '../../scripts/release/host-notes.ts';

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
  assert.equal(notes.jaren.to, JSON.parse(read('jaren/foundations.json')).source.version);
  assert.ok(notes.packages['@tangleai/os'], Object.keys(notes.packages).join(' '));
  assert.deepEqual(notes.actions, [{ changeset: 'x', packages: ['@tangleai/os'], text: 'nothing.' }]);
  for (const changes of Object.values(notes.messages)) for (const list of Object.values(changes)) assert.ok(Array.isArray(list));
});
