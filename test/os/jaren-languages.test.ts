/**
 * Every language `@jarenjs/locales` ships is a language of every Tangle
 * surface. The list is read from Jaren's own exports, never written here, so a
 * Jaren release that adds a language fails this gate until each surface
 * carries it: a pack file in every folder of language packs, an export in
 * every package that publishes its packs, and the code in every source file
 * that lists the languages (a file that names Traditional Chinese, the last of
 * them, and at least eight of the others), including the tests and browser
 * specs that render each language.
 * New surfaces are covered without an edit here.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';

const ROOT = join(import.meta.dirname, '../..');
/** The surfaces, and the tests and browser specs that render them in every language. */
const SURFACES = ['components/', 'apps/', 'packages/', 'test/', '.e2e/'];
const SELF = 'test/os/jaren-languages.test.ts';
const require = createRequire(import.meta.url);
const jarenExports = JSON.parse(readFileSync(require.resolve('@jarenjs/locales/package.json'), 'utf8')).exports as Record<string, unknown>;
/** The language subpaths (`./nl`, `./zh-tw`), not the helpers beside them (`./dates`, `./intl-zones`). */
const LANGUAGES = Object.keys(jarenExports).map(key => key.slice(2)).filter(key => /^[a-z]{2,3}(-[a-z]{2,4})?$/.test(key)).sort();

const tracked = execFileSync('git', ['ls-files', '--', ...SURFACES], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
/** A code as a list writes it: `'nl'`, `nl:`, `nl.ts`, and `zhTW` / `'zh-TW'` for `zh-tw`. */
const mentions = (code: string) => code === 'zh-tw' ? /zh-?tw/i : new RegExp(`(?<![\\w-])${code}(?![\\w-])`);
const LISTS = /zhTW|'zh-TW'|"zh-TW"|'zh-tw'/;
/** A file that names Traditional Chinese and at least eight of the languages lists them; one that names a few is a test of one case. */
const listsLanguages = (text: string) => LISTS.test(text) && LANGUAGES.filter(code => mentions(code).test(text)).length >= 8;

describe("Jaren's languages in every surface", () => {
  it('reads a language list from @jarenjs/locales', () => {
    assert.ok(LANGUAGES.includes('nl') && LANGUAGES.includes('zh-tw'), LANGUAGES.join(' '));
  });

  it('every folder of language packs has a pack per language', () => {
    const folders = [...new Set(tracked.filter(path => basename(path) === 'zh-tw.ts').map(dirname))];
    assert.ok(folders.length >= 4, folders.join(' '));
    for (const folder of folders)
      for (const code of LANGUAGES) assert.ok(tracked.includes(`${folder}/${code}.ts`), `${folder}/${code}.ts is missing`);
  });

  it('every package that publishes its packs exports one per language', () => {
    const manifests = tracked.filter(path => /^(components|apps|packages)\/[^/]+\/package\.json$/.test(path))
      .map(path => ({ path, exports: JSON.parse(readFileSync(join(ROOT, path), 'utf8')).exports ?? {} }))
      .filter(({ exports }) => './messages/zh-tw' in exports);
    assert.ok(manifests.length >= 2, manifests.map(m => m.path).join(' '));
    for (const { path, exports } of manifests)
      for (const code of LANGUAGES) assert.ok(`./messages/${code}` in exports, `${path} does not export ./messages/${code}`);
  });

  it('every source file that lists the languages lists them all', () => {
    // JSON counts: a closed schema of language keys or a job registry's titles hold a list as surely as code does
    const lists = tracked.filter(path => /\.(ts|mts|js|mjs|json)$/.test(path) && basename(path) !== 'zh-tw.ts' && path !== SELF)
      .map(path => ({ path, text: readFileSync(join(ROOT, path), 'utf8') })).filter(({ text }) => listsLanguages(text));
    assert.ok(lists.length >= 10, `${lists.length} lists`);
    const missing = lists.flatMap(({ path, text }) => LANGUAGES.filter(code => !mentions(code).test(text)).map(code => `${path}: ${code}`));
    assert.deepEqual(missing, []);
  });
});
