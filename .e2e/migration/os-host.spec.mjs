/**
 * A host application that is itself the desktop, in a real browser: on a
 * phone the desktop is compact and the dock stays within reach with every screen
 * reachable by pointer and keyboard; the host decides the dock's tray and may
 * add a brand mark; the host and its screens hear what happens to windows;
 * host glyphs render wherever a module's icon does; a minified stylesheet keeps
 * the windows' glass; a window is a region and opens with its animation once.
 */
import { test, expect } from './playwright.mjs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDesktopState, memoryStateRepository } from '../../components/os/src/state-server.ts';

const repo = fileURLToPath(new URL('../..', import.meta.url));
let server, origin, minified;
// the desktop state as an application's server keeps it: one repository for every browser that signs in as Ann
const repository = memoryStateRepository();
const stateHandlers = serveDesktopState(repository, () => ({ person: 'ann', application: 'acme' }));
let stateDown = false;
// saves the server received, and how long it holds the next one before it answers (a slow connection)
let savesSeen = 0, holdNextSave = 0;
test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  const out = mkdtempSync(join(tmpdir(), 'tangle-os-host-'));
  const bun = process.env.BUN ?? 'bun';
  execFileSync(bun, ['build', join(repo, 'test/fixtures/os-host/main.ts'), '--target=browser', '--format=esm', `--outfile=${join(out, 'main.js')}`], { stdio: 'inherit' });
  execFileSync(bun, ['build', join(repo, 'test/fixtures/os-host/echo.ts'), '--target=browser', '--format=esm', `--outfile=${join(out, 'echo.js')}`], { stdio: 'inherit' });
  for (const page of ['index.html', 'echo.html', 'silent.html', 'old.html']) copyFileSync(join(repo, 'test/fixtures/os-host', page), join(out, page));
  // the image Echo's file location signs an address for
  writeFileSync(join(out, 'logo.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGUlEQVR4nGPg7Wr+TwlmGDVg1IBRA4aLAQCkXxkf42zACAAAAABJRU5ErkJggg==', 'base64'));
  // an application on an earlier release joins with that release's one-file module side, from git
  writeFileSync(join(out, 'old-module.js'), execFileSync('git', ['show', 'v0.49.2:releases/os/tangle-os-module.js'], { cwd: repo, maxBuffer: 8 << 20 }));
  // the host ships the stylesheet the way a production build does: minified
  execFileSync(bun, ['build', join(repo, 'components/os/styles/os.css'), '--minify', `--outfile=${join(out, 'os.css')}`], { stdio: 'inherit' });
  minified = readFileSync(join(out, 'os.css'), 'utf8');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
  server = createServer((request, response) => {
    const route = new URL(request.url, 'http://x').pathname;
    if (route.startsWith('/state/')) {
      let body = '';
      request.on('data', chunk => { body += chunk; });
      request.on('end', async () => {
        if (stateDown) { response.writeHead(503); response.end(); return; }
        if (route === '/state/state.save') {
          savesSeen++;
          const hold = holdNextSave; holdNextSave = 0;
          if (hold) await new Promise(resolve => setTimeout(resolve, hold));
        }
        const answer = await stateHandlers[route.slice('/state/'.length)]?.(JSON.parse(body || '{}'));
        response.writeHead(answer ? 200 : 404, { 'content-type': 'application/json' }); response.end(JSON.stringify(answer ?? {}));
      });
      return;
    }
    const path = route.replace(/^\/$/, '/index.html');
    let body;
    try { body = readFileSync(join(out, path)); } catch { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', ...(path === '/logo.png' ? { 'access-control-allow-origin': '*' } : {}) }); response.end(body);
  });
  // the desktop is 127.0.0.1; framed applications come from localhost, a second origin on the same server
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => server?.close());

async function host(page, query, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(`${origin}/?${query}`);
  await page.waitForFunction(() => window.harness);
}
/** After an application failed, the rest of the desktop goes on: a screen opens from the dock, and Settings opens with its sections. */
async function desktopWorks(page) {
  await page.locator('.tos-dock-item[data-module="screen-1"]').click();
  await expect(page.locator('.tos-window[data-module="screen-1"] .screen')).toHaveText('Screen 1');
  await page.evaluate(() => window.harness.desktop.open('settings'));
  await expect(page.locator('.tos-window[data-module="settings"] .tos-settings-nav button').first()).toBeVisible();
}
const dockBox = (page) => page.locator('.tos-dock').evaluate(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, width: innerWidth }; });

for (const viewport of [{ width: 390, height: 844 }, { width: 760, height: 640 }]) {
  test(`at ${viewport.width}×${viewport.height} the dock fits and every screen opens from it by pointer and keyboard`, async ({ page }) => {
    await host(page, 'modules=16&compact=760', viewport);
    const box = await dockBox(page);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(box.width);
    const tiles = page.locator('.tos-dock-item[data-module]');
    await expect(tiles).toHaveCount(16);
    // the last screen by pointer, the first by keyboard
    await tiles.last().scrollIntoViewIfNeeded();
    await tiles.last().click();
    await expect(page.locator('.tos-window[data-module="screen-16"]')).toBeVisible();
    const reachFirst = async () => {
      const handle = page.locator('.tos-dock-handle');
      if (await handle.isVisible()) { await handle.focus(); await page.keyboard.press('Enter'); }
      else await tiles.first().focus();
      await expect(tiles.first()).toBeFocused();
    };
    await reachFirst();
    await page.keyboard.press('Enter');
    const first = page.locator('.tos-window[data-module="screen-1"]');
    await expect(first).toBeVisible();
    await reachFirst();
    for (let i = 0; i < 15; i++) await page.keyboard.press('Tab');
    await expect(page.locator('.tos-dock-item[data-module="screen-16"]')).toBeFocused();
    const compact = viewport.width < 760;
    // measured at rest: the opening animation overshoots by design
    await expect(first).not.toHaveClass(/is-opening/);
    const rect = await first.evaluate(el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; });
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(viewport.width);
    if (compact) {
      // compact: maximized to the bottom, with the dock recalled above it
      await expect(first).toHaveClass(/is-maximized/);
      expect(await first.evaluate(el => el.offsetHeight)).toBe(viewport.height);
      await expect(page.locator('.tos-window:visible')).toHaveCount(1);
      await expect(first.locator('.tos-maximize')).toBeHidden();
    } else {
      await expect(page.locator('.tos-window:visible')).toHaveCount(2);
    }
  });
}

test('a large brand image keeps the mark within its bounds and the tiles in view; the tray stays at the dock\'s end on a phone', async ({ page }) => {
  await host(page, 'modules=16&brand=large', { width: 1280, height: 800 });
  const wide = await page.evaluate(() => {
    const dock = document.querySelector('.tos-dock'), mark = document.querySelector('.tos-dock-brand');
    return { mark: mark.getBoundingClientRect().width, scrolls: dock.scrollWidth > dock.clientWidth + 1 };
  });
  expect(wide.mark).toBeLessThanOrEqual(120);
  expect(wide.scrolls, 'sixteen screens and a brand fit a wide desktop without scrolling').toBe(false);
  await host(page, 'modules=16', { width: 390, height: 844 });
  for (const end of ['start', 'end']) {
    const seen = await page.evaluate((end) => {
      const dock = document.querySelector('.tos-dock');
      dock.scrollLeft = end === 'start' ? 0 : dock.scrollWidth;
      const d = dock.getBoundingClientRect(), m = document.querySelector('.tos-dock-mail').getBoundingClientRect();
      return { scrolls: dock.scrollWidth > dock.clientWidth + 1, inside: m.left >= d.left - 1 && m.right <= d.right + 1 };
    }, end);
    expect(seen.scrolls, 'the phone dock scrolls').toBe(true);
    expect(seen.inside, `the mail tile is in view with the dock scrolled to its ${end}`).toBe(true);
  }
  // the tiles scroll under the tray, and none shows through it
  const tray = await page.locator('.tos-dock-tray').evaluate(el => getComputedStyle(el).backgroundColor);
  expect(tray, 'the tray of a scrolling dock is opaque').toMatch(/^rgb\(/);
});

test('the host decides the tray: no mail tile, a brand mark first that takes no keyboard stop', async ({ page }) => {
  await host(page, 'modules=3&mail=0&brand=1', { width: 1280, height: 800 });
  await expect(page.locator('.tos-dock-mail')).toHaveCount(0);
  await expect(page.locator('.tos-dock-theme')).toHaveCount(1);
  const children = await page.locator('.tos-dock > *').evaluateAll(els => els.map(el => el.className));
  expect(children[0]).toBe('tos-dock-brand');
  await expect(page.getByRole('img', { name: 'Example shop' })).toBeVisible();
  const sent = await page.evaluate(() => { window.harness.kernel.sendMail('screen-1', { subject: 'Answer arrived' }); return window.harness.kernel.mail().map(m => m.subject); });
  expect(sent).toEqual(['Answer arrived']);
  await page.locator('.tos-dock-item').first().focus();
  expect(await page.evaluate(() => document.activeElement?.dataset.module)).toBe('screen-1');
  await page.locator('.tos').click({ button: 'right', position: { x: 600, y: 200 } });
  await expect(page.getByRole('menuitem', { name: 'Mail' })).toHaveCount(0);
});

test('a host restores a remembered layout in one step each: a window opens at its place, maximize is set not toggled, and the host hears each relayout', async ({ page }) => {
  await host(page, 'modules=3', { width: 1280, height: 800 });
  const out = await page.evaluate(() => {
    const { desktop } = window.harness;
    const events = [];
    const stop = desktop.subscribe(e => events.push(`${e.type}:${e.window}`));
    // one maximized window remembered at its own place, and one remembered minimized
    const a = desktop.open('screen-1', undefined, { x: 40, y: 30, width: 500, height: 360, maximized: true });
    const b = desktop.open('screen-2', undefined, { x: 300, y: 200, width: 420, height: 300, minimized: true });
    const s = desktop.state();
    const wa = s.windows.find(w => w.id === a), wb = s.windows.find(w => w.id === b);
    // asking for maximized twice is one change; restoring gives back the remembered place
    desktop.setMaximized(a, true); desktop.setMaximized(a, true);
    const maximizedEvents = events.filter(e => e.startsWith('maximized')).length;
    desktop.setMaximized(a, false);
    const restored = desktop.state().windows.find(w => w.id === a).rect;
    // without focus, a minimized window stays minimized
    desktop.setMaximized(b, true, { focus: false });
    const quiet = desktop.state().windows.find(w => w.id === b);
    // a window remembered maximized AND minimized: back from the dock it is maximized, and restores to its remembered size
    const c = desktop.open('screen-3', undefined, { x: 60, y: 50, width: 450, height: 320, maximized: true, minimized: true });
    desktop.focus(c);
    const back = desktop.state().windows.find(w => w.id === c);
    desktop.setMaximized(c, false);
    const cRestored = desktop.state().windows.find(w => w.id === c).rect;
    stop();
    return { wa, wb, focus: s.focus, maximizedEvents, restored, quiet: [quiet.maximized, quiet.minimized], back: [back.maximized, back.minimized], cRestored };
  });
  expect(out.back).toEqual([true, false]);
  expect(out.cRestored).toEqual({ x: 60, y: 50, w: 450, h: 320 });
  expect(out.wa.maximized).toBe(true);
  expect(out.wa.restore).toEqual({ x: 40, y: 30, w: 500, h: 360 });
  expect(out.wb.minimized).toBe(true);
  expect(out.wb.rect).toEqual({ x: 300, y: 200, w: 420, h: 300 });
  expect(out.focus).toBe(out.wa.id);
  expect(out.maximizedEvents).toBe(0); // it opened maximized: asking for maximized again, twice, changes nothing
  expect(out.restored).toEqual({ x: 40, y: 30, w: 500, h: 360 });
  expect(out.quiet).toEqual([true, true]);
  // the desktop fits its windows to a narrower page first, then tells the host
  await page.evaluate(() => { window.relayouts = []; window.harness.desktop.onRelayout(s => window.relayouts.push(s.viewport.w)); });
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect.poll(() => page.evaluate(() => window.relayouts.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.relayouts.at(-1))).toBeLessThanOrEqual(1000);
});

test("the host's window rules: a screen opens maximized on a wide desktop, Settings at its own size, and a restored window stays whole", async ({ page }) => {
  await host(page, 'modules=3&settings=1&rules=760', { width: 1280, height: 800 });
  const opened = await page.evaluate(() => {
    const { desktop } = window.harness;
    const screen = desktop.open('screen-1'), settings = desktop.open('settings');
    const s = desktop.state();
    return { screen: s.windows.find(w => w.id === screen).maximized, settings: s.windows.find(w => w.id === settings).maximized };
  });
  expect(opened).toEqual({ screen: true, settings: false });
  const placed = await page.evaluate(() => {
    const { desktop } = window.harness;
    // a remembered place wins over the rule; a drag past the edge leaves the whole window on the desktop
    const id = desktop.open('screen-2', undefined, { x: 100, y: 80, width: 1000, height: 500 });
    desktop.move(id, 5000, 5000);
    const s = desktop.state(), w = s.windows.find(x => x.id === id);
    return { id, maximized: w.maximized, right: w.rect.x + w.rect.w, bottom: w.rect.y + w.rect.h, viewport: s.viewport };
  });
  expect(placed.maximized).toBe(false);
  expect(placed.right).toBe(placed.viewport.w);
  expect(placed.bottom).toBe(placed.viewport.h);
  // a narrower page: the 1000-pixel window no longer fits and is maximized, keeping the size it restores to
  await page.setViewportSize({ width: 950, height: 800 });
  await expect.poll(() => page.evaluate((id) => window.harness.desktop.state().windows.find(w => w.id === id).maximized, placed.id)).toBe(true);
  const after = await page.evaluate((id) => window.harness.desktop.state().windows.find(w => w.id === id).restore, placed.id);
  expect([after.w, after.h]).toEqual([1000, 500]);
  // Settings (900 pixels), smaller than the page, stays restored and wholly on it
  const settings = await page.evaluate(() => { const s = window.harness.desktop.state(); const w = s.windows.find(x => x.module === 'settings'); return { maximized: w.maximized, right: w.rect.x + w.rect.w, width: s.viewport.w }; });
  expect(settings.maximized).toBe(false);
  expect(settings.right).toBeLessThanOrEqual(settings.width);
});

test('a page a shipped module mounts in its own window raises the window when used, and forwards the dock key', async ({ page }) => {
  await host(page, 'modules=2&page=1', { width: 1280, height: 800 });
  // the second window in front, moved clear of the page's button so the press reaches the page itself
  const ids = await page.evaluate(() => { const { desktop } = window.harness; const p = desktop.open('page'); const s = desktop.open('screen-1'); desktop.move(p, 20, 20); desktop.move(s, 600, 300); return { p, s }; });
  expect(await page.evaluate(() => window.harness.desktop.state().focus)).toBe(ids.s);
  // the desktop hears a same-origin page once it has loaded, as a person can only use it then
  await page.waitForFunction(() => document.querySelector('.tos-window[data-module="page"] iframe.own-page')?.contentDocument?.readyState === 'complete');
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 0)));
  const inside = page.frameLocator('.tos-window[data-module="page"] iframe.own-page').locator('button.inside');
  await inside.click();
  await expect.poll(() => page.evaluate(() => window.harness.desktop.state().focus)).toBe(ids.p);
  // Ctrl/⌘+K inside the page reaches the desktop: the dock takes the focus
  await inside.press('Control+k');
  await expect.poll(() => page.evaluate(() => document.activeElement?.classList.contains('tos-dock-item'))).toBe(true);
});

