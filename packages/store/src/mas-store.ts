/**
 * The MAS store adapter — one transaction per semantic commit.
 *
 * Implements `@tangleai/mas`'s `MasStore` over the Jaren database:
 * immutable content-addressed puts (a same-byte put changes nothing, a
 * mutated value under a stale address refuses `TMAS2001`), workflow and
 * template activation as compare-and-swap head rows, run records with a
 * worker claim epoch (`TMAS2005` for a zombie's stale commit), and node
 * completion as ONE transaction writing the terminal attempt, outbound
 * messages, next state revision, budget snapshot and artifact rows —
 * all or nothing. Every record validates against the
 * generated runtime contracts before it is written; persistence never
 * invents a shape. Semantic idempotency: `beginNodeAttempt` returns the
 * stored completion for a key it has already committed and refuses an
 * uncertain attempt rather than repeating external work.
 */

import { utf8ByteLength } from '@jarenjs/core/string';
import { equalsJson, cloneJson } from '@jarenjs/core/object';
import { canonicalizeJson } from '@jarenjs/json/canonical';
import { JarenValidator } from '@jarenjs/validate';
import {
  masIssue,
  masWorkflowVersionIdOf,
  planInteractionTransition,
  planNodeCompletion,
  planRunTransition,
  validateRuntimeRecord,
  validateWorkflowShape,
  type ActivationOutcome,
  type BeginAttemptPlan,
  type BeginOutcome,
  type CommitCompletionPlan,
  type CreateRunPlan,
  type FailAttemptPlan,
  type MasInteraction,
  type MasIssue,
  type MasMessage,
  type MasNodeAttempt,
  type MasRun,
  type MasStateRevision,
  type MasStore,
  type MasTraceArtifact,
  type MasWorkflow,
  type RunCommand,
  type StoreOutcome,
  type TraceView,
} from '@tangleai/mas';

import type { TransactionStore } from '@jarenjs/db';
import type { TangleDb } from './db.ts';
import { asRows } from './memory-store.ts';

export interface MasStoreOptions {
  /** Injected clock; deterministic ticks under conformance. */
  now?: () => string;
  /**
   * Test-only probe invoked between the writes of one semantic
   * transaction; a throwing probe proves rollback leaves nothing.
   */
  applyProbe?: (step: string) => void;
}

interface HeadRow {
  id: string;
  activeVersion: string | null;
  archived: boolean;
  revision: number;
}

/** Predicates and ordering reach the suite planner before rows cross the host boundary. */
const matching = (fields: Record<string, unknown>, order = 'id') => ({
  $for: { r: '$[*]' },
  $where: { $and: Object.entries(fields).map(([field, value]) => ({ $eq: [`$r.${field}`, { $const: value }] })) },
  $orderby: `$r.${order}`, $return: '$r',
});

/** The trace collections as the arrays of a trace view, in the view's own order. */
const TRACE_ARRAYS = {
  mas_node_attempts: 'attempts', mas_messages: 'messages', mas_state_revisions: 'stateRevisions',
  mas_interactions: 'interactions', mas_trace_artifacts: 'artifacts',
} as const;
type TraceCollection = keyof typeof TRACE_ARRAYS;
type TraceArray = typeof TRACE_ARRAYS[TraceCollection];
/**
 * A budgeted run's stored trace size: each array's row count and the UTF-8 bytes of its rows' JSON, stamped with
 * the run revision it holds for. The run row itself is measured when the budget is checked.
 */
type TraceTotal = { runId: string; revision: number } & Record<TraceArray, { count: number; bytes: number }>;
const jsonBytes = (value: unknown): number => utf8ByteLength(JSON.stringify(value));
/** The view's own JSON around its rows: keys, brackets and braces (`0` stands in for the one-byte run). */
const TRACE_SHELL = jsonBytes({ run: 0, attempts: [], messages: [], stateRevisions: [], interactions: [], artifacts: [] }) - 1;
/** Exactly `utf8ByteLength(JSON.stringify(view))` of the run's trace view, from the run row and the stored total. */
function traceBytesOf(run: MasRun, total: TraceTotal): number {
  let bytes = TRACE_SHELL + jsonBytes(run);
  for (const array of Object.values(TRACE_ARRAYS)) bytes += total[array].bytes + Math.max(total[array].count - 1, 0);
  return bytes;
}
const traceLimitOf = (run: MasRun | undefined): number | undefined =>
  (run?.budget.limits as { traceBytes?: number } | undefined)?.traceBytes;

/** A refusal raised after a write inside a transaction: rolls everything back, then answers as a value. */
class MasRollback extends Error {
  outcome: unknown;
  constructor(outcome: unknown) {
    super('mas transaction rollback');
    this.outcome = outcome;
  }
}

