//@ts-check
// Several Tangle tabs write the assistant's memory at once where the browser's storage is coherent (Chromium and
// Firefox): each tab holds the ledger's owner lock shared, so an import, which asks for it alone, still sees the others.
import { test, expect } from './playwright.mjs';
test.use({ serviceWorkers: 'block' });

const held = (page) => page.evaluate(async () => (await navigator.locks.query()).held
  .filter(lock => lock.name.startsWith('ledger-owner:')).map(lock => lock.mode));

test('two desktop tabs both hold the memory as writers, and an exclusive claim is refused while both are open', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit elects one writer tab');
  const second = await context.newPage();
  for (const tab of [page, second]) { await tab.goto('/'); await tab.waitForFunction(() => !!window.tangleOs); }
  await expect.poll(() => held(page)).toEqual(['shared', 'shared']);
  // what an import asks for: the owner lock alone, only if no other tab holds it
  const claimed = await page.evaluate(() => navigator.locks.request('ledger-owner:tangle-ai-ledger', { ifAvailable: true }, lock => lock !== null));
  expect(claimed).toBe(false);
  await second.close();
  await expect.poll(() => held(page)).toEqual(['shared']);
});
