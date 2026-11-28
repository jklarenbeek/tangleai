/**
 * Vnode builders — the host side of the view. The app document's
 * stylesheet is a single splice of `$.ui.root`; everything below builds
 * plain @jarenjs/view JSON (arrays and strings), computed in the
 * viewModel so unchanged subtrees keep reference identity and patch in
 * O(1).
 *
 * Rendering machinery from the suite: mermaid SVG via `renderMermaid`
 * (memoized on source text), charts via `compileChart`, assistant
 * markdown via `createMdComponent` (hash-cached).
 */

import { renderMermaid } from '@jarenjs/mermaid';
import { researchPage } from '../research-page.ts';
import { compileChart } from '@jarenjs/charts';
import { createMdComponent } from '@jarenjs/md/component';
import { encodeJSONPointerSegment } from '@jarenjs/json/pointer';
import { t } from './i18n.ts';
import type { DesktopMessageKey } from './messages.ts';

const md = createMdComponent({ headingIds: false });

let mermaidSource = '';
let mermaidVnode: any = null;
function mermaidSvg(source: string): any {
  if (source !== mermaidSource) {
    mermaidSource = source;
    mermaidVnode = source === '' ? null : renderMermaid(source, { theme: 'host' });
  }
  return mermaidVnode;
}

const on = (action: string, withValue?: any, event?: string[]): any => {
  const binding: any = withValue === undefined ? action : { action, with: withValue };
  if (event !== undefined) return { ...(typeof binding === 'string' ? { action: binding } : binding), event };
  return binding;
};

const PAGES = ['chat', 'grounding', 'loom', 'memory', 'skills', 'documents', 'research', 'reports', 'settings'] as const;

function header(state: any): any {
  const counts = state.status?.counts;
  return ['header', { class: 'top' },
    ['div', { class: 'brand' }, ['span', { class: 'knot' }, '◉'], ' tangle'],
    ['nav', { class: 'tabs' },
      PAGES.map((id) => ['button', {
        key: id,
        class: state.page === id ? 'tab active' : 'tab',
        on: { click: on('nav', id) },
      }, t(`nav/${id}` as DesktopMessageKey)])],
    ['div', { class: 'meta' },
      counts ? t('header/counts', { live: counts.live, sources: counts.sources ?? 0, runs: counts.runs }) : '…'],
  ];
}

// -- chat -------------------------------------------------------------------

/**
 * What was recorded against a reply. A verdict is the OPERATOR's
 * assertion and says so; the memory count is the number the projection
 * receipt answered, not a claim that anything got better.
 */
function recordedVerdict(verdict: string, reason: string | null, changed: number | null): any {
  return ['div', { class: 'feedback-recorded' },
    ['span', { class: 'verdict-recorded' }, t('feedback/recorded', { verdict })],
    ['span', { class: 'verdict-label' }, t('feedback/assertion')],
    reason === null || reason === '' ? null : ['span', { class: 'reason-recorded' }, reason],
    changed === null ? null : ['span', { class: 'writes-recorded' }, t('feedback/changed', { count: changed })],
  ];
}

/** The form a thumb opens. Nothing here submits until the bounds it publishes are met. */
function feedbackForm(feedback: any): any {
  if (feedback.receipt !== null) {
    return recordedVerdict(feedback.receipt.outcome, feedback.reason, feedback.receipt.changedMemoryWrites);
  }
  const form = feedback.form;
  if (form === null) return ['div', { class: 'feedback-form pending' }, '…'];
  if (form.submitted !== null) return recordedVerdict(form.submitted.verdict, null, null);
  if (form.eligible !== true) {
    return ['div', { class: 'feedback-form ineligible' },
      form.issues.map((issue: any) => ['span', { key: issue.code, class: 'issue' }, `${issue.code}: ${issue.detail}`])];
  }
  const reason = String(feedback.reason ?? '').trim();
  const note = String(feedback.note ?? '').trim();
  const named = feedback.refs.length + (note === '' ? 0 : 1);
  const ready = reason.length >= form.constraints.reasonMinChars
    && reason.length <= form.constraints.reasonMaxChars
    && named > 0 && named <= form.constraints.maxEvidence;
  return ['div', { class: 'feedback-form' },
    ['div', { class: 'verdicts' },
      form.verdicts.map((verdict: string) => ['button', {
        key: verdict,
        class: feedback.verdict === verdict ? 'verdict active' : 'verdict',
        on: { click: on('feedback/verdict', verdict) },
      }, verdict])],
    ['textarea', {
      class: 'feedback-reason', placeholder: t('feedback/reason'), value: feedback.reason,
      on: { input: on('feedback/reason', undefined, ['value']) },
    }],
    ['div', { class: 'feedback-count' }, t('feedback/count', { length: reason.length, min: form.constraints.reasonMinChars })],
    form.evidence.length === 0
      ? ['div', { class: 'feedback-count' }, t('feedback/no-evidence')]
      : ['div', { class: 'feedback-evidence' },
          form.evidence.map((option: any) => ['label', { key: option.sourceId, class: 'evidence-option' },
            ['input', {
              type: 'checkbox', checked: feedback.refs.includes(option.ref) ? true : null,
              on: { change: on('feedback/toggle', option.ref) },
            }],
            ['span', {}, option.label]])],
    form.noteAllowed
      ? ['textarea', {
          class: 'feedback-note', placeholder: t('feedback/note'), value: feedback.note,
          on: { input: on('feedback/note', undefined, ['value']) },
        }]
      : null,
    feedback.error === null ? null : ['div', { class: 'error' }, String(feedback.error)],
    ['div', { class: 'feedback-actions' },
      ['button', { class: 'feedback-submit', disabled: ready ? null : true, on: { click: on('feedback/submit') } }, t('feedback/submit')],
      ['button', { class: 'feedback-cancel', on: { click: on('feedback/close') } }, t('feedback/cancel')],
    ],
  ];
}

function message(m: any, index: number, feedback: any): any {
  const body = m.role === 'assistant' ? md.view(m.text) : ['p', {}, m.text];
  const answered = m.role === 'assistant' && m.local !== true && typeof m.id === 'string';
  return ['div', { key: m.id ?? `local-${index}`, class: `msg ${m.role}` },
    ['div', { class: 'msg-body' }, body],
    m.provider ? ['div', { class: 'msg-meta' }, t('chat/via', { provider: m.provider })] : null,
    answered
      ? ['div', { class: 'feedback' },
          ['button', { class: 'thumb up', title: t('chat/thumb-up'), on: { click: on('feedback/open', { messageId: m.id, verdict: 'success' }) } }, '👍'],
          ['button', { class: 'thumb down', title: t('chat/thumb-down'), on: { click: on('feedback/open', { messageId: m.id, verdict: 'failure' }) } }, '👎'],
          feedback.messageId === m.id ? feedbackForm(feedback) : null]
      : null,
  ];
}

/**
 * What the last answer cited, as the surface can show it. The reply row
 * names the ids the answer used; a cited memory the surface already
 * holds renders with its text and evidence, and one it does not renders
 * as the address itself — a citation is never dropped for want of a
 * summary.
 */
