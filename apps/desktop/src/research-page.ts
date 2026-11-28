/** A view of recorded research, with no local scoring, comparison or polling. */
import { t } from './ui/i18n.ts';
import type { DesktopMessageKey } from './ui/messages.ts';

/** Column headings, by their key's last part. */
const cols = (...names: string[]) => names.map(name => t(`research/col-${name}` as DesktopMessageKey));
const action = (name: string, value?: string) => value === undefined ? name : { action: name, with: value };
const button = (label: string, name: string, value?: string) => ['button', { on: { click: action(name, value) } }, label];
const code = (value: unknown) => ['code', {}, String(value ?? t('research/unrecorded'))];
const table = (head: string[], rows: any[][], className = '') => ['table', { class: className },
  ['thead', {}, ['tr', {}, head.map(label => ['th', {}, label])]], ['tbody', {}, rows.map((row, i) => ['tr', { key: i }, row.map(value => ['td', {}, value])])]];
const cost = (value: any) => t('research/cost', { calls: value.calls, tokens: value.tokens, physical: value.physical, ms: value.ms });
const records = (title: string, rows: any[], cells: (row: any) => any[], headings: string[]) => ['section', {}, ['h3', {}, title],
  rows.length ? table(headings, rows.map(cells)) : ['p', { class: 'empty' }, t('research/no-records')]];
const provenance = (rows: any[]) => ['details', { class: 'research-provenance' }, ['summary', {}, t('research/references')],
  table(cols('field', 'record', 'path'), rows.map(row => [row.field, code(row.recordId), code(row.path)]))];

/** "Report {report} · Source {source}" with both ids drawn as code, in the pack's word order. */
function reportOf(report: any): any[] {
  const marker = '\u0000';
  const text = t('research/report-of', { report: `${marker}r${marker}`, source: `${marker}s${marker}` });
  return text.split(marker).filter(part => part !== '').map(part => part === 'r' ? code(report.reportId) : part === 's' ? code(report.generatedFrom) : part);
}

