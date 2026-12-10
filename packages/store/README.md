# @tangleai/store

`createResearchStore(db)` persists immutable research records, artifact admissions
and revision-fenced lifecycle state through the shared
[research contract](../research/README.md). Stage commits and native RunLog frames
share one immediate transaction. `researchRunLogId(db, projectId)` returns the
explicit projection association; the adapter does not equate it with a MAS run id.

`createTradingStore(db)` persists the eleven `trading_*` collections through
the [trading contract](../trading/README.md). One immediate transaction retains
each decision, its replay marker, intent, fills, balanced postings and portfolio;
exact replay checks every retained reference and writes nothing. It uses the
same commit planner as the in-memory trading store.

Tangle AI persistence — the MemoryStore contract over SQLite via @jarenjs/db, plus the run/event log the DAG surface reads

Install with `npm install @tangleai/store`. The npm distribution provides ESM JavaScript, TypeScript declarations, and the documented package subpaths for Node 24 and Bun 1.4 or newer.

See the [Tangle documentation](https://github.com/jklarenbeek/tangleai#readme) for architecture, examples, and runtime requirements. All public Tangle packages use one coordinated version.

## Execution hosts and backups

`openTangleDb` accepts the published Jaren `OpenStoreOptions`, with an optional
driver. Its default selects the synchronous Node or Bun SQLite driver. Injected
drivers use the same Store, transactions, memory, outcome and MAS adapters.

Jaren 0.86.0 adds `nodeProcessDriver` from `@jarenjs/db/node-process`. Retain the
opened owner and pass it through a driver adapter to `openTangleDb`; supervise
ordinary store/service calls with `owner.supervise`. The
[runnable Node example](../../examples/supervised-store.ts) exercises both outcome
domains, waits for owner exit, reopens and proves zero-effect replay:

```sh
npm run store:supervised:smoke
node examples/supervised-store.ts --db /tmp/supervised-outcomes.sqlite
```

Share one process driver per host ownership domain. A response deadline fences
the owner; `settled()` separately reports OS exit and replacement eligibility.
Reopen and inspect durable receipts before retrying an uncertain write. No
automatic replay or restart is added. This host has no synchronous/live-query
surface; importing it on Bun works, while opening refuses with `JD0003`.

`db.backupTo(path)` retains the ordinary Jaren maintenance contract, including
atomic destination replacement. Node uses online backup; Bun uses disk-backed
VACUUM INTO without materializing the database in JavaScript. A Bun copy remains
synchronous native work, without incremental native cancellation. Tests restore
WAL-backed outcome receipts on both runtimes and verify zero-effect replay.

Native physical schemas and migrations remain direct Jaren operations; this
package does not convert existing collections or grant raw SQL callers outcome
service authority. Jaren 0.87.0 provides `planSchemaChange` and
`applySchemaChange` through `@jarenjs/db/relational`, plus column references and
native JSON type inspection. A host can extend `TANGLE_DB_MODEL` for `openStore`
and pass the resulting Store to these adapters. Schema operations require an
available synchronous connection; their source-bound plans do not replace a
host's durable migration receipt. The current Tangle model needs no schema
change for the foundation update. See [what the suite already has](../../docs/ARCHITECTURE.md#what-the-suite-already-has).

## On a host's own database

An application that keeps its own SQLite file does not need a second one for
Tangle. It opens one Store whose model holds its own collections beside
`TANGLE_DB_MODEL`'s, and passes that Store to `createMasStore`, `createRunLog`,
the other adapters here and `createOpsRuntime` (with `OPS_EVENTS_COLLECTIONS`
and `jobs` in the same open). Tangle's collection names are plain words (`runs`,
`events`, `settings`, `documents`, `memories`, …), so refuse a name both sides
declare instead of letting one overwrite the other:

```ts
import { openStore } from '@jarenjs/db';
import { jobSchedules } from '@jarenjs/db/schedules';
import { TANGLE_DB_MODEL } from '@tangleai/store/model';
import { OPS_EVENTS_COLLECTIONS } from '@tangleai/ops';

const collections = { ...hostModel.collections };
for (const part of [TANGLE_DB_MODEL.collections, OPS_EVENTS_COLLECTIONS]) {
  const shared = Object.keys(part).filter(name => Object.hasOwn(collections, name));
  if (shared.length) throw new TypeError(`the host already declares ${shared.join(', ')}`);
  Object.assign(collections, part);
}
const store = await openStore({ ...TANGLE_DB_MODEL, collections }, { driver, path, jobs: { schedules: jobSchedules() } });
```

Inside one host transaction, the host's own rows, a run's start and frames and a
MAS run commit together or not at all: pass the transaction (`tx`) where the
Store goes. The run log reads before it writes, so such a transaction begins with
`store.transaction(fn, { mode: 'immediate' })`; a deferred one is refused with
`JD0014` and keeps nothing.
[`test/store/host-store.test.ts`](../../test/store/host-store.test.ts) holds
this, with no second file opened. The run log's entry (`@tangleai/store/runs`) adds 9.1 KB minified (3.4 KB gzipped) of
Tangle's own code to the Jaren packages such a host already has; the model's
(`@tangleai/store/model`) 47 KB (8.8 KB gzipped), most of it the LightRAG schema.

On PostgreSQL the same Store opens with Jaren's `postgresDriver`. The run log's subscriptions are live queries,
which Jaren keeps there by re-reading: open with `capture: { log: true }` and `live: asyncLive()` from
`@jarenjs/db/async-live`. Each frame is still its own emission under its own seq. `npm run test:postgres` runs
Tangle's store tests on PostgreSQL ([`scripts/test-postgres.ts`](../../scripts/test-postgres.ts)).

## In namespaces of a host's database file

A host that keeps one SQLite file for several applications gives Tangle
namespaces of its own there (Jaren store namespaces): every object of a
namespace is `<namespace>__<name>` in the file, Tangle keeps its collection
names, each namespace has its own migration chain, and no transaction spans
the host's rows and Tangle's. A namespace is one model with one chain, so
Tangle takes two: one for `TANGLE_DB_MODEL` (the MAS store, the run log and the
other stores here) and one for the background runtime's events and jobs
(`OPS_STORE_MODEL` from `@tangleai/ops`), which its worker thread opens itself.
Both open under the host's ownership of the file, `owner: { held: true, id }`
with an id unique to the process:

```ts
import { migrate } from '@jarenjs/db';
import { openTangleDb, tangleNamespaceStart } from '@tangleai/store';
import { runOpsWorker } from '@tangleai/ops/supervisor';   // in the runtime's worker thread

const owner = { held: true, id: `suite-${process.pid}` };
const tangle = tangleNamespaceStart();                    // today's model and its zero-step first document
const db = await openTangleDb({ path, namespace: 'tangle', owner });
await migrate({ driver, path, namespace: 'tangle' }, [tangle.migration], { baseline: tangle.model, model: tangle.model });
// the worker: runOpsWorker({ storePath: path, namespace: 'tangle_ops', owner, registry, handlers })
```

A fresh namespace starts at today's model: the store opens on it, which creates
its tables, and its chain begins with the zero-step document from the model to
itself (`namespaceStart(model, id)` plans one for any model, the runtime's
included). [`test/store/host-namespaces.test.ts`](../../test/store/host-namespaces.test.ts)
holds a host's namespace beside Tangle's two in one file, the runtime in its own
worker thread, each reopening at its own migration with no second file opened.

## Reviewed host migrations

Jaren 0.184.2 provides a complete migration lifecycle over an existing native
connection. Use `planPhysicalMigration` and `@jarenjs/linq/migration` directly;
Tangle's adapters keep using the same Store. The
[disposable example](../../examples/physical-migration.ts) runs with
`npm run store:migration:smoke` on Node, or `bun examples/physical-migration.ts`.
It previews a populated synthetic shadow, applies a saved guarded table plan,
checks the receipt after reopening, and preserves exact original memories and
activated consolidation records. It never opens an existing application path.

An application must persist and review its complete plan, retain every applied
migration in order, quiesce Store/worker users before DDL, and reopen with the
new model afterward. Enable foreign keys explicitly on raw connections. Jaren's
`migrate({ connection }, chain, options)` borrows that handle; it does not close
it. Saved per-step mappings describe the row shape at each transform/assertion.
The complete physical target records every table/index/trigger/view in its owned
scope. Repeated startup validates it and refuses drift, even with no pending work.
Do not replace guarded table steps with their printed SQL or grant raw migration
access through outcome/MAS service contracts. Shadow fixtures are separately
owned synthetic inputs, not user-row snapshots embedded in a shared plan.

### MAS trace indexes

The five MAS trace collections index `runId` through the native Jaren model.
Trace reads select one exact run and retain deterministic record order, so
historical runs do not require a full collection scan at each workflow commit.
The index changes physical storage without changing trace records or the
semantic trace-byte budget.

New databases create these indexes when opened. A database created with the
earlier unindexed MAS model takes them in either of two ways:

- **On open.** A writable `openTangleDb` adds each missing index in place, with
  its generated `runId` column, inside its write transaction, where nothing
  else about the table differs; every stored record and queued job stays.
  A read-only open adds nothing and refuses with `JD0002`. Stop every Store and
  worker on the database and retain a verified backup first, as for any
  migration.
- **Through a saved migration chain**, for an application that keeps one:
  1. Stop every Store and worker using the database, retain a verified backup,
     and load the exact prior model saved by the application.
  2. Plan from that model to the current `TANGLE_DB_MODEL` with the selected
     driver's dialect and a stable application migration ID, using Jaren's
     `planMigration`, `migrate` and `migrationStatus` from `@jarenjs/db`.
     Review and save the complete plan. The trace-index change adds generated
     `runId` columns and indexes, with no record-schema change or destructive
     draft.
  3. Append the reviewed migration to the application's immutable migration
     chain. Keep the chain's original baseline and all previously applied
     steps; supplying only the new step cannot replace existing migration
     history.
  4. Call `migrate({ driver, path }, chain, { baseline, model: TANGLE_DB_MODEL,
     shadowDriver: driver, dryRun: true })` and inspect its shadow validation.
     Apply that same saved chain with `dryRun` omitted, then verify
     `migrationStatus` and reopen through `openTangleDb`.

The two agree: where a writable open has already added the indexes, the
chain's link finds its target in place, and `migrate` records it as applied
without running its steps (its result lists it under `held`), so the links
after it still run. `migrationStatus` reports that link pending until a
`migrate` records it. Either way the change goes one way: once the tables hold
the indexes, the earlier model no longer opens the database (`JD0002`,
read-only too), so roll back only to a release that declares them.

Node and Bun regression tests qualify exact trace records, unrelated settings,
queued jobs and database integrity both ways. Applying the retained chain again
performs zero migrations. The application still owns migration approval,
backups and worker coordination; this package runs no DDL during normal trace
operations, only the in-place index addition a writable open performs.

### MAS trace totals

A run with `traceBytes` keeps its trace's size in `mas_trace_totals`: one row
per run, holding each trace array's row count and the UTF-8 bytes of its rows'
JSON, stamped with the run revision it holds for. Every trace write and run
write updates it in its own transaction, and the budget check reads it instead
of the whole trace, refusing at exactly the byte the full measure did. A run
without `traceBytes` keeps no total.

The trace is counted again, once, when the total is missing, when its stamp
differs from the run row's revision in either direction, and at every segment
claim. So a store written by 0.97.2 or earlier needs no migration: a writable
open adds the empty collection, and each budgeted run is counted at its first
write. A read-only open of such a store refuses with `JD0002` until one
writable open has added the table.

A release older than this one still opens and writes the file, but does not
keep the total. Its run writes are caught by the stamp. Two of its writes leave
the run row alone: an interaction request, and an attempt failure without a
receipt. These are counted only from that run's next segment claim, so do not
run an older release on the same file at the same time. A host that does sees no
error: until that claim the run's retained trace may pass `traceBytes` by those
rows' bytes without `TMAS2009`, and after it the next write over the budget is
refused as before.

## Optional graph vector storage

`openTangleDb({ graphVectors: declareGraphVectors(active, retained) })` explicitly
adds native vector columns to canonical graph entities and relations. Each
identity contains its settled model and positive width; retained identities keep
their required columns. The default model remains unchanged. Memory and document
recall do not use this capability.

For an existing database, save and review `planGraphVectorMigration(before,
after, id)`, stop its readers and writers, and apply the complete saved chain with
`applyGraphVectorMigrations`. Jaren owns model comparison, shadow validation,
backfill, history and drift checks. Reopen with the resulting declaration.
Jaren 0.184.2 still refuses `dryRun: true` for a pending vector derive step
with native cause `JD0023`; this adapter preserves that refusal. Actual migration
still validates its shadow before applying. A preview failure is not a successful
dry run.

`TVEC1003` identifies a Tangle staging or migration precondition refusal;
`TVEC1004` retains a native migration failure or drift report. A returned native
status with `upToDate: false` is a refusal even when no migration was pending.

`createGraphVectorRank(db, declaration)` exposes explicit native candidate reads
and diagnostics. A host can opt a graph store into qualification with
`{ ...createLightRagStore(db), rankRows: rank.rows }`. The default graph store
uses its existing sweep. Each native request verifies `knn`, the selected width,
and a rank-only residual; an unproven plan returns `null` for the counted sweep
fallback. Wrong probes refuse with `TVEC1001`. Execution errors retain their
cause and cannot impersonate empty results. Diagnostics include actual native
row, candidate, full-fetch and diversion counters, bounded plan/refusal samples,
and a reset operation. Native full-trace retrieval requests every candidate;
its physical read volume is not bounded by the selected top-k window.

Identity changes use `createGraphVectorStage` with a separate disposable native
store, the currently active declaration, and an injected target embedder. Both
widths must already exist. `initialize` snapshots the complete corpus and retains
a primary reservation. `stage` calls the host's existing document preparation
and graph preparation seams. It requires unchanged source bytes and chunking;
partial or failed preparations cannot promote. Completed source preparations
replay with zero embedding calls and zero writes. Recovery of an interrupted
attempt requires `resumeInterrupted: true` after the host has stopped that attempt.
Staging uses compact graph write plans: incoming contribution bytes occur once,
and prior preparations remain in storage with checked hash bindings. The joint
transaction resolves their exact bytes for writes and replay, avoiding aggregate
JSON string limits caused by repeated caches while preserving retained evidence.

`promote` checks source heads and the settled identity inside one immediate
transaction, then uses the ordinary joint document/graph owner to swap every
source. A fault rolls back the entire swap. A retained identity can be staged
back using its saved document and graph preparations, preserving original
profiles, vectors and evidence without embedding calls. Replaying an old swap
writes nothing and does not rewind a newer identity. The lifecycle bounds are
128 active sources, 100,000 retained chunks and 32 rollback authorities.

`abandon(reason)` releases an unpromoted reservation and retains its reason.
`disposeGraphVectorRollback` relinquishes one rollback authority with an exact
revision and reason; it preserves the evidence and an audit record. Removing a
column requires `dropState` and a reviewed independent shadow fixture. Native
preconditions refuse removal while active rows, retained rollback authority, or
a pending stage still needs that width. The
[disposable migration example](../../examples/vector-migration.ts) demonstrates
backfill, reopen, a complete identity swap, exact rollback, explicit disposal,
column removal and zero-step replay on Node and Bun:

```sh
npm run store:vector:smoke
bun examples/vector-migration.ts
```

The [graph scale report](../../docs/VECTOR_SCALE.md) separates full retrieval
latency from ranking and fetch costs, and records build, backfill and complete
isolated staging work. Optional columns and successful parity alone do not
establish a production performance improvement.

## Sourced gazetteers

`createPlaceDbStore(db)` persists a header and one canonical row per entry in
`PLACE_COLLECTIONS.place_gazetteer`, included in `TANGLE_DB_MODEL`. Loads accept
a closed gazetteer document or the frozen view from `createGazetteer`. Each load
uses a native immediate transaction. Identical replay checks the complete row
inventory, payloads and coordinate mirrors and writes zero rows; a changed
revision under the same id is refused. Use a new id for a revised gazetteer.
Failures return `TPLC1010`; partial writes roll back.

`entry(id, entryId)`, `entries(id)` and `entriesInCells(id, cells)` return place
result values. Reads verify the full revision and mirrors in one transaction.
Cell queries accept only native precision-six geohashes. Their predicates lower
to native SQL; `placeReadDocument` exposes the actual plan. On the sourced
fixture SQLite chooses the `by_gazetteer` seek and filters cells, despite the
declared `by_gazetteer_cell` index. Full inventory verification still reads the gazetteer, so this
adapter makes no bounded read-I/O claim. Distance refinement and radius coverage
remain the caller's responsibility. `stats()` counts committed row writes and
entered transactions, including reads and failed attempts.

Longitude and latitude are numeric mirrors in each JSON row; the declared
gazetteer and cell indexes materialize their own native scalar columns. No
longitude/latitude index, derived bounding box or R-tree is created.

The [registered candidate-scale receipt](https://github.com/jklarenbeek/tangleai/blob/main/benchmark/receipts/place-scale-2026-11-18.json)
keeps the in-memory sweep after both Node and Bun meet the target on the
50,000-entry sparse synthetic workload. Bbox and R-tree trials remain
untriggered. That measurement reuses the internal candidate owner; synthetic
sources are still refused by the public loader. It excludes the complete
sourced adapter's inventory validation and does not qualify its end-to-end I/O.

The additive collection preserves existing memory and temporal records. The
[place API guide](https://github.com/jklarenbeek/tangleai/blob/main/packages/memory/docs/PLACE.md)
describes the shared source, geometry and refusal contracts.

## Temporal projections

`createTemporalDbStore(db)` implements `@tangleai/memory/temporal`'s transactional
protocol through Jaren immediate transactions. `TANGLE_DB_MODEL` adds
`temporal_occurrences`, `temporal_claims`, `temporal_heads` and
`temporal_operations`. Projection envelopes share the claim collection with an
explicit record kind. Existing databases acquire these collections through the
Jaren model owner; the legacy memory schema and timestamps keep their meanings.

Sources, claims and projections are immutable. Activation compares head version
and revision, then stores the new head and completion receipt atomically.
Same-key replay after reopening writes zero records; failures leave the previous
projection active. Unknown provider effects remain uncertain and cannot be
automatically retried. Raw database writes are trusted-host administration.

Numeric mirrors have distinct names: `observedAtEpochMs`, `knownAtEpochMs`,
`validFromEpochMs` and `validUntilEpochMs`. Unknown bounds have no invented numeric
sentinel. `inspectTemporalSeek` exposes scoped observed-range and claim-as-of
candidate queries with actual Jaren `explain`/`stats` and possible truncation.
`selectTemporalDbAsOf` probes one extra candidate, refuses incomplete coverage,
and refines validity/conflicts before selecting evidence. An expired latest row
cannot hide an earlier valid assertion. The 10,000-claim native benchmark
also reports the companion scoped unknown-bound probe: numeric seeks alone
cannot establish absence of unknown-time evidence. This probe's plan and stats
are returned as `uncertaintyCheck`; candidate-seek timings exclude that refinement.
The benchmark
qualifies these simple seeks on Node and Bun; general semantic retrieval still
validates and ranks a snapshot in memory. Native seek evidence does not qualify
million-token scale or the entire query as SQL execution.

`legacyTemporalProjection` from memory and `backfillTemporalBatch` from store offer
explicit backfill. The database variant stages bounded batches with a durable
cursor before atomic activation. It preserves legacy text, IDs, embeddings,
timestamps and supersession; claims begin with unknown validity and report
`unrecoverableHistory: true` because overwritten occurrences cannot be recovered.
No backfill runs automatically. See the
[public temporal guide](https://github.com/jklarenbeek/tangleai/blob/main/packages/memory/docs/TEMPORAL.md)
and [SQLite example](https://github.com/jklarenbeek/tangleai/blob/main/examples/temporal.ts).

## Forecast lifecycle storage

Forecast lifecycle storage uses `createForecastStore(db)` with eleven
`forecast_*` collections. The `@tangleai/forecast` package validates records,
derives their question/scope indexes and owns immutable puts and lifecycle
commands; this adapter supplies immediate SQLite transactions. A finalized
checkpoint publishes its prediction, trace, evidence and note atomically.
Faults roll back every member, and replay after reopening writes zero new rows.
Adding the collections preserves existing memory rows on Node and Bun.

## Atomic outcome storage

`createOutcomeStore(db)` implements `@tangleai/outcomes`' atomic owner over Jaren
immediate transactions, with `outcome_records`, `outcome_keys`, `outcome_heads`
and `outcome_operations` alongside the existing `memories` collection. Immutable
records carry per-scope sequence values. Head activation compares version and
revision; projection changes current memory confidence and its terminal receipt
in the same transaction. Its `memories` property is that same owner's memory
view, not a separately attached store.

```ts
import { openTangleDb, createOutcomeStore } from '@tangleai/store';
const db = await openTangleDb({ path: '/tmp/outcomes.sqlite' });
const store = createOutcomeStore(db);
// Pass store to createOutcomeService with the host's scope, adapters and resolver.
// Close db when the host is finished.
```

Node and Bun use the installed Jaren SQLite drivers. Tests cover independent
handles, rollback faults, abrupt process exit, reopening, and zero-effect
completed replay. A driver busy refusal can require an explicit retry after
contention. Unknown external completion remains uncertain until host
reconciliation; SQLite does not make remote effects transactional. A reservation
is audited before external work, and no-dispatch reconciliation fences the old
worker. Do not combine this receipt store with unrelated nontransactional memory
and claim atomic projection.

History filtering and pagination execute as indexed scope/sequence SQL queries
with LIMIT. That bounds returned records; it is not a driver-wide CPU or scan
budget. The service caps ancestry traversal and detects corrupt immutable bytes.
Raw database writes remain trusted-host administration, outside supported API
authority guarantees. See [the outcome kit](../outcomes/docs/ADAPTERS.md) and the
[measured replay](../../docs/OUTCOME_BENCHMARK.md).


## Consolidation evidence

`createConsolidationDbStore(db)` and `createConsolidationDbPersistence(db)` use
Jaren transactions for immutable source/artifact records, pending buffers and
operation receipts. The four additive collections preserve ordinary memories;
Node and Bun share the [memory contract](../memory/docs/CONSOLIDATION.md).
Sources remain stored after activation, and identical completed passes write
nothing after close/reopen. Snapshot reads validate a whole scope; this is not
a claim of bounded historical storage or large-corpus query latency.

Reservation/CAS records each dispatch before a host callback. Known returned
results and prepared artifacts survive reopen; activation stores the complete
artifact set, pending-buffer update and receipt in one transaction. Unknown
external outcomes remain held until explicit stopped-host resolution. The store
never invokes a provider or retries work. Host runners persist pending arrival
and successful completion for count/time/manual eligibility; close a runner and
await its active work before closing its database.

## Grounding state

`createGroundingStore(db)` implements `GroundingStore` from
`@tangleai/grounding` over nine additive collections. The domain package owns
closed validation, immutable record checks and the session transition planner;
the adapter supplies one immediate transaction for each operation. An answer and
its terminal session revision commit together when `putAnswer` receives the
expected revision. Identical record replay reports zero changes, stale revisions
refuse, and any partial write rolls back. Curated manifests require explicit
curator provenance; request-local web evidence is never automatically promoted.

Grounding `putWebResult(run, evidence)` validates the run and its evidence
ownership and commits them on the same existing transaction. No separate web
database or persistence owner is introduced. Retained web traces replay without
new network or model work.

`createGroundingSegmentHost` composes the public grounding host with the native
MAS store, worker and queue. It enqueues a version-bound segment, reconciles
accepted interaction responses and resumes committed attempts. The native
worker owns leases, renewal, retries and polling. A bounded wait handles a
competing process that claims the same job between inspection and worker start;
it adds no polling loop or event channel. Desktop startup resumes unfinished
runs, including a saved answer whose final workflow commit was interrupted.

## Joint document and graph admission

`createCorpusPromotion({db, documents, lightrag})` prepares graph contributions
outside a transaction, then `promote({document, contribution, expectedHead})`
activates both document and graph in one immediate transaction. It checks the
native source fence, complete document/chunker/embedding identity, current
canonical snapshot and actual evidence before the first write. Partial document
or graph extraction requires explicit `allowPartial: true`. A refusal or thrown
write failure leaves both previous heads unchanged. Exact replay writes zero rows.

Preparation returns unchanged with zero graph calls when the document and graph
identities agree. Replacement withdraws obsolete claims before adding new ones;
unaffected canonical revisions remain stable. `retract(sourceId)` withdraws the
active contribution while retaining document evidence and the last source fence.
Identical retained contributions reactivate with zero new model or embedding
calls. Exact cached profile bases are reused; changed bases use deterministic
unions of the retained claim descriptions, identified as `retained-evidence` in
the audit. This reuse does not claim fresh model profiling quality.

Ordinary document activation refuses a version change for an indexed source;
use joint promotion to keep its graph consistent. Metadata refresh and failure
recording cannot restore a concurrently replaced or retracted source pointer.
`activateDocumentWithin` exposes the same document transaction body for scoped
host composition; callers own the surrounding transaction and admission checks.

`collectDocumentGarbage(db, {dryRun, resolvers})` defaults to a dry run. It only
collects evidence rows of superseded or failed versions, keeping version records.
Active source pointers, retained graph records, chat citations, nested run
summaries and named host resolvers protect referenced evidence. All resolver
checks complete before deletion. The result lists eligible/deleted versions and
every reference that retained a candidate; a second run deletes nothing. Host
resolvers consume preloaded reference data and must not call a root database
handle while this transaction is open. See `examples/lightrag.ts` for the public
keyless lifecycle and explicit collection step.

## Durable training jobs

`@tangleai/store/experiential-jobs` composes experiential training tasks with
the native database job runner and injected `compileDag`. A caller-supplied
specification digest identifies one queue row; duplicate enqueue preserves the
original run. The worker retains versioned checkpoints and checks its current
renewed lease inside each experiential transaction. Domain progress and native
checkpoints both refuse a stale attempt.

Submit reserves its effect before contacting the backend. Polling consumes one
durable credit per inspection and uses native job retries for later checks.
An uncertain submission pauses until an explicit host lookup reconciles the
original job; it is never automatically sent again. Verified artifact
registration and training completion commit together. Hosts start and stop
workers explicitly, and supply clocks, backoff sleep, budgets, example lookup
and artifact byte access. See the [experiential package](../experiential/README.md)
for the closed backend and lifecycle contracts. Training quality and activation
remain separate from this operational conformance.
