/**
 * The desktop's operations answer requests to this desktop only: a page of
 * any website reaching 127.0.0.1 by DNS rebinding (its own name as the Host)
 * or sending from its own origin is refused before an operation runs, so no
 * other site can start a chat or a report that spends on the person's key.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { foreignRequest } from '../../apps/desktop/src/server.ts';

describe('a request from somewhere other than this desktop', () => {
  it('is answered when addressed to this desktop, from its own page or from no page', () => {
    for (const host of ['127.0.0.1:4700', 'localhost:4700', '[::1]:4700', 'LOCALHOST:4700']) assert.equal(foreignRequest({ host }, 4700), null, host);
    assert.equal(foreignRequest({ host: '127.0.0.1:4700', origin: 'http://127.0.0.1:4700' }, 4700), null);
    assert.equal(foreignRequest({ host: '127.0.0.1:4700', origin: 'http://localhost:4700' }, 4700), null);
  });

  it('is refused when its Host is a rebound name, another port or missing', () => {
    for (const host of ['attacker.example:4700', 'attacker.example', '127.0.0.1:4701', '127.0.0.1', undefined]) {
      assert.equal(foreignRequest({ host }, 4700), 'the request is not addressed to this desktop', String(host));
    }
  });

  it('is refused when another site\'s page sends it', () => {
    for (const origin of ['https://attacker.example', 'http://127.0.0.1:4701', 'null', 'https://127.0.0.1:4700']) {
      assert.equal(foreignRequest({ host: '127.0.0.1:4700', origin }, 4700), 'the request comes from another site', origin);
    }
  });
});