function citedBy(state: any): any[] {
  if (state.chat.citations.length > 0) return state.chat.citations;
  const answered = [...state.chat.messages].reverse()
    .find((message: any) => message.role === 'assistant' && message.local !== true);
  const ids: string[] = answered?.citations ?? [];
  const held = new Map<string, any>(state.memory.items.map((unit: any) => [unit.id, unit]));
  return ids.map((id) => held.get(id) ?? { id, text: id, evidence: t('chat/cited') });
}

function chatPage(state: any): any {
  const chat = state.chat;
  const citations = citedBy(state);
  const run = chat.run;
  return ['section', { class: 'page chat' },
    ['div', { class: 'messages' },
      chat.messages.length === 0
        ? ['div', { class: 'empty' },
            ['h2', {}, t('chat/empty-title')],
            ['p', {}, t('chat/empty-body')]]
        : chat.messages.map((m: any, index: number) => message(m, index, chat.feedback)),
      chat.busy
        ? ['div', { class: 'msg assistant pending', key: 'pending' },
            ['div', { class: 'msg-body' },
              run === null ? t('chat/thinking')
                : `${t('chat/answering')}${run.chars > 0 ? t('chat/answering-chars', { count: run.chars }) : ''}${run.status === 'running' ? '' : ` · ${run.status}`}`],
            run !== null && run.degraded.length > 0
              ? ['div', { class: 'msg-meta' }, run.degraded.map((entry: any) => t('chat/degraded', { reason: entry.reason })).join(' · ')]
              : null,
            run !== null && run.status === 'running'
              ? ['button', { class: 'close', on: { click: on('chat/stop', run.runId) } }, t('chat/stop')]
              : null]
        : null,
    ],
    chat.error ? ['div', { class: 'error' }, String(chat.error)] : null,
    citations.length > 0
      ? ['div', { class: 'citations' },
          ['h3', {}, t('chat/grounded-on')],
          citations.map((c: any) => ['div', { key: c.id, class: 'citation', on: { click: on('memory/select', c) } },
            ['span', { class: 'cite-text' }, c.text],
            ['span', { class: 'cite-evidence' }, c.evidence]])]
      : null,
    chat.documentCitations.length > 0
      ? ['div', { class: 'citations' },
          ['h3', {}, t('chat/document-sources')],
          chat.documentCitations.map((item: any) => ['a', {
            key: item.chunk.id, class: 'citation', href: item.citation.url, target: '_blank', rel: 'noreferrer',
          },
            ['span', { class: 'cite-text' }, item.chunk.text],
            ['span', { class: 'cite-evidence' }, `${item.source.title ?? item.citation.url}${item.citation.page ? t('chat/page', { page: item.citation.page }) : ''}`]])]
      : null,
    ['form', { class: 'composer', on: { submit: { action: 'chat/send', preventDefault: true } } },
      ['input', {
        class: 'chat-input', type: 'text', placeholder: t('chat/placeholder'),
        value: chat.input, disabled: chat.busy ? true : null,
        on: { input: on('chat/input', undefined, ['value']) },
      }],
      ['button', { class: 'send', type: 'submit', disabled: chat.busy || state.chat.input === '' ? true : null }, t('chat/send')],
    ],
  ];
}

// -- loom (DAG + runs) ------------------------------------------------------

const STATUS_GLYPH: Record<string, string> = { ok: '✓', error: '✕', aborted: '⊘', restored: '↺' };

function nodeStrip(nodes: string[], live: Record<string, any>, running: boolean): any {
  return ['div', { class: 'nodes' },
    nodes.map((id) => {
      const record = live[id];
      const cls = record === undefined ? (running ? 'node waiting' : 'node idle') : `node ${record.status}`;
      return ['div', { key: id, class: cls },
        ['span', { class: 'node-name' }, id],
        record ? ['span', { class: 'node-ms' }, `${STATUS_GLYPH[record.status] ?? record.status} ${record.ms}ms`] : null];
    })];
}

function memoryGrowthChart(runs: any[]): any {
  const points = runs
    .filter((r) => r.summary?.report)
    .map((r) => ({ x: r.startedAt, y: r.summary.report.memories.live }))
    .reverse();
  if (points.length < 2) return null;
  return ['div', { class: 'chart-card' },
    compileChart(
      { type: 'line', title: t('loom/chart-growth'), x: 'time' },
      { series: [{ name: t('loom/chart-series'), points }] },
      { theme: 'host' },
    ).toVnode()];
}

function stageChart(detail: any): any {
  if (!detail) return null;
  const values = detail.events.map((e: any) => ({ label: e.node, value: e.ms }));
  if (values.length === 0) return null;
  return ['div', { class: 'chart-card' },
    compileChart(
      { type: 'bar', title: t('loom/chart-stages', { run: detail.run.id }) },
      { values },
      { theme: 'host' },
    ).toVnode()];
}

function runRow(run: any, selected: boolean): any {
  const report = run.summary?.report;
  const label = report
    ? t('loom/run-label', { admitted: report.novelty.admitted, contradictions: report.contradiction.contradictions, merged: report.crystallize.merged })
    : run.summary?.files ? t('loom/no-changes') : run.status;
  return ['tr', {
    key: run.id,
    class: selected ? 'run selected' : 'run',
    'data-run-id': run.id,
    on: { click: on('run/select', run.id) },
  },
    ['td', { class: `run-status ${run.status}` }, run.status],
    ['td', {}, run.kind],
    ['td', { class: 'mono' }, run.startedAt],
    ['td', {}, label],
  ];
}

/** What a watched run's node frames say each stage did — the run's own record, not a remembered slot. */
function nodeStatuses(frames: { rows: any[] }): Record<string, { status: string, ms: number }> {
  const nodes: Record<string, { status: string, ms: number }> = {};
  for (const row of frames.rows) {
    if (row.kind !== 'node') continue;
    nodes[row.body.node] = { status: row.body.status, ms: Math.round(row.body.ms * 100) / 100 };
  }
  return nodes;
}

/**
 * What the host's watcher has observed, as numbers. Every value here is
 * read from `folder.watch.get`; nothing is summarized into a verdict,
 * and a watcher the host did not construct says so.
 */
function watchLine(watcher: any): any {
  if (watcher === null || watcher === undefined) return null;
  if (watcher.enabled !== true) {
    return ['p', { class: 'hint watch-line' }, t('loom/watch-off')];
  }
  const scans = watcher.scans ?? { start: 0, change: 0, overflow: 0, tick: 0 };
  const where = watcher.folder === null ? t('loom/watch-none') : String(watcher.folder);
  return ['div', { class: 'watch-line' },
    ['p', { class: 'hint' },
      t('loom/watching', { where, mode: String(watcher.mode), start: scans.start, change: scans.change, overflow: scans.overflow, tick: scans.tick, overflows: watcher.overflows ?? 0 })],
    watcher.lastError === null || watcher.lastError === undefined
      ? null
      : ['p', { class: 'hint error-note' }, t('loom/watch-error', { error: String(watcher.lastError) })],
    (watcher.issues ?? []).length === 0
      ? null
      : ['ul', { class: 'watch-issues' },
          (watcher.issues ?? []).map((issue: any) => ['li', {}, `${String(issue.code)} ${String(issue.detail)}`])],
  ];
}

