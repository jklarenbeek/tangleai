/**
 * The Pages desktop's work surfaces (Studio, Playground, Flow, Data and the
 * Adventure) share one page host; a render that fails after boot is reported
 * through the window that surface is attached to, and only that window says
 * so. The failure is made real: every write the Adventure's renderer makes
 * into its own window throws once the test arms it, so its next frame fails
 * inside Jaren's runtime, which keeps the last frame and calls `onError`.
 */
import { test, expect } from './playwright.mjs';

test("one surface's failed render is said in its own window only, and the desktop goes on", async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.addInitScript(() => localStorage.setItem('tangle-os-welcomed', '1'));
  await page.goto('/');
  await page.waitForFunction(() => window.tangleOs?.kernel);
  await page.evaluate(() => { const d = window.tangleOs.desktop; d.open('playground'); d.open('adventure'); });
  const adventure = page.locator('.tos-window[data-module="adventure"]');
  const playground = page.locator('.tos-window[data-module="playground"]');
  await expect(adventure.locator('.tangle-game .game-start')).toBeVisible();
  await expect(playground.locator('.tos-content')).not.toBeEmpty();

  // arm: any DOM write inside the Adventure's window throws
  await page.evaluate(() => {
    const inside = (node) => {
      const el = node?.nodeType === 1 ? node : node?.parentNode;
      return !!el?.closest?.('.tos-surface-adventure');
    };
    const armed = { on: true };
    window.__armedFailure = armed;
    const guard = (proto, name) => {
      const original = proto[name];
      proto[name] = function (...args) {
        if (armed.on && inside(this)) throw new Error('the test broke the Adventure\'s renderer');
        return original.apply(this, args);
      };
    };
    for (const name of ['appendChild', 'insertBefore', 'replaceChild', 'removeChild']) guard(Node.prototype, name);
    for (const name of ['setAttribute', 'removeAttribute', 'replaceChildren', 'append', 'prepend', 'before', 'after', 'remove', 'replaceWith']) guard(Element.prototype, name);
    for (const [proto, prop] of [[Node.prototype, 'textContent'], [Node.prototype, 'nodeValue'], [CharacterData.prototype, 'data']]) {
      const d = Object.getOwnPropertyDescriptor(proto, prop);
      Object.defineProperty(proto, prop, { ...d, set(value) {
        if (armed.on && inside(this)) throw new Error('the test broke the Adventure\'s renderer');
        d.set.call(this, value);
      } });
    }
  });
  // the button's own click handler is the runtime's: it dispatches, and the frame after it fails
  await adventure.locator('.tangle-game .game-start').click();
  const failure = adventure.locator(':scope > .tos-window-failure');
  await expect(failure).toBeVisible();
  await expect(failure).toHaveAttribute('role', 'alert');
  await expect(failure).toContainText('Adventure');
  await expect(failure).toContainText("broke the Adventure's renderer");
  await expect(adventure).toHaveClass(/has-failure/);
  // what it last showed stays: the start screen
  await expect(adventure.locator('.tangle-game .game-start')).toBeVisible();
  // the other surface of the same host says nothing
  await expect(playground.locator('.tos-window-failure')).toHaveCount(0);
  await expect(playground).not.toHaveClass(/has-failure/);
  await expect(page.locator('.tos-window-failure')).toHaveCount(1);

  // disarmed, the desktop goes on: the Playground still answers, and a closed and reopened Adventure starts clean
  await page.evaluate(() => { window.__armedFailure.on = false; });
  await page.evaluate(() => window.tangleOs.desktop.focus(window.tangleOs.desktop.state().windows.find(w => w.module === 'playground').id));
  await expect(playground).toHaveClass(/is-focused/);
  await page.evaluate(() => { const d = window.tangleOs.desktop; const w = d.state().windows.find(x => x.module === 'adventure'); d.close(w.id); d.open('adventure'); });
  await expect(page.locator('.tos-window[data-module="adventure"] .tos-window-failure')).toHaveCount(0);
  await expect(page.locator('.tos-window[data-module="adventure"] .tangle-game')).toBeVisible();
  expect(errors.filter(m => /broke the Adventure/.test(m)), 'no uncaught page error').toEqual([]);
});