test('the host rebuilds the desktop from its events, and a screen hears when its window is hidden', async ({ page }) => {
  await host(page, 'modules=3', { width: 1280, height: 800 });
  await page.evaluate(() => {
    const { desktop } = window.harness;
    const a = desktop.open('screen-1'), b = desktop.open('screen-2');
    desktop.move(b, 120, 90);
    desktop.minimize(a);
    desktop.focus(a);
    desktop.maximize(b); desktop.maximize(b);
    desktop.close(b);
    desktop.open('screen-3');
  });
  const { rebuilt, state, types, visibility } = await page.evaluate(() => {
    const { desktop, events, visibility } = window.harness;
    const windows = new Map(); let focus = null;
    for (const e of events) {
      if (e.type === 'closed') windows.delete(e.window); else windows.set(e.window, e.state);
      if (e.type === 'focused') focus = e.window;
      if (e.type === 'closed' && focus === e.window) focus = null;
    }
    const s = desktop.state();
    if (s.focus && !windows.has(s.focus)) focus = null;
    return { rebuilt: { windows: [...windows.values()].sort((x, y) => x.id.localeCompare(y.id)), focus: s.focus ? focus ?? s.focus : null }, state: { windows: s.windows.sort((x, y) => x.id.localeCompare(y.id)), focus: s.focus }, types: [...new Set(events.map(e => e.type))].sort(), visibility };
  });
  expect(rebuilt.windows).toEqual(state.windows);
  expect(types).toEqual(['closed', 'focused', 'maximized', 'minimized', 'moved', 'opened', 'ready', 'restored']);
  // hidden while minimized, shown when focused, hidden again under the second window maximized above it, shown when that one is restored
  expect(visibility.w1).toEqual([true, false, true, false, true], 'the first screen was told each time it was hidden and shown again');
});

test('a host glyph renders in the dock, a title bar and a menu', async ({ page }) => {
  await host(page, 'modules=2', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('screen-1'));
  const masks = async (selector) => page.locator(selector).first().evaluate(el => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage);
  expect(await masks('.tos-dock-item[data-module="screen-1"] .tos-glyph')).toContain('data:image/svg+xml');
  expect(await masks('.tos-window[data-module="screen-1"] .tos-titlebar .tos-glyph')).toContain('data:image/svg+xml');
  await page.locator('.tos').click({ button: 'right', position: { x: 40, y: 40 } });
  expect(await masks('.tos-menu .tos-glyph[data-glyph="tag"]')).toContain('data:image/svg+xml');
});

test('a minified stylesheet keeps the glass, and a window is a region that opens with its animation once', async ({ page }) => {
  // windows, the dock, the mail, menus, the dock's folder panel, the install sheet and the notices' toasts
  expect(minified.match(/(?<!-webkit-)backdrop-filter:var\(--os-glass\)/g)?.length).toBe(7);
  await host(page, 'modules=2', { width: 1280, height: 800 });
  const id = await page.evaluate(() => window.harness.desktop.open('screen-1'));
  const win = page.locator(`.tos-window[data-window="${id}"]`);
  await expect(win).toHaveAttribute('role', 'region');
  await expect(win).not.toHaveClass(/is-opening/);
  expect(await win.evaluate(el => getComputedStyle(el).backdropFilter)).not.toBe('none');
  await page.evaluate((w) => { window.harness.desktop.maximize(w); window.harness.desktop.maximize(w); window.harness.desktop.minimize(w); window.harness.desktop.focus(w); }, id);
  expect(await win.evaluate(el => [el.classList.contains('is-opening'), el.getAnimations().length])).toEqual([false, 0]);
});

test('a framed application that never answers is reported, holds nothing open, and can be tried again', async ({ page }) => {
  await host(page, 'modules=1&framed=1&deadline=600&settings=1', { width: 1280, height: 800 });
  const id = await page.evaluate(() => window.harness.desktop.open('silent'));
  const win = page.locator(`.tos-window[data-window="${id}"]`);
  await expect(win.getByRole('alert')).toContainText('Silent did not answer');
  expect(await page.evaluate(() => window.harness.events.filter(e => e.module === 'silent').map(e => e.type))).toContain('failed');
  await win.getByRole('button', { name: 'Try again' }).click();
  await expect(win.getByRole('alert')).toHaveCount(0);
  await expect(win.getByRole('alert')).toContainText('Silent did not answer');
  expect(await page.evaluate(() => window.harness.events.filter(e => e.module === 'silent' && e.type === 'failed').length)).toBe(2);
  await desktopWorks(page);
});

test('a screen that throws while it mounts fails in its own window and leaves the desktop working', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await host(page, 'modules=2&broken=1&settings=1', { width: 1280, height: 800 });
  const windows = page.locator('.tos-window');
  await page.locator('.tos-dock-item[data-module="broken"]').click();
  const broken = page.locator('.tos-window[data-module="broken"]');
  await expect(broken).toContainText('Broken could not start: the labels service is down');
  await expect(broken.locator('.half'), 'the half-drawn content is replaced by the failure').toHaveCount(0);
  await expect(broken).not.toHaveClass(/is-loading/);
  const failed = () => page.evaluate(() => window.harness.events.filter(e => e.module === 'broken' && e.type === 'failed').length);
  expect(await failed()).toBe(1);
  // the rest of the desktop goes on: another screen opens beside it, by pointer and by keyboard
  await page.locator('.tos-dock-item[data-module="screen-1"]').click();
  await expect(page.locator('.tos-window[data-module="screen-1"] .screen')).toHaveText('Screen 1');
  await page.locator('.tos-dock-item[data-module="screen-2"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tos-window[data-module="screen-2"] .screen')).toHaveText('Screen 2');
  await expect(windows).toHaveCount(3);
  // the failed window comes to the front and closes like any other, and opening it again fails again in a window of its own
  await page.evaluate(() => window.harness.desktop.focus(window.harness.desktop.state().windows.find(w => w.module === 'broken').id));
  await broken.locator('[data-action="close"]').click();
  await expect(broken).toHaveCount(0);
  await expect(windows).toHaveCount(2);
  await page.locator('.tos-dock-item[data-module="broken"]').click();
  await expect(page.locator('.tos-window[data-module="broken"]')).toContainText('Broken could not start');
  expect(await failed()).toBe(2);
  await expect(page.locator('.tos-window[data-module="screen-1"] .screen')).toHaveText('Screen 1');
  // the fixture page itself is not framed (OS0402); the screen's own failure is never left uncaught
  expect(errors.filter(e => e.includes('labels service')), 'the failure is reported, never left uncaught').toEqual([]);
  await desktopWorks(page);
});

test('a view that fails after it started says so in its window, keeps what it showed, and leaves the desktop working', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await host(page, 'modules=2&flaky=1&settings=1', { width: 1280, height: 800 });
  const id = await page.evaluate(() => window.harness.desktop.open('flaky'));
  const win = page.locator(`.tos-window[data-window="${id}"]`);
  await expect(win.locator('.count')).toHaveText('Counted 0');
  await win.locator('.more').click();
  await expect(win.getByRole('alert')).toHaveText('Flaky could not update its view: the counter broke. What it shows may be out of date.');
  await expect(win.locator('.count'), 'the last frame stays').toHaveText('Counted 0');
  expect(await page.evaluate(() => window.harness.events.filter(e => e.module === 'flaky').map(e => e.type))).toContain('failed');
  expect(errors.filter(e => e.includes('counter broke')), 'never an uncaught error on the page').toEqual([]);
  await desktopWorks(page);
});

test('a manifest that does not validate is refused with its issues, and the desktop goes on', async ({ page }) => {
  await host(page, 'modules=2&settings=1', { width: 1280, height: 800 });
  const tiles = await page.locator('.tos-dock-item').count();
  const outcome = await page.evaluate(() => window.harness.kernel.install({ $module: '0.1', id: 'Not An Id', version: '1.0.0', title: { en: 'Odd' }, host: { kind: 'shipped', mount: 'odd' } }, 'suite'));
  expect(outcome.ok).toBe(false);
  expect(outcome.issues.map(i => [i.code, i.path])).toContainEqual(['OS0001', '/id']);
  await expect(page.locator('.tos-dock-item')).toHaveCount(tiles);
  await desktopWorks(page);
});

test('a provider whose port is refused is reported; its application and the desktop go on', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await host(page, 'modules=1&framed=1&settings=1', { width: 1280, height: 800 });
  // the kernel refuses the port Echo serves its contract on
  await page.evaluate(() => { window.harness.kernel.connectProvider = () => { throw Object.assign(new Error('the port is refused'), { code: 'OS0011' }); }; });
  const id = await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect.poll(() => page.evaluate((id) => window.harness.events.filter(e => e.window === id).map(e => e.type), id)).toContain('ready');
  const win = page.locator(`.tos-window[data-window="${id}"]`);
  await expect(win.locator('.tos-notice')).toHaveCount(0);
  const call = await page.evaluate(() => window.harness.kernel.call('shell', 'echo', 'echo.say', { text: 'hi' }));
  expect(call.ok, 'no provider answers for the refused port').toBe(false);
  expect(errors.filter(e => e.includes('port is refused')), 'reported, never left uncaught').toEqual([]);
  await desktopWorks(page);
});