/**
 * What configuration a run resolved: how it was asked for, which chat
 * role answered, and which embedding identity its vectors carry. A row
 * from before identities were recorded says that, rather than nothing.
 */
function runIdentity(detail: any): any {
  const identity = detail.identity ?? null;
  if (identity === null) {
    return ['p', { class: 'hint' }, detail.run.identityStatus === 'legacy-unrecorded'
      ? t('loom/identity-legacy')
      : t('loom/identity-missing')];
  }
  const requested = identity.requested ?? {};
  const asked = requested.kind === 'profile' ? t('loom/asked-profile', { profile: String(requested.profile) })
    : requested.kind === 'tag' ? t('loom/asked-tag', { tag: String(requested.tag) })
    : t('loom/asked-settings');
  const chat = identity.roles?.chat;
  return ['p', { class: 'hint run-identity' },
    t('loom/identity', { kind: String(requested.kind), asked, id: String(identity.identityId).slice(0, 12) })
    + (chat === undefined ? t('loom/no-chat-wire') : t('loom/chat-wire', { provider: chat.provider, model: chat.model }))
    + (identity.embedding === null ? t('loom/no-embedding') : t('loom/embedding', { provider: identity.embedding.provider, model: identity.embedding.model, dims: identity.embedding.dims }))];
}

function loomPage(state: any): any {
  const loom = state.loom;
  const watched = loom.runs.rows.find((row: any) => row.id === loom.watch) ?? null;
  const running = watched?.status === 'running';
  const nodeIds = ['document', 'documents'].includes(watched?.kind)
    ? ['fetch', 'extract', 'chunk', 'embed', 'store']
    : loom.nodes;
  return ['section', { class: 'page loom' },
    ['div', { class: 'loom-head' },
      ['h2', {}, t('loom/title')],
      ['p', { class: 'hint' }, t('loom/intro')],
      ['button', {
        class: 'send', disabled: loom.syncing ? true : null,
        on: { click: on('sync') },
      }, loom.syncing ? t('loom/syncing') : t('loom/sync')],
    ],
    loom.syncError ? ['div', { class: 'error' }, String(loom.syncError)] : null,
    loom.syncNote ? ['p', { class: 'hint sync-note' }, String(loom.syncNote)] : null,
    ['div', { class: 'dag-panel' },
      ['div', { class: 'dag-svg' }, mermaidSvg(loom.mermaid)],
      // the frames slot is addressed: a picture is only ever drawn from
      // the run it belongs to
      nodeStrip(nodeIds, nodeStatuses(loom.frames.runId === loom.watch ? loom.frames : { rows: [] }), running),
      watchLine(loom.watcher),
    ],
    memoryGrowthChart(loom.runs.rows),
    stageChart(loom.detail),
    ['div', { class: 'runs-panel' },
      ['h3', {}, t('loom/history')],
      loom.runs.rows.length === 0
        ? ['p', { class: 'hint' }, t('loom/no-runs')]
        : ['table', { class: 'runs' },
            ['tbody', {}, loom.runs.rows.map((r: any) => runRow(r, loom.detail?.run?.id === r.id))]],
      loom.detail
        ? ['div', { class: 'run-detail' },
            ['div', { class: 'detail-head' },
              ['h4', {}, loom.detail.run.id],
              ['button', { class: 'close', on: { click: on('run/close') } }, '×']],
            runIdentity(loom.detail),
            ['table', { class: 'events' },
              ['tbody', {},
                loom.detail.events.map((e: any) => ['tr', { key: e.id },
                  ['td', { class: 'mono' }, String(e.seq)],
                  ['td', {}, e.node],
                  ['td', { class: `run-status ${e.status}` }, e.status],
                  ['td', { class: 'mono' }, `${e.ms}ms`]])]]]
        : null,
    ],
  ];
}

// -- memory -----------------------------------------------------------------

function memoryRow(m: any): any {
  return ['div', { key: m.id, class: m.supersededBy ? 'unit superseded' : 'unit', on: { click: on('memory/select', m) } },
    ['div', { class: 'unit-text' }, m.text],
    ['div', { class: 'unit-meta' },
      ['span', { class: `kind ${m.kind}` }, m.kind],
      m.confidence !== undefined ? ['span', {}, t('memory/confidence-short', { value: m.confidence })] : null,
      ['span', { class: 'mono' }, m.evidence],
      m.supersededBy ? ['span', { class: 'superseded-tag' }, t('memory/superseded')] : null,
    ]];
}

function memoryDetail(m: any): any {
  return ['div', { class: 'run-detail' },
    ['div', { class: 'detail-head' },
      ['h4', { class: 'mono' }, m.id],
      ['button', { class: 'close', on: { click: on('memory/close') } }, '×']],
    ['p', { class: 'unit-text' }, m.text],
    ['dl', { class: 'facts' },
      ['dt', {}, t('memory/evidence')], ['dd', { class: 'mono' }, m.evidence],
      ['dt', {}, t('memory/kind')], ['dd', {}, m.kind],
      ['dt', {}, t('memory/at')], ['dd', { class: 'mono' }, m.at],
      ['dt', {}, t('memory/tags')], ['dd', {}, m.tags.join(', ') || '—'],
      m.confidence !== undefined ? [['dt', {}, t('memory/confidence')], ['dd', {}, String(m.confidence)]] : null,
      m.supersededBy ? [['dt', {}, t('memory/superseded-by')], ['dd', { class: 'mono' }, m.supersededBy]] : null,
      m.supersededReason ? [['dt', {}, t('memory/reason')], ['dd', {}, m.supersededReason]] : null,
      m.mergedFrom ? [['dt', {}, t('memory/merged-from')], ['dd', { class: 'mono' }, m.mergedFrom.join(', ')]] : null,
    ]];
}

function memoryPage(state: any): any {
  const memory = state.memory;
  return ['section', { class: 'page memory' },
    ['div', { class: 'loom-head' },
      ['h2', {}, t('memory/title')],
      ['input', {
        class: 'chat-input', type: 'search', placeholder: t('memory/search'), value: memory.q,
        on: { input: on('memory/q', undefined, ['value']) },
      }],
      ['label', { class: 'check' },
        ['input', { type: 'checkbox', checked: memory.superseded ? true : null,
          on: { change: on('memory/superseded', undefined, ['checked']) } }],
        t('memory/show-superseded')],
    ],
    memory.detail ? memoryDetail(memory.detail) : null,
    ['div', { class: 'units' },
      memory.items.length === 0
        ? ['p', { class: 'hint' }, t('memory/empty')]
        : memory.items.map(memoryRow)],
  ];
}

// -- skills ----------------------------------------------------------------

/**
 * What a skill-evolution run did, read from stored rows. Nothing here claims
 * an improvement: the only numbers it shows are the evaluation's own, and
 * every write — evolving, activating, rolling back — stays a host action.
 */
