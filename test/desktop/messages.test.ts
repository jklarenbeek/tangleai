/**
 * The desktop app's sentences come from its catalogue. Every page is drawn
 * from a fixture state that reaches its branches, with the sentinel pack
 * that renders each key as `⟦key⟧`; once those marks and the fixture's own
 * values (ids, statuses, issue details: the named owners) are taken out of
 * the text, no word is left. Then every language pack renders the same
 * pages with no English sentence of the catalogue left, and Arabic mirrors.
 */
import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_STATE } from '../../apps/desktop/src/ui/actions.ts';
import { rootView } from '../../apps/desktop/src/ui/views.ts';
import { negotiateBoot } from '../../apps/desktop/src/ui/negotiate.ts';
import { setDesktopMessages } from '../../apps/desktop/src/ui/i18n.ts';
import { desktopMessagesEn } from '../../apps/desktop/src/ui/messages.ts';
import { DESKTOP_PACKS } from '../../apps/desktop/src/ui/packs.ts';
import { DESKTOP_LANGUAGES, directionOf, pickLanguage } from '../../apps/desktop/src/ui/language.ts';

const id = (n: number) => `zq${String(n).padStart(14, '0')}`;
const issue = { code: 'ZQ0001', path: '/zq/path', detail: 'zq-detail-text' };
const identity = { identityId: id(1), roles: { chat: { provider: 'zq-provider', model: 'zq-model' } }, embedding: { provider: 'zq-embed', model: 'zq-embed-model', dims: 384 }, components: { policy: { id: 'zq-policy' } } };
const cost = { calls: 3, tokens: 40, physical: 2, ms: 9 };
const citation = { url: 'https://zq.example/doc', title: 'zq-doc-title', page: 4, chunkId: 'zq-chunk', headingPath: ['zq-h1', 'zq-h2'] };

