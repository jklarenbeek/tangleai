/** A capability gate fails when a fault is injected into the registered fixture: each case is one full PriHA build. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrihaReport, loadPrihaFixture, requirePrihaCapability, type PrihaAnswer } from '../../benchmark/lib/priha.ts';

const loaded = await loadPrihaFixture();
describe('PriHA capability gates under injected faults', () => {
    it('fails before capability acceptance when an oracle loses its evidence', async () => {
        const copy = structuredClone(loaded), answer = copy.fixture.scripts.find(s => s.kind === 'oracle')!.answer as PrihaAnswer;
        answer.claims[0].citations = [];
        const bad = await buildPrihaReport({ loaded: copy });
        assert.equal(bad.gate.passed, false);
        assert.throws(() => requirePrihaCapability(bad, 'instrument'), /gate failed/);
    });
    it('the optimizer capability fails when a registered proposal invents a user fact', async () => {
        const changed = structuredClone(loaded), conversation = changed.conversations.find(row => row.key === 'simple')!;
        conversation.optimizerScript[1].reply = { queries: [{ text: 'metformin reception', why: 'Bad control.', lanes: { local: true, web: true } }] };
        const failed = await buildPrihaReport({ loaded: changed });
        assert.ok(failed.optimizer.failed > 0); assert.throws(() => requirePrihaCapability(failed, 'optimizer'), /requires simple/);
        assert.equal(failed.optimizer.rows[1].cases.find(row => row.conversation === 'simple')!.outcome, 'failed');
    });
});
