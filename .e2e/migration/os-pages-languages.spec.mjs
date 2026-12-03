/**
 * The Pages desktop in every language it speaks. A sentinel pack renders every
 * key of the chrome and of the Pages applications as `⟦key⟧`, and finds no
 * other sentence in the windows the Pages desktop draws itself; then each of
 * the eleven packs draws those windows with no English sentence left, the
 * shell, Settings and the assistant in the same language, and Arabic mirrored.
 */
import { test, expect } from './playwright.mjs';
import { pagesMessagesEn } from '../../apps/pages/src/os/messages.ts';
import { studioMessagesEn, ADDABLE_KINDS } from '@jarenjs/studio';
import { PROJECT_TEMPLATES } from '../../apps/pages/src/demos/playground/projectTemplates.ts';
import { de as jarenDe } from '@jarenjs/locales';

/** Windows the Pages desktop draws itself (Jaren's applications bring their own catalogues). */
const OWN = ['welcome', 'settings', 'about', 'todo', 'calendar', 'loop', 'docs', 'benchmarks', 'charts', 'collections', 'web', 'jobs', 'transfer'];

/** The day and month names `Intl` writes in a language: the browser's, never a catalogue's. */
const intlNames = (page, lang) => page.evaluate((lang) => {
  const out = [];
  for (const weekday of ['short', 'long', 'narrow']) for (let d = 0; d < 7; d++) out.push(new Intl.DateTimeFormat(lang, { weekday }).format(new Date(2026, 10, 16 + d)));
  for (const month of ['short', 'long']) for (let m = 0; m < 12; m++) out.push(new Intl.DateTimeFormat(lang, { month }).format(new Date(2026, m, 1)));
  return out;
}, lang);

/** Bring Settings to the front and show one of its sections. */
async function section(page, id) {
  await page.evaluate(() => window.tangleOs.desktop.focus(window.tangleOs.desktop.state().windows.find(w => w.module === 'settings').id));
  await page.locator(`.tos-settings-nav [data-section="${id}"]`).click();
}

/** The one model the providers' lists offer here: the desktop's sentences are checked, not today's catalogue. */
const MODEL = { id: 'example/model', name: 'Example: Model' };
/** Nothing leaves the test server: a provider's model list is this fixed one, every other outside request is refused. */
async function offline(page) {
  await page.route((url) => url.hostname !== '127.0.0.1' && url.hostname !== 'localhost', (route) => {
    if (new URL(route.request().url()).pathname.endsWith('/models'))
      return route.fulfill({ json: { data: [{ ...MODEL, context_length: 8000, pricing: { prompt: '0', completion: '0' }, supported_parameters: ['tools'] }] } });
    return route.abort();
  });
}

async function desktop(page, query) {
  await offline(page);
  await page.addInitScript(() => localStorage.setItem('tangle-os-welcomed', '1'));
  await page.goto(`/?${query}`);
  await page.waitForFunction(() => window.tangleOs?.kernel);
  for (const id of OWN) await page.evaluate((id) => window.tangleOs.desktop.open(id), id);
  await expect(page.locator('.tos-window')).toHaveCount(OWN.length);
}

/** The text of the desktop's chrome and of its own windows, visible now, attributes included. */
const texts = (page) => page.evaluate((own) => {
  const out = new Set();
  // content a window marks as English (a repository document, its title) is content, not the desktop's sentences
  const content = (el) => { const marked = el.closest('[lang="en"]'); return !!marked && !!marked.closest('.tos-content'); };
  const mine = (el) => { if (content(el)) return false; const w = el.closest('.tos-window'); return !w || own.includes(w.dataset.module); };
  const walker = document.createTreeWalker(document.getElementById('desktop'), NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent.trim();
    if (text && mine(n.parentElement) && n.parentElement.checkVisibility?.() !== false) out.add(text);
  }
  for (const el of document.querySelectorAll('#desktop [aria-label], #desktop [title], #desktop [placeholder]'))
    if (mine(el)) for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a)?.trim(); if (v) out.add(v); }
  return [...out];
}, OWN);