test("the person reads and answers what the assistant asks to change, and a no is a refusal", async ({ page }) => {
  await host(page, 'modules=1&confirm=1&settings=1', { width: 1280, height: 800 });
  // the assistant asks; the call waits for the person
  await page.evaluate(() => { window.pending = window.harness.kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: -2 }); });
  const sheet = page.locator('.tos-confirm[role="alertdialog"]');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.tos-sheet-title')).toHaveText('The assistant asks to change something');
  await expect(sheet.locator('.tos-confirm-what')).toHaveText('In Stock: Change the stock of a product.');
  await expect(sheet.locator('.tos-confirm-fields dt')).toHaveText(['Product', 'Change']);
  await expect(sheet.locator('.tos-confirm-fields dd')).toHaveText(['oak-1', '-2']);
  // the keyboard starts on "Do not allow"; Tab stays in the sheet
  await expect(sheet.locator('[data-answer="no"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sheet.locator('[data-answer="yes"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sheet.locator('[data-answer="no"]')).toBeFocused();
  await sheet.locator('[data-answer="yes"]').click();
  await expect(sheet).toHaveCount(0);
  expect(await page.evaluate(() => window.pending)).toEqual({ ok: true, value: { done: true } });
  expect(await page.evaluate(() => window.harness.adjusted)).toEqual([{ sku: 'oak-1', by: -2 }]);
  // two asks wait their turn; Escape is a no, which nothing runs past
  await page.evaluate(() => {
    window.first = window.harness.kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'pine-2', by: 1 });
    window.second = window.harness.kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'elm-3', by: 4 });
  });
  await expect(sheet).toHaveCount(1);
  await expect(sheet.locator('.tos-confirm-fields dd').first()).toHaveText('pine-2');
  await page.keyboard.press('Escape');
  await expect(sheet.locator('.tos-confirm-fields dd').first()).toHaveText('elm-3');
  await sheet.locator('[data-answer="no"]').click();
  await expect(sheet).toHaveCount(0);
  const [first, second] = await page.evaluate(async () => [await window.first, await window.second]);
  expect([first.error.code, second.error.code]).toEqual(['OS0126', 'OS0126']);
  expect(await page.evaluate(() => window.harness.adjusted.length)).toBe(1);
  await desktopWorks(page);
});

test('a framed application hears who called it over the port the desktop hands each caller', async ({ page }) => {
  await host(page, 'modules=1&framed=1&callers=1', { width: 1280, height: 800 });
  const echo = await page.evaluate(() => window.harness.desktop.open('echo-app'));
  const body = page.frameLocator(`.tos-window[data-window="${echo}"] iframe`).locator('body');
  await expect(body).toHaveAttribute('data-joined', 'yes');
  const say = (caller) => page.evaluate(async (c) => (await window.harness.kernel.call(c, 'echo', 'echo.say', { text: 'hi' })).ok, caller);
  expect(await say('assistant')).toBe(true);
  expect(await say('shell')).toBe(true);
  expect(await say('assistant')).toBe(true);
  await expect(body).toHaveAttribute('data-callers', 'assistant,shell,assistant');
});

test('each window hears when it takes the focus and when another does, a shipped and a framed one alike', async ({ page }) => {
  await host(page, 'modules=1&framed=1', { width: 1280, height: 800 });
  const screen = await page.evaluate(() => window.harness.desktop.open('screen-1'));
  const echo = await page.evaluate(() => window.harness.desktop.open('echo-app'));
  const frame = page.frameLocator(`.tos-window[data-window="${echo}"] iframe`).locator('body');
  await expect(frame).toHaveAttribute('data-joined', 'yes');
  await expect(frame).toHaveAttribute('data-focused', 'true');
  // the screen opened focused and lost the focus to Echo
  await expect.poll(() => page.evaluate((id) => window.harness.focus[id], screen)).toEqual([true, false]);
  await page.evaluate((id) => window.harness.desktop.focus(id), screen);
  await expect.poll(() => page.evaluate((id) => window.harness.focus[id], screen)).toEqual([true, false, true]);
  await expect(frame).toHaveAttribute('data-focus', 'b');
  await page.evaluate((id) => window.harness.desktop.focus(id), echo);
  await expect(frame).toHaveAttribute('data-focus', 'bF');
  // minimizing the window in front gives the focus away: told once
  await page.evaluate((id) => window.harness.desktop.minimize(id), echo);
  await expect(frame).toHaveAttribute('data-focus', 'bFb');
  expect(await page.evaluate((id) => window.harness.contexts['screen-1'].focused === (window.harness.desktop.state().focus === id), screen)).toBe(true);
});

test('dock overlap follows both axes, dragging, resizing, minimization and a changing dock without moving a window', async ({ page }) => {
  await host(page, 'modules=2&rules=1400', { width: 1280, height: 800 });
  const dock = page.locator('.tos-dock'), handle = page.locator('.tos-dock-handle');
  const win = page.locator('.tos-window[data-module="screen-1"]');
  const id = await page.evaluate(() => window.harness.desktop.open('screen-1', undefined, { x: 0, y: 500, width: 360, height: 300 }));
  await expect(win).not.toHaveClass(/is-opening/);
  await expect(handle).toBeHidden();
  const rect = () => win.evaluate(el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
  expect(await rect()).toEqual([0, 500, 360, 300]);
  const drag = async (locator, dx, dy) => {
    const b = await locator.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 7 });
    await page.mouse.up();
  };
  await drag(win.locator('.tos-titlebar'), 460, 0);
  await expect(handle).toBeVisible();
  await expect(dock).toHaveCSS('opacity', '0');
  expect(await rect()).toEqual([460, 500, 360, 300]);
  await handle.click();
  await expect(dock).toHaveCSS('opacity', '1');
  expect(await rect()).toEqual([460, 500, 360, 300]);
  await drag(win.locator('.tos-titlebar'), 0, -100);
  await expect(handle).toBeHidden();
  await expect(dock).not.toHaveAttribute('inert', '');
  await drag(win.locator('[data-edge="s"]'), 0, 65);
  await expect(dock).toHaveAttribute('inert', '');
  expect(await rect()).toEqual([460, 400, 360, 365]);
  const other = await page.evaluate(() => window.harness.desktop.open('screen-2', undefined, { x: 30, y: 30, width: 350, height: 260 }));
  await expect(handle).toBeVisible();
  await page.evaluate(id => window.harness.desktop.minimize(id), id);
  await expect(handle).toBeHidden();
  await page.evaluate(id => window.harness.desktop.focus(id), id);
  await expect(handle).toBeVisible();
  await page.evaluate(id => window.harness.desktop.move(id, 0, 435), id);
  await expect(handle).toBeHidden();
  await dock.evaluate(el => { el.style.width = '900px'; });
  await expect(handle).toBeVisible();
  await dock.evaluate(el => el.style.removeProperty('width'));
  await expect(handle).toBeHidden();
  await page.evaluate(id => window.harness.desktop.maximize(id), other);
  await expect(handle).toBeVisible();
  await page.evaluate(id => window.harness.desktop.close(id), other);
  await expect(handle).toBeHidden();
});

test('the Dutch dock settings offer three modes, remember choices, and allow temporarily folding a floating dock', async ({ page }) => {
  await host(page, 'modules=2&settings=1&dock=1&lang=nl', { width: 1366, height: 860 });
  const dock = page.locator('.tos-dock'), handle = page.locator('.tos-dock-handle');
  const win = page.locator('.tos-window[data-module="settings"]');
  const choose = async () => {
    await page.evaluate(() => window.harness.desktop.open('settings', undefined, { x: 30, y: 24, width: 900, height: 600 }));
    await win.getByRole('button', { name: 'Hoofdmenu', exact: true }).click();
  };
  await choose();
  const options = win.locator('.tos-dock-hiding label');
  await expect(options.locator('strong')).toHaveText(['Op verzoek', 'Bij overlap (standaard)', 'Zwevend']);
  await expect(options.nth(1).locator('input')).toBeChecked();
  const area = () => page.locator('.tos-windows').evaluate(el => el.clientHeight);
  await options.first().click();
  await expect(handle).toBeVisible();
  expect(await area()).toBe(860);
  await page.evaluate(() => window.harness.kernel.flushState());
  await page.reload();
  await page.waitForFunction(() => window.harness);
  await expect(handle).toBeHidden(); // an empty desktop always has a launcher
  await choose();
  await expect(options.first().locator('input')).toBeChecked();
  await expect(handle).toBeVisible();
  await options.last().click();
  await expect(dock).not.toHaveAttribute('inert', '');
  await page.evaluate(() => { const d = window.harness.desktop; d.move(d.state().focus, 230, 260); });
  await expect(dock).toHaveCSS('opacity', '1');
  expect(await area()).toBe(860);
  expect(await win.evaluate(el => el.offsetTop + el.offsetHeight)).toBe(860);
  await dock.locator('.tos-dock-fold').click();
  await expect(handle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dock.locator('.tos-dock-item').first()).toBeFocused();
  await expect(handle).toBeHidden();
  await win.locator('.tos-maximize').click();
  await expect(handle).toBeVisible();
  await win.locator('.tos-maximize').click();
  await expect(handle).toBeHidden();
  await options.nth(1).click();
  await expect(handle).toBeVisible();
  await page.evaluate(() => window.harness.kernel.flushState());
  await page.reload();
  await page.waitForFunction(() => window.harness);
  await choose();
  await expect(options.nth(1).locator('input')).toBeChecked();
  await expect(handle).toBeHidden();
});

test('the hidden dock responds to touch and reduced motion without covering a bottom corner', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await host(page, 'modules=2&dir=rtl&rules=760', { width: 1024, height: 600 });
    await page.evaluate(() => window.harness.desktop.open('screen-1'));
    const handle = page.locator('.tos-dock-handle'), dock = page.locator('.tos-dock');
    await expect(handle).toBeVisible();
    await expect(dock).toHaveCSS('transition-duration', '0s');
    expect(await page.evaluate(() => Boolean(document.elementFromPoint(10, 598)?.closest('.tos-window')))).toBe(true);
    await handle.tap();
    await expect(dock).not.toHaveAttribute('inert', '');
    // Reselecting the current module consumes the recall, even with the same window id.
    await dock.locator('[data-module="screen-1"]').tap();
    await expect(handle).toBeVisible();
    await handle.focus();
    await page.keyboard.press('Control+k');
    await expect(dock.locator('.tos-dock-item').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(handle).toBeVisible();
    await handle.tap();
    await page.touchscreen.tap(240, 180);
    await expect(handle).toBeVisible();
    const box = await handle.boundingBox();
    await handle.dispatchEvent('pointerdown', { pointerId: 82, pointerType: 'touch', clientY: box.y + 4 });
    await handle.dispatchEvent('pointermove', { pointerId: 82, pointerType: 'touch', clientY: box.y - 24 });
    await expect(dock).not.toHaveAttribute('inert', '');
    const bounds = await dockBox(page);
    expect(Math.abs(bounds.left + bounds.right - bounds.width)).toBeLessThan(1);
  } finally { await context.close(); }
});

