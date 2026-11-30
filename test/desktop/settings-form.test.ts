/**
 * The settings form generated from the settings schema speaks the desktop's
 * language: its labels, help lines and "(none)" from the desktop's catalogue,
 * its validation messages from Jaren's pack for that language. A stored key is
 * never in the tree, whatever the draft holds.
 */
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { settingsForm } from '../../apps/desktop/src/ui/settings-form.ts';
import { setDesktopMessages, t } from '../../apps/desktop/src/ui/i18n.ts';
import { DESKTOP_PACKS } from '../../apps/desktop/src/ui/packs.ts';
import { DEFAULT_SETTINGS } from '../../apps/desktop/src/settings.ts';

const settings = (draft: any) => ({
  draft: { ...DEFAULT_SETTINGS, ...draft, slots: { chatKey: true, embedKey: false, browserToken: false } },
  clear: { chatKey: false, embedKey: false, browserToken: false },
  saveCount: 0,
});

const texts = (node: any, out: string[] = []): string[] => {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) for (const child of node.slice(typeof node[0] === 'string' ? 1 : 0)) texts(child, out);
  return out;
};

describe('the settings form', () => {
  afterEach(() => setDesktopMessages());

  it('speaks German: the desktop catalogue for its words, Jaren for its validation', () => {
    setDesktopMessages(DESKTOP_PACKS.de, 'de');
    const vnode = settingsForm(settings({ documents: { chunker: 'recursive', maxTokens: 3, overlapTokens: 48 }, chat: { ...DEFAULT_SETTINGS.chat, apiKey: 'sk-stored' } }));
    const words = texts(vnode);
    for (const key of ['settings/chat-model', 'settings/embeddings', 'settings/corpus-hint', 'settings/none', 'settings/secret-configured', 'settings/configured'] as const)
      assert.ok(words.includes(t(key).trim()) || JSON.stringify(vnode).includes(JSON.stringify(t(key).trim())), `${key} is drawn in German`);
    const errors = JSON.stringify(vnode).match(/"sf-error","role":"alert","dir":"auto"},"([^"]*)"/);
    assert.ok(errors, 'the chunk size below its minimum is reported');
    assert.doesNotMatch(errors![1], /must be|greater|at least/i, `the validation message is not English: ${errors![1]}`);
    assert.equal(JSON.stringify(vnode).includes('sk-stored'), false, 'a stored key is never in the tree');
  });

  it('builds one model per language and keeps unchanged subtrees by reference', () => {
    const first = settingsForm(settings({}));
    const second = settingsForm(settings({ folder: '/notes' }));
    const group = (vnode: any, pointer: string) => vnode[2].find((child: any) => child[1]?.['data-pointer'] === pointer);
    assert.equal(group(second, '/chat'), group(first, '/chat'), 'the chat group did not change, so it is the same vnode');
    assert.notEqual(group(second, '/folder'), group(first, '/folder'));
  });
});