export function createMasStore(db: TangleDb, options: MasStoreOptions = {}): MasStore {
  const now = options.now ?? (() => new Date().toISOString());
  const probe = options.applyProbe ?? (() => undefined);

  const refuse = <T>(code: MasIssue['code'], path: string, detail: string): StoreOutcome<T> =>
    ({ ok: false, issue: masIssue(code, path, detail) });

  /** The trace totals one transaction holds, per run (`null`: a run without a byte budget keeps none). */
  const totals = new WeakMap<TransactionStore, Map<string, TraceTotal | null>>();

  /** Run one transaction; a MasRollback aborts every write and returns its outcome. */
  async function atomically<T>(fn: (txn: TransactionStore) => Promise<T>): Promise<T> {
    try {
      return await db.transaction(async (txn) => {
        // a body run again starts from what the file holds, not from a total its earlier run moved
        totals.delete(txn);
        const result = await fn(txn);
        // the trace totals this transaction moved are written in it, once each
        for (const total of totals.get(txn)?.values() ?? []) {
          if (total !== null) await txn.collection<TraceTotal>('mas_trace_totals').put(total);
        }
        return result;
      }, { mode: 'immediate' });
    } catch (error) {
      if (error instanceof MasRollback) return error.outcome as T;
      throw error;
    }
  }

  /** The run's trace as stored; `detached` clones every row for a caller that may keep or change it. */
  async function readTraceFrom(reader: Pick<TransactionStore, 'collection'>, runId: string, detached = true): Promise<TraceView | undefined> {
    const run = await reader.collection<MasRun>('mas_runs').get(runId);
    if (run === undefined) return undefined;
    const own = <T>(row: T): T => detached ? structuredClone(row) : row;
    const view: TraceView = {
      run: own(run),
      attempts: asRows(await reader.collection<MasNodeAttempt>('mas_node_attempts').execute<MasNodeAttempt>(matching({ runId }))).map(own),
      messages: asRows(await reader.collection<MasMessage>('mas_messages').execute<MasMessage>(matching({ runId }))).map(own),
      stateRevisions: asRows(await reader.collection<MasStateRevision>('mas_state_revisions').execute<MasStateRevision>(matching({ runId }))).map(own),
      interactions: asRows(await reader.collection<MasInteraction>('mas_interactions').execute<MasInteraction>(matching({ runId }))).map(own),
      artifacts: asRows(await reader.collection<MasTraceArtifact>('mas_trace_artifacts').execute<MasTraceArtifact>(matching({ runId }))).map(own),
    };
    return view;
  }

  /**
   * The run's trace total for this transaction, taken before its first trace or run write. A stored total stamped
   * with another revision than the run row's (an older store, or a run row an earlier release wrote) is counted
   * again from the trace, once; so is a missing one, and so is every total when a segment is claimed (`recount`):
   * an earlier release's trace write that leaves the run row alone is counted from then on.
   */
  async function traceTotal(txn: TransactionStore, runId: string, recount = false): Promise<TraceTotal | null> {
    let held = totals.get(txn);
    if (held === undefined) totals.set(txn, held = new Map());
    if (held.has(runId)) return held.get(runId)!;
    const run = await txn.collection<MasRun>('mas_runs').get(runId);
    let total: TraceTotal | null = null;
    if (run !== undefined && traceLimitOf(run) !== undefined) {
      const stored = await txn.collection<TraceTotal>('mas_trace_totals').get(runId);
      total = { runId, revision: run.revision } as TraceTotal;
      if (!recount && stored !== undefined && stored.revision === run.revision
        && Object.values(TRACE_ARRAYS).every(array => Number.isSafeInteger(stored[array]?.count) && Number.isSafeInteger(stored[array]?.bytes))) {
        for (const array of Object.values(TRACE_ARRAYS)) total[array] = { count: stored[array].count, bytes: stored[array].bytes };
      } else {
        const trace = (await readTraceFrom(txn, runId, false))!;
        for (const array of Object.values(TRACE_ARRAYS)) {
          const rows = trace[array] as unknown[];
          total[array] = { count: rows.length, bytes: rows.reduce<number>((sum, row) => sum + jsonBytes(row), 0) };
        }
      }
    }
    held.set(runId, total);
    return total;
  }

  /** Write one trace row; a budgeted run's total moves by the row's bytes, less those of the row it replaces. */
  async function putTraced<T extends { id: string; runId: string }>(txn: TransactionStore, collection: TraceCollection, row: T): Promise<void> {
    const total = await traceTotal(txn, row.runId);
    const handle = txn.collection<T>(collection);
    if (total !== null) {
      const slot = total[TRACE_ARRAYS[collection]], replaced = await handle.get(row.id);
      if (replaced !== undefined) { slot.count -= 1; slot.bytes -= jsonBytes(replaced); }
      slot.count += 1; slot.bytes += jsonBytes(row);
    }
    await handle.put(row);
  }

  /**
   * Refuse a write that takes the retained trace past its byte budget. The size is the stored total read inside
   * the write's own transaction, so every writer of this release or later to the file counts, and no trace row is
   * read again.
   */
  async function enforceTraceLimit(txn: TransactionStore, runId: string): Promise<void> {
    const run = await txn.collection<MasRun>('mas_runs').get(runId);
    const limit = traceLimitOf(run);
    if (limit === undefined) return;
    const total = await traceTotal(txn, runId);
    if (traceBytesOf(run!, total!) > limit) {
      throw new MasRollback(refuse('TMAS2009', '/limits/traceBytes', 'the retained trace byte budget is spent; the completion was rolled back'));
    }
  }

  async function putImmutable<T>(collection: string, key: string, value: unknown, keyMember: string): Promise<StoreOutcome<T>> {
    return atomically(async (txn) => {
      const handle = txn.collection<Record<string, unknown>>(collection);
      const existing = await handle.get(key);
      if (existing !== undefined) {
        if (!equalsJson(existing, value)) {
          return refuse<T>('TMAS2001', `/${keyMember}`, `'${key.slice(0, 12)}…' is immutable; a different value cannot reuse its address`);
        }
        return { ok: true, value: { [keyMember]: key } as T };
      }
      await handle.put(value as Record<string, unknown>);
      return { ok: true, value: { [keyMember]: key } as T };
    });
  }

  async function activateHead(collection: string, id: string, nextVersion: string, expectedActiveVersion: string | null, versionsCollection: string, expectedRevision?: number): Promise<ActivationOutcome> {
    return atomically(async (txn) => {
      const version = await txn.collection<Record<string, unknown>>(versionsCollection).get(nextVersion);
      if (version === undefined) {
        return { applied: false as const, conflict: masIssue('TMAS2001', '/activeVersion', `'${nextVersion.slice(0, 12)}…' names no stored immutable version`) };
      }
      const heads = txn.collection<HeadRow>(collection);
      const current = await heads.get(id);
      const active = current?.activeVersion ?? null;
      if (active !== expectedActiveVersion) {
        return {
          applied: false as const,
          conflict: masIssue('TMAS2001', '/activeVersion', `the expected active version does not hold (expected ${expectedActiveVersion === null ? 'none' : `${expectedActiveVersion.slice(0, 12)}…`}, found ${active === null ? 'none' : `${active.slice(0, 12)}…`})`),
        };
      }
      // the same version again after the head moved away and back (A→B→A) is a different head
      const revision = current?.revision ?? 0;
      if (expectedRevision !== undefined && revision !== expectedRevision) {
        return { applied: false as const, conflict: masIssue('TMAS2001', '/revision', `the head moved since it was read (expected revision ${expectedRevision}, found ${revision})`) };
      }
      await heads.put({
        id,
        activeVersion: nextVersion,
        archived: current?.archived ?? false,
        revision: revision + 1,
      });
      return { applied: true as const, activeVersion: nextVersion, revision: revision + 1 };
    });
  }

  const runs = () => db.collection<MasRun>('mas_runs');
  const attempts = () => db.collection<MasNodeAttempt>('mas_node_attempts');

  async function readRun(txn: TransactionStore, runId: string): Promise<MasRun | undefined> {
    return txn.collection<MasRun>('mas_runs').get(runId);
  }

  async function writeRun(txn: TransactionStore, run: MasRun): Promise<StoreOutcome<MasRun>> {
    const next = { ...run, revision: run.revision + 1, updatedAt: now() };
    const outcome = validateRuntimeRecord('masRun', next);
    if (!outcome.valid) {
      return refuse('TMAS2004', `/run${outcome.issues[0]?.path ?? ''}`, `the run record does not validate: ${outcome.issues[0]?.detail ?? ''}`);
    }
    // the total is taken against the revision the row had, then follows it
    const total = await traceTotal(txn, run.id);
    await txn.collection<MasRun>('mas_runs').put(next);
    if (total !== null) total.revision = next.revision;
    return { ok: true, value: next };
  }

  /** Resolution and run failure share one transaction; no resume job is reserved. */
  async function terminateInteraction(txn: TransactionStore, current: MasInteraction,
    status: 'cancelled' | 'expired', resolution?: Parameters<MasStore['resolveInteraction']>[3]): Promise<StoreOutcome<MasInteraction>> {
    const run = await readRun(txn, current.runId);
    if (run === undefined) return refuse('TMAS2002', '/runId', `run '${current.runId}' does not exist`);
    const failure: NonNullable<MasRun['failure']> = { node: current.node,
      error: { code: 'TMAS2007', detail: `interaction '${current.node}' is ${status}; the run cannot resume`, cause: null } };
    const transition = planRunTransition(run.status, { kind: 'fail', failure });
    if (!transition.ok) return { ok: false, issue: transition.issue };
    const next: MasInteraction = { ...current, status, revision: current.revision + 1, resolvedAt: now(), ...(resolution ?? {}) };
    const checked = validateRuntimeRecord('masInteraction', next);
    if (!checked.valid) return refuse('TMAS2004', '/interaction', checked.issues[0]?.detail ?? 'the terminal interaction does not validate');
    probe('interaction');
    await putTraced(txn, 'mas_interactions', next);
    probe('interaction-run');
    const written = await writeRun(txn, { ...run, status: transition.status, failure });
    if (!written.ok) throw new MasRollback(written);
    probe('interaction-commit');
    if (resolution) await enforceTraceLimit(txn, current.runId);
    return { ok: true, value: structuredClone(next) };
  }

  const responseValidators = new Map<string, (value: unknown) => { valid: boolean }>();
  function responseValidator(schema: unknown, key: string): (value: unknown) => { valid: boolean } {
    let validate = responseValidators.get(key);
    if (validate === undefined) {
      const validator = new JarenValidator({ skipErrors: false, collectErrors: true, unknownFormats: 'ignore' });
      validate = validator.compile(schema as Record<string, unknown>) as (value: unknown) => { valid: boolean };
      responseValidators.set(key, validate);
    }
    return validate;
  }

  return {
    async putWorkflowVersion(workflow: MasWorkflow) {
      const shape = validateWorkflowShape(workflow);
      if (!shape.valid) {
        return refuse('TMAS2004', shape.issues[0]?.path ?? '', `the workflow does not validate: ${shape.issues[0]?.detail ?? ''}`);
      }
      const recomputed = await masWorkflowVersionIdOf(workflow as unknown as Record<string, unknown>);
      if (recomputed !== workflow.versionId) {
        return refuse('TMAS2001', '/versionId', 'the workflow does not hash to its claimed version; a mutated document cannot be stored under a stale address');
      }
      return putImmutable('mas_workflow_versions', workflow.versionId, workflow, 'versionId');
    },

    async getWorkflowVersion(versionId) {
      const row = await db.collection<MasWorkflow>('mas_workflow_versions').get(versionId);
      return row === undefined ? undefined : structuredClone(row);
    },

    async putRegistrySnapshot(document, revision) {
      return putImmutable('mas_registry_snapshots', revision, { revision, document }, 'revision');
    },

    async getRegistrySnapshot(revision) {
      const row = await db.collection<{ revision: string, document: Record<string, unknown> }>('mas_registry_snapshots').get(revision);
      return row === undefined ? undefined : structuredClone(row.document);
    },

    async putTemplateVersion(template, versionId, templateId) {
      return putImmutable('mas_template_versions', versionId, { versionId, templateId, template }, 'versionId');
    },

    async getTemplateVersion(versionId) {
      const row = await db.collection<{ versionId: string, template: Record<string, unknown> }>('mas_template_versions').get(versionId);
      return row === undefined ? undefined : structuredClone(row.template);
    },

    activateWorkflow(workflowId, nextVersion, expectedActiveVersion, expectedRevision) {
      return activateHead('mas_workflows', workflowId, nextVersion, expectedActiveVersion, 'mas_workflow_versions', expectedRevision);
    },

    async getActiveWorkflow(workflowId) {
      const row = await db.collection<HeadRow>('mas_workflows').get(workflowId);
      return row === undefined ? undefined : { workflowId: row.id, activeVersion: row.activeVersion, revision: row.revision };
    },

    activateTemplate(templateId, nextVersion, expectedActiveVersion, expectedRevision) {
      return activateHead('mas_templates', templateId, nextVersion, expectedActiveVersion, 'mas_template_versions', expectedRevision);
    },

    async createRun(plan: CreateRunPlan) {
      return atomically(async (txn) => {
        const existing = await readRun(txn, plan.runId);
        if (existing !== undefined) {
          return refuse<MasRun>('TMAS2001', '/id', `run '${plan.runId}' already exists`);
        }
        const tick = now();
        const run: MasRun = {
          id: plan.runId,
          workflowId: plan.workflowId,
          workflowVersionId: plan.workflowVersionId,
          registryRevision: plan.registryRevision,
          executableRevision: plan.executableRevision,
          configRegistryRevision: plan.configRegistryRevision,
          profile: plan.profile,
          status: 'queued',
          revision: 0,
          segment: 0,
          claim: { owner: null, seq: 0 },
          traceSeq: 0,
          jobId: null,
          input: plan.input,
          output: null,
          failure: null,
          fsm: {},
          budget: { limits: plan.limits, spent: { turns: 0, tokens: 0, ms: 0 } },
          createdAt: tick,
          updatedAt: tick,
        };
        const outcome = validateRuntimeRecord('masRun', run);
        if (!outcome.valid) {
          return refuse<MasRun>('TMAS2004', `/run${outcome.issues[0]?.path ?? ''}`, `the run record does not validate: ${outcome.issues[0]?.detail ?? ''}`);
        }
        await txn.collection<MasRun>('mas_runs').put(run);
        return { ok: true as const, value: run };
      });
    },

    async getRun(runId) {
      const row = await runs().get(runId);
      return row === undefined ? undefined : structuredClone(row);
    },

    async claimRunSegment(runId, owner) {
      return atomically(async (txn) => {
        const run = await readRun(txn, runId);
        if (run === undefined) return refuse<MasRun>('TMAS2002', '/id', `run '${runId}' does not exist`);
        let status = run.status;
        if (status === 'queued') {
          const transition = planRunTransition(status, { kind: 'start' });
          if (!transition.ok) return { ok: false as const, issue: transition.issue };
          status = transition.status;
        } else if (status !== 'running') {
          return refuse<MasRun>('TMAS2003', '/status', `a segment cannot be claimed while the run is '${status}'`);
        }
        await traceTotal(txn, runId, true);
        return writeRun(txn, {
          ...run,
          status,
          claim: { owner, seq: run.claim.seq + 1 },
        });
      });
    },

    async transitionRun(runId, command: RunCommand) {
      return atomically(async (txn) => {
        const run = await readRun(txn, runId);
        if (run === undefined) return refuse<MasRun>('TMAS2002', '/id', `run '${runId}' does not exist`);
        const transition = planRunTransition(run.status, command);
        if (!transition.ok) return { ok: false as const, issue: transition.issue };
        const next: MasRun = { ...run, status: transition.status };
        if (command.settlement) {
          const receipt = command.settlement;
          if (receipt.claimSeq !== run.claim.seq) return refuse<MasRun>('TMAS2005', '/claim', 'a stale segment cannot settle the budget');
          if (Object.values(receipt.spent).some(n => !Number.isFinite(n) || n < 0)) return refuse<MasRun>('TMAS2009', '/budget/spent', 'invalid budget settlement');
          next.budget = { limits: run.budget.limits, spent: { turns: Math.max(run.budget.spent.turns, receipt.spent.turns), tokens: Math.max(run.budget.spent.tokens, receipt.spent.tokens), ms: Math.max(run.budget.spent.ms, receipt.spent.ms) } };
        }
        if (command.kind === 'complete') next.output = command.output;
        if (command.kind === 'fail') next.failure = command.failure;
        if (command.kind === 'queue-segment') next.segment = run.segment + 1;
        const written = await writeRun(txn, next);
        if (written.ok && (command.kind === 'complete' || command.kind === 'wait')) await enforceTraceLimit(txn, runId);
        return written;
      });
    },

    async putRunFsm(runId, controlId, snapshot) {
      return atomically(async (txn) => {
        const run = await readRun(txn, runId);
        if (run === undefined) return refuse<MasRun>('TMAS2002', '/id', `run '${runId}' does not exist`);
        if (equalsJson(run.fsm[controlId], snapshot)) return { ok: true as const, value: structuredClone(run) };
        if (run.status !== 'running') return refuse<MasRun>('TMAS2003', '/status', 'only a running segment can change control state');
        const written = await writeRun(txn, { ...run, fsm: { ...run.fsm, [controlId]: snapshot } });
        if (written.ok) await enforceTraceLimit(txn, runId);
        return written;
      });
    },

    async beginNodeAttempt(plan: BeginAttemptPlan): Promise<BeginOutcome> {
      return atomically(async (txn) => {
        const run = await readRun(txn, plan.runId);
        if (run === undefined) {
          return { kind: 'refused' as const, issue: masIssue('TMAS2002', '/id', `run '${plan.runId}' does not exist`) };
        }
        if (plan.claimSeq !== run.claim.seq) {
          return { kind: 'refused' as const, issue: masIssue('TMAS2005', '/claim', `the claim epoch moved (held ${plan.claimSeq}, current ${run.claim.seq}); the lease was lost`) };
        }
        const handle = txn.collection<MasNodeAttempt>('mas_node_attempts');
        const rows = asRows(await handle.execute<MasNodeAttempt>(matching({ runId: plan.runId, idempotencyKey: plan.idempotencyKey })));
        const latest = rows.at(-1);
        if (latest !== undefined && (latest.path !== plan.path || latest.invocationId !== plan.invocationId || latest.kind !== plan.kind)) {
          return { kind: 'refused' as const, issue: masIssue('TMAS2001', '/idempotencyKey', 'a semantic key cannot identify a different path, invocation or kind') };
        }
        if (latest !== undefined && latest.status === 'completed') {
          const messages = asRows(await txn.collection<MasMessage>('mas_messages').execute<MasMessage>(matching({ runId: plan.runId, 'from.path': latest.path }, 'seq')));
          return { kind: 'completed' as const, attempt: structuredClone(latest), messages: structuredClone(messages) };
        }
        if (run.status !== 'running') {
          return { kind: 'refused' as const, issue: masIssue('TMAS2003', '/status', 'only a running segment can begin a new attempt') };
        }
        if (latest !== undefined && latest.status === 'uncertain') {
          return {
            kind: 'uncertain' as const,
            attempt: structuredClone(latest),
            issue: masIssue('TMAS2006', '/status', `'${plan.idempotencyKey}' has an external success with no durable outcome; automatic repetition is refused until operator resolution`),
          };
        }
        if (latest !== undefined && latest.status === 'running') {
          // A previous incarnation crashed after beginning; its claim epoch is
          // gone, so the stale row is closed as aborted before a new attempt.
          await putTraced(txn, 'mas_node_attempts', { ...latest, status: 'aborted', finishedAt: now() });
        }
        const seq = run.traceSeq + 1;
        const attempt: MasNodeAttempt = {
          id: `${plan.runId}:a:${String(seq).padStart(6, '0')}`,
          runId: plan.runId,
          seq,
          path: plan.path,
          invocationId: plan.invocationId,
          kind: plan.kind,
          attempt: (latest?.attempt ?? 0) + 1,
          status: 'running',
          idempotencyKey: plan.idempotencyKey,
          output: null,
          error: null,
          usage: { calls: 0, toolCalls: 0, contextReads: 0, promptTokens: 0, completionTokens: 0 },
          spend: { turns: 0, tokens: 0, ms: 0 },
          stopReason: null,
          transcript: { state: 'not-run', text: null, size: 0, artifact: null },
          toolSteps: [],
          contextReads: [],
          restored: false,
          startedAt: now(),
          finishedAt: null,
        };
        const outcome = validateRuntimeRecord('masNodeAttempt', attempt);
        if (!outcome.valid) {
          throw new MasRollback({ kind: 'refused' as const, issue: masIssue('TMAS2004', `/attempt${outcome.issues[0]?.path ?? ''}`, outcome.issues[0]?.detail ?? 'the attempt does not validate') });
        }
        await putTraced(txn, 'mas_node_attempts', attempt);
        const written = await writeRun(txn, { ...run, traceSeq: seq });
        if (!written.ok) throw new MasRollback({ kind: 'refused' as const, issue: written.issue });
        return { kind: 'started' as const, attempt: structuredClone(attempt) };
      });
    },

    async commitNodeCompletion(plan: CommitCompletionPlan) {
      return atomically(async (txn) => {
        const run = await readRun(txn, plan.runId);
        if (run === undefined) return refuse<never>('TMAS2002', '/id', `run '${plan.runId}' does not exist`);
        if (plan.claimSeq !== run.claim.seq) {
          return refuse<never>('TMAS2005', '/claim', `the claim epoch moved (held ${plan.claimSeq}, current ${run.claim.seq}); a lost lease cannot commit a completion`);
        }
        const handle = txn.collection<MasNodeAttempt>('mas_node_attempts');
        const current = await handle.get(plan.attemptId);
        if (current === undefined) return refuse<never>('TMAS2003', '/attemptId', `attempt '${plan.attemptId}' does not exist`);
        if (current.runId !== plan.runId) return refuse<never>('TMAS2002', '/attemptId', 'the completion must belong to the named run');
        if (current.status === 'completed') {
          if (equalsJson(current.output, plan.output)) {
            const messages = asRows(await txn.collection<MasMessage>('mas_messages').execute<MasMessage>(matching({ runId: plan.runId, 'from.path': current.path }, 'seq')));
            return { ok: true as const, value: { attempt: structuredClone(current), messages: structuredClone(messages), stateRevision: null } };
          }
          return refuse<never>('TMAS2001', '/output', 'a different payload cannot re-commit under an already committed idempotency key');
        }
        if (run.status !== 'running') return refuse<never>('TMAS2003', '/status', 'only a running segment can commit a new completion');
        const stateRows = plan.state === null ? [] : asRows(await txn.collection<MasStateRevision>('mas_state_revisions').execute<MasStateRevision>(matching({ runId: plan.runId, namespace: plan.state.namespace }, 'seq')));
        const planned = planNodeCompletion(current, plan, {
          nextSeq: run.traceSeq + 1,
          now: now(),
          stateParent: stateRows.at(-1)?.id ?? null,
        });
        if (!planned.ok) return { ok: false as const, issue: planned.issue };

        probe('attempt');
        await putTraced(txn, 'mas_node_attempts', planned.value.attempt);
        probe('messages');
        for (const message of planned.value.messages) {
          await putTraced(txn, 'mas_messages', message);
        }
        probe('state');
        if (planned.value.stateRevision !== null) {
          await putTraced(txn, 'mas_state_revisions', planned.value.stateRevision);
        }
        probe('artifacts');
        for (const artifact of planned.value.artifacts) {
          await putTraced(txn, 'mas_trace_artifacts', artifact);
        }
        probe('budget');
        const spent = run.budget.spent;
        const written = await writeRun(txn, {
          ...run,
          traceSeq: run.traceSeq + planned.value.messages.length + (planned.value.stateRevision === null ? 0 : 1) + planned.value.artifacts.length,
          budget: {
            limits: run.budget.limits,
            spent: {
              turns: spent.turns + plan.spend.turns,
              tokens: spent.tokens + plan.spend.tokens,
              ms: Math.max(spent.ms + plan.spend.ms, plan.activeMs ?? 0),
            },
          },
        });
        if (!written.ok) throw new MasRollback({ ok: false as const, issue: written.issue });
        await enforceTraceLimit(txn, plan.runId);
        return {
          ok: true as const,
          value: {
            attempt: structuredClone(planned.value.attempt),
            messages: structuredClone(planned.value.messages),
            stateRevision: planned.value.stateRevision === null ? null : structuredClone(planned.value.stateRevision),
          },
        };
      });
    },

    async failNodeAttempt(plan: FailAttemptPlan) {
      return atomically(async (txn) => {
        const run = await readRun(txn, plan.runId);
        if (run === undefined) return refuse<MasNodeAttempt>('TMAS2002', '/id', `run '${plan.runId}' does not exist`);
        if (plan.claimSeq !== run.claim.seq) {
          return refuse<MasNodeAttempt>('TMAS2005', '/claim', 'the claim epoch moved; a lost lease cannot fail an attempt');
        }
        const handle = txn.collection<MasNodeAttempt>('mas_node_attempts');
        const current = await handle.get(plan.attemptId);
        if (current === undefined) return refuse<MasNodeAttempt>('TMAS2003', '/attemptId', `attempt '${plan.attemptId}' does not exist`);
        if (current.runId !== plan.runId) return refuse<MasNodeAttempt>('TMAS2002', '/attemptId', 'the failure receipt must belong to the named run');
        if (run.status !== 'running') return refuse<MasNodeAttempt>('TMAS2003', '/status', 'only a running segment can fail an attempt');
        if (current.status !== 'running') {
          return refuse<MasNodeAttempt>('TMAS2003', '/status', `only a running attempt can move to '${plan.status}'; '${plan.attemptId}' is '${current.status}'`);
        }
        const next: MasNodeAttempt = { ...current, ...plan.receipt, status: plan.status, error: plan.error, finishedAt: now() };
        const outcome = validateRuntimeRecord('masNodeAttempt', next);
        if (!outcome.valid) {
          return refuse<MasNodeAttempt>('TMAS2004', `/attempt${outcome.issues[0]?.path ?? ''}`, outcome.issues[0]?.detail ?? '');
        }
        await putTraced(txn, 'mas_node_attempts', next);
        if (plan.receipt !== undefined) {
          const charged = plan.receipt.spend, spent = run.budget.spent;
          const written = await writeRun(txn, { ...run, budget: { limits: run.budget.limits,
            spent: { turns: spent.turns + charged.turns, tokens: spent.tokens + charged.tokens, ms: Math.max(spent.ms + charged.ms, plan.activeMs ?? 0) } } });
          if (!written.ok) throw new MasRollback({ ok: false as const, issue: written.issue });
        }
        return { ok: true as const, value: structuredClone(next) };
      });
    },

    async createInteraction(plan) {
      return atomically(async (txn) => {
        const run = await readRun(txn, plan.runId);
        if (run === undefined) return refuse<MasInteraction>('TMAS2002', '/id', `run '${plan.runId}' does not exist`);
        const id = `${plan.runId}:i:${plan.path}`;
        const handle = txn.collection<MasInteraction>('mas_interactions');
        const existing = await handle.get(id);
        if (existing !== undefined) return { ok: true as const, value: structuredClone(existing) };
        if (run.status === 'completed' || run.status === 'failed' || run.status === 'cancelled')
          return refuse<MasInteraction>('TMAS2003', '/status', 'a terminal run cannot request a new interaction');
        const interaction: MasInteraction = {
          id,
          runId: plan.runId,
          node: plan.node,
          path: plan.path,
          status: 'waiting',
          revision: 0,
          prompt: plan.prompt,
          responseSchema: plan.responseSchema,
          expiry: plan.expiry,
          response: null,
          responseKey: null,
          segment: plan.segment,
          resumeSegment: null,
          requestedAt: now(),
          resolvedAt: null,
        };
        const outcome = validateRuntimeRecord('masInteraction', interaction);
        if (!outcome.valid) {
          return refuse<MasInteraction>('TMAS2004', `/interaction${outcome.issues[0]?.path ?? ''}`, outcome.issues[0]?.detail ?? '');
        }
        await putTraced(txn, 'mas_interactions', interaction);
        await enforceTraceLimit(txn, plan.runId);
        return { ok: true as const, value: structuredClone(interaction) };
      });
    },

    async getInteraction(id) {
      const row = await db.collection<MasInteraction>('mas_interactions').get(id);
      return row === undefined ? undefined : structuredClone(row);
    },

    async respondInteraction(id, response, expectedRevision, responseKey) {
      return atomically(async (txn) => {
        const handle = txn.collection<MasInteraction>('mas_interactions');
        const current = await handle.get(id);
        if (current === undefined) return refuse<MasInteraction>('TMAS2007', '/id', `interaction '${id}' does not exist`);
        if (current.status === 'responded' && current.responseKey === responseKey) {
          if (!equalsJson(current.response, response)) return refuse<MasInteraction>('TMAS2007', '/response', 'the response key already identifies different response bytes');
          return { ok: true as const, value: structuredClone(current) };
        }
        const transition = planInteractionTransition(current.status as 'waiting', 'responded');
        if (!transition.ok) return { ok: false as const, issue: transition.issue };
        if (current.revision !== expectedRevision) {
          return refuse<MasInteraction>('TMAS2007', '/revision', `the interaction moved (expected revision ${expectedRevision}, found ${current.revision}); a conflicting second response is refused`);
        }
        if (current.expiry !== null && now() > current.expiry.deadline) {
          const expired = await terminateInteraction(txn, current, 'expired');
          if (!expired.ok) return expired;
          return refuse<MasInteraction>('TMAS2007', '/expiry', 'the interaction expired before the response arrived');
        }
        const validate = responseValidator(current.responseSchema, id);
        if (!validate(response).valid) {
          return refuse<MasInteraction>('TMAS2007', '/response', 'the response does not validate against the stored response schema');
        }
        const run = await readRun(txn, current.runId);
        if (run === undefined) return refuse<MasInteraction>('TMAS2002', '/runId', `run '${current.runId}' does not exist`);
        const runTransition = planRunTransition(run.status, { kind: 'resume-pending' });
        if (!runTransition.ok) return { ok: false as const, issue: runTransition.issue };
        const next: MasInteraction = {
          ...current,
          status: 'responded',
          revision: current.revision + 1,
          response,
          responseKey,
          resumeSegment: run.segment + 1,
          resolvedAt: now(),
        };
        const outcome = validateRuntimeRecord('masInteraction', next);
        if (!outcome.valid) {
          return refuse<MasInteraction>('TMAS2004', `/interaction${outcome.issues[0]?.path ?? ''}`, outcome.issues[0]?.detail ?? '');
        }
        await putTraced(txn, 'mas_interactions', next);
        const written = await writeRun(txn, { ...run, status: runTransition.status });
        if (!written.ok) throw new MasRollback({ ok: false as const, issue: written.issue });
        return { ok: true as const, value: structuredClone(next) };
      });
    },

    async resolveInteraction(id, status, expectedRevision, resolutionInput) {
      if (status !== 'cancelled' && status !== 'expired')
        return refuse<MasInteraction>('TMAS2007', '/status', 'terminal resolution requires cancelled or expired status');
      let resolution: typeof resolutionInput;
      if (resolutionInput !== undefined) {
        try { canonicalizeJson(resolutionInput); resolution = cloneJson(resolutionInput); }
        catch { return refuse<MasInteraction>('TMAS2007', '/resolution', 'terminal attribution must be finite JSON'); }
        if (!resolution || !equalsJson(Object.keys(resolution).sort(), ['response', 'responseKey'])
          || typeof resolution.responseKey !== 'string' || !resolution.responseKey.length)
          return refuse<MasInteraction>('TMAS2007', '/resolution', 'terminal attribution requires exactly response and a nonempty response key');
      }
      return atomically(async (txn) => {
        const handle = txn.collection<MasInteraction>('mas_interactions');
        const current = await handle.get(id);
        if (current === undefined) return refuse<MasInteraction>('TMAS2007', '/id', `interaction '${id}' does not exist`);
        if (resolution && current.status === status && current.responseKey === resolution.responseKey) {
          if (!equalsJson(current.response, resolution.response))
            return refuse<MasInteraction>('TMAS2007', '/resolution/response', 'the resolution key already identifies different response bytes');
          return { ok: true as const, value: structuredClone(current) };
        }
        const transition = planInteractionTransition(current.status as 'waiting', status);
        if (!transition.ok) return { ok: false as const, issue: transition.issue };
        if (current.revision !== expectedRevision) {
          return refuse<MasInteraction>('TMAS2007', '/revision', 'the interaction moved under this resolution');
        }
        if (resolution && !responseValidator(current.responseSchema, id)(resolution.response).valid)
          return refuse<MasInteraction>('TMAS2007', '/resolution/response', 'terminal attribution does not validate against the stored response schema');
        return terminateInteraction(txn, current, status, resolution);
      });
    },

    async listWaitingInteractions() {
      const rows = asRows(await db.collection<MasInteraction>('mas_interactions').execute<MasInteraction>(matching({ status: 'waiting' })));
      return rows.map((row) => structuredClone(row));
    },

    async listResumePendingRuns() {
      const rows = asRows(await db.collection<MasRun>('mas_runs').execute<MasRun>(matching({ status: 'resume_pending' })));
      return rows.map((row) => structuredClone(row));
    },

    async latestState(runId, namespace) {
      const rows = asRows(await db.collection<MasStateRevision>('mas_state_revisions').execute<MasStateRevision>(matching({ runId, namespace })));
      const latest = rows.at(-1);
      return latest === undefined ? undefined : { id: latest.id, value: structuredClone(latest.value) };
    },

    async readTrace(runId) { return readTraceFrom(db, runId); },
  };
}