function skillsPage(state: any): any {
  const skills = state.skills;
  const detail = skills.detail;
  const evaluation = skills.evaluation;
  const candidate = skills.candidate?.candidate;
  const merges = skills.merges;
  return ['section', { class: 'page skills' },
    ['div', { class: 'group' },
      ['h3', {}, t('skills/title')],
      ['button', { class: 'tab', on: { click: on('skills/refresh') } }, t('skills/refresh')],
      skills.error ? ['div', { class: 'error' }, String(skills.error)] : null,
      skills.runs.length === 0
        ? ['p', { class: 'empty skills-empty' }, t('skills/empty')]
        : ['table', { class: 'skill-runs' },
            ['tbody', {}, skills.runs.map((run: any) => ['tr', {
              key: run.id, class: 'skill-run', on: { click: on('skills/select', run.id) },
            },
              ['td', {}, String(run.scopeKey)],
              ['td', {}, String(run.mode)],
              ['td', {}, String(run.status)],
              ['td', { class: 'addr' }, String(run.id).slice(0, 12)],
            ])]],
    ],
    detail === null ? null : ['div', { class: 'group skill-detail' },
      ['h3', {}, t('skills/run', { id: String(detail.run.id).slice(0, 12) })],
      ['button', { class: 'tab', on: { click: on('skills/close') } }, t('skills/close')],
      ['p', { class: 'skill-counts' },
        t('skills/counts', { ...detail.counts })],
      merges === null ? null : ['div', { class: 'skill-merges' },
        ['h4', {}, t('skills/merge-tree', { levels: merges.levels, groups: merges.groups, withheld: merges.withheld })],
        ['table', {}, ['tbody', {}, merges.nodes.map((node: any) => ['tr', { key: node.id, class: 'merge-node' },
          ['td', {}, `L${node.level}G${node.groupIndex}`],
          ['td', {}, t('skills/merge-in', { count: node.inputPatchIds.length })],
          ['td', {}, t('skills/merge-unique', { count: node.unique })],
          ['td', {}, t('skills/merge-withheld', { count: node.withheld })],
          ['td', { class: 'addr' }, String(node.outputPatchId ?? '—').slice(0, 12)],
        ])]]],
      candidate === undefined || candidate === null ? null : ['div', { class: 'skill-candidate' },
        ['h4', {}, t('skills/candidate', { id: String(candidate.id).slice(0, 12) })],
        ['p', { class: 'skill-diff' },
          t('skills/diff', { bundle: String(candidate.bundleId).slice(0, 12), added: candidate.diffSummary.filesAdded, changed: candidate.diffSummary.filesChanged, lines: candidate.diffSummary.linesAdded, removed: candidate.diffSummary.linesRemoved })],
        ['p', {}, t('skills/checks', { structural: candidate.structural.valid ? t('skills/valid') : t('skills/refused'), semantic: candidate.semantic.valid ? t('skills/valid') : t('skills/refused') })],
        ['ul', { class: 'skill-files' }, (skills.candidate.files ?? []).map((file: any) =>
          ['li', { key: file.path }, t('skills/file', { path: file.path, size: file.size })])]],
      evaluation === null ? null : ['div', { class: 'skill-evaluation' },
        ['h4', {}, t('skills/evaluation', { id: String(evaluation.id).slice(0, 12) })],
        ['p', { class: 'skill-verdict' },
          t('skills/verdict', { delta: evaluation.meanDelta.toFixed(3), eligible: String(evaluation.eligible), failures: evaluation.failures, skips: evaluation.skips, leakage: evaluation.leakage })],
        ['table', {}, ['tbody', {}, evaluation.results.map((row: any) => ['tr', {
          key: row.taskId,
          class: row.candidateScore < row.baselineScore ? 'held-out regression' : 'held-out',
        },
          ['td', {}, row.taskId],
          ['td', {}, row.baselineScore.toFixed(3)],
          ['td', {}, row.candidateScore.toFixed(3)],
          ['td', {}, (row.candidateScore - row.baselineScore).toFixed(3)],
        ])]],
        evaluation.issues.length === 0 ? null
          : ['ul', { class: 'skill-clauses' }, evaluation.issues.map((issue: any, index: number) =>
              ['li', { key: `${issue.code}-${index}` }, `${issue.code} ${issue.path}: ${issue.detail}`])]],
      skills.head === null ? null : ['p', { class: 'skill-head' },
        t('skills/head', { version: skills.head.versionId === null || skills.head.versionId === undefined ? t('skills/head-none') : String(skills.head.versionId).slice(0, 12), revision: skills.head.revision })],
    ],
  ];
}

// -- documents --------------------------------------------------------------

function graphRetrievalPanel(graph: any): any {
  const result = graph.result, status = graph.status;
  const issues = (rows: any[]) => rows.map((row: any, index: number) => ['li', { key: index }, `${row.code} ${row.path}: ${row.detail}`]);
  return ['section', { class: 'lightrag-panel units' },
    ['div', { class: 'loom-head' }, ['h3', {}, t('graph/title')],
      ['button', { class: 'tab', type: 'button', on: { click: on('lightrag/refresh') } }, t('graph/refresh')]],
    ['p', { class: 'hint' }, t('graph/intro')],
    status?.status === 'ok' ? ['p', { class: 'hint' }, t('graph/counts', { entities: status.graph.entities, relations: status.graph.relations, claims: status.graph.claims })] : null,
    status?.status === 'refused' ? ['ul', { class: 'error-inline' }, issues(status.issues)] : null,
    ['form', { class: 'composer', on: { submit: { action: 'lightrag/retrieve', preventDefault: true } } },
      ['label', { class: 'field' }, ['span', {}, t('graph/mode')],
        ['select', { 'aria-label': t('graph/mode'), disabled: graph.busy ? true : null, on: { change: on('lightrag/mode', undefined, ['value']) } },
          ['low', 'high', 'hybrid', 'hybrid-no-original'].map(mode => ['option', { key: mode, value: mode, selected: graph.mode === mode ? true : null }, mode])]],
      ['input', { class: 'chat-input', type: 'search', placeholder: t('graph/placeholder'), value: graph.q, disabled: graph.busy ? true : null, on: { input: on('lightrag/q', undefined, ['value']) } }],
      ['button', { class: 'send', type: 'submit', disabled: graph.busy || graph.q.trim() === '' ? true : null }, graph.busy ? t('graph/retrieving') : t('graph/retrieve')]],
    graph.error ? ['p', { class: 'error-inline' }, graph.error] : null,
    result === null ? null : ['div', { class: 'graph-result' },
      ['p', { class: 'unit-meta' }, t('graph/result', { mode: result.mode, revision: result.graphRevision })],
      result.status === 'refused' ? ['ul', { class: 'error-inline' }, issues(result.issues)] : [
        ['p', { class: 'hint' }, t('graph/spend', { calls: result.spend.calls, tokens: result.spend.tokens, prune: result.prune })],
        ['p', { class: 'hint' }, Object.entries(result.skipped).map(([reason, count]) => `${reason}: ${count}`).join(' · ')],
        ...(['entities', 'relations', 'chunks'] as const).map(section => ['section', { key: section }, ['h4', {}, section === 'chunks' ? t('graph/chunks') : section === 'entities' ? t('graph/entities') : t('graph/relations')],
          ['pre', { class: 'unit-text' }, result.sections[section] || (section === 'chunks' && result.mode === 'hybrid-no-original' ? t('graph/chunks-omitted') : t('graph/section-empty'))]]),
        ['ul', { class: 'citations' }, result.citations.map((citation: any) => ['li', { key: citation.chunkId },
          ['a', { href: citation.url, target: '_blank', rel: 'noreferrer' }, citation.title ?? citation.url],
          ['span', { class: 'hint' }, ` · ${citation.chunkId}${citation.page ? t('chat/page', { page: citation.page }) : ''}${citation.headingPath.length ? ` · ${citation.headingPath.join(' › ')}` : ''}`]])]],
    ],
  ];
}

