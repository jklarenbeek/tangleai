/**
 * Which browsers write the assistant's memory from several tabs at once: Chromium and Firefox, whose storage stays
 * coherent under Web Locks; not WebKit, where the site elects one writer tab (every browser on iOS and iPadOS is WebKit).
 */
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { coherentAcrossTabs } from '../../apps/pages/src/demos/storage-engine.ts';

const agent = (userAgent: string, platform = 'Linux x86_64', maxTouchPoints = 0) => ({ userAgent, platform, maxTouchPoints });

it('lets Chromium-family browsers and Firefox write from several tabs', () => {
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')), true);
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0', 'Win32')), true);
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0')), true);
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0', 'MacIntel')), true);
});

it('elects one writer tab in WebKit: Safari, and every browser on iOS and iPadOS', () => {
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 'MacIntel')), false);
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1', 'iPhone', 5)), false);
  // iPadOS reports a Mac, but with touch
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 'MacIntel', 5)), false);
  assert.equal(coherentAcrossTabs(agent('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Epiphany/605.1.15')), false);
});
