/**
 * The Tangle database model — a `jaren-model` 0.1 document for
 * @jarenjs/db `openStore`.
 *
 * The core collections, one decision each:
 *
 *   memories  — the MemoryUnit records. The db-level schema is
 *               deliberately minimal: the REAL write gate is
 *               `MEMORY_UNIT_SCHEMA`, enforced by `createDbMemoryStore`
 *               at the MemoryStore boundary (same rule as the in-memory
 *               store). Validating twice with two schemas invites drift.
 *   runs      — one record per pipeline run: kind, status, summary.
 *   events    — one DAG node record per run, as runs recorded them
 *               before frames existed; read-only, never written again.
 *   run_frames — the append-only, per-run frame stream `(runId, seq)`
 *               addresses: what a run did, in the order it did it, and
 *               the source both the live subscription and its replay
 *               read. A run's rows live in exactly one of the two.
 *   chats     — the conversation transcript with citations.
 *   feedback_notes — the evidence snapshots a recorded verdict pinned,
 *               one row per source, addressed by the source id the
 *               resolution names. The row IS what the trusted resolver
 *               supplies: a pinned snapshot is read back, never rebuilt,
 *               so evidence that changed under a recorded outcome is
 *               refused instead of silently re-agreeing with itself.
 *   reports   — a produced measurement document kept under the identity
 *               its own instrument computed, so the row is addressable
 *               by that identity and re-verifiable against its bytes; an
 *               instrument re-run over an unchanged tree recomputes the
 *               same id and writes nothing.
 *   documents — folder-sync state: content hash per file, so an
 *               unchanged file is skipped on re-sync.
 *   sources / document_versions / document_elements / document_chunks —
 *               the independent, replaceable web-document corpus lane.
 *   settings  — key/value host configuration (folder, provider).
 *   config_identities — the content-addressed, credential-free run
 *               identities runs and chats refer to by id. Stored once
 *               per identity; a run row carries only the reference.
 *
 * Keys are JSON Pointers into the document (`key: '/id'`), so the id
 * lives IN the record — a row is self-describing when exported.
 */

import type { JsonSchema } from '@tangleai/core/schemas/memory';
import { CONSOLIDATION_COLLECTIONS } from './consolidation-model.ts';
import { TEMPORAL_COLLECTIONS } from './temporal-model.ts';
import { PLACE_COLLECTIONS } from './place-model.ts';
import { TRACE2SKILL_COLLECTIONS } from './trace2skill-model.ts';
import { EVOLVE_COLLECTIONS } from './evolve-model.ts';
import { HERA_COLLECTIONS } from './hera-model.ts';
import { FORECAST_COLLECTIONS } from './forecast-model.ts';
import { GROUNDING_COLLECTIONS } from './grounding-model.ts';
import { LIGHTRAG_COLLECTIONS } from './lightrag-model.ts';
import { TRADING_COLLECTIONS } from './trading-model.ts';
import { RESEARCH_COLLECTIONS } from './research-model.ts';
import { EXPERIENTIAL_COLLECTIONS } from './experiential-model.ts';
import { FRAME_KINDS } from './runs.ts';
import { graphVectorCollections, type GraphVectorDeclaration } from './graph-vector-model.ts';

const ID: JsonSchema = { type: 'string', minLength: 1 };

