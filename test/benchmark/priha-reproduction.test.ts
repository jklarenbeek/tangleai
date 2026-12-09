/**
 * The committed PriHA report is verified by reproducing it once (validation keeps
 * that reproduction for the process), and live plans read it without a build.
 * priha.test.ts holds the committed report equal to a fresh measurement.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { canonicalSha256 } from '@jarenjs/json/canonical';
import { groundingArtifacts } from '@tangleai/grounding';
import { createPrihaValidator, planPrihaLive, runPrihaLive, renderPrihaDocument, validatePrihaReport, reportIdOf, registrationIdOf, type PrihaReport } from '../../benchmark/lib/priha.ts';
import { readAiEnv } from '../../benchmark/lib/ai-env.ts';
import { readPrihaLiveReceipts } from '../../benchmark/lib/priha-live-records.ts';

const exec = promisify(execFile), validate = createPrihaValidator();
const report = JSON.parse(await readFile('benchmark/results/priha.json', 'utf8')) as PrihaReport;
describe('the committed PriHA report', () => {
    it('refuses a rehashed local score forgery through independent reproduction', async () => {
        const changed = structuredClone(report); changed.local.rows[0].metrics.childRecall = 0;
        changed.reportId = await reportIdOf(changed);
        await assert.rejects(validatePrihaReport(changed), /does not reproduce/);
    });
    it('refuses forged values even after the report is rehashed', async () => {
        await validatePrihaReport(report);
        const bad = structuredClone(report);
        bad.rows[0].metrics!.localRecall = 0;
        bad.reportId = await reportIdOf(bad);
        await assert.rejects(validatePrihaReport(bad), /does not reproduce/);
        const identity = structuredClone(report);
        identity.registration.control.sourceSha256 = 'a'.repeat(64);
        identity.registration.registrationId = await registrationIdOf(identity.registration);
        identity.live.plan.registrationId = identity.registration.registrationId;
        const { planId: _, ...payload } = identity.live.plan; identity.live.plan.planId = await canonicalSha256(payload);
        identity.reportId = await reportIdOf(identity);
        await assert.rejects(validatePrihaReport(identity), /does not reproduce/);
    });
});
it('live dry, skipped, mismatched and changed-source plans make zero transport calls', async () => {
    const env = readAiEnv({ OPENROUTER_AI_KEY: 'fake-priha-key', TANGLE_AI_MODEL: 'fixture/model', TANGLE_AI_MAX_CALLS: '1920' });
    let requests = 0; const fetch = async () => { requests++; throw Error('Unapproved request.'); };
    const plan = await planPrihaLive(report, env);
    assert.equal((await runPrihaLive(report, plan, { env, fetch })).authorization, 'dry-run');
    await assert.rejects(runPrihaLive(report, plan, { env, fetch, authorize: 'wrong' }), /does not match/);
    const empty = readAiEnv({}), skipped = await planPrihaLive(report, empty);
    assert.equal((await runPrihaLive(report, skipped, { env: empty, fetch, authorize: skipped.plan.planId })).authorization, 'skipped');
    const forged = structuredClone(plan); forged.plan.sourceSha256 = '0'.repeat(64);
    await assert.rejects(runPrihaLive(report, forged, { env, fetch, authorize: forged.plan.planId }), /source or fixture changed/);
    const captured = await planPrihaLive(report, env, { webLive: true, searxBase: 'https://search.fixture.invalid' });
    assert.equal(captured.plan.maxWebHttpRequests, 7200); assert.equal(captured.plan.maxWebBytes, 9600000);
    assert.notEqual(captured.plan.planId, plan.plan.planId); assert.equal(requests, 0);
    const first = await exec(process.execPath, ['benchmark/priha.ts', '--live'], { env: { PATH: process.env.PATH } });
    const second = await exec(process.execPath, ['benchmark/priha.ts', '--live'], { env: { PATH: process.env.PATH } });
    assert.equal(first.stdout, second.stdout); assert.match(first.stdout, /skipped: 0 physical requests/);
    assert.match(first.stdout, new RegExp(skipped.plan.planId));
});
it('exact live authorization executes every question through the real wire and host with an injected fake provider', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'priha-authorized-'));
    const env = readAiEnv({ OPENROUTER_AI_KEY: 'fake-priha-key', TANGLE_AI_MODEL: 'fixture/model', TANGLE_AI_MAX_CALLS: '1920' });
    const plan = await planPrihaLive(report, env, { webLive: true, searxBase: 'https://search.fixture.invalid' }); let requests = 0, webRequests = 0;
    const fetch: typeof globalThis.fetch = async (_url, init) => {
        requests++; const body = JSON.parse(String(init?.body));
        assert.equal(body.max_tokens, 1024); assert.equal(body.stream, false); assert.equal(body.reasoning.enabled, false);
        const artifact = groundingArtifacts.prompts.find(prompt => body.messages.some((message: { role: string; content: string }) =>
            message.role === 'system' && message.content.includes(prompt.role.instructions)));
        assert.ok(artifact);
        if (artifact.id === 'grounding-web-agent' && !body.messages.some((message: { role: string }) => message.role === 'tool'))
            return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '', tool_calls: [{ id: 'fixture-fetch', type: 'function',
                function: { name: 'web_fetch', arguments: JSON.stringify({ url: 'https://official.harbour.example/archive' }) } }] }, finish_reason: 'tool_calls' }],
                usage: { prompt_tokens: 2, completion_tokens: 1, total_tokens: 3 }, model: 'fixture/model' }), { headers: { 'content-type': 'application/json' } });
        const content = artifact.id === 'grounding-triage' ? { triage: 'simple', reason: 'Injected provider response.', requiredFields: [], intents: ['administrative-information'] }
            : artifact.id === 'grounding-plan' ? { queries: [{ text: 'Harbour administrative information', why: 'Injected provider response.', lanes: { local: true, web: true } }] }
            : artifact.id === 'grounding-web-sufficiency' ? { sufficient: false, missing: ['Evidence'], refinedQueries: [], reason: 'Injected provider response.' }
            : artifact.id === 'grounding-reconcile' ? { decisions: [] }
            : artifact.id === 'grounding-repair' ? []
            : { disposition: 'abstain', claims: [], reason: 'The injected provider supplied no supported answer.' };
        return new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: JSON.stringify(content) }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 2, completion_tokens: 1, total_tokens: 3 }, model: 'fixture/model' }), { headers: { 'content-type': 'application/json' } });
    };
    try {
        const result = await runPrihaLive(report, plan, { env, authorize: plan.plan.planId, fetch, lookup: async () => [{ address: '93.184.216.34', family: 4 }],
            webFetch: async input => { webRequests++; const url = new URL(String(input)); assert.equal(url.hostname, 'official.harbour.example');
                return new Response(url.pathname === '/robots.txt' ? 'User-agent: *\nAllow: /' : '<html><main><h1>Archive</h1><p>The archive desk is in Square Hall.</p></main></html>',
                    { headers: { 'content-type': url.pathname === '/robots.txt' ? 'text/plain' : 'text/html' } }); }, databaseDirectory: join(directory, 'execution'),
            now: () => new Date('2026-10-01T12:00:00.000Z'), clock: () => 0 });
        assert.equal(result.authorization, 'execute'); assert.equal(result.physicalRequests, requests + webRequests); assert.ok(requests > 0 && requests <= 1920);
        const execution = result.execution!; assert.equal(execution.providerRequests, requests); assert.equal(execution.webRequests, webRequests); assert.ok(webRequests > 0); assert.ok(execution.capture.length > 0); assert.ok(execution.webBytes > 0); assert.equal(execution.rows.length, 5);
        for (const row of execution.rows) { assert.equal(row.cases.length, 32); assert.equal(row.runs.length, 32); assert.ok(row.runs.every(run => run.reopened)); }
        assert.ok(execution.rows.every(row => (row.metrics.claims as { tp: number }).tp === 0), 'Live replies must never be substituted with the scripted gold recipes.');
        assert.equal(execution.comparisons.length, 5); assert.equal(validate(execution).valid, true);
        assert.ok(!JSON.stringify(execution).includes('fake-priha-key'));
        const { executionId, ...payload } = execution; assert.equal(executionId, await canonicalSha256(payload));
        const results = join(directory, 'benchmark/results'); await mkdir(results, { recursive: true });
        const receiptPath = join(results, `priha-live-${execution.at.slice(0, 10)}-${executionId}.json`);
        await writeFile(receiptPath, JSON.stringify({ plan, execution }));
        const receipts = await readPrihaLiveReceipts(directory), document = renderPrihaDocument(report, receipts);
        assert.equal(receipts.length, 1); assert.match(document, /Dated live execution/); assert.match(document, /Live treatment/);
        assert.ok(document.includes(executionId)); assert.match(document, /keep-experimental/);
        const before = requests;
        await assert.rejects(runPrihaLive(report, plan, { env, authorize: plan.plan.planId, fetch, databaseDirectory: join(directory, 'execution') }), /EEXIST/);
        assert.equal(requests, before);
        const forged = structuredClone(execution); forged.sourceSha256 = '0'.repeat(64);
        await writeFile(receiptPath, JSON.stringify({ plan, execution: forged }));
        await assert.rejects(readPrihaLiveReceipts(directory), /identity mismatch/);
    } finally { await rm(directory, { recursive: true, force: true }); }
});