function documentPage(state: any): any {
  const documents = state.documents;
  const capability = documents.browser;
  return ['section', { class: 'page memory' },
    ['div', { class: 'loom-head' },
      ['h2', {}, t('documents/title')],
      ['span', { class: capability?.available ? 'saved' : 'hint' },
        capability === null ? t('documents/checking') : `${capability.mode}: ${capability.detail}`],
    ],
    ['form', { class: 'composer', on: { submit: { action: 'documents/ingest', preventDefault: true } } },
      ['input', {
        class: 'chat-input', type: 'url', placeholder: t('documents/url'), value: documents.url,
        disabled: documents.busy ? true : null,
        on: { input: on('documents/url', undefined, ['value']) },
      }],
      ['button', { class: 'send', type: 'submit', disabled: documents.busy || documents.url === '' ? true : null },
        documents.busy ? t('documents/ingesting') : t('documents/ingest')],
    ],
    documents.error ? ['div', { class: 'error' }, documents.error] : null,
    ['div', { class: 'group' },
      ['h3', {}, t('documents/discover')],
      ['form', { class: 'composer', on: { submit: { action: 'documents/webSearch', preventDefault: true } } },
        ['input', {
          class: 'chat-input', type: 'search', placeholder: t('documents/web-placeholder'), value: documents.webQ,
          on: { input: on('documents/webQ', undefined, ['value']) },
        }],
        ['button', { class: 'send', type: 'submit', disabled: documents.webBusy || documents.webQ === '' ? true : null },
          documents.webBusy ? t('documents/searching') : t('documents/search')]],
      documents.webError ? ['div', { class: 'error-inline' }, documents.webError] : null,
      documents.webResults.length > 0
        ? ['div', { class: 'actions-row' },
            ['button', {
              class: 'send', disabled: documents.busy || documents.webSelected.length === 0 ? true : null,
              on: { click: on('documents/webIngest') },
            }, documents.busy ? t('documents/ingesting') : t('documents/ingest-selected', { count: documents.webSelected.length })]]
        : null,
      documents.webResults.map((result: any) => {
        const selected = documents.webSelected.includes(result.url);
        const next = selected
          ? documents.webSelected.filter((url: string) => url !== result.url)
          : [...documents.webSelected, result.url];
        return ['div', { key: result.url, class: 'unit' },
          ['div', { class: 'unit-text' }, result.title || result.url],
          result.content ? ['p', { class: 'hint' }, result.content] : null,
          ['div', { class: 'unit-meta' },
            ['label', { class: 'check' },
              ['input', { type: 'checkbox', checked: selected ? true : null, on: { change: on('documents/webSelected', next) } }],
              t('documents/select')],
            ['a', { href: result.url, target: '_blank', rel: 'noreferrer' }, result.url],
            ['button', { class: 'tab', disabled: documents.busy ? true : null, on: { click: on('documents/ingestUrl', result.url) } }, t('documents/ingest-one')]]];
      }),
      documents.webIngestResults.length > 0
        ? ['div', { class: 'units' }, documents.webIngestResults.map((result: any) =>
            ['div', { key: result.url, class: 'unit-meta' },
              ['span', { class: `run-status ${result.outcome ? 'ok' : 'error'}` }, result.outcome?.status ?? result.error?.code ?? t('documents/error')],
              ['span', {}, result.url],
              result.error ? ['span', {}, result.error.message] : null])]
        : null],
    ['div', { class: 'loom-head' },
      ['h3', {}, t('documents/corpus')],
      ['input', {
        class: 'chat-input', type: 'search', placeholder: t('documents/corpus-placeholder'), value: documents.q,
        on: { input: on('documents/q', undefined, ['value']) },
      }],
    ],
    documents.results.length > 0
      ? ['div', { class: 'units' }, documents.results.map((result: any) =>
          ['div', { key: result.chunk.id, class: 'unit' },
            ['div', { class: 'unit-text' }, result.chunk.text],
            ['div', { class: 'unit-meta' },
              ['span', {}, result.score.toFixed(3)],
              ['a', { href: result.citation.url, target: '_blank', rel: 'noreferrer' },
                `${result.source.title ?? result.citation.url}${result.citation.page ? t('chat/page', { page: result.citation.page }) : ''}`],
              result.citation.headingPath.length > 0
                ? ['span', {}, result.citation.headingPath.join(' › ')]
                : null],
          ])]
      : null,
    graphRetrievalPanel(documents.graph),
    ['h3', {}, t('documents/sources')],
    ['div', { class: 'units' },
      documents.items.length === 0
        ? ['p', { class: 'hint' }, t('documents/none')]
        : documents.items.map((source: any) => ['div', { key: source.id, class: 'unit' },
            ['div', { class: 'unit-text' }, source.title ?? source.canonicalUrl],
            ['div', { class: 'unit-meta' },
              ['span', { class: `run-status ${source.status === 'ready' ? 'ok' : 'error'}` }, source.status],
              ['span', {}, source.mimeType],
              ['span', {}, source.fetchMode],
              ['a', { href: source.canonicalUrl, target: '_blank', rel: 'noreferrer' }, source.canonicalUrl]]])],
  ];
}

// -- settings ---------------------------------------------------------------

// -- reports ----------------------------------------------------------------

/**
 * What a running report is saying, read from the frames the run window
 * is already subscribed to. No second stream exists for this page: a
 * report is a run, and a run's frames have one address.
 */
function reportProgress(state: any): any {
  const frames = state.loom.frames;
  const watched = state.loom.runs.rows.find((row: any) => row.id === frames.runId) ?? null;
  if (watched === null || watched.kind !== 'report') return null;
  const lines = frames.rows
    .filter((row: any) => row.kind === 'progress')
    .flatMap((row: any) => (row.body.lines ?? []).map((line: string) => String(line)));
  const dropped = frames.rows
    .filter((row: any) => row.kind === 'progress')
    .reduce((total: number, row: any) => total + Number(row.body.suppressed ?? 0), 0);
  if (lines.length === 0 && watched.status !== 'running') return null;
  return ['div', { class: 'report-progress' },
    ['h3', {}, `${String(watched.id)} · ${String(watched.status)}`],
    ['pre', { class: 'report-lines' }, lines.slice(-40).join('\n')],
    dropped === 0 ? null : ['p', { class: 'hint' }, t('reports/lines-dropped', { count: dropped })],
  ];
}

