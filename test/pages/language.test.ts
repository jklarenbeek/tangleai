/**
 * The Pages desktop's one language choice: the person's, else the first of
 * the browser's the desktop speaks, else English; and every catalogue for it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, catalogues, dirOf, resolveLanguage, supported } from '../../apps/pages/src/os/language.ts';
import { jarenLanguage, jarenMessages } from '../../apps/pages/src/demos/jaren-language.ts';
import { studioMessagesEn } from '@jarenjs/studio';

describe('the desktop language', () => {
  it('follows the browser until the person chooses, and only in a language it speaks', () => {
    assert.equal(resolveLanguage('system', ['fy-NL', 'nl-BE', 'en']), 'nl');
    assert.equal(resolveLanguage(undefined, ['zh-Hant-TW']), 'zh-TW');
    assert.equal(resolveLanguage(undefined, ['zh-CN', 'ja']), 'ja', 'Simplified Chinese is not Traditional');
    assert.equal(resolveLanguage(undefined, ['sv', 'fi']), 'en');
    assert.equal(resolveLanguage('ar', ['de']), 'ar', 'the person\'s choice wins');
    assert.equal(resolveLanguage('xx', ['de']), 'de', 'an unknown choice falls back to the browser');
    assert.equal(supported('pt-BR'), 'pt');
    assert.equal(dirOf('ar'), 'rtl');
    assert.equal(dirOf('ja'), 'ltr');
    assert.equal(dirOf('ur'), 'rtl');
    assert.equal(LANGUAGES.length, 18, 'English and the seventeen languages Jaren ships');
  });

  it('gives every catalogue of a language, and the sentinel for every key', () => {
    assert.deepEqual(catalogues('en'), {});
    const de = catalogues('de');
    assert.equal(de.os?.['menu/settings'], 'Einstellungen');
    assert.ok(de.assistant, 'the assistant speaks it too');
    const sentinel = catalogues('sentinel');
    assert.equal(sentinel.os?.['menu/settings'], '⟦menu/settings⟧');
    assert.equal(sentinel.pages, 'sentinel');
  });
  it('reaches Jaren\'s applications in every language the desktop speaks but English', () => {
    for (const { code } of LANGUAGES) {
      if (code === 'en') { assert.equal(jarenLanguage(code), null); assert.equal(jarenMessages(code), undefined); continue; }
      assert.equal(jarenLanguage(code), code.toLowerCase(), `${code} is Play's code`);
      const messages = jarenMessages(code)!;
      // the studio's Run button, in the language's own words
      const run = messages['studio/project/run']?.({});
      assert.equal(typeof run, 'string', `${code} has the studio's ids`);
      assert.notEqual(run, (studioMessagesEn as any)['studio/project/run'], `${code} translates the studio`);
      assert.equal(jarenMessages(code), messages, 'compiled once');
    }
    assert.equal(jarenLanguage('sentinel'), null);
  });
});