/** One state per variant: together they reach every branch that draws a sentence. */
function states(): any[] {
  const base: any = structuredClone(INITIAL_STATE);
  const full: any = {
    ...base,
    status: { counts: { live: 5, sources: 2, runs: 7 } },
    chat: {
      ...base.chat, busy: true, error: 'zq-chat-error', input: 'zq-input',
      messages: [{ id: 'zq-m1', role: 'user', text: 'zq-question' }, { id: 'zq-m2', role: 'assistant', text: 'zq-answer', provider: 'zq-provider', citations: ['zq-missing-memory'] }],
      citations: [], documentCitations: [{ chunk: { id: 'zq-dc', text: 'zq-dc-text' }, citation, source: { title: 'zq-source-title' } }],
      run: { runId: 'zq-run', messageId: 'zq-m2', chars: 12, degraded: [{ reason: 'zq-reason' }], status: 'running' },
      feedback: { ...base.chat.feedback, messageId: 'zq-m2', reason: 'zq-why', note: 'zq-note', refs: ['zq-ref'], error: 'zq-feedback-error',
        form: { submitted: null, eligible: true, verdicts: ['zq-success', 'zq-failure'], constraints: { reasonMinChars: 10, reasonMaxChars: 400, maxEvidence: 3 }, evidence: [{ sourceId: 'zq-s', ref: 'zq-ref', label: 'zq-evidence-label' }], noteAllowed: true, issues: [] } },
    },
    loom: {
      ...base.loom, mermaid: '', nodes: ['zq-node'], watch: 'zq-run-1', syncing: false, syncError: 'zq-sync-error', syncNote: 'zq-sync-note',
      runs: { rows: [
        { id: 'zq-run-1', kind: 'zq-kind', status: 'running', startedAt: 'zq-at-1', summary: { report: { novelty: { admitted: 1 }, contradiction: { contradictions: 1 }, crystallize: { merged: 1 }, memories: { live: 3 } } } },
        { id: 'zq-run-2', kind: 'zq-kind', status: 'zq-done', startedAt: 'zq-at-2', summary: { files: 2 } },
        { id: 'zq-run-3', kind: 'zq-kind', status: 'zq-failed', startedAt: 'zq-at-3', summary: null },
      ] },
      frames: { runId: 'zq-run-1', rows: [{ kind: 'node', body: { node: 'zq-node', status: 'ok', ms: 1.5 } }] },
      detail: { run: { id: 'zq-run-1' }, identity: { ...identity, requested: { kind: 'profile', profile: 'zq-profile' } }, events: [{ id: 'zq-e', seq: 1, node: 'zq-node', status: 'ok', ms: 2 }] },
      watcher: { enabled: true, folder: '/zq/folder', mode: 'zq-mode', scans: { start: 1, change: 2, overflow: 0, tick: 3 }, overflows: 0, lastError: 'zq-watch-error', issues: [issue] },
    },
    memory: { ...base.memory, items: [{ id: 'zq-mem', text: 'zq-mem-text', kind: 'zq-mem-kind', confidence: 0.5, evidence: 'zq-mem-evidence', supersededBy: 'zq-mem-2', tags: [] }],
      detail: { id: 'zq-mem', text: 'zq-mem-text', kind: 'zq-mem-kind', at: 'zq-mem-at', tags: ['zq-tag'], confidence: 0.5, evidence: 'zq-mem-evidence', supersededBy: 'zq-mem-2', supersededReason: 'zq-mem-reason', mergedFrom: ['zq-mem-3'] } },
    skills: { ...base.skills, error: 'zq-skills-error',
      runs: [{ id: id(2), scopeKey: 'zq-scope', mode: 'zq-skill-mode', status: 'zq-skill-status' }],
      detail: { run: { id: id(2) }, counts: { rollouts: 1, analyses: 2, patches: 3, merges: 4, candidates: 5, evaluations: 6 } },
      merges: { levels: 1, groups: 2, withheld: 0, nodes: [{ id: 'zq-mn', level: 0, groupIndex: 1, inputPatchIds: ['a'], unique: 1, withheld: 0, outputPatchId: id(3) }] },
      candidate: { candidate: { id: id(4), bundleId: id(5), diffSummary: { filesAdded: 1, filesChanged: 2, linesAdded: 3, linesRemoved: 4 }, structural: { valid: true }, semantic: { valid: false } }, files: [{ path: 'zq/file.md', size: 10 }] },
      evaluation: { id: id(6), meanDelta: 0.1, eligible: false, failures: 1, skips: 2, leakage: 0, results: [{ taskId: 'zq-task', baselineScore: 0.5, candidateScore: 0.4 }], issues: [issue] },
      head: { versionId: null, revision: 3 } },
    documents: { ...base.documents, url: 'https://zq.example/u', q: 'zq-q', error: 'zq-doc-error', webQ: 'zq-webq', webError: 'zq-web-error',
      browser: { available: true, mode: 'zq-browser-mode', detail: 'zq-browser-detail' },
      webResults: [{ url: 'https://zq.example/w', title: 'zq-web-title', content: 'zq-web-content' }], webSelected: ['https://zq.example/w'],
      webIngestResults: [{ url: 'https://zq.example/w', outcome: null, error: null }, { url: 'https://zq.example/x', error: { code: 'ZQ0002', message: 'zq-ingest-error' } }],
      results: [{ chunk: { id: 'zq-rc', text: 'zq-result-text' }, score: 0.9, citation, source: { title: null } }],
      items: [{ id: 'zq-src', title: 'zq-src-title', canonicalUrl: 'https://zq.example/c', status: 'ready', mimeType: 'zq/mime', fetchMode: 'zq-fetch' }],
      graph: { q: 'zq-graph-q', mode: 'hybrid-no-original', busy: false, error: 'zq-graph-error', status: { status: 'ok', graph: { entities: 1, relations: 2, claims: 3 } },
        result: { status: 'ok', mode: 'hybrid-no-original', graphRevision: 'zq-rev', spend: { calls: 1, tokens: 2 }, prune: 3, skipped: { 'zq-skip': 1 }, sections: { entities: 'zq-entities', relations: '', chunks: '' }, citations: [citation] } } },
    reports: { ...base.reports, error: 'zq-report-error', issues: [issue], runId: 'zq-report-run',
      instruments: [{ id: 'zq-inst', title: 'zq-inst-title', entry: 'zq-entry', schemaId: 'zq-schema' },
        // a spending instrument being confirmed, one ready to be asked, and one that cannot spend here
        { id: 'zq-spend', title: 'zq-spend-title', entry: 'zq-entry', schemaId: 'zq-schema', spend: { model: 'zq-model', ceiling: 9, ready: true, reason: null } },
        { id: 'zq-spend-2', title: 'zq-spend-title-2', entry: 'zq-entry', schemaId: 'zq-schema', spend: { model: 'zq-model', ceiling: 9, ready: true, reason: null } },
        { id: 'zq-spend-3', title: 'zq-spend-title-3', entry: 'zq-entry', schemaId: 'zq-schema', spend: { model: 'zq-model', ceiling: 9, ready: false, reason: 'zq-spend-reason' } }],
      spend: { id: 'zq-spend', calls: '7' },
      receipt: { stored: 'zq-stored', exitCode: 0, reportId: id(7), spend: { budget: 7, ceiling: 9, pinnedModel: 'zq-model', model: 'zq-model', calls: 3 } },
      rows: [{ reportId: id(7), instrument: 'zq-inst', schemaId: 'zq-schema', bytes: 10, at: 'zq-at' }, { reportId: id(8), instrument: 'zq-inst', schemaId: 'zq-schema', bytes: 11, at: 'zq-at' }],
      detail: { reportId: id(7), instrument: 'zq-inst', schemaId: 'zq-schema', runId: 'zq-report-run', verified: false, recomputed: id(9), document: { zq: 1 } } },
    settings: { ...base.settings, saved: true,
      draft: { profile: 'zq-stale-profile', folder: '/zq', chat: { provider: null, baseUrl: '', model: '', maxTokens: null, maxTokensField: 'max_tokens' }, embed: { provider: 'builtin', baseUrl: '', model: '' },
        documents: { chunker: 'recursive', maxTokens: 450, overlapTokens: 48 }, browser: { mode: 'disabled', endpoint: '', allowUnsafeLocal: false }, search: { searxngUrl: '' }, slots: { chatKey: true, embedKey: false, browserToken: false } },
      probe: { ok: false, error: 'zq-probe-error' }, embedProbe: { ok: true, model: 'zq-embed-model', dims: 384 },
      inspect: { registry: { revision: id(10), tags: [{ tag: 'zq-tag', limitations: 'zq-limitations' }], profiles: [{ id: 'zq-p', description: 'zq-profile-description' }] }, request: { kind: 'zq-request' },
        resolution: { state: 'provisional', issues: [issue] }, identity, slots: { chatKey: true, embedKey: false, browserToken: true } },
      preview: { profile: 'zq-p', state: 'refused', issues: [issue], identity } },
    grounding: { ...base.grounding, input: 'zq-ground-q', reason: 'zq-ground-reason', error: 'zq-ground-error', answers: {},
      reply: { sessionId: 'zq-session', disposition: 'answer', failure: { code: 'ZQ0003', detail: 'zq-failure' },
        question: { fields: [{ id: 'zq-f', text: 'zq-field-text' }] }, answer: { text: 'zq-answer-text', claims: [{ id: 'zq-claim', text: 'zq-claim-text', status: 'zq-claim-status', caveats: ['zq-caveat'], evidenceIds: ['zq-ev', 'zq-unknown'] }] },
        ruleIds: ['zq-rule'], gaps: ['zq-gap'], trace: { calls: 1, tokens: 2, ms: 3, searches: 4, fetches: 5, denied: 0, replayed: 1, stopReason: 'zq-stop' } },
      evidence: { candidates: [
        { id: 'zq-ev', citation, lane: 'zq-lane', authority: { tier: 'zq-tier' }, used: true, times: { provenance: 'zq-prov', effectiveAt: 'zq-eff', reviewedAt: 'zq-rev-at', publishedAt: 'zq-pub', expiresAt: 'zq-exp' } },
        { id: 'zq-ev2', citation, lane: 'zq-lane', authority: { tier: 'zq-tier' }, used: false, times: null }], unused: ['zq-ev2'] },
      conflicts: [{ id: 'zq-c', issue: 'zq-issue', decision: 'zq-decision', severity: 'zq-severity', ruleIds: ['zq-rule'], interpretation: 'zq-interpretation' }],
      rows: [{ sessionId: 'zq-session', at: 'zq-at', disposition: 'zq-disposition', turn: 1 }] },
    research: { ...base.research, error: 'zq-research-error', reportError: 'zq-report-error',
      runs: [{ projectId: 'zq-project', profileId: 'zq-profile', status: 'zq-status', stage: 'zq-stage', spend: cost, identityStatus: 'zq-identity-status', lessonSetHash: null }],
      detail: { project: { id: 'zq-project', question: 'zq-research-question', domainProfile: 'zq-domain', mode: 'zq-mode' }, spend: cost, mermaid: '',
        states: [{ revision: 1, status: 'zq-status', contractHash: 'zq-h', planHash: 'zq-h' }], attempts: [{ attempt: { id: 'zq-a', stage: 'zq-stage', stopReason: 'zq-stop', spend: cost } }],
        artifacts: [{ id: 'zq-ad', artifact: { id: 'zq-art', verification: 'zq-ver' }, parents: [{ artifactId: 'zq-par' }] }], branches: [{ id: 'zq-b' }],
        interventions: [{ id: 'zq-i', gate: 'zq-gate', actor: 'zq-actor', action: 'zq-action', substantive: true, reviewedManifestHash: 'zq-h' }, { id: 'zq-i2', gate: 'zq-gate', actor: 'zq-actor', action: 'zq-action', substantive: false, reviewedManifestHash: 'zq-h' }],
        claims: [{ id: 'zq-claim', text: 'zq-claim-text', observationIds: ['zq-o'], evidenceIds: ['zq-e'] }], verification: [],
        verificationFailures: [{ id: 'zq-vf', state: 'zq-state', issues: [issue] }], lessons: { injected: [{ id: 'zq-l', lessonSetHash: 'zq-h', activationEventId: 'zq-act' }], proposed: [{ id: 'zq-pl', validation: { state: 'zq-state' }, origin: { kind: 'zq-origin' } }] },
        reproduce: ['zq-command'], execution: [{ id: 'zq-x', entrypoint: 'zq-entry', seed: 1, params: {} }], limitations: ['zq-limitation'], provenance: [{ field: 'zq-field', recordId: 'zq-r', path: '/zq' }] },
      frames: [{ seq: 1, kind: 'zq-frame-kind', body: {} }],
      lessons: [{ lesson: { id: 'zq-lesson', validation: { state: 'zq-state' }, origin: { kind: 'zq-origin' }, corroboration: null, promotion: null } }],
      lesson: { lesson: { id: 'zq-lesson' }, validationRuns: [], outcome: null, provenance: [] },
      report: { reportId: 'zq-report', generatedFrom: 'zq-source', gate: { writebackEligible: false, fullAutoEligible: false },
        rows: [{ id: 'zq-row', state: 'zq-state', scope: 'zq-scope', spend: cost, refusals: ['zq-refusal'] }],
        pairs: [{ id: 'zq-pair', comparable: false, delta: null, interval: null, losses: [{ topicId: 'zq-topic', delta: -1 }], refusals: [issue] }],
        audit: [{ rowId: 'zq-row', checked: 1, resolved: 1, unresolved: 0, fabricated: 0, missing: 0, auditDisagreements: 0 }], limitations: ['zq-limitation'], document: 'zq-doc', provenance: [] },
      pair: { pair: { zq: 1 }, provenance: [] } },
  };
  // the other side of each two-way branch
  const other: any = structuredClone(full);
  other.chat = { ...base.chat, messages: [] };
  other.loom = { ...other.loom, watcher: { enabled: false }, runs: { rows: [] }, detail: { run: { id: 'zq-run-1', identityStatus: 'legacy-unrecorded' }, identity: null, events: [] } };
  other.memory = { ...base.memory };
  other.skills = { ...base.skills, head: { versionId: id(11), revision: 1 } };
  other.documents = { ...base.documents, browser: null, graph: { ...base.documents.graph, result: { status: 'ok', mode: 'low', graphRevision: 'zq-rev', spend: { calls: 1, tokens: 2 }, prune: 0, skipped: {}, sections: { entities: '', relations: '', chunks: '' }, citations: [] } } };
  // (and a budgeted run that left no document: what it spent is unknown)
  other.reports = { ...base.reports, receipt: { stored: 'none', exitCode: 1, reportId: null, spend: { budget: 7, ceiling: 9, pinnedModel: 'zq-model', model: null, calls: null } }, rows: [{ reportId: id(12), instrument: 'zq-inst', schemaId: 'zq-schema', bytes: 1, at: 'zq-at' }], detail: { reportId: id(12), instrument: 'zq-inst', schemaId: 'zq-schema', runId: 'zq-run', verified: true, document: {} } };
  other.settings = { ...full.settings, saved: false, draft: { ...full.settings.draft, profile: null }, probe: { ok: true, models: [1, 2] }, embedProbe: { ok: false, status: 503 },
    inspect: { ...full.settings.inspect, resolution: { state: 'ready', issues: [] }, identity: { ...identity, roles: {}, embedding: null, components: { policy: null } }, slots: { chatKey: false, embedKey: false, browserToken: false } }, preview: null };
  other.grounding = { ...full.grounding, reply: { ...full.grounding.reply, disposition: 'running', failure: null, question: null, answer: null, ruleIds: [], gaps: [] } };
  other.research = { ...base.research };
  const third: any = structuredClone(other);
  third.chat = { ...full.chat, busy: true, run: null, feedback: { ...base.chat.feedback, messageId: 'zq-m2', receipt: { outcome: 'zq-outcome', changedMemoryWrites: 2 }, reason: 'zq-why' } };
  third.loom = { ...other.loom, detail: { run: { id: 'zq-run-1' }, identity: { ...identity, roles: {}, embedding: null, requested: { kind: 'tag', tag: 'zq-tag' } }, events: [] } };
  third.settings = { ...other.settings, draft: null };
  third.settings2 = null;
  const fourth: any = structuredClone(third);
  fourth.chat = { ...full.chat, busy: false, feedback: { ...base.chat.feedback, messageId: 'zq-m2', form: { submitted: null, eligible: true, verdicts: ['zq-success'], constraints: { reasonMinChars: 1, reasonMaxChars: 9, maxEvidence: 1 }, evidence: [], noteAllowed: false, issues: [] } } };
  fourth.loom = { ...other.loom, detail: { run: { id: 'zq-run-1' }, identity: { ...identity, requested: { kind: 'zq-settings' } }, events: [] } };
  fourth.settings = { ...full.settings, draft: { ...full.settings.draft, profile: 'zq-p' }, preview: { profile: 'zq-p', state: 'ready', issues: [], identity: { ...identity, roles: {}, embedding: null } } };
  // everything in flight at once
  const busy: any = structuredClone(full);
  busy.loom = { ...full.loom, syncing: true, watcher: { ...full.loom.watcher, folder: null },
    runs: { rows: [...full.loom.runs.rows.map((row: any) => ({ ...row, startedAt: 'zq-' + row.startedAt })), { id: 'zq-report-run', kind: 'report', status: 'running', startedAt: 'zq-at-4', summary: { report: { novelty: { admitted: 0 }, contradiction: { contradictions: 0 }, crystallize: { merged: 0 }, memories: { live: 4 } } } }] },
    frames: { runId: 'zq-report-run', rows: [{ kind: 'progress', body: { lines: ['zq-line'], suppressed: 2 } }] },
    detail: { run: { id: 'zq-run-1', identityStatus: 'zq-other' }, identity: null, events: [{ id: 'zq-e', seq: 1, node: 'zq-node', status: 'ok', ms: 2 }] } };
  busy.skills = { ...full.skills, head: { versionId: undefined, revision: 1 } };
  busy.documents = { ...full.documents, busy: true, webBusy: true, graph: { ...full.documents.graph, busy: true } };
  busy.reports = { ...full.reports, busy: true, rows: [] };
  busy.settings = { ...full.settings, probe: { pending: true }, embedProbe: { pending: true },
    inspect: { ...full.settings.inspect, resolution: { state: 'refused', issues: [] }, slots: { chatKey: false, embedKey: false, browserToken: false } },
    preview: { profile: 'zq-p', state: 'provisional', issues: [], identity: null } };
  busy.grounding = { ...full.grounding, busy: true };
  busy.research = { ...full.research, lessons: [{ lesson: { id: 'zq-lesson', validation: { state: 'zq-state' }, origin: { kind: 'zq-origin' }, corroboration: { zq: 1 }, promotion: null } }] };
  return [full, other, third, fourth, busy];
}