/** A stored report, as a row: identity, where it came from, how big it is. */
function reportRow(row: any, selected: boolean, comparable: boolean): any {
  return ['tr', {
    key: row.reportId,
    class: selected ? 'selected' : null,
    on: { click: on('reports/open', row.reportId) },
  },
    ['td', { class: 'mono' }, String(row.reportId).slice(0, 12)],
    ['td', {}, String(row.instrument)],
    ['td', { class: 'mono' }, String(row.bytes)],
    ['td', { class: 'mono' }, String(row.at)],
    ['td', { class: 'hint' }, comparable ? t('reports/comparable') : ''],
  ];
}

function reportsPage(state: any): any {
  const reports = state.reports;
  const chosen = reports.detail;
  const comparableTo = (row: any): boolean => chosen !== null
    && chosen.reportId !== row.reportId
    && chosen.instrument === row.instrument
    && chosen.schemaId === row.schemaId;
  return ['section', { class: 'page reports' },
    ['div', { class: 'reports-head' },
      ['h2', {}, t('reports/title')],
      ['p', { class: 'hint' }, t('reports/intro')],
    ],
    reports.error ? ['div', { class: 'error' }, String(reports.error)] : null,
    (reports.issues ?? []).length === 0
      ? null
      : ['ul', { class: 'report-issues' },
          reports.issues.map((issue: any) => ['li', { key: issue.code + issue.path }, `${String(issue.code)} ${String(issue.detail)}`])],
    reports.instruments.length === 0
      ? ['p', { class: 'hint' }, t('reports/no-instruments')]
      : ['ul', { class: 'instruments' },
          reports.instruments.map((entry: any) => ['li', { key: entry.id },
            ['div', { class: 'instrument-name' }, String(entry.title)],
            ['div', { class: 'hint mono' }, `${String(entry.entry)} \u00b7 ${String(entry.schemaId)}`],
            ['button', {
              class: 'send', disabled: reports.busy ? true : null,
              on: { click: on('reports/run', entry.id) },
            }, reports.busy ? t('reports/running') : t('reports/run')],
          ])],
    reports.receipt
      ? ['p', { class: 'hint receipt' },
          t('reports/receipt', { run: String(reports.runId), stored: String(reports.receipt.stored), exit: String(reports.receipt.exitCode) })
          + (reports.receipt.reportId === null ? '' : ` \u00b7 ${String(reports.receipt.reportId).slice(0, 12)}`)]
      : null,
    reportProgress(state),
    ['div', { class: 'stored-reports' },
      ['h3', {}, t('reports/stored')],
      reports.rows.length === 0
        ? ['p', { class: 'hint' }, t('reports/none')]
        : ['table', { class: 'runs' },
            ['tbody', {}, reports.rows.map((row: any) => reportRow(row, chosen?.reportId === row.reportId, comparableTo(row)))]],
      chosen
        ? ['div', { class: 'run-detail' },
            ['div', { class: 'detail-head' },
              ['h4', {}, String(chosen.reportId)],
              ['button', { class: 'close', on: { click: on('reports/close') } }, '\u00d7']],
            ['p', { class: 'hint' },
              `${String(chosen.instrument)} \u00b7 ${String(chosen.schemaId)} \u00b7 ${t('reports/run-of', { run: String(chosen.runId) })} \u00b7 `
              + (chosen.verified === true
                ? t('reports/verified')
                : t('reports/mismatch', { hash: String(chosen.recomputed).slice(0, 12) }))],
            ['pre', { class: 'report-document' }, JSON.stringify(chosen.document, null, 2)]]
        : null,
    ],
  ];
}

function field(label: string, action: string, value: any, placeholder = ''): any {
  return ['label', { class: 'field' },
    ['span', {}, label],
    ['input', {
      type: 'text', value: value ?? '', placeholder,
      on: { input: on(action, undefined, ['value']) },
    }]];
}

function select(label: string, action: string, value: any, options: Array<string | null>): any {
  return ['label', { class: 'field' },
    ['span', {}, label],
    ['select', { on: { change: on(action, undefined, ['value']) } },
      options.map((o) => ['option', {
        key: String(o), value: o ?? '', selected: (value ?? '') === (o ?? '') ? true : null,
      }, o ?? t('settings/none')])]];
}

/** A write-only credential input: blank after every save (the key re-mounts it), badge says configured, clearing is an explicit checkbox. Uncontrolled on purpose — a controlled empty value would wipe each keystroke, and the typed value must never render back. */
function secretField(label: string, action: string, clearAction: string, configured: boolean, pendingClear: boolean, epoch: number): any {
  return ['div', { class: 'field secret' },
    ['label', { class: 'field' },
      ['span', {}, label],
      ['input', {
        key: `${action}-${epoch}`,
        placeholder: configured ? t('settings/secret-configured') : t('settings/secret-missing'),
        on: { input: on(action, undefined, ['value']) },
      }]],
    ['label', { class: 'check' },
      ['input', { type: 'checkbox', checked: pendingClear ? true : null,
        on: { change: on(clearAction, undefined, ['checked']) } }],
      t('settings/secret-clear', { label })],
    ['span', { class: configured ? 'saved' : 'hint' }, configured ? t('settings/configured') : t('settings/not-configured')]];
}

/** Resolver issues, verbatim: the code to look up, the path to fix, the reason. */
function issueList(issues: any[]): any {
  return issues.length === 0 ? null : ['ul', { class: 'hint issues' }, issues.map((issue: any) =>
    ['li', { key: `${issue.code}${issue.path}` }, `${issue.code} ${issue.path} — ${issue.detail}`])];
}

/**
 * The profile selector and what the selection resolves to right now.
 *
 * The registry's own stated limitations are rendered beside it verbatim:
 * its tag orderings are operator-declared and nothing here has measured
 * that one profile answers better than another.
 */
function profileGroup(state: any): any {
  const inspect = state.settings.inspect;
  const draft = state.settings.draft;
  if (inspect === null || inspect === undefined || draft === null) return null;
  const profiles: any[] = inspect.registry.profiles ?? [];
  const preview = state.settings.preview;
  const selected = draft.profile ?? null;
  const described = profiles.find((entry: any) => entry.id === selected) ?? null;
  // a stored name the registry no longer declares stays VISIBLE and stays
  // selected: showing "(none)" would say the host is projecting its settings
  // while the resolver is refusing that name
  const stale = selected !== null && described === null;
  return ['div', { class: 'group profile' },
    ['h3', {}, t('settings/profile')],
    select(t('settings/registry-profile'), 'settings/profile', selected,
      [null, ...profiles.map((entry: any) => String(entry.id)), ...(stale ? [String(selected)] : [])]),
    stale
      ? ['p', { class: 'error-inline' }, t('settings/profile-stale', { name: String(selected) })]
      : described === null
        ? ['p', { class: 'hint' }, t('settings/profile-none')]
        : ['p', { class: 'hint' }, String(described.description ?? '')],
    preview === null || preview === undefined ? null : ['div', { class: 'preview' },
      ['p', { class: preview.state === 'ready' ? 'saved' : preview.state === 'provisional' ? 'hint' : 'error-inline' },
        `${String(preview.profile)} — ${preview.state === 'ready' ? t('settings/preview-ready') : preview.state === 'provisional' ? t('settings/preview-provisional') : t('settings/preview-refused')}`],
      issueList(preview.issues ?? []),
      preview.identity === null || preview.identity === undefined ? null : ['p', { class: 'hint' },
        t('settings/identity', { id: String(preview.identity.identityId).slice(0, 12) })
        + (preview.identity.roles.chat !== undefined ? t('loom/chat-wire', { provider: preview.identity.roles.chat.provider, model: preview.identity.roles.chat.model }) : t('loom/no-chat-wire'))
        + (preview.identity.embedding !== null ? t('settings/embedding', { model: preview.identity.embedding.model, dims: preview.identity.embedding.dims }) : '')]],
    ['ul', { class: 'hint limitations' }, (inspect.registry.tags ?? []).map((tag: any) =>
      ['li', { key: String(tag.tag) }, `${String(tag.tag)} — ${String(tag.limitations)}`])],
  ];
}