test('every sentence of the Pages desktop comes from a catalogue: a sentinel pack finds no other', async ({ page }) => {
  await desktop(page, 'lang=sentinel');
  // every Settings section, one after the other
  for (const id of await page.locator('.tos-settings-nav button').evaluateAll(bs => bs.map(b => b.dataset.section))) {
    await section(page, id);
    const found = await texts(page);
    // named owners: product and application names, numbers, dates and times `Intl` wrote, model and provider names
    const owned = new Set([
      ...await page.evaluate(() => window.tangleOs.kernel.modules().map(m => m.title.en)),
      // the dock folders a manifest names are titled like applications: their English half stays English
      ...await page.evaluate(() => window.tangleOs.kernel.modules().flatMap(m => (m.dock?.folders ?? []).map(f => f.title.en))),
      // a section's title is a localized text whose English half stays English under the sentinel
      ...Object.entries(pagesMessagesEn).filter(([k, v]) => typeof v === 'string' && k.endsWith('/title')).map(([, v]) => v),
      ...await intlNames(page, 'en'),
      MODEL.name, MODEL.id,
    ]);
    const stray = found.filter(t => !t.includes('⟦') && !owned.has(t) && !/\d/.test(t) && !/^(Tangle( OS)?|Jaren|OpenRouter|Venice|Ollama|LM Studio|Anthropic|[•·×—–\-+/:,.()✓✕★☆…]+)$/.test(t));
    expect.soft(stray, `section ${id}`).toEqual([]);
  }
});

for (const lang of ['ar', 'bn', 'de', 'es', 'et', 'fr', 'hi', 'hu', 'ja', 'ko', 'nl', 'pt', 'ru', 'ta', 'tr', 'ur', 'zh-TW']) {
  test(`the Pages desktop in ${lang}: its own windows, the shell and Settings in that language${lang === 'ar' || lang === 'ur' ? ', mirrored' : ''}`, async ({ page }) => {
    const file = lang === 'zh-TW' ? 'zh-tw' : lang;
    // the pack as the desktop merges it: the language's file with each application's sentences
    const pack = (await import('../../apps/pages/src/os/packs.ts')).PAGES_PACKS[lang];
    const chrome = Object.values(await import(`../../components/os/src/messages/${file}.ts`))[0];
    await desktop(page, `lang=${lang}`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr');
    await expect(page.locator('#desktop')).toHaveAttribute('dir', lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr');
    await expect(page.locator('.tos-dock')).toHaveAttribute('aria-label', chrome['dock/label']);
    // a word the pack itself writes as English does (a term such as Recall, a name) is the language's own
    const own = new Set(Object.values(pack).filter(v => typeof v === 'string').map(v => v.trim()));
    const english = Object.entries(pagesMessagesEn).filter(([k, v]) => typeof v === 'string' && pack[k] !== v && !v.includes('{') && v.trim().length > 3 && !own.has(v.trim())).map(([, v]) => v.trim());
    for (const id of await page.locator('.tos-settings-nav button').evaluateAll(bs => bs.map(b => b.dataset.section))) {
      await section(page, id);
      const found = new Set(await texts(page));
      expect.soft(english.filter(v => found.has(v)), `section ${id}`).toEqual([]);
    }
  });
}

test('one choice reaches the assistant and Jaren\'s applications too, and the picker outranks a link\'s language', async ({ page }) => {
  const assistant = Object.values(await import('../../components/assistant/src/messages/de.ts'))[0];
  await offline(page);
  await page.addInitScript(() => localStorage.setItem('tangle-os-welcomed', '1'));
  await page.goto('/?lang=de');
  await page.waitForFunction(() => window.tangleOs?.kernel);
  await page.evaluate(() => { window.tangleOs.desktop.open('assistant'); window.tangleOs.desktop.open('calculator'); });
  const ai = page.locator('.tos-window[data-module="assistant"] .tos-content');
  await expect(ai).toContainText(typeof assistant['settings/api-key'] === 'string' ? assistant['settings/api-key'] : 'API-Schlüssel');
  // the Calculator's modes come from Jaren's own German locale
  await expect(page.locator('.tos-window[data-module="calculator"] .tos-content')).toContainText('Wissenschaftlich');
  // picking Dutch in Settings drops the link's German and starts again in Dutch
  await page.evaluate(() => window.tangleOs.desktop.openSettings());
  await page.evaluate(() => window.tangleOs.desktop.focus(window.tangleOs.desktop.state().windows.find(w => w.module === 'settings').id));
  await page.locator('.tos-settings-nav [data-section="appearance"]').click();
  await Promise.all([page.waitForEvent('load'), page.locator('#tos-language').selectOption('nl')]);
  await page.waitForFunction(() => window.tangleOs?.kernel);
  expect(new URL(page.url()).searchParams.has('lang')).toBe(false);
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
});

test('Studio, Playground, Flow and Data speak the desktop\'s language through Jaren\'s own packs', async ({ page }) => {
  // the studio's words that Jaren's German pack writes differently, as each window draws them
  const english = new Set(Object.entries(studioMessagesEn).filter(([k, v]) => typeof v === 'string' && !v.includes('{') && v.trim().length > 3
    && typeof jarenDe[k] === 'string' && jarenDe[k].trim() !== v.trim()).map(([, v]) => v.trim()));
  // what the windows show as content, not as the studio's words: Tangle's project templates and the file kinds, English by design
  const content = new Set(ADDABLE_KINDS);
  const collect = (value) => { if (typeof value === 'string') content.add(value.trim()); else if (value && typeof value === 'object') for (const v of Object.values(value)) collect(v); };
  collect(PROJECT_TEMPLATES);
  for (const value of content) english.delete(value);
  const german = new Set(Object.keys(studioMessagesEn).filter(k => typeof jarenDe[k] === 'string' && !jarenDe[k].includes('{')).map(k => jarenDe[k].trim()));
  await page.addInitScript(() => localStorage.setItem('tangle-os-welcomed', '1'));
  await page.goto('/?lang=de');
  await page.waitForFunction(() => window.tangleOs?.kernel);
  for (const module of ['studio', 'playground', 'flow', 'data']) {
    await page.evaluate((m) => { const d = window.tangleOs.desktop; for (const w of d.state().windows) d.close(w.id); d.open(m); }, module);
    const content = page.locator(`.tos-window[data-module="${module}"] .tos-content`);
    await expect(content).not.toBeEmpty();
    const found = await content.evaluate((root) => {
      const out = new Set();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) { const t = n.textContent.trim(); if (t && n.parentElement.checkVisibility?.() !== false) out.add(t); }
      for (const el of root.querySelectorAll('[aria-label], [title], [placeholder]')) for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a)?.trim(); if (v) out.add(v); }
      return [...out];
    });
    expect.soft(found.filter(t => english.has(t)), `${module}: the studio's English left`).toEqual([]);
    expect.soft(found.some(t => german.has(t)), `${module}: draws Jaren's German`).toBe(true);
  }
});