for (const direction of ['ltr', 'rtl']) test('a long list scrolls without moving a maximized desktop over its hidden dock in ' + direction, async ({ page }) => {
  await host(page, 'modules=2&till=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('till'));
  const desk = page.locator('.tos'), dock = page.locator('.tos-dock');
  const win = page.locator('.tos-window[data-module="till"]');
  await expect(desk).toHaveClass(/is-dock-away/);
  await expect(dock).toHaveCSS('opacity', '0');
  await desk.evaluate((el, dir) => { el.dir = dir; }, direction);
  await win.locator('.tos-content').evaluate(el => {
    const list = document.createElement('div');
    list.className = 'tall-list';
    list.style.cssText = 'block-size:100%; overflow:auto';
    for (let i = 0; i < 80; i++) {
      const row = document.createElement('button');
      row.textContent = 'Row ' + i;
      row.style.cssText = 'display:block; block-size:40px';
      list.append(row);
    }
    el.replaceChildren(list);
  });
  const last = win.locator('.tall-list button').last();
  await last.click();
  await last.focus();
  await expect(last).toBeFocused();
  await last.evaluate(el => el.scrollIntoView({ block: 'center' }));
  expect(await win.locator('.tall-list').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  // Scrolling into view can move even an overflow:hidden ancestor if the folded dock extends its scroll range.
  expect.soft(await desk.evaluate(el => el.scrollTop)).toBe(0);
  expect(await desk.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop; })).toBe(0);
  expect(await win.locator('.tos-titlebar').evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(0);
  await page.locator('.tos-dock-handle').hover();
  await expect(dock).toHaveCSS('opacity', '1');
  await expect(dock).not.toHaveAttribute('inert', '');
  const bounds = await dock.boundingBox();
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(800);
  expect(bounds.y).toBeGreaterThan(0);
});

test('a recalled dock waits for the person to leave and slides back after four idle seconds', async ({ page }) => {
  await host(page, 'modules=2&rules=760', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('screen-1'));
  const handle = page.locator('.tos-dock-handle'), dock = page.locator('.tos-dock');
  await handle.hover();
  await expect(dock).toHaveCSS('opacity', '1');
  await dock.locator('[data-module="screen-1"]').hover();
  await page.waitForTimeout(4200);
  await expect(dock).not.toHaveAttribute('inert', '');
  await page.mouse.move(55, 110);
  await expect(handle).toBeVisible({ timeout: 6500 });
  await expect(dock).toHaveCSS('opacity', '0');
  expect(await page.locator('.tos-window').evaluate(el => el.offsetHeight)).toBe(800);
});

test('a saved app preference still hides the dock only for a window that asks for the whole screen', async ({ page }) => {
  await host(page, 'modules=2&till=1&settings=1', { width: 1280, height: 800 });
  const desk = page.locator('.tos'), dock = page.locator('.tos-dock'), handle = page.locator('.tos-dock-handle');
  await page.evaluate(() => window.harness.kernel.setDockHiding('app'));
  // a maximized window that does not ask keeps the reserved strip, as before
  const screen = await page.evaluate(() => { const id = window.harness.desktop.open('screen-1'); window.harness.desktop.maximize(id); return id; });
  await expect(desk).not.toHaveClass(/is-dock-away/);
  await expect(handle).toBeHidden();
  // the till asks for the whole screen: it opens maximized in front, the dock goes, the window reaches the bottom of the screen
  const till = await page.evaluate(() => window.harness.desktop.open('till'));
  const win = page.locator(`.tos-window[data-window="${till}"]`);
  await expect(desk).toHaveClass(/is-dock-away/);
  await expect(dock).toHaveAttribute('inert', '');
  await expect.poll(() => win.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(800);
  // what the desktop reports for the till's window is its full height
  expect(await page.evaluate((id) => window.harness.events.filter(e => e.window === id).at(-1).state.rect.h, till)).toBe(800);
  // a small window over it (an assistant) leaves the screen as it is
  const small = await page.evaluate(() => window.harness.desktop.open('screen-2'));
  await expect(page.locator(`.tos-window[data-window="${small}"]`)).toBeVisible();
  await expect(desk).toHaveClass(/is-dock-away/);
  await page.evaluate((id) => window.harness.desktop.close(id), small);
  // the handle calls it; a tap back into the window sends it away
  await handle.click();
  await expect(desk).toHaveClass(/is-dock-called/);
  await expect(dock).not.toHaveAttribute('inert', '');
  await win.locator('.pay').click();
  await expect(desk).not.toHaveClass(/is-dock-called/);
  // the pointer resting on the bottom edge calls it too
  await page.mouse.move(640, 797);
  await expect(desk).toHaveClass(/is-dock-called/);
  await win.locator('.pay').click();
  await expect(desk).not.toHaveClass(/is-dock-called/);
  // the window's icon is a button while the dock is away: Enter calls it with the focus on its first tile, Escape sends it back
  const glyph = win.locator('.tos-titlebar > .tos-glyph');
  await expect(glyph).toHaveAttribute('role', 'button');
  await glyph.focus();
  await page.keyboard.press('Enter');
  await expect(desk).toHaveClass(/is-dock-called/);
  await expect(page.locator('.tos-dock-item').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(desk).not.toHaveClass(/is-dock-called/);
  await expect(glyph).toBeFocused();
  // A legacy setting is displayed while it is saved. A current choice replaces it.
  await page.evaluate(() => window.harness.kernel.setDockHiding('never'));
  await page.evaluate(() => window.harness.desktop.open('settings'));
  const settings = page.locator('.tos-window[data-module="settings"]');
  await settings.locator('[data-section="dock"]').click();
  await expect(settings.getByLabel('Never')).toBeChecked();
  expect(await page.evaluate(() => window.harness.kernel.dockHiding())).toBe('never');
  await page.evaluate((id) => window.harness.desktop.focus(id), till);
  await expect(desk).not.toHaveClass(/is-dock-away/);
  await page.evaluate(() => window.harness.kernel.setDockHiding('maximized'));
  await page.evaluate((id) => window.harness.desktop.focus(id), screen);
  await expect(desk).toHaveClass(/is-dock-away/);
});

test("a host turns the dock off while it starts, and nothing the dock draws turns it on again", async ({ page }) => {
  await host(page, 'modules=2&till=1', { width: 1280, height: 800 });
  const dock = page.locator('.tos-dock'), desk = page.locator('.tos');
  await page.evaluate(() => window.harness.kernel.setDockEnabled(false));
  await expect(dock).toHaveAttribute('inert', '');
  await expect(dock).toHaveAttribute('aria-disabled', 'true');
  // a full-screen window opens and closes: the dock goes away and comes back, still off
  const till = await page.evaluate(() => window.harness.desktop.open('till'));
  await expect(desk).toHaveClass(/is-dock-away/);
  await page.locator('.tos-dock-handle').click();
  await expect(desk).not.toHaveClass(/is-dock-called/);
  await page.evaluate((id) => window.harness.desktop.close(id), till);
  await expect(desk).not.toHaveClass(/is-dock-away/);
  await expect(dock).toHaveAttribute('inert', '');
  await expect(dock).toHaveAttribute('aria-disabled', 'true');
  // turned on, a tile opens its window
  await page.evaluate(() => window.harness.kernel.setDockEnabled(true));
  await expect(dock).not.toHaveAttribute('inert', '');
  await expect(dock).not.toHaveAttribute('aria-disabled', 'true');
  await page.locator('.tos-dock-item[data-module="screen-1"]').click();
  await expect(page.locator('.tos-window[data-module="screen-1"]')).toBeVisible();
});

test('dock counts follow a changed locale in mail, hidden icons and capped tiles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await host(page, 'modules=3&dock=1', { width: 1280, height: 800 });
  const tile = page.locator('.tos-dock [data-icon="screen-1"]');
  const mail = page.locator('.tos-dock-mail .tos-badge');
  const hidden = page.locator('.tos-dock-hidden .tos-badge');
  await page.evaluate(() => {
    const { desktop, kernel } = window.harness;
    desktop.setLocale({ locale: 'ar-EG', dir: 'rtl' });
    kernel.setBadge('screen-1', 99);
    kernel.sendMail('screen-1', { subject: 'Answer arrived' });
  });
  const badge = tile.locator('.tos-badge');
  await expect(badge).toHaveText('٩٩');
  await page.evaluate(() => window.harness.kernel.setBadge('screen-1', 100));
  await expect(badge).toHaveCSS('direction', 'ltr');
  const capped = await badge.textContent();
  const accessible = await tile.getAttribute('aria-label');
  const unread = await mail.textContent();
  await tile.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit the dock' }).click();
  await page.getByRole('button', { name: 'Hide Screen 3' }).click();
  expect({ capped, accessible, unread, hidden: await hidden.textContent() }).toEqual({
    capped: '٩٩+', accessible: 'Open Screen 1, ١٠٠ new', unread: '١', hidden: '١',
  });
  await page.evaluate(() => window.harness.desktop.setLocale({ locale: 'en-US', dir: 'ltr' }));
  await expect(mail).toHaveText('1');
  await expect(hidden).toHaveText('1');
  await page.locator('.tos-dock-done').click();
  await expect(badge).toHaveText('99+');
  await expect(tile).toHaveAttribute('aria-label', 'Open Screen 1, 100 new');
});

test('system counts follow the regional locale while input, names and query digits stay exact', async ({ page }) => {
  await host(page, 'modules=1&files=1&web=1&confirm=1&settings=1&lang=ar', { width: 1280, height: 800 });
  await page.evaluate(async () => {
    const { kernel, desktop, clearFiles } = window.harness;
    desktop.setLocale({ locale: 'ar-EG', dir: 'rtl' });
    await clearFiles();
    for (const name of ['note-01.txt', 'note-02.txt']) {
      await kernel.call('shell', 'tangle_os_files_browser', 'files.write', { name, data: btoa('hello'), type: 'text/plain' });
    }
    desktop.open('files');
  });
  const files = page.locator('.tos-window[data-module="files"]');
  await expect(files.locator('.tos-files-entry')).toHaveCount(2);
  await expect(files.locator('.tos-files-entry').first()).toContainText('note-01.txt');
  const items = await files.locator('.tos-files-status').textContent();

  await page.evaluate(() => window.harness.desktop.open('web'));
  const web = page.locator('.tos-window[data-module="web"]');
  const address = web.getByRole('textbox', { name: 'العنوان أو البحث' });
  await address.fill('alpha 42');
  await address.press('Enter');
  await expect(web.locator('.tos-web-result')).toHaveCount(2);
  const hits = await web.locator('.tos-web-status').textContent();

  await page.evaluate(() => {
    const extra = Object.fromEntries(Array.from({ length: 23 }, (_, i) => ['line' + i, 'line']));
    window.pending = window.harness.kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: -2, ...extra });
  });
  const fields = page.locator('.tos-confirm-fields dd');
  await expect(fields).toHaveCount(25);
  await expect(fields.first()).toHaveText('oak-1');
  const more = await fields.last().textContent();
  await page.keyboard.press('Escape');
  expect((await page.evaluate(() => window.pending)).error.code).toBe('OS0126');
  expect(await page.evaluate(() => window.harness.adjusted)).toEqual([]);

  await page.evaluate(() => window.harness.desktop.openSettings());
  await page.locator('.tos-settings-nav [data-section="access"]').click();
  const calls = await page.locator('.tos-access-item[data-module="stock"] .tos-access-ledger summary').textContent();
  expect({ items, hits, more, calls }).toEqual({
    items: 'عدد العناصر: ٢', hits: 'عدد النتائج لـ alpha 42: ٢', more: '١ أخرى', calls: 'الاستدعاءات الأخيرة (١)',
  });
});

test('a module with no window open tells the person: a count on its tile, a toast, and a notice kept until seen', async ({ page }) => {
  await host(page, 'modules=3&till=1', { width: 1280, height: 800 });
  await page.evaluate(() => { window.harness.kernel.setBadge('screen-2', 3); window.harness.kernel.notify('screen-2', { title: 'Ann wrote', body: 'Is the order ready?', screen: 'thread/ann' }); });
  const tile = page.locator('.tos-dock-item[data-module="screen-2"]');
  await expect(tile.locator('.tos-badge')).toHaveText('3');
  await expect(tile).toHaveAttribute('aria-label', 'Open Screen 2, 3 new');
  const toasts = page.locator('.tos-toasts');
  await expect(toasts).toHaveAttribute('aria-live', 'polite');
  await expect(toasts.locator('.tos-toast')).toContainText('Ann wrote');
  await expect(toasts.locator('.tos-toast')).toContainText('Is the order ready?');
  // kept in the mail panel until seen
  await page.locator('.tos-dock-mail').click();
  await expect(page.locator('.tos-mail .tos-notices')).toContainText('Ann wrote');
  await page.locator('.tos-dock-mail').click();
  // Open from the toast: the module's window opens and the notice is seen; its own count stays its own
  await toasts.locator('.tos-notice-open').click();
  await expect(page.locator('.tos-window[data-module="screen-2"]')).toBeVisible();
  // the notice named a screen: the window opens at it
  expect(await page.evaluate(() => window.harness.contexts['screen-2'].screen)).toBe('thread/ann');
  await expect.poll(() => page.evaluate(() => window.harness.kernel.notices().length)).toBe(0);
  await expect(toasts.locator('.tos-toast')).toHaveCount(0);
  await expect(tile.locator('.tos-badge')).toHaveText('3');
  // on a phone the toast stays on screen
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.harness.kernel.notify('screen-1', { title: 'Bob wrote' }));
  const toast = toasts.locator('.tos-toast');
  await expect(toast).toContainText('Bob wrote');
  const box = await toast.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await expect(page.locator('.tos-dock-item[data-module="screen-1"] .tos-badge')).toHaveClass(/is-dot/);
  // a module toasts once in ten seconds: a newer notice replaces the standing one quietly
  await page.evaluate(() => window.harness.kernel.notify('screen-1', { title: 'Bob wrote again' }));
  await expect(toast).toHaveCount(0);
  expect(await page.evaluate(() => window.harness.kernel.notices().map(n => n.title))).toEqual(['Bob wrote again']);
  // with the dock hidden behind a full-screen window, another module's notice still reaches the person, and Dismiss takes it away
  await page.evaluate(() => window.harness.desktop.open('till'));
  await expect(page.locator('.tos')).toHaveClass(/is-dock-away/);
  await page.evaluate(() => window.harness.kernel.notify('screen-3', { title: 'Stock low' }));
  await expect(toast).toContainText('Stock low');
  await expect(toast).toBeInViewport();
  await toast.locator('.tos-notice-dismiss').click();
  await expect.poll(() => page.evaluate(() => window.harness.kernel.notices().map(n => n.module))).toEqual(['screen-1']);
});

