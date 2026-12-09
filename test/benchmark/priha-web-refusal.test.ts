/** The web gate fails when a scripted fetch replaces its required support with a denied page: one full PriHA build. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrihaReport, loadPrihaFixture, requirePrihaCapability } from '../../benchmark/lib/priha.ts';

const loaded = await loadPrihaFixture();
it('the web gate rejects an injected script that fetches a denied page in place of its required support', async () => {
    const changed = { ...loaded, webExecution: structuredClone(loaded.webExecution) };
    changed.webExecution.cases[0].script[1].reply.toolCalls![0].arguments = JSON.stringify({ url: 'https://outside.example/forged' });
    const result = await buildPrihaReport({ loaded: changed });
    assert.ok(result.web.failed > 0); assert.throws(() => requirePrihaCapability(result, 'web'), /requires.*booking/);
    assert.equal(result.web.rows[0].cases[0].recovered, 0); assert.equal(result.web.rows[0].cases[0].deniedRequests, 0);
});