test('the Adventure window speaks the desktop\'s language and mirrors in Arabic; only its story stays English', async ({ page }) => {
  // the game's own sentences German writes differently; the story (its script) is English by design
  const { gameEn, gamePacks } = await import('../../apps/pages/src/os/messages/game.ts');
  const plain = (text) => text.replace(/\{[a-z]+\}/g, '').trim();
  const english = Object.entries(gameEn).filter(([key, en]) => gamePacks.de[key] !== en).map(([, en]) => plain(en));
  const open = async (lang) => {
    await page.addInitScript(() => localStorage.setItem('tangle-os-welcomed', '1'));
    await page.goto(`/?lang=${lang}`);
    await page.waitForFunction(() => window.tangleOs?.kernel);
    await page.evaluate(() => { const d = window.tangleOs.desktop; for (const w of d.state().windows) d.close(w.id); d.open('adventure'); });
    const game = page.locator('.tos-window[data-module="adventure"] .tangle-game');
    await expect(game).toBeVisible();
    return game;
  };
  const shown = (game) => game.evaluate((root) => [root.innerText, ...[...root.querySelectorAll('[title], [placeholder]')].flatMap(el => [el.title, el.getAttribute('placeholder') ?? ''])].join('\n'));
  const game = await open('de');
  await expect(game.getByText('Benennen Sie Ihren Piraten')).toBeVisible();
  // the name field's message comes from Jaren's German pack: the field starts in the desktop's language
  await expect(game.locator('.jaren-form-error')).not.toContainText('Must be at least');
  await game.getByRole('button', { name: /In See stechen/ }).click();
  await expect(game.getByRole('button', { name: 'Aufheben', exact: true })).toBeVisible();
  await game.getByRole('button', { name: /Speichern/ }).click();
  await expect(game.locator('.game-log')).toContainText('Reise gespeichert.');
  const text = await shown(game);
  expect(english.filter(sentence => sentence.length > 3 && text.includes(sentence)), 'the game\'s English left').toEqual([]);
  // Arabic: the window mirrors, and an exit points the way Arabic reads
  const arabic = await open('ar');
  await arabic.getByRole('button', { name: /أبحِر/ }).click();
  const exit = arabic.locator('.hs-btn.exit').first();
  await expect(exit).toBeVisible();
  const [direction, arrow] = await exit.evaluate((el) => [getComputedStyle(el).direction, getComputedStyle(el, '::before').content]);
  expect(direction).toBe('rtl');
  expect(arrow).toContain('←');
  // the story's English inside it runs left to right, so its punctuation stays where English puts it
  expect(await arabic.locator('.game-scene h2 bdi').evaluate((el) => [el.lang, getComputedStyle(el).direction])).toEqual(['en', 'ltr']);
  expect(await arabic.locator('.game-log p').first().evaluate((el) => getComputedStyle(el).direction)).toBe('ltr');
});