test("the host's own notices stack over the desktop, under a maximized window's controls and clear of the dock, quiet or urgent", async ({ page }) => {
  await host(page, 'modules=2&notices=1', { width: 1280, height: 800 });
  // a maximized window: its title bar spans the top of the desktop
  await page.evaluate(() => { const d = window.harness.desktop; d.maximize(d.open('screen-1')); });
  await page.evaluate(() => {
    const { notices, noticeLog } = window.harness;
    window.quietNotice = notices.show({ title: 'Screen 2 did not start', body: 'Try again, or ask your administrator.',
      actions: [{ label: 'Try again', run: () => noticeLog.push('retried') }, { label: 'Details', run: () => noticeLog.push('details'), keep: true }],
      onClose: (reason) => noticeLog.push(`quiet:${reason}`) });
    window.urgentNotice = notices.show({ tone: 'alert', title: 'Your session ends in 5 minutes', timeoutMs: 100, actions: [{ label: 'Stay signed in', run: () => noticeLog.push('stayed') }],
      onClose: (reason) => noticeLog.push(`urgent:${reason}`) });
  });
  const column = page.locator('.tos-toasts');
  const quiet = column.locator('.tos-host-notice[data-tone="status"]'), urgent = column.locator('.tos-host-notice[data-tone="alert"]');
  await expect(quiet).toContainText('Screen 2 did not start');
  // read when the reader is free (the column's polite region), the alert at once (an assertive region of its own)
  await expect(column).toHaveAttribute('aria-live', 'polite');
  await expect(page.locator('.tos-toasts [aria-live="assertive"] .tos-host-notice')).toHaveText(/Your session ends in 5 minutes/);
  // the maximized window's close button and the dock stay uncovered
  const bar = await page.locator('.tos-window[data-module="screen-1"] .tos-titlebar').boundingBox();
  const dock = await page.locator('.tos-dock').boundingBox();
  for (const notice of [quiet, urgent]) {
    const box = await notice.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(box.y + box.height).toBeLessThanOrEqual(dock.y);
  }
  // an action the host keeps the notice for, then one that takes it; nothing took focus
  await quiet.getByRole('button', { name: 'Details' }).click();
  await expect(quiet).toHaveCount(1);
  await quiet.getByRole('button', { name: 'Try again' }).click();
  await expect(quiet).toHaveCount(0);
  // the alert outlives its timeout, says what is left, and Escape dismisses it
  await page.waitForTimeout(300);
  await page.evaluate(() => window.urgentNotice.update({ title: 'Your session ends in 1 minute' }));
  await expect(urgent).toHaveText(/Your session ends in 1 minute/);
  await urgent.getByRole('button', { name: 'Stay signed in' }).focus();
  await page.keyboard.press('Escape');
  await expect(urgent).toHaveCount(0);
  // a quiet notice goes by itself after its time; one the person must answer has no Dismiss; the host clears the rest
  // (the pointer off the column, where a hover would hold a notice)
  await page.mouse.move(5, 400);
  await page.evaluate(() => {
    const { notices, noticeLog } = window.harness;
    notices.show({ title: 'Saved', timeoutMs: 200, onClose: (reason) => noticeLog.push(`saved:${reason}`) });
    notices.show({ title: 'Choose a store', dismissible: false, actions: [{ label: 'Choose', run: () => {} }], onClose: (reason) => noticeLog.push(`choose:${reason}`) });
  });
  await expect(column.locator('.tos-host-notice', { hasText: 'Choose a store' }).locator('.tos-notice-dismiss')).toHaveCount(0);
  await expect(column.locator('.tos-host-notice', { hasText: 'Saved' })).toHaveCount(0);
  await page.evaluate(() => window.harness.notices.clear());
  await expect(column.locator('.tos-host-notice')).toHaveCount(0);
  expect(await page.evaluate(() => window.harness.noticeLog)).toEqual(['details', 'retried', 'quiet:action', 'urgent:dismissed', 'saved:timeout', 'choose:host']);
  // the desktop's own notices still share the column
  await page.evaluate(() => window.harness.kernel.notify('screen-2', { title: 'Ann wrote' }));
  await expect(column.locator('.tos-toast')).toContainText('Ann wrote');
  // malformed notices are refused before anything is drawn
  expect(await page.evaluate(() => [
    () => window.harness.notices.show({ title: '' }),
    () => window.harness.notices.show({ title: 'x', tone: 'loud' }),
    () => window.harness.notices.show({ title: 'x', actions: [1, 2, 3].map(n => ({ label: `${n}`, run: () => {} })) }),
    () => window.harness.notices.show({ title: 'x', dismissible: false }),
  ].map(f => { try { f(); return 'drawn'; } catch (error) { return error instanceof TypeError ? 'refused' : String(error); } }))).toEqual(['refused', 'refused', 'refused', 'refused']);
});

test('a framed application that reloads connects again on fresh ports', async ({ page }) => {
  await host(page, 'modules=1&framed=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  const say = () => page.evaluate(async () => {
    for (let i = 0; i < 80; i++) {
      const r = await window.harness.kernel.call('shell', 'echo', 'echo.say', { text: 'hi' });
      if (r.ok) return r.value;
      await new Promise(res => setTimeout(res, 100));
    }
    return null;
  });
  expect(await say()).toEqual({ text: 'hi', loaded: 1 });
  await page.locator('.tos-window[data-module="echo-app"] iframe').evaluate(frame => { frame.src = frame.src; });
  await expect.poll(async () => page.evaluate(() => window.harness.events.filter(e => e.module === 'echo-app' && e.type === 'ready').length)).toBe(2);
  expect(await say()).toEqual({ text: 'hi', loaded: 2 });
});

const settingsWindow = (page) => page.locator('.tos-window[data-module="settings"]');