export function researchPage(state: any, renderLineage: (source: string) => any): any {
  const research = state.research, detail = research.detail, report = research.report;
  return ['section', { class: 'page research' },
    ['div', { class: 'section-head' }, ['h2', {}, t('research/title')], button(t('research/refresh'), 'research/refresh')],
    research.error ? ['p', { class: 'error-inline' }, research.error] : null,
    ['p', {}, t('research/intro')],
    research.runs.length ? table(cols('project', 'profile', 'state', 'stage', 'spend', 'identity', 'lesson-set'), research.runs.map((row: any) =>
      [button(row.projectId, 'research/select', row.projectId), row.profileId, row.status, row.stage, cost(row.spend), row.identityStatus, code(row.lessonSetHash)]), 'research-runs')
      : ['p', { class: 'empty research-empty' }, t('research/empty')],
    detail ? ['section', { class: 'research-detail' },
      ['div', { class: 'section-head' }, ['h3', {}, detail.project.question], button(t('research/close'), 'research/close')],
      ['p', {}, code(detail.project.id), ' · ', detail.project.domainProfile, ' · ', detail.project.mode, ' · ', cost(detail.spend)],
      ['h3', {}, t('research/lineage')], ['div', { class: 'dag-svg research-lineage' }, renderLineage(detail.mermaid)],
      records(t('research/states'), detail.states, row => [row.revision, row.status, code(row.contractHash), code(row.planHash)], cols('revision', 'state', 'contract', 'plan')),
      records(t('research/attempts'), detail.attempts, row => [code(row.attempt.id), row.attempt.stage, row.attempt.stopReason, cost(row.attempt.spend)], cols('record', 'stage', 'stop', 'spend')),
      records(t('research/artifacts'), detail.artifacts, row => [code(row.id), code(row.artifact.id), row.artifact.verification, row.parents.map((parent: any) => code(parent.admissionId ?? parent.artifactId))], cols('admission', 'artifact', 'verification', 'parents')),
      records(t('research/branches'), detail.branches, row => [code(row.id), ['pre', {}, JSON.stringify(row, null, 2)]], cols('record', 'branch')),
      records(t('research/timeline'), detail.interventions, row => [code(row.id), row.gate, row.actor, row.action, row.substantive ? t('research/substantive') : t('research/non-substantive'), code(row.reviewedManifestHash)],
        cols('record', 'gate', 'actor', 'action', 'classification', 'manifest')),
      records(t('research/claims'), detail.claims, row => [code(row.id), row.text, detail.verification.flatMap((verified: any) => verified.claims.filter((check: any) => check.claimId === row.id).map((check: any) => `${check.status} (${verified.id})`)).join('; ') || t('research/unrecorded'), row.observationIds.map(code), row.evidenceIds.map(code)], cols('record', 'claim', 'support', 'observations', 'evidence')),
      records(t('research/failures'), detail.verificationFailures, row => [code(row.id), row.state, row.issues.map((issue: any) => `${issue.code} ${issue.path}: ${issue.detail}`).join('\n')], cols('record', 'state', 'issues')),
      records(t('research/injected'), detail.lessons.injected, row => [code(row.id), code(row.lessonSetHash), code(row.activationEventId)], cols('record', 'lesson-set', 'activation')),
      records(t('research/proposed'), detail.lessons.proposed, row => [button(row.id, 'research/lessonSelect', row.id), row.validation.state, row.origin.kind], cols('record', 'validation', 'origin')),
      ['h3', {}, t('research/reproduction')], ...detail.reproduce.map((command: string) => ['pre', { class: 'research-command' }, command]),
      records(t('research/execution'), detail.execution, row => [code(row.id), row.entrypoint ?? row.programId, row.seed, ['pre', {}, JSON.stringify(row.params, null, 2)]], cols('record', 'entrypoint', 'seed', 'parameters')),
      ...detail.limitations.map((line: string) => ['p', { class: 'note' }, line]),
      records(t('research/frames'), research.frames, row => [row.seq, row.kind, ['pre', {}, JSON.stringify(row.body)]], cols('sequence', 'kind', 'frame')),
      provenance(detail.provenance),
    ] : null,
    records(t('research/lessons'), research.lessons, row => [button(row.lesson.id, 'research/lessonSelect', row.lesson.id), row.lesson.validation.state,
      row.lesson.origin.kind, row.lesson.corroboration === null ? t('research/absent') : t('research/recorded'), code(row.lesson.promotion?.activationEventId)], cols('record', 'validation', 'origin', 'corroboration', 'promotion')),
    research.lesson ? ['section', { class: 'research-lesson' }, ['h3', {}, t('research/lesson')], code(research.lesson.lesson.id),
      ['pre', {}, JSON.stringify(research.lesson.lesson, null, 2)], ['h4', {}, t('research/validation-runs')],
      ['pre', {}, JSON.stringify(research.lesson.validationRuns, null, 2)], ['h4', {}, t('research/outcome-head')],
      ['pre', {}, JSON.stringify(research.lesson.outcome, null, 2)], provenance(research.lesson.provenance)] : null,
    ['h3', {}, t('research/ablation')],
    research.reportError ? ['p', { class: 'error-inline research-report-error' }, research.reportError] : null,
    report ? ['section', { class: 'research-report' },
      ['p', {}, ...reportOf(report)],
      ['p', { class: 'research-gates' }, t('research/gates', { writeback: String(report.gate.writebackEligible), auto: String(report.gate.fullAutoEligible) })],
      table(cols('row', 'state', 'scope', 'spend', 'refusals'), report.rows.map((row: any) => [code(row.id), row.state, row.scope, cost(row.spend), row.refusals.join('; ')]), 'research-matrix'),
      table(cols('pair', 'comparable', 'delta', 'interval', 'losses', 'refusals'), report.pairs.map((pair: any) => [button(pair.id, 'research/pairSelect', pair.id),
        String(pair.comparable), pair.delta === null ? t('research/unavailable') : String(pair.delta), pair.interval === null ? t('research/unavailable') : `[${pair.interval.low}, ${pair.interval.high}]`,
        pair.losses.map((loss: any) => `${loss.topicId}: ${loss.delta}`).join('; '), pair.refusals.map((refusal: any) => `${refusal.code} ${refusal.path}: ${refusal.detail}`).join('; ')]), 'research-pairs'),
      records(t('research/audit'), report.audit, row => [row.rowId, row.checked, row.resolved, row.unresolved, row.fabricated, row.missing, row.auditDisagreements],
        cols('run', 'checked', 'resolved', 'unresolved', 'fabricated', 'missing', 'disagreements')),
      ...report.limitations.map((line: string) => ['p', { class: 'note' }, line]), ['p', {}, code(report.document)], provenance(report.provenance),
    ] : null,
    research.pair ? ['section', { class: 'research-pair' }, ['h3', {}, t('research/comparison')], ['pre', {}, JSON.stringify(research.pair.pair, null, 2)], provenance(research.pair.provenance)] : null,
  ];
}
