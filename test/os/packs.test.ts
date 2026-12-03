/**
 * The desktop's chrome in every language `@jarenjs/locales` ships: each
 * pack has every key of the English catalogue and no other, keeps each
 * sentence's placeholders, and leaves no sentence in English beyond product
 * names.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { osMessagesEn, createOsMessages } from '@tangleai/os';
import { ar } from '@tangleai/os/messages/ar';
import { de } from '@tangleai/os/messages/de';
import { es } from '@tangleai/os/messages/es';
import { fr } from '@tangleai/os/messages/fr';
import { ja } from '@tangleai/os/messages/ja';
import { ko } from '@tangleai/os/messages/ko';
import { nl } from '@tangleai/os/messages/nl';
import { pt } from '@tangleai/os/messages/pt';
import { ru } from '@tangleai/os/messages/ru';
import { tr } from '@tangleai/os/messages/tr';
import { bn } from '@tangleai/os/messages/bn';
import { et } from '@tangleai/os/messages/et';
import { hi } from '@tangleai/os/messages/hi';
import { hu } from '@tangleai/os/messages/hu';
import { ta } from '@tangleai/os/messages/ta';
import { ur } from '@tangleai/os/messages/ur';
import { zhTW } from '@tangleai/os/messages/zh-tw';

const PACKS = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-TW': zhTW } as Record<string, Record<string, string>>;
const holes = (text: string) => [...text.matchAll(/\{([a-z]+)\}/g)].map(m => m[1]).sort();
/** Sentences that are names in every language. */
const NAMES = new Set(['OpenRouter', 'Tangle', 'Tangle OS']);
/** Words a language writes as English does, by key. */
// 'Dock' is the dock's own name in these languages, as in their 'Edit the dock'
const SAME: Record<string, string[]> = { nl: ['mail/title', 'web/title', 'dockhide/title', 'confirm/what'], de: ['mail/title', 'web/title', 'dockhide/title', 'confirm/what'], fr: ['dock/label', 'settings/applications', 'web/title', 'jobs/schedule-active', 'dockhide/title'], es: ['web/title', 'dockhide/title'], pt: ['web/title'], tr: ['web/title'], ko: ['dockhide/title'], 'zh-TW': ['dockhide/title'], hu: ['web/title'] };

describe('the desktop chrome packs', () => {
  for (const [lang, pack] of Object.entries(PACKS)) {
    it(`${lang} has every key, keeps every placeholder and leaves nothing in English`, () => {
      assert.deepEqual(Object.keys(pack).sort(), Object.keys(osMessagesEn).sort());
      for (const [key, english] of Object.entries(osMessagesEn)) {
        assert.equal(typeof pack[key], 'string', key);
        assert.ok(pack[key].trim(), `${lang} ${key} is empty`);
        assert.deepEqual(holes(pack[key]), holes(english), `${lang} ${key} keeps its placeholders`);
        if (!NAMES.has(english) && !(SAME[lang] ?? []).includes(key)) assert.notEqual(pack[key], english, `${lang} ${key} is still English`);
      }
      // a pack fills its placeholders like the English one
      assert.ok(createOsMessages(pack)('dock/open', { title: 'Notes' }).includes('Notes'));
    });
  }
});