export const TANGLE_DB_MODEL = {
  $model: '0.1',
  collections: {
    ...TEMPORAL_COLLECTIONS,
    ...PLACE_COLLECTIONS,
    ...CONSOLIDATION_COLLECTIONS,
    ...TRACE2SKILL_COLLECTIONS,
    ...EVOLVE_COLLECTIONS,
    ...HERA_COLLECTIONS,
    ...FORECAST_COLLECTIONS,
    ...GROUNDING_COLLECTIONS,
    ...LIGHTRAG_COLLECTIONS,
    ...TRADING_COLLECTIONS,
    ...RESEARCH_COLLECTIONS,
    ...EXPERIENTIAL_COLLECTIONS,
    outcome_records: {
      schema: { type: 'object', required: ['id', 'scopeId'], properties: { id: ID, scopeId: ID, artifactKey: ID, kind: ID, seq: { type: 'integer' } } },
      key: '/id',
      indexes: [{ name: 'by_scope_sequence', path: ['$.scopeId', '$.seq'], doubleOrder: true }, { name: 'by_artifact_kind', path: ['$.scopeId', '$.artifactKey', '$.kind'] }],
    },
    outcome_keys: {
      schema: { type: 'object', required: ['id', 'scopeId'], properties: { id: ID, scopeId: ID, artifactKey: ID, kind: ID, seq: { type: 'integer' } } },
      key: '/id',
      indexes: [{ name: 'by_scope', path: '$.scopeId' }],
    },
    outcome_heads: {
      schema: { type: 'object', required: ['id', 'scopeId'], properties: { id: ID, scopeId: ID, artifactKey: ID, kind: ID, seq: { type: 'integer' } } },
      key: '/id',
      indexes: [{ name: 'by_scope', path: '$.scopeId' }],
    },
    outcome_operations: {
      schema: { type: 'object', required: ['id', 'scopeId'], properties: { id: ID, scopeId: ID, artifactKey: ID, kind: ID, seq: { type: 'integer' } } },
      key: '/id',
      indexes: [{ name: 'by_artifact', path: ['$.scopeId', '$.artifactKey'] }],
    },
    memories: {
      schema: { type: 'object', required: ['id'], properties: { id: ID } },
      key: '/id',
    },
    runs: {
      schema: {
        type: 'object',
        required: ['id', 'kind', 'startedAt', 'status'],
        properties: {
          id: ID,
          kind: { type: 'string' },
          startedAt: { type: 'string' },
          finishedAt: { type: ['string', 'null'] },
          status: { enum: ['running', 'ok', 'error', 'cancelled'] },
          summary: {},
          identityId: { type: 'string', pattern: '^[0-9a-f]{64}$' },
        },
      },
      key: '/id',
    },
    events: {
      schema: {
        type: 'object',
        required: ['id', 'runId', 'seq', 'node', 'status', 'at'],
        properties: {
          id: ID,
          runId: { type: 'string' },
          seq: { type: 'integer' },
          node: { type: 'string' },
          status: { type: 'string' },
          ms: { type: 'number' },
          at: { type: 'string' },
        },
      },
      key: '/id',
    },
    run_frames: {
      schema: {
        type: 'object',
        required: ['id', 'runId', 'seq', 'at', 'kind', 'body'],
        properties: {
          id: ID,
          runId: ID,
          seq: { type: 'integer', minimum: 1 },
          at: { type: 'string' },
          kind: { enum: [...FRAME_KINDS] },
          body: { type: 'object' },
        },
      },
      key: '/id',
      indexes: [{ name: 'by_run_seq', path: ['$.runId', '$.seq'] }],
    },
    chats: {
      schema: {
        type: 'object',
        required: ['id', 'role', 'text', 'at'],
        properties: {
          id: ID,
          role: { enum: ['user', 'assistant'] },
          text: { type: 'string' },
          at: { type: 'string' },
          citations: { type: 'array', items: { type: 'string' } },
          provider: { type: ['string', 'null'] },
          identityId: { type: ['string', 'null'] },
          usage: { type: ['object', 'null'] },
          decisionId: { type: ['string', 'null'] },
          feedback: { type: ['object', 'null'] },
        },
      },
      key: '/id',
    },
    feedback_notes: {
      schema: {
        type: 'object',
        required: ['id', 'messageId', 'kind', 'digest', 'at', 'source'],
        properties: {
          id: ID,
          messageId: ID,
          kind: { enum: ['memory', 'chunk', 'note'] },
          digest: { type: 'string', pattern: '^[a-f0-9]{64}$' },
          at: { type: 'string' },
          text: { type: ['string', 'null'] },
          source: { type: 'object' },
        },
      },
      key: '/id',
      indexes: [{ name: 'by_message', path: ['$.messageId'] }],
    },
    reports: {
      schema: {
        type: 'object',
        required: ['id', 'instrument', 'schemaId', 'at', 'runId', 'bytes', 'document'],
        properties: {
          id: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          instrument: { type: 'string' },
          schemaId: { type: 'string' },
          at: { type: 'string' },
          runId: ID,
          bytes: { type: 'integer' },
          source: { type: ['object', 'null'] },
          document: { type: 'object' },
        },
      },
      key: '/id',
      indexes: [{ name: 'by_instrument_at', path: ['$.instrument', '$.at'] }],
    },
    documents: {
      schema: {
        type: 'object',
        required: ['path', 'hash', 'chunks', 'ingestedAt'],
        properties: {
          path: { type: 'string', minLength: 1 },
          hash: { type: 'string' },
          chunks: { type: 'integer' },
          ingestedAt: { type: 'string' },
        },
      },
      key: '/path',
    },
    sources: {
      schema: {
        type: 'object',
        required: ['id', 'requestedUrl', 'finalUrl', 'canonicalUrl', 'title', 'mimeType', 'fetchMode', 'status', 'fetchedAt'],
        properties: {
          id: ID,
          requestedUrl: { type: 'string' },
          finalUrl: { type: 'string' },
          canonicalUrl: { type: 'string' },
          title: { type: ['string', 'null'] },
          mimeType: { type: 'string' },
          fetchMode: { enum: ['static', 'bun-webview', 'remote-playwright'] },
          status: { enum: ['ready', 'failed', 'blocked', 'dynamic-unavailable'] },
          fetchedAt: { type: 'string' },
          activeVersionId: { type: 'string' },
        },
      },
      key: '/id',
    },
    document_versions: {
      schema: {
        type: 'object',
        required: ['id', 'sourceId', 'contentHash', 'extractionVersion', 'chunkerVersion', 'chunkerConfig', 'embeddedBy', 'status', 'fetchedAt', 'metrics'],
        properties: {
          id: ID,
          sourceId: ID,
          contentHash: { type: 'string' },
          extractionVersion: { type: 'string' },
          chunkerVersion: { type: 'string' },
          chunkerConfig: { type: 'object' },
          embeddedBy: { type: 'object' },
          status: { enum: ['staging', 'active', 'failed', 'superseded'] },
          fetchedAt: { type: 'string' },
          metrics: { type: 'object' },
        },
      },
      key: '/id',
    },
    document_elements: {
      schema: {
        type: 'object',
        required: ['id', 'sourceId', 'versionId', 'text', 'role', 'order', 'headingPath'],
        properties: {
          id: ID,
          sourceId: ID,
          versionId: ID,
          text: { type: 'string' },
          role: { type: 'string' },
          order: { type: 'integer' },
          headingPath: { type: 'array', items: { type: 'string' } },
        },
      },
      key: '/id',
    },
    document_parents: {
      schema: {
        type: 'object', required: ['id', 'sourceId', 'versionId', 'order', 'elementIds', 'text', 'tokenCount', 'headingPath', 'childIds'],
        properties: { id: ID, sourceId: ID, versionId: ID, order: { type: 'integer' },
          elementIds: { type: 'array', items: { type: 'string' } }, text: { type: 'string' }, tokenCount: { type: 'integer' },
          headingPath: { type: 'array', items: { type: 'string' } }, childIds: { type: 'array', items: { type: 'string' } } },
      },
      key: '/id',
    },
    document_chunks: {
      schema: {
        type: 'object',
        required: ['id', 'sourceId', 'versionId', 'elementIds', 'text', 'tokenCount', 'order', 'headingPath', 'embedding', 'embeddedBy'],
        properties: {
          id: ID,
          sourceId: ID,
          versionId: ID,
          elementIds: { type: 'array', items: { type: 'string' } },
          text: { type: 'string' },
          tokenCount: { type: 'integer' },
          order: { type: 'integer' },
          headingPath: { type: 'array', items: { type: 'string' } },
          parentChunkId: ID,
          carriedElementIds: { type: 'array', items: { type: 'string' } },
          embedding: { type: 'array', items: { type: 'number' } },
          embeddedBy: { type: 'object' },
        },
      },
      key: '/id',
    },
    settings: {
      schema: {
        type: 'object',
        required: ['key'],
        properties: { key: ID, value: {} },
      },
      key: '/key',
    },
    config_identities: {
      schema: {
        type: 'object',
        required: ['id', 'value'],
        properties: {
          id: { type: 'string', pattern: '^[0-9a-f]{64}$' },
          value: { type: 'object' },
        },
      },
      key: '/id',
    },
    // The eleven MAS semantic collections. The db-level schemas are
    // deliberately minimal (the same rule as `memories`): the REAL write
    // gate is the generated mas-runtime/mas-workflow contracts, enforced by
    // `createMasStore` at the MasStore boundary — validating twice with two
    // schemas invites drift. There is deliberately no mas_jobs, lease,
    // retry, dead-letter or generic checkpoint collection: durable work is
    // the suite's own `_jaren_jobs` / `_jaren_job_checkpoints`.
    mas_workflows: {
      schema: { type: 'object', required: ['id'], properties: { id: ID } },
      key: '/id',
    },
    mas_workflow_versions: {
      schema: { type: 'object', required: ['versionId'], properties: { versionId: { type: 'string', pattern: '^[0-9a-f]{64}$' } } },
      key: '/versionId',
    },
    mas_templates: {
      schema: { type: 'object', required: ['id'], properties: { id: ID } },
      key: '/id',
    },
    mas_template_versions: {
      schema: { type: 'object', required: ['versionId'], properties: { versionId: { type: 'string', pattern: '^[0-9a-f]{64}$' } } },
      key: '/versionId',
    },
    mas_registry_snapshots: {
      schema: { type: 'object', required: ['revision'], properties: { revision: { type: 'string', pattern: '^[0-9a-f]{64}$' } } },
      key: '/revision',
    },
    mas_runs: {
      schema: { type: 'object', required: ['id'], properties: { id: ID } },
      key: '/id',
    },
    mas_node_attempts: {
      schema: { type: 'object', required: ['id', 'runId'], properties: { id: ID, runId: ID } },
      key: '/id',
      indexes: [{ name: 'by_run', path: '$.runId' }],
    },
    mas_messages: {
      schema: { type: 'object', required: ['id', 'runId'], properties: { id: ID, runId: ID } },
      key: '/id',
      indexes: [{ name: 'by_run', path: '$.runId' }],
    },
    mas_state_revisions: {
      schema: { type: 'object', required: ['id', 'runId'], properties: { id: ID, runId: ID } },
      key: '/id',
      indexes: [{ name: 'by_run', path: '$.runId' }],
    },
    mas_interactions: {
      schema: { type: 'object', required: ['id', 'runId'], properties: { id: ID, runId: ID } },
      key: '/id',
      indexes: [{ name: 'by_run', path: '$.runId' }],
    },
    mas_trace_artifacts: {
      schema: { type: 'object', required: ['id', 'runId'], properties: { id: ID, runId: ID } },
      key: '/id',
      indexes: [{ name: 'by_run', path: '$.runId' }],
    },
    // a budgeted run's trace size, kept beside the trace in each write's transaction; stamped with the run revision
    mas_trace_totals: {
      schema: { type: 'object', required: ['runId', 'revision'], properties: { runId: ID, revision: { type: 'integer' } } },
      key: '/runId',
    },
  },
} as const;

/** The default model is unchanged; graph columns require an explicit declaration. */
export function createTangleDbModel(options: { graphVectors?: GraphVectorDeclaration } = {}) {
  return options.graphVectors === undefined ? TANGLE_DB_MODEL : { ...TANGLE_DB_MODEL,
    collections: { ...TANGLE_DB_MODEL.collections, ...graphVectorCollections(options.graphVectors) } };
}