test("every application's settings are found in one place: from Settings, the window menu and the application itself", async ({ page }) => {
  await host(page, 'modules=2&framed=1&settings=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.openSettings());
  const settings = settingsWindow(page);
  const nav = settings.locator('.tos-settings-nav');
  // the host's sections, the desktop's own Applications and access, then each application's
  await expect(nav.locator('button')).toHaveText(['General', 'Dock', 'Applications and access', 'Screen 1', 'Echo', 'Notes']);
  await expect(nav.locator('.tos-settings-group')).toHaveText('Applications');
  await settings.getByRole('searchbox', { name: 'Search settings' }).fill('labels');
  await expect(nav.locator('button')).toHaveText(['Screen 1']);
  await settings.getByRole('searchbox', { name: 'Search settings' }).fill('');
  // the window menu offers Settings for an application that declares them
  await page.evaluate(() => { window.harness.desktop.close(window.harness.desktop.state().windows.find(w => w.module === 'settings').id); window.harness.desktop.open('screen-1'); });
  await page.locator('.tos-window[data-module="screen-1"] .tos-titlebar').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(settings.locator('.tos-settings-pane h2.screen-settings')).toHaveText('Screen 1 settings');
  await expect(settings.locator('[data-section="module:screen-1"]')).toHaveAttribute('aria-current', 'page');
  // the pane says whose section it shows, as a window's root does, so a host can scope a module's stylesheet
  await expect(settings.locator('.tos-settings-pane')).toHaveAttribute('data-module', 'screen-1');
  // and the application opens its own section itself, with no grant
  await settings.locator('[data-section="general"]').click();
  // a host's own section is the host's: its node is the one the host's mount is handed
  await expect(settings.locator('.tos-settings-pane')).not.toHaveAttribute('data-module', /./);
  await page.evaluate(() => window.harness.contexts['screen-1'].openSettings());
  await expect(settings.locator('[data-section="module:screen-1"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.tos-window[data-module="settings"]')).toHaveCount(1, 'one Settings window, not one per application');
});

test('a host gathers its settings in groups: one open at a time, the one shown open by itself, a search through all of them', async ({ page }) => {
  await host(page, 'modules=2&framed=1&settings=1&groups=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.openSettings());
  const settings = settingsWindow(page), nav = settings.locator('.tos-settings-nav');
  const folds = nav.locator('.tos-settings-fold'), inSight = nav.locator('[data-section]:visible');
  // a group without a section the person has is not shown; what no group names stays below them, as it was
  await expect(folds).toHaveText(['For me', 'Work']);
  await expect(folds.first()).toHaveAttribute('aria-expanded', 'true');
  await expect(inSight).toHaveText(['Dock', 'General', 'Applications and access', 'Echo']);
  // by keyboard: the other opens, the first closes, the focus and the section shown stay
  await folds.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(inSight).toHaveText(['Notes', 'Screen 1', 'Applications and access', 'Echo']);
  await expect(folds.nth(1)).toBeFocused();
  await expect(folds.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(settings.locator('.tos-settings-pane')).toHaveAttribute('data-showing', 'general');
  await expect(folds.first()).toHaveAttribute('data-current', '');
  await page.keyboard.press('Space');
  await expect(inSight).toHaveText(['Applications and access', 'Echo']);
  // asked for from elsewhere, a section's group opens; pressed in the list, it keeps the focus
  await page.evaluate(() => window.harness.desktop.openSettings('screen-1'));
  await expect(nav.locator('[data-section="module:screen-1"]')).toBeVisible();
  await expect(nav.locator('[data-section="module:screen-1"]')).toHaveAttribute('aria-current', 'page');
  await nav.locator('[data-section="module:notes-doc"]').click();
  await expect(nav.locator('[data-section="module:notes-doc"]')).toBeFocused();
  // a search finds what a closed group holds, under the group's name
  const search = settings.getByRole('searchbox', { name: 'Search settings' });
  await search.fill('name');
  await expect(nav.locator('button')).toHaveText(['General']);
  await expect(nav.locator('.tos-settings-group')).toHaveText(['For me']);
  await nav.getByRole('button', { name: 'General' }).click();
  await search.fill('');
  await expect(folds.first()).toHaveAttribute('aria-expanded', 'true');
  expect(await nav.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);

  // in a narrow window the groups wrap and the open one's sections stand below them
  await page.evaluate(() => { const d = window.harness.desktop; d.close(d.state().windows.find(w => w.module === 'settings').id); });
  await page.setViewportSize({ width: 390, height: 780 });
  await page.evaluate(() => window.harness.desktop.openSettings());
  await expect(folds).toHaveCount(2);
  const boxes = await Promise.all([folds.first(), folds.nth(1), nav.locator('[data-section="general"]')].map(one => one.boundingBox()));
  expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(2);
  expect(boxes[2].y).toBeGreaterThanOrEqual(boxes[0].y + boxes[0].height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a short list of settings stays plain, whatever its groups', async ({ page }) => {
  await host(page, 'modules=2&framed=1&settings=1&groups=7', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.openSettings());
  const nav = settingsWindow(page).locator('.tos-settings-nav');
  await expect(nav.locator('button')).toHaveText(['General', 'Dock', 'Applications and access', 'Screen 1', 'Echo', 'Notes']);
  await expect(nav.locator('.tos-settings-fold')).toHaveCount(0);
});

test("an application's settings page joins from its own origin without taking the application's contract", async ({ page }) => {
  await host(page, 'modules=1&framed=1&settings=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.openSettings('echo-app'));
  const frame = settingsWindow(page).frameLocator('iframe.tos-settings-frame');
  await expect(frame.locator('body')).toHaveAttribute('data-joined', 'yes');
  const outcome = await page.evaluate(() => window.harness.kernel.call('shell', 'echo', 'echo.say', { text: 'hi' }));
  expect(outcome.ok).toBe(false);
  expect(outcome.error.code).toBe('OS0102');
});

test("a document module's settings are a form whose values the desktop keeps, checked against its schema", async ({ page }) => {
  await host(page, 'modules=1&settings=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.openSettings('notes-doc'));
  const settings = settingsWindow(page);
  await settings.getByLabel('Greeting').fill('Good morning');
  await expect.poll(() => page.evaluate(() => window.harness.kernel.settings('notes-doc'))).toEqual({ greeting: 'Good morning' });
  await expect(settings.locator('.tos-settings-status')).toHaveText('Saved.');
  await settings.getByLabel('Count').fill('99');
  await expect(settings.locator('.tos-settings-status')).toContainText('Not saved');
  expect(await page.evaluate(() => window.harness.kernel.settings('notes-doc'))).toEqual({ greeting: 'Good morning' });
});

test('an application built on the 0.49.2 release still joins this desktop and serves its contract', async ({ page }) => {
  await host(page, 'modules=1&framed=1&settings=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('old-echo'));
  await expect.poll(() => page.evaluate(async () => (await window.harness.kernel.call('shell', 'echo_old', 'echo.say', { text: 'hi' })).value ?? null)).toEqual({ text: 'hi', from: '0.49.2' });
  expect(await page.evaluate(() => window.harness.events.filter(e => e.module === 'old-echo').map(e => e.type))).toContain('ready');
});

test('the person decides an application\'s proposals in the mail; the decision goes back to it, refusals and closed applications stay pending', async ({ page }) => {
  await host(page, 'modules=1&framed=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect.poll(() => page.evaluate(() => window.harness.kernel.mail().filter(m => m.proposal).length)).toBe(2);
  await expect(page.locator('.tos-dock-mail .tos-badge')).toHaveText('2');
  await page.locator('.tos-dock-mail').click();
  const panel = page.locator('.tos-mail');
  await expect(panel.locator('.tos-mail-group')).toHaveText('To decide');
  const first = panel.locator('[data-proposal="echo-1"]');
  await expect(first).toContainText('Send the echo');
  await expect(first.getByRole('link', { name: 'The call' })).toHaveAttribute('href', 'https://example.com/call');
  await first.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => page.evaluate(() => window.harness.kernel.mail().find(m => m.proposal?.id === 'echo-1').proposal.status)).toBe('accepted');
  await expect(page.locator('.tos-window[data-module="echo-app"] iframe').contentFrame().locator('body')).toHaveAttribute('data-decided', 'echo-1:accept');
  const second = panel.locator('[data-proposal="echo-2"]');
  await second.getByRole('button', { name: 'Accept' }).click();
  await expect(second.getByRole('alert')).toHaveText('Not done: the echo moved');
  await expect(page.locator('.tos-dock-mail .tos-badge')).toHaveText('1');
  await page.evaluate(() => window.harness.desktop.close(window.harness.desktop.state().windows.find(w => w.module === 'echo-app').id));
  await panel.locator('[data-proposal="echo-2"]').getByRole('button', { name: 'Reject' }).click();
  await expect(panel.locator('[data-proposal="echo-2"]').getByRole('alert')).toHaveText('Echo is not running. Open it, then decide again.');
  expect(await page.evaluate(() => window.harness.kernel.mail().find(m => m.proposal?.id === 'echo-2').proposal.status)).toBe('pending');
});

// ── header bars ───────────────────────────────────────────────────────────
const echoWindow = (page) => page.locator('.tos-window[data-module="echo-app"]');
const echoFrame = (page) => page.frameLocator('.tos-window[data-module="echo-app"] iframe');
const used = async (page) => JSON.parse(await echoFrame(page).locator('body').getAttribute('data-used') ?? '[]');
async function openEcho(page, query, viewport) {
  await host(page, `modules=2&framed=1&header=1${query}`, viewport);
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect(echoWindow(page).locator('.tos-titlebar').getByRole('tab', { name: 'Calls' })).toHaveAttribute('aria-selected', 'true');
  return echoWindow(page).locator('.tos-titlebar');
}

test("a framed application's header bar is drawn by the desktop and used by the person and the assistant down one path", async ({ page }) => {
  const bar = await openEcho(page, '', { width: 1280, height: 800 });
  // tabs by pointer and keyboard; the application sets the header again and the desktop keeps up
  await bar.getByRole('tab', { name: 'Replies' }).click();
  await expect(bar.getByRole('tab', { name: 'Replies' })).toHaveAttribute('aria-selected', 'true');
  await bar.getByRole('tab', { name: 'Replies' }).press('ArrowRight');
  await expect(bar.getByRole('tab', { name: 'Archive' })).toHaveAttribute('aria-selected', 'true');
  await expect(bar.getByRole('tab', { name: 'Archive' })).toBeFocused();
  await bar.getByRole('button', { name: 'Pin' }).click();
  await expect(bar.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'true');
  // typing in the search: no drag, no maximize, and the text reaches the application
  const before = await page.evaluate(() => window.harness.desktop.state().windows.find(w => w.module === 'echo-app').rect);
  const search = bar.getByRole('searchbox', { name: 'Search echoes' });
  await search.dblclick();
  await search.fill('hello');
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-found', 'hello');
  // a search that shrank to its icon opens across the bar while it has focus, and closes when the person moves on
  await search.blur();
  const after = await page.evaluate(() => window.harness.desktop.state().windows.find(w => w.module === 'echo-app'));
  expect([after.rect, after.maximized]).toEqual([before, false]);
  // a menu with a shortcut hint
  await bar.getByRole('button', { name: 'Echo menu' }).click();
  await expect(page.getByRole('menuitem', { name: /Export/ })).toContainText('Ctrl+E');
  await page.getByRole('menuitem', { name: /Export/ }).click();
  await expect(bar.getByRole('button', { name: 'Echo menu' })).toHaveAttribute('aria-expanded', 'false');
  // each use crosses into the framed page over its port: wait for the last one to land
  await expect.poll(async () => (await used(page)).length).toBe(5);
  expect((await used(page)).map(u => [u.item, u.value, u.by])).toEqual([
    ['view', 'replies', 'person'], ['view', 'archive', 'person'], ['pin', true, 'person'], ['find', 'hello', 'person'], ['more', 'export', 'person'],
  ]);

  // the assistant reads the same bar, without what the application kept from it, and uses it the same way
  const id = await page.evaluate(() => window.harness.desktop.state().windows.find(w => w.module === 'echo-app').id);
  const listed = await page.evaluate(() => window.harness.kernel.call('assistant', 'tangle_os_header', 'header.list', {}));
  expect(listed.value.windows.map(w => w.window)).toEqual([id]);
  expect(JSON.stringify(listed.value)).not.toContain('clear');
  expect((await page.evaluate((target) => window.harness.kernel.call('assistant', 'tangle_os_header', 'header.activate', { window: target, item: 'view', value: 'calls' }), id)).ok).toBe(true);
  await expect(bar.getByRole('tab', { name: 'Calls' })).toHaveAttribute('aria-selected', 'true');
  await expect(bar.locator('.tos-hb-tabs')).toHaveClass(/is-used/);
  await expect.poll(async () => (await used(page)).length).toBe(6);
  const kept = await page.evaluate((target) => window.harness.kernel.call('assistant', 'tangle_os_header', 'header.activate', { window: target, item: 'more', value: 'clear' }), id);
  expect(kept.error.code).toBe('OS0115');
  expect((await used(page)).at(-1)).toEqual({ item: 'view', value: 'calls', by: 'assistant' });
  // every use, the person's included, is in the ledger
  const ledger = await page.evaluate(() => window.harness.kernel.ledger().filter(l => l.contract === 'tangle_os_header').map(l => l.caller));
  expect(ledger.filter(c => c === 'shell').length).toBe(5);

  // a reload draws no stale bar: the reloaded application starts over on its own state
  await bar.getByRole('tab', { name: 'Replies' }).click();
  await expect(bar.getByRole('tab', { name: 'Replies' })).toHaveAttribute('aria-selected', 'true');
  await page.evaluate((target) => { document.querySelector(`.tos-window[data-window="${target}"] iframe`).src += ''; }, id);
  await expect(bar.getByRole('tab', { name: 'Calls' })).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: test.info().outputPath('header-wide.png') });
});

test('a narrow window keeps what fits and moves the rest into "more", mirrored right to left', async ({ page }) => {
  const bar = await openEcho(page, '&compact=760&dir=rtl', { width: 390, height: 844 });
  const more = bar.getByRole('button', { name: 'More' });
  await expect(more).toBeVisible();
  expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  // the tabs keep their room; the search shrinks to its icon and opens across the bar while it has focus
  await expect(bar.getByRole('tab', { name: 'Calls' })).toBeVisible();
  const search = bar.getByRole('searchbox', { name: 'Search echoes' });
  await expect(search).toHaveClass(/is-collapsed/);
  await search.focus();
  expect(await search.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(300);
  await search.blur();
  await more.click();
  const moved = await page.getByRole('menu').getByRole('menuitem').allTextContents();
  expect(moved.length).toBeGreaterThan(0);
  await page.getByRole('menu').getByRole('menuitem').first().click();
  await expect.poll(async () => (await used(page)).length).toBe(1);
  // right to left, the arrow keys follow the reading direction
  await bar.getByRole('tab', { name: 'Calls' }).press('ArrowLeft');
  await expect(bar.getByRole('tab', { name: 'Replies' })).toHaveAttribute('aria-selected', 'true');
  await page.screenshot({ path: test.info().outputPath('header-narrow-rtl.png') });
});

// ── the dock: launch entries, folders, edit mode ────────────────────────────
const dockLayout = (page) => page.evaluate(() => window.harness.kernel.dock());
const tiles = (page) => page.locator('.tos-dock').evaluate(el => [...el.querySelectorAll('[data-icon], [data-folder]')].filter(t => !t.closest('.tos-dock-folder-panel')).map(t => t.dataset.folder ? `[${t.title}]` : t.dataset.icon));

test("one page's screens arrive as launch entries in the folders its manifest names, and open at their screen", async ({ page }) => {
  await host(page, 'modules=2&dock=1', { width: 1280, height: 800 });
  expect(await tiles(page)).toEqual(['screen-1', 'screen-2', '[People]', '[Planning]', 'suite/home']);
  await page.locator('.tos-dock [data-folder="people"]').click();
  const panel = page.locator('.tos-dock-folder-panel');
  await expect(panel.getByRole('heading', { name: 'People' })).toBeVisible();
  await panel.getByRole('button', { name: 'Leave' }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator('.tos-window[data-module="suite"] .tos-content')).toHaveText('Suite: leave');
  // another entry of a running suite shows its screen in the same window
  await page.locator('.tos-dock [data-icon="suite/home"]').click();
  await expect(page.locator('.tos-window[data-module="suite"] .tos-content')).toHaveText('Suite: home');
  // the host opens the running singleton at an address: it comes to the front and hears it
  await page.evaluate(() => window.harness.desktop.minimize(window.harness.desktop.state().windows.find(w => w.module === 'suite').id));
  await page.evaluate(() => window.harness.desktop.open('suite', 'rota'));
  await expect(page.locator('.tos-window[data-module="suite"] .tos-content')).toHaveText('Suite: rota');
  await expect(page.locator('.tos-window[data-module="suite"]')).toBeVisible();
  expect(await page.evaluate(() => window.harness.desktop.state().windows.filter(w => w.module === 'suite').length)).toBe(1);
  await expect(page.locator('.tos-dock [data-folder="people"]')).toHaveClass(/is-running/);
});

test('in edit mode the person hides, shows, folds, takes out, renames and moves icons by menu and keyboard, and it is kept', async ({ page }) => {
  // without the wiggle: reduced motion marks movable tiles with an outline instead, and keeps them still to click
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await host(page, 'modules=3&dock=1', { width: 1280, height: 800 });
  await page.locator('.tos-dock [data-icon="screen-1"]').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit the dock' }).click();
  await expect(page.locator('.tos-dock')).toHaveClass(/is-editing/);
  // a tap in edit mode launches nothing
  await page.locator('.tos-dock [data-icon="screen-2"]').click();
  expect(await page.evaluate(() => window.harness.desktop.state().windows.length)).toBe(0);
  // hide by its badge, show from the hidden icons
  await page.getByRole('button', { name: 'Hide Screen 3' }).click();
  expect(await tiles(page)).not.toContain('screen-3');
  await page.getByRole('button', { name: 'Hidden icons' }).click();
  await page.getByRole('menuitem', { name: 'Show Screen 3' }).click();
  expect((await tiles(page)).at(-1)).toBe('screen-3');
  // a folder of two from the menu, renamed in its panel
  await page.locator('.tos-dock [data-icon="screen-1"]').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Make a folder with Screen 2' }).click();
  const folder = page.locator('.tos-dock [data-folder]').first();
  await folder.click();
  const name = page.getByRole('textbox', { name: 'Folder name' });
  await name.fill('Screens');
  await name.press('Enter');
  await expect(page.locator('.tos-dock [data-folder]').first()).toHaveAttribute('title', 'Screens');
  // take one out again from its panel: a folder of one dissolves
  await page.locator('.tos-dock-folder-panel [data-icon="screen-2"]').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Take out of the folder' }).click();
  expect(await tiles(page)).toEqual(['screen-1', '[People]', '[Planning]', 'suite/home', 'screen-3', 'screen-2']);
  // Alt with an arrow key moves the focused tile; Escape is done
  await page.locator('.tos-dock [data-icon="screen-2"]').focus();
  await page.keyboard.press('Alt+ArrowLeft');
  expect((await tiles(page)).slice(-2)).toEqual(['screen-2', 'screen-3']);
  await page.keyboard.press('Escape');
  await expect(page.locator('.tos-dock')).not.toHaveClass(/is-editing/);
  // the arrangement is the person's: a reload keeps it
  const kept = await dockLayout(page);
  await page.reload();
  await page.waitForFunction(() => window.harness);
  expect(await dockLayout(page)).toEqual(kept);
  expect(await tiles(page)).toEqual(['screen-1', '[People]', '[Planning]', 'suite/home', 'screen-2', 'screen-3']);
});

test('dragging one icon onto another makes a folder, and beside it moves it', async ({ page }) => {
  await host(page, 'modules=3&dock=1', { width: 1280, height: 800 });
  await page.evaluate(() => { const t = document.querySelector('.tos-dock [data-icon="screen-1"]'); t.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 1, clientY: 1 })); });
  await page.getByRole('menuitem', { name: 'Edit the dock' }).click();
  const drag = async (from, to, x) => {
    const a = await page.locator(`.tos-dock [data-icon="${from}"]`).boundingBox(), b = await page.locator(to).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2, { steps: 3 });
    await page.mouse.move(b.x + b.width * x, b.y + b.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(50);
  };
  await drag('screen-3', '.tos-dock [data-icon="screen-1"]', 0.5);
  expect((await tiles(page))[0]).toMatch(/^\[/);
  await drag('suite/home', '.tos-dock [data-folder]:first-of-type', 0.05);
  expect((await tiles(page))[0]).toBe('suite/home');
  await page.screenshot({ path: test.info().outputPath('dock-editing.png') });
});

test("the assistant's suggested dock waits in the inbox until the person accepts it", async ({ page }) => {
  await host(page, 'modules=2&dock=1', { width: 1280, height: 800 });
  const filed = await page.evaluate(async () => {
    const read = await window.harness.kernel.call('assistant', 'tangle_os_dock', 'dock.read', {});
    const layout = { ...read.value.layout, hidden: ['screen-2'] };
    return window.harness.kernel.call('assistant', 'tangle_os_dock', 'dock.suggest', { layout });
  });
  expect(filed.ok).toBe(true);
  expect(await tiles(page)).toContain('screen-2');
  await page.locator('.tos-dock-mail').click();
  const suggestion = page.locator('.tos-proposal', { hasText: 'A new arrangement of the dock' });
  await expect(suggestion).toContainText('Hides: Screen 2');
  await suggestion.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => tiles(page)).not.toContain('screen-2');
});

test("with a server, the person's dock follows them to another browser, and a change that cannot be saved says so", async ({ page, browser }) => {
  await host(page, 'modules=3&dock=1&state=server', { width: 1280, height: 800 });
  await page.waitForFunction(() => window.harness.kernel.stateStatus().status === 'ready');
  await page.evaluate(async () => {
    const { kernel } = window.harness;
    const layout = kernel.dockView().layout;
    kernel.setDock({ ...layout, items: [...layout.items].reverse() });
    await kernel.flushState();
  });
  const arranged = await tiles(page);
  // a fresh browser has none of this one's storage: what it shows came from the server
  const other = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const second = await other.newPage();
  await second.goto(`${origin}/?modules=3&dock=1&state=server`);
  await second.waitForFunction(() => window.harness?.kernel.stateStatus().status === 'ready');
  expect(await tiles(second)).toEqual(arranged);
  expect(repository.rows().map(r => [r.owner, r.key])).toEqual([['person:ann', 'dock']]);
  await other.close();
  // the server goes away: the change stays on screen, and the dock says it was not saved
  stateDown = true;
  try {
    await page.evaluate(() => { const { kernel } = window.harness; kernel.setDock({ ...kernel.dockView().layout, hidden: ['screen-1'] }); });
    await expect(page.locator('.tos-dock-state')).toBeVisible();
    expect(await tiles(page)).not.toContain('screen-1');
  } finally { stateDown = false; }
  await page.locator('.tos-dock-state').click();
  await expect(page.locator('.tos-dock-state')).toHaveCount(0);
  expect(repository.rows()[0].value.hidden).toEqual(['screen-1']);
});

test('a change made while the one before it is still on its way reaches the server when the page goes', async ({ page }) => {
  await host(page, 'modules=3&dock=1&state=server', { width: 1280, height: 800 });
  await page.waitForFunction(() => window.harness.kernel.stateStatus().status === 'ready');
  const hidden = () => repository.rows().find(r => r.key === 'dock')?.value.hidden;
  // the first save reaches the server, which takes its time to answer; the second change waits behind it
  const seen = savesSeen;
  holdNextSave = 1500;
  await page.evaluate(() => { const { kernel } = window.harness; kernel.setDock({ ...kernel.dockView().layout, hidden: ['screen-3'] }); });
  await expect.poll(() => savesSeen).toBeGreaterThan(seen);
  await page.evaluate(() => { const { kernel } = window.harness; kernel.setDock({ ...kernel.dockView().layout, hidden: ['screen-2'] }); });
  expect(await page.evaluate(() => window.harness.kernel.stateStatus().saving)).toBe(2);
  // the person leaves before the first answer: the page goes, and the newer arrangement is what the server keeps
  await page.goto(`${origin}/?modules=3&dock=1&state=server`);
  await expect.poll(hidden, { timeout: 5000 }).toEqual(['screen-2']);
  await page.waitForTimeout(1600);
  expect(hidden(), 'the first save, answered after the page went, did not overwrite it').toEqual(['screen-2']);
  await page.reload();
  await page.waitForFunction(() => window.harness.kernel.stateStatus().status === 'ready');
  expect(await tiles(page)).not.toContain('screen-2');
});

// ── Files ─────────────────────────────────────────────────────────────────
test('"This browser" answers the file location conformance suite in a real browser', async ({ page }) => {
  await host(page, 'modules=1', { width: 1280, height: 800 });
  expect((await page.evaluate(() => window.harness.conformOpfs())).length).toBe(14);
});

test("Files browses the person's own files and an application's, previews them safely, and keeps the assistant to reading", async ({ page }) => {
  await host(page, 'modules=1&framed=1&files=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.clearFiles());
  await page.evaluate(() => window.harness.desktop.open('files'));
  const win = page.locator('.tos-window[data-module="files"]');
  const bar = win.locator('.tos-titlebar');
  await expect(win.locator('.tos-files-location', { hasText: 'This browser' })).toHaveAttribute('aria-current', 'true');
  await expect(win.locator('.tos-files-status')).toHaveText('This folder is empty.');
  // a new folder, named in place
  await bar.getByRole('button', { name: 'New folder' }).click();
  const rename = win.getByRole('textbox', { name: 'Rename' });
  await rename.fill('Notes');
  await rename.press('Enter');
  await expect(win.locator('.tos-files-entry', { hasText: 'Notes' })).toHaveAttribute('data-kind', 'folder');
  // into it, and an upload from the person's computer
  await win.locator('.tos-files-entry', { hasText: 'Notes' }).dblclick();
  await expect(win.locator('.tos-files-crumbs')).toHaveText(/This browser\s*›\s*Notes/);
  const choosing = page.waitForEvent('filechooser');
  await bar.getByRole('button', { name: 'Files menu' }).click();
  await page.getByRole('menuitem', { name: 'Upload files…' }).click();
  await (await choosing).setFiles([{ name: 'plan.md', mimeType: 'text/markdown', buffer: Buffer.from('# Plan\n<img src=x onerror=alert(1)>\n') }]);
  await win.locator('.tos-files-entry', { hasText: 'plan.md' }).click();
  // a file never becomes the desktop's markup: no previewer here, so the text is text
  await expect(win.locator('.tos-files-text')).toContainText('<img src=x onerror=alert(1)>');
  expect(await win.locator('.tos-files-preview img').count()).toBe(0);
  // rename with F2, then delete after asking
  await win.locator('.tos-files-entry', { hasText: 'plan.md' }).press('F2');
  await win.getByRole('textbox', { name: 'Rename' }).fill('plan-v2.md');
  await win.getByRole('textbox', { name: 'Rename' }).press('Enter');
  await expect(win.locator('.tos-files-entry', { hasText: 'plan-v2.md' })).toBeVisible();
  await win.locator('.tos-files-entry', { hasText: 'plan-v2.md' }).click();
  await win.locator('.tos-files-actions').getByRole('button', { name: 'Delete' }).click();
  await win.locator('.tos-files-confirm').getByRole('button', { name: 'Delete' }).click();
  await expect(win.locator('.tos-files-status')).toHaveText('This folder is empty.');
  // up again by the breadcrumb
  await win.locator('.tos-files-crumb', { hasText: 'This browser' }).click();
  await expect(win.locator('.tos-files-entry', { hasText: 'Notes' })).toBeVisible();

  // an application's files, from its own origin: a text inline, an image at an address it signed
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await win.locator('.tos-files-location', { hasText: 'Echo files' }).click();
  await win.locator('.tos-files-entry', { hasText: 'hello.txt' }).click();
  await expect(win.locator('.tos-files-text')).toHaveText('hello, echo');
  await win.locator('.tos-files-entry', { hasText: 'logo.png' }).click();
  await expect.poll(() => win.locator('img.tos-files-image').evaluate(i => i.naturalWidth).catch(() => 0)).toBe(16);
  await expect(bar.getByRole('button', { name: 'New folder' })).toBeDisabled();

  // the assistant reads through tangle_os_files and never writes a location, even granted it by name
  const read = await page.evaluate(() => window.harness.kernel.call('assistant', 'tangle_os_files', 'files.read', { location: 'echo_files', id: 'hello' }));
  expect(read.value.text).toBe('hello, echo');
  const write = await page.evaluate(() => window.harness.kernel.call('assistant', 'tangle_os_files_browser', 'files.mkdir', { name: 'x' }));
  expect([write.ok, write.error?.code]).toEqual([false, 'OS0101']);
  await page.screenshot({ path: test.info().outputPath('files.png') });
});

test('a file opens in the application the person picks, starting it when it is not running', async ({ page }) => {
  await host(page, 'modules=1&framed=1&files=1', { width: 1280, height: 800 });
  await page.evaluate(async () => {
    await window.harness.clearFiles();
    await window.harness.kernel.call('shell', 'tangle_os_files_browser', 'files.write', { name: 'note.txt', data: btoa('hi echo'), type: 'text/plain' });
    window.harness.desktop.open('files');
  });
  const win = page.locator('.tos-window[data-module="files"]');
  await win.locator('.tos-files-entry', { hasText: 'note.txt' }).click();
  await win.locator('.tos-files-actions').getByRole('button', { name: 'Open in Echo' }).click();
  // Echo was not running: its window opened, it joined from its own origin, and then it got the file
  await expect(page.locator('.tos-window[data-module="echo-app"]')).toBeVisible();
  await expect(page.frameLocator('.tos-window[data-module="echo-app"] iframe').locator('body')).toHaveAttribute('data-opened', 'note.txt: hi echo');
  expect(await page.evaluate(() => window.harness.desktop.state().focus)).toBe(await page.evaluate(() => window.harness.desktop.state().windows.find(w => w.module === 'echo-app').id));
});

test('a paused run waits in the inbox as a form; the answer reaches its application, and a reload files it again', async ({ page }) => {
  await host(page, 'modules=1&framed=1&pause=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect.poll(() => page.evaluate(() => window.harness.kernel.mail().some(m => m.proposal?.id === 'echo-pause'))).toBe(true);
  await page.locator('.tos-dock-mail').click();
  const pause = page.locator('.tos-proposal', { hasText: 'How many crates for the weekly order?' });
  await expect(pause.locator('.tos-proposal-origin')).toHaveText('Proposed by the assistant');
  // a value the run's schema refuses is not sent
  await pause.getByLabel('Crates').fill('-2');
  await pause.getByRole('button', { name: 'Send' }).click();
  await expect(pause.getByRole('alert')).toContainText('Not sent');
  await pause.getByLabel('Crates').fill('12');
  await pause.getByLabel('Rush delivery').check();
  await pause.getByRole('button', { name: 'Send' }).click();
  await expect(page.frameLocator('.tos-window[data-module="echo-app"] iframe').locator('body')).toHaveAttribute('data-decided', 'echo-pause:answer:{"crates":12,"rush":true}');
  // the page reloads: the inbox lives as long as the page, and the application files what still waits
  await page.reload();
  await page.waitForFunction(() => window.harness);
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect.poll(() => page.evaluate(() => window.harness.kernel.mail().find(m => m.proposal?.id === 'echo-pause')?.proposal?.status)).toBe('pending');
});

test("two capabilities' proposals and pauses wait in one inbox, one filed with no window open, and no model client in the page", async ({ page }) => {
  await host(page, 'modules=1&framed=1&caps=1', { width: 1280, height: 800 });
  // no window is open: the host filed the paused run at boot
  expect(await page.evaluate(() => window.harness.desktop.state().windows.length)).toBe(0);
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect.poll(() => page.evaluate(() => window.harness.kernel.mail().filter(m => m.proposal?.status === 'pending').map(m => m.proposal.id).sort())).toEqual(['count-1', 'echo-1', 'echo-2', 'po-cola', 'weekly-order']);
  await page.locator('.tos-dock-mail').click();
  const mail = page.locator('.tos-mail');
  await expect(mail.locator('.tos-proposal', { hasText: 'Order 12 crates of cola' }).locator('.tos-proposal-roles')).toHaveText('For: buyer');
  await expect(mail.locator('.tos-proposal', { hasText: 'Count of shelf B differs by 3' }).locator('.tos-proposal-origin')).toHaveText('From an import');
  const pause = mail.locator('.tos-proposal', { hasText: 'How many crates of cola this week?' });
  await pause.getByLabel('Crates').fill('20');
  await pause.getByRole('button', { name: 'Send' }).click();
  await expect.poll(() => page.evaluate(() => window.harness.decided)).toEqual([{ id: 'weekly-order', kind: 'run.pause', decision: 'answer', revision: '0', response: { crates: 20 } }]);
  // the capability decides who may file: an import may not propose a purchase order
  const refused = await page.evaluate(() => window.harness.kernel.propose('screen-1', { id: 'po-import', kind: 'purchase.order', title: 'x', origin: 'import' }));
  expect(refused.error.code).toBe('OS0133');
  // the page that shows all this carries no model client
  const bundle = await (await page.request.get(`${origin}/main.js`)).text();
  expect(bundle).not.toContain('chat/completions');
  expect(bundle).not.toContain('createChatClient');
});

// ── the chrome in every language ───────────────────────────────────────────
/** Every text the desktop's own chrome shows now (its labels and titles too), outside the applications' own content. */
const chromeTexts = (page) => page.evaluate(() => {
  const out = new Set();
  const own = (el) => !el.closest('.tos-content') || el.closest('.tos-window[data-module="settings"], .tos-window[data-module="files"]');
  const walker = document.createTreeWalker(document.getElementById('desktop'), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim();
    if (text && own(node.parentElement) && node.parentElement.closest(':not([hidden])') && node.parentElement.checkVisibility?.() !== false) out.add(text);
  }
  for (const el of document.querySelectorAll('#desktop [aria-label], #desktop [title], #desktop [placeholder]')) if (own(el)) for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a)?.trim(); if (v) out.add(v); }
  return [...out];
});
/** Open what the chrome draws: the mail, a window's menu, Settings at Applications and access, and Files. */
async function everySurface(page) {
  await page.evaluate(() => { window.harness.desktop.open('screen-1'); window.harness.desktop.open('files'); window.harness.desktop.openSettings(); });
  await page.locator('.tos-settings-nav [data-section="access"]').click();
  await expect(page.locator('.tos-access')).toBeVisible();
  await page.locator('.tos-dock-mail').click();
  await expect(page.locator('.tos-mail')).toBeVisible();
}

test('the chrome writes no text outside its catalogue: a sentinel pack finds every other sentence', async ({ page }) => {
  await host(page, 'modules=2&framed=1&settings=1&files=1&lang=sentinel', { width: 1280, height: 800 });
  await everySurface(page);
  const texts = await chromeTexts(page);
  // named owners: the applications' titles, the host's own section, file names and counts
  const owned = new Set(await page.evaluate(() => [...window.harness.kernel.modules().flatMap(m => [m.title.en, ...(m.settings?.title ? [m.settings.title.en] : [])]), 'General']));
  const stray = texts.filter(t => !t.includes('⟦') && !owned.has(t) && !/^[\d\s.,:/()+−-]*$/.test(t));
  expect(stray).toEqual([]);
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.harness.desktop.focus(window.harness.desktop.state().windows.find(w => w.module === 'screen-1').id));
  await page.locator('.tos-window[data-module="screen-1"] .tos-titlebar').click({ button: 'right' });
  await expect(page.locator('.tos-menu')).toBeVisible();
  const menu = await chromeTexts(page);
  expect(menu.filter(t => !t.includes('⟦') && !owned.has(t) && !/^[\d\s.,:/()+−-]*$/.test(t))).toEqual([]);
});

for (const lang of ['ar', 'bn', 'de', 'es', 'et', 'fr', 'hi', 'hu', 'ja', 'ko', 'nl', 'pt', 'ru', 'ta', 'tr', 'ur', 'zh-TW']) {
  test(`the chrome in ${lang}: every sentence from its pack, no English left${lang === 'ar' || lang === 'ur' ? ', mirrored' : ''}`, async ({ page }) => {
    const file = lang === 'zh-TW' ? 'zh-tw' : lang;
    const pack = Object.values(await import(`../../components/os/src/messages/${file}.ts`))[0];
    const { osMessagesEn } = await import('../../components/os/src/messages.ts');
    await host(page, `modules=2&framed=1&settings=1&files=1&lang=${lang}`, { width: 1280, height: 800 });
    await everySurface(page);
    await expect(page.locator('#desktop')).toHaveAttribute('dir', lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr');
    await expect(page.locator('.tos-access-title')).toHaveText(pack['access/title']);
    await expect(page.locator('.tos-dock')).toHaveAttribute('aria-label', pack['dock/label']);
    const texts = new Set(await chromeTexts(page));
    // an English sentence the pack translated must not be on screen
    const english = Object.entries(osMessagesEn).filter(([k, v]) => pack[k] !== v && !v.includes('{') && v.length > 3).map(([, v]) => v);
    expect(english.filter(v => texts.has(v))).toEqual([]);
  });
}

test('an application registers a right-click menu, and asks for one per target; the desktop draws both and answers the choice', async ({ page }) => {
  await host(page, 'modules=2', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('screen-1'));
  const content = page.locator('.tos-window[data-module="screen-1"] .tos-content');
  const menu = page.locator('.tos-menu');
  // no menu registered: a right-click inside a window is the page's, the desktop draws nothing
  await content.locator('.screen').click({ button: 'right' });
  await expect(menu).toHaveCount(0);
  await page.keyboard.press('Escape');
  // the window's default menu, with a submenu
  await page.evaluate(() => {
    const context = window.harness.contexts['screen-1'];
    window.choices = [];
    context.setContextMenu([{ id: 'duplicate', label: 'Duplicate', hint: 'Ctrl+D' }, 'separator', { id: 'more', label: 'More', items: [{ id: 'archive', label: 'Archive' }] }]);
    context.onContextMenu((id) => window.choices.push(id));
  });
  await content.locator('.screen').click({ button: 'right' });
  await expect(menu.getByRole('menuitem')).toHaveText(['DuplicateCtrl+D', 'More›']);
  await expect(menu.getByRole('menuitem', { name: 'Duplicate' })).toBeFocused();
  await menu.getByRole('menuitem', { name: 'Duplicate' }).click();
  await expect(menu).toHaveCount(0);
  await content.locator('.screen').click({ button: 'right' });
  await menu.getByRole('menuitem', { name: 'More' }).click();
  await expect(menu.getByRole('menuitem')).toHaveText(['Back‹', 'Archive']);
  await menu.getByRole('menuitem', { name: 'Archive' }).click();
  expect(await page.evaluate(() => window.choices)).toEqual(['duplicate', 'archive']);
  // one target asks for its own menu; Escape dismisses it and answers null
  await page.evaluate(() => {
    const context = window.harness.contexts['screen-1'];
    const row = document.createElement('p'); row.className = 'row'; row.textContent = 'A row';
    row.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      context.menu([{ id: 'row-open', label: 'Open the row' }], { x: event.clientX, y: event.clientY }).then((id) => { window.rowChoice = id; });
    });
    document.querySelector('.tos-window[data-module="screen-1"] .tos-content').append(row);
  });
  await content.locator('.row').click({ button: 'right' });
  await expect(menu.getByRole('menuitem')).toHaveText(['Open the row']);
  await menu.getByRole('menuitem', { name: 'Open the row' }).click();
  await expect.poll(() => page.evaluate(() => window.rowChoice)).toBe('row-open');
  await content.locator('.row').click({ button: 'right' });
  await page.keyboard.press('Escape');
  await expect.poll(() => page.evaluate(() => window.rowChoice)).toBe(null);
  expect(await page.evaluate(() => window.choices), 'the row\'s own menu never shows the default one').toEqual(['duplicate', 'archive']);
  // a menu the desktop cannot draw as its own is refused with its code
  expect(await page.evaluate(() => { try { window.harness.contexts['screen-1'].setContextMenu([{ id: 'x', label: 'X', html: '<b>x</b>' }]); return 'set'; } catch (error) { return error.code; } })).toBe('OS0170');
});

test('a framed application\'s right-click menus are drawn by the desktop over the page, outside the frame', async ({ page }) => {
  await host(page, 'modules=2&framed=1&menu=1', { width: 1280, height: 800 });
  await page.evaluate(() => window.harness.desktop.open('echo-app'));
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-joined', 'yes');
  await expect(echoFrame(page).locator('.echo-row')).toBeVisible();
  const menu = page.locator('.tos-menu');
  // the default menu, anywhere else in the page; the menu sits where the pointer was
  const frameBox = await echoWindow(page).locator('iframe').boundingBox();
  await page.mouse.click(frameBox.x + 20, frameBox.y + 200, { button: 'right' });
  await expect(menu.getByRole('menuitem')).toHaveText(['Refresh echoes', 'More›']);
  const at = await menu.boundingBox();
  expect(Math.abs(at.x - (frameBox.x + 20)) < 40 && Math.abs(at.y - (frameBox.y + 200)) < 40, `menu at ${JSON.stringify(at)}`).toBe(true);
  await menu.getByRole('menuitem', { name: 'Refresh echoes' }).click();
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-menu', 'refresh');
  await page.mouse.click(frameBox.x + 20, frameBox.y + 200, { button: 'right' });
  await menu.getByRole('menuitem', { name: 'More' }).click();
  await menu.getByRole('menuitem', { name: 'Export echoes' }).click();
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-menu', 'export');
  // the row asks for its own
  await echoFrame(page).locator('.echo-row').click({ button: 'right' });
  await expect(menu.getByRole('menuitem')).toHaveText(['Open this echo', 'Delete this echoDel']);
  await menu.getByRole('menuitem', { name: 'Delete this echo' }).click();
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-row-menu', 'row-delete');
  await expect(echoFrame(page).locator('body')).toHaveAttribute('data-menu', 'export');
});

test('moving a window retains unrelated chrome and changing focus retains the dock', async ({ page }) => {
  await host(page, 'modules=5', { width: 1600, height: 1000 });
  await page.evaluate(() => { for (let i = 1; i <= 5; i++) window.harness.desktop.open(`screen-${i}`); });
  await expect(page.locator('.tos-window.is-opening')).toHaveCount(0);
  const result = await page.evaluate(async () => {
    const { desktop } = window.harness;
    const windows = desktop.state().windows, target = windows.at(-1);
    const others = [...document.querySelectorAll('.tos-window')].filter(el => el.dataset.module !== target.module);
    const observer = new MutationObserver(() => {});
    for (const el of others) observer.observe(el, { attributes: true, childList: true, subtree: true, characterData: true });
    const controls = others.map(el => el.querySelector('.tos-maximize'));
    const glyphs = controls.map(el => el.firstChild);
    const dock = [...document.querySelector('.tos-dock').children];
    const events = [];
    const off = desktop.subscribe(event => events.push(event));
    desktop.move(target.id, target.rect.x + 25, target.rect.y + 15);
    const unrelated = observer.takeRecords().length;
    observer.disconnect();
    const moved = desktop.state().windows.find(w => w.id === target.id);
    desktop.focus(windows[0].id);
    const dockRetained = dock.every((el, i) => document.querySelector('.tos-dock').children[i] === el);
    const chromeRetained = controls.every((el, i) => el.firstChild === glyphs[i]);
    off();
    return { unrelated, dockRetained, chromeRetained, x: moved.rect.x, expectedX: target.rect.x + 25,
      movedEvents: events.filter(event => event.type === 'moved').length,
      focus: desktop.state().focus, expectedFocus: windows[0].id };
  });
  expect(result.unrelated).toBe(0);
  expect(result.dockRetained).toBe(true);
  expect(result.chromeRetained).toBe(true);
  expect(result.x).toBe(result.expectedX);
  expect(result.movedEvents).toBe(1);
  expect(result.focus).toBe(result.expectedFocus);
});