/** Text the code itself writes that is not a sentence: the brand, its own option values and example placeholders. */
const CODE_OWNED = ['tangle', 'true', 'false', 'null', 'low', 'high', 'hybrid', 'hybrid-no-original', 'ollama', 'lmstudio', 'openrouter', 'custom', 'builtin',
  'max_tokens', 'max_completion_tokens', 'recursive', 'semantic-boundary', 's2', 'disabled', 'webview', 'remote',
  'http://localhost:11434', 'http://127.0.0.1:4720', 'http://127.0.0.1:8080', 'qwen3.8:27b', 'nomic-embed-text'];

const PAGES = ['chat', 'grounding', 'loom', 'memory', 'skills', 'documents', 'research', 'reports', 'settings'];
const ATTRIBUTES = ['placeholder', 'title', 'aria-label'];

/** Every visible text of a vnode: text children and the attributes a person reads, chart text included. */
function texts(node: any, out: string[] = []): string[] {
  if (node === null || node === undefined || node === false) return out;
  if (typeof node === 'string' || typeof node === 'number') { out.push(String(node)); return out; }
  if (!Array.isArray(node)) return out;
  if (typeof node[0] === 'string') {
    const props = node[1] && typeof node[1] === 'object' && !Array.isArray(node[1]) ? node[1] : null;
    if (props) for (const name of ATTRIBUTES) if (typeof props[name] === 'string') out.push(props[name]);
    for (const child of node.slice(props ? 2 : 1)) texts(child, out);
    return out;
  }
  for (const child of node) texts(child, out);
  return out;
}