/** The read-only config inspection — what the resolver says about the current stack. */
function configPanel(state: any): any {
  const inspect = state.settings.inspect;
  if (inspect === null || inspect === undefined) return null;
  const identity = inspect.identity;
  const resolution = inspect.resolution;
  return ['div', { class: 'group' },
    ['h3', {}, t('settings/effective')],
    ['p', { class: 'hint' },
      t('settings/registry', { revision: String(inspect.registry.revision).slice(0, 12), intents: inspect.registry.tags.map((tag: any) => tag.tag).join(', '), request: inspect.request.kind })],
    ['p', { class: resolution.state === 'ready' ? 'saved' : resolution.state === 'provisional' ? 'hint' : 'error-inline' },
      resolution.state === 'ready' ? t('settings/resolved')
        : resolution.state === 'provisional' ? t('settings/provisional')
        : t('settings/refused')],
    issueList(resolution.issues),
    identity !== null && identity !== undefined
      ? ['p', { class: 'hint' },
          t('settings/identity', { id: String(identity.identityId).slice(0, 12) })
          + (identity.roles.chat !== undefined ? t('loom/chat-wire', { provider: identity.roles.chat.provider, model: identity.roles.chat.model }) : t('loom/no-chat-wire'))
          + (identity.embedding !== null ? t('settings/embedding', { model: identity.embedding.model, dims: identity.embedding.dims }) : t('loom/no-embedding'))
          + (identity.components.policy !== null ? t('settings/policies', { id: identity.components.policy.id }) : '')]
      : null,
    ['p', { class: 'hint' },
      t('settings/slots', { chat: inspect.slots.chatKey ? t('settings/configured') : t('settings/slot-none'), embed: inspect.slots.embedKey ? t('settings/configured') : t('settings/slot-none'), renderer: inspect.slots.browserToken ? t('settings/configured') : t('settings/slot-none') })]];
}

function settingsPage(state: any): any {
  const draft = state.settings.draft;
  if (draft === null) return ['section', { class: 'page' }, ['p', { class: 'hint' }, t('settings/loading')]];
  const probe = state.settings.probe;
  const embedProbe = state.settings.embedProbe;
  return ['section', { class: 'page settings' },
    ['h2', {}, t('settings/title')],
    configPanel(state),
    profileGroup(state),
    ['div', { class: 'group' },
      ['h3', {}, t('settings/folder')],
      field(t('settings/path'), 'settings/folder', draft.folder, t('settings/path-placeholder')),
      ['p', { class: 'hint' }, t('settings/folder-hint')]],
    ['div', { class: 'group' },
      ['h3', {}, t('settings/chat-model')],
      select(t('settings/provider'), 'settings/chat-provider', draft.chat.provider, [null, 'ollama', 'lmstudio', 'openrouter', 'custom']),
      field(t('settings/base-url'), 'settings/chat-baseurl', draft.chat.baseUrl, 'http://localhost:11434'),
      field(t('settings/model'), 'settings/chat-model', draft.chat.model, 'qwen3.8:27b'),
      field(t('settings/max-tokens'), 'settings/chat-max-tokens', draft.chat.maxTokens ?? null, t('settings/max-tokens-default')),
      select(t('settings/max-field'), 'settings/chat-max-field', draft.chat.maxTokensField ?? 'max_tokens', ['max_tokens', 'max_completion_tokens']),
      secretField(t('settings/api-key'), 'settings/chat-apikey', 'settings/clear-chat-key', state.settings.draft?.slots?.chatKey === true, state.settings.clear.chatKey, state.settings.saveCount),
      ['p', { class: 'hint' }, t('settings/chat-hint')]],
    ['div', { class: 'group' },
      ['h3', {}, t('settings/embeddings')],
      select(t('settings/provider'), 'settings/embed-provider', draft.embed.provider, ['builtin', 'ollama', 'lmstudio', 'openrouter', 'custom']),
      field(t('settings/base-url'), 'settings/embed-baseurl', draft.embed.baseUrl, 'http://localhost:11434'),
      field(t('settings/model'), 'settings/embed-model', draft.embed.model, 'nomic-embed-text'),
      secretField(t('settings/api-key'), 'settings/embed-apikey', 'settings/clear-embed-key', state.settings.draft?.slots?.embedKey === true, state.settings.clear.embedKey, state.settings.saveCount),
      ['p', { class: 'hint' }, t('settings/embed-hint')]],
    ['div', { class: 'group' },
      ['h3', {}, t('settings/corpus')],
      select(t('settings/chunker'), 'settings/document-chunker', draft.documents.chunker, ['recursive', 'semantic-boundary', 's2']),
      field(t('settings/max-chunk'), 'settings/document-max', draft.documents.maxTokens, '450'),
      field(t('settings/overlap'), 'settings/document-overlap', draft.documents.overlapTokens, '48'),
      ['p', { class: 'hint' }, t('settings/corpus-hint')]],
    ['div', { class: 'group' },
      ['h3', {}, t('settings/fallback')],
      select(t('settings/mode'), 'settings/browser-mode', draft.browser.mode, ['disabled', 'webview', 'remote']),
      field(t('settings/endpoint'), 'settings/browser-endpoint', draft.browser.endpoint, 'http://127.0.0.1:4720'),
      secretField(t('settings/renderer-token'), 'settings/browser-token', 'settings/clear-browser-token', state.settings.draft?.slots?.browserToken === true, state.settings.clear.browserToken, state.settings.saveCount),
      ['label', { class: 'check' },
        ['input', { type: 'checkbox', checked: draft.browser.allowUnsafeLocal ? true : null,
          on: { change: on('settings/browser-unsafe', undefined, ['checked']) } }],
        t('settings/unsafe-local')],
      ['p', { class: 'hint' }, t('settings/fallback-hint')]],
    ['div', { class: 'group' },
      ['h3', {}, t('settings/discovery')],
      field(t('settings/searxng'), 'settings/search-url', draft.search.searxngUrl, 'http://127.0.0.1:8080')],
    ['div', { class: 'actions-row' },
      ['button', { class: 'send', on: { click: on('settings/save') } }, t('settings/save')],
      ['button', { class: 'tab', on: { click: on('probe') } }, t('settings/probe-chat')],
      ['button', { class: 'tab', on: { click: on('embedProbe') } }, t('settings/probe-embed')],
      state.settings.saved ? ['span', { class: 'saved' }, t('settings/saved')] : null,
      probe ? ['span', { class: probe.ok ? 'saved' : 'error-inline' },
        probe.pending ? t('settings/probing') : probe.ok ? t('settings/reachable', { count: (probe.models ?? []).length }) : t('settings/unreachable', { detail: probe.error ?? probe.status ?? '' })] : null,
      embedProbe ? ['span', { class: embedProbe.ok ? 'saved' : 'error-inline' },
        embedProbe.pending ? t('settings/probing') : embedProbe.ok ? t('settings/embeds', { model: embedProbe.model, dims: embedProbe.dims }) : t('settings/cannot-embed', { detail: embedProbe.error ?? embedProbe.status ?? '' })] : null],
  ];
}