/** Every string value of a fixture: the named owners a rendered text may carry. */
function values(value: any, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') out.add(value);
  else if (Array.isArray(value)) value.forEach(v => values(v, out));
  else if (value && typeof value === 'object') { for (const [k, v] of Object.entries(value)) { out.add(k); values(v, out); } }
  return out;
}

function render(state: any): string[] {
  const out: string[] = [];
  for (const page of PAGES) texts(rootView({ ...state, page }), out);
  return out;
}

afterEach(() => setDesktopMessages());

describe('the desktop app speaks from its catalogue', () => {
  it('leaves no word outside the catalogue on any page, the version check included', async () => {
    setDesktopMessages('sentinel');
    const fixtures = states();
    const owners = [...values(fixtures), ...CODE_OWNED].filter(v => v.length > 1).sort((a, b) => b.length - a.length);
    const verdicts = await Promise.all([
      negotiateBoot({ negotiate: async () => ({ compatible: false, reason: 'version-mismatch', server: { version: 'zq-9', compat: ['zq-8'] } }) } as any, 'zq-1'),
      negotiateBoot({ negotiate: async () => ({ compatible: false, reason: 'unreachable', server: null }) } as any, 'zq-1'),
      negotiateBoot({ negotiate: async () => ({ compatible: false, reason: 'not-a-contract', server: null }) } as any, 'zq-1'),
      negotiateBoot({ negotiate: async () => ({ compatible: false, reason: 'refused', server: null }) } as any, 'zq-1'),
    ]);
    const all = [...fixtures.flatMap(render), ...verdicts.map(v => v.message ?? '')];
    const left = new Set<string>();
    for (const text of all) {
      let rest = text.replace(/⟦[^⟧]+⟧/g, ' ');
      for (const owner of owners) rest = rest.split(owner).join(' ');
      if (/\p{L}{2,}/u.test(rest)) left.add(`${JSON.stringify(text)} → ${JSON.stringify(rest.trim())}`);
    }
    assert.deepEqual([...left], []);
  });

  it('draws every key of the catalogue somewhere in those fixtures', () => {
    setDesktopMessages('sentinel');
    const drawn = new Set(states().flatMap(render).join('\n').match(/⟦[^⟧]+⟧/g)?.map(m => m.slice(1, -1)) ?? []);
    // the version sentences render through negotiateBoot, the two failure texts through the app's effects
    const elsewhere = new Set(['version/mismatch', 'version/undeclared', 'version/accepting', 'version/no-answer', 'version/foreign', 'version/refused', 'graph/failed', 'research/subscription-ended']);
    const missing = Object.keys(desktopMessagesEn).filter(key => !drawn.has(key) && !elsewhere.has(key));
    assert.deepEqual(missing, []);
  });

  it('has a pack for every language, key for key, with the same placeholders', () => {
    assert.deepEqual(Object.keys(DESKTOP_PACKS).sort(), DESKTOP_LANGUAGES.filter(lang => lang !== 'en').sort());
    const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
    for (const [lang, pack] of Object.entries(DESKTOP_PACKS)) {
      assert.deepEqual(Object.keys(pack).sort(), Object.keys(desktopMessagesEn).sort(), lang);
      for (const [key, value] of Object.entries(pack)) {
        const english = (desktopMessagesEn as Record<string, string>)[key];
        if (typeof value === 'string') assert.deepEqual(holes(value), holes(english), `${lang} ${key}`);
        else {
          // a closure prints every value it is given
          const params = Object.fromEntries(holes(english).map(name => [name, 7]));
          const marked = Object.fromEntries(holes(english).map(name => [name, `‹${name}›`]));
          const out = `${value(params)} ${value(marked)}`;
          for (const name of holes(english)) assert.ok(out.includes(`‹${name}›`) || out.includes('7') || /[٠-٩]/.test(out), `${lang} ${key} prints {${name}}`);
        }
      }
    }
  });

  it('draws every page in each language with no sentence of the English catalogue left', () => {
    const fixtures = states();
    // a sentence: four letters or more twice over, so labels shared across languages ("Tangle", "Loom") do not count
    const sentences = Object.values(desktopMessagesEn).filter(text => /\p{L}{4,}\s+\p{L}{4,}/u.test(text.replace(/\{\w+\}/g, '')))
      .map(text => text.split(/\{\w+\}/)[0].trim()).filter(head => /\p{L}{4,}\s+\p{L}{4,}/u.test(head));
    for (const [lang, pack] of Object.entries(DESKTOP_PACKS)) {
      setDesktopMessages(pack, lang);
      const drawn = fixtures.flatMap(render).join('\n');
      const english = sentences.filter(head => drawn.includes(head));
      assert.deepEqual(english, [], `${lang} still says`);
    }
  });

  it('picks the person\'s language by tag and base language, and writes Arabic right to left', () => {
    assert.equal(pickLanguage(['nl-BE', 'en']), 'nl');
    assert.equal(pickLanguage(['fy', 'de-AT']), 'de');
    assert.equal(pickLanguage(['zh-TW']), 'zh-TW');
    assert.equal(pickLanguage(['zh-Hant-HK']), 'zh-TW');
    assert.equal(pickLanguage(['zh-CN', 'ja']), 'ja');
    assert.equal(pickLanguage(['xx', '']), 'en');
    assert.equal(directionOf('ar'), 'rtl');
    assert.equal(directionOf('ar-EG'), 'rtl');
    assert.equal(directionOf('nl'), 'ltr');
  });
});