/** Recorded claims, evidence and costs. This panel makes no quality promise. */
function groundedPage(state: any): any {
  const g = state.grounding, reply = g.reply;
  const evidence = new Map<string, any>(g.evidence.candidates.map((row: any) => [row.id, row]));
  const provenance = (row: any) => {
    const times = row?.times;
    if (!times?.provenance) return t('grounded/no-provenance');
    return [times.effectiveAt ? t('grounded/effective', { at: times.effectiveAt }) : null, times.reviewedAt ? t('grounded/reviewed', { at: times.reviewedAt }) : null,
      times.publishedAt ? t('grounded/published', { at: times.publishedAt }) : null, times.expiresAt ? t('grounded/expires', { at: times.expiresAt }) : null,
      t('grounded/provenance', { provenance: times.provenance })].filter(Boolean).join(' · ');
  };
  return ['section', { class: 'page grounded' },
    ['h2', {}, t('grounded/title')],
    ['p', { class: 'hint' }, t('grounded/intro')],
    ['label', {}, t('grounded/question'), ['textarea', { class: 'grounding-question', value: g.input, maxLength: 16000, on: { input: on('grounding/input', undefined, ['value']) } }]],
    ['button', { class: 'grounding-start', disabled: g.busy || !g.input.trim() ? true : null, on: { click: on('grounding/start') } }, g.busy ? t('grounded/working') : t('grounded/start')],
    g.error ? ['p', { class: 'error', role: 'alert' }, g.error] : null,
    reply ? ['article', { class: 'grounding-result', 'aria-live': 'polite' },
      ['h3', { class: 'grounding-disposition' }, reply.disposition],
      reply.failure ? ['p', { class: 'error' }, `${reply.failure.code}: ${reply.failure.detail}`] : null,
      reply.question ? ['div', { class: 'grounding-clarification' },
        reply.question.fields.map((field: any) => ['label', { key: field.id }, field.text,
          ['input', { class: 'grounding-answer', value: g.answers[field.id] ?? '', maxLength: 4000,
            on: { input: on('grounding/field', encodeJSONPointerSegment(field.id), ['value']) } }]]),
        ['button', { class: 'grounding-reply', disabled: g.busy || reply.question.fields.some((field: any) => !g.answers[field.id]?.trim()) ? true : null,
          on: { click: on('grounding/reply') } }, t('grounded/continue')]] : null,
      reply.answer ? ['div', { class: 'grounding-answer-text' }, md.view(reply.answer.text),
        ['ol', { class: 'grounding-claims' }, reply.answer.claims.map((claim: any) => ['li', { key: claim.id },
          ['p', {}, `${claim.text} (${claim.status})`],
          claim.caveats.map((text: string) => ['p', { key: text, class: 'caveat' }, text]),
          ['ul', {}, claim.evidenceIds.map((id: string) => { const source = evidence.get(id); return ['li', { key: id },
            source ? ['a', { href: source.citation.url, target: '_blank', rel: 'noopener noreferrer' }, source.citation.title] : id,
            source ? ['span', { class: 'grounding-source' }, ` · ${source.lane} · ${source.authority.tier} · ${provenance(source)}`] : null]; })]])]] : null,
      reply.ruleIds.length ? ['p', { class: 'grounding-rules' }, t('grounded/rules', { rules: reply.ruleIds.join(', ') })] : null,
      reply.gaps.length ? ['p', { class: 'grounding-gaps' }, t('grounded/gaps', { gaps: reply.gaps.join('; ') })] : null,
      ['p', { class: 'grounding-spend' }, t('grounded/spend', { calls: reply.trace.calls, tokens: reply.trace.tokens, ms: reply.trace.ms, searches: reply.trace.searches, fetches: reply.trace.fetches, denied: reply.trace.denied, replayed: reply.trace.replayed, stop: reply.trace.stopReason })],
      ['p', { class: 'grounding-unused' }, t('grounded/unused', { count: g.evidence.unused.length })],
      ['div', { class: 'grounding-conflicts' }, g.conflicts.map((row: any) => ['p', { key: row.id }, `${row.issue}: ${row.decision} (${row.severity})${t('grounded/conflict-rules', { rules: row.ruleIds.join(', ') })}${row.interpretation ? '; ' + row.interpretation : ''}`])],
      ['details', {}, ['summary', {}, t('grounded/candidates')], ['ul', {}, g.evidence.candidates.map((row: any) => ['li', { key: row.id },
        ['a', { href: row.citation.url, target: '_blank', rel: 'noopener noreferrer' }, row.citation.title],
        ` · ${row.lane} · ${row.authority.tier} · ${provenance(row)} · ${row.used ? t('grounded/cited') : t('grounded/not-cited')}`])]],
      reply.disposition === 'running' ? ['button', { disabled: g.busy ? true : null, on: { click: on('grounding/open', reply.sessionId) } }, t('grounded/check')] : null,
      ['answer', 'refusal', 'failure'].includes(reply.disposition) ? ['div', { class: 'grounding-refresh' },
        ['label', {}, t('grounded/refresh-reason'), ['input', { value: g.reason, maxLength: 1000, on: { input: on('grounding/reason', undefined, ['value']) } }]],
        ['button', { disabled: g.busy || !g.reason.trim() ? true : null, on: { click: on('grounding/refresh') } }, t('grounded/refresh')]] : null,
    ] : null,
    ['details', { class: 'grounding-history' }, ['summary', {}, t('grounded/history')], g.rows.map((row: any) => ['button', { key: row.sessionId, disabled: g.busy ? true : null,
      on: { click: on('grounding/open', row.sessionId) } }, t('grounded/history-row', { at: row.at, disposition: row.disposition, turn: row.turn })])],
  ];
}

// -- root -------------------------------------------------------------------

export function rootView(state: any): any {
  const page = state.page === 'chat' ? chatPage(state)
    : state.page === 'grounding' ? groundedPage(state)
    : state.page === 'loom' ? loomPage(state)
    : state.page === 'memory' ? memoryPage(state)
    : state.page === 'skills' ? skillsPage(state)
    : state.page === 'documents' ? documentPage(state)
    : state.page === 'research' ? researchPage(state, mermaidSvg)
    : state.page === 'reports' ? reportsPage(state)
    : settingsPage(state);
  return ['div', { class: 'shell' }, header(state), page];
}
