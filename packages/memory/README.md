# @tangleai/memory

Evidenced memory storage, ingest policies, retrieval and outcome learning over an injected store.

Install with `npm install @tangleai/memory`. The distribution provides ESM JavaScript, TypeScript declarations and public subpaths for Node 24 and Bun 1.4 or newer.

The selected default disables novelty filtering, contradiction resolution and crystallization (each lowers to threshold 2). Memory retrieval uses k = 10 and minScore = 0. The pipeline's offline embedder is `hash-trigram-512`; its width was selected by lexical evidence recall independently of the live answer experiment. Explicit thresholds and retrieval overrides retain their meaning. Existing vectors keep their model/dimension identity and must be re-embedded before they can rank against a different embedder.

```ts
import {
  DEFAULT_MEMORY_POLICY, POLICY_PROVENANCE, policyThresholds,
  MEASURED_MEMORY_POLICIES, SHIPPED_LEGACY_POLICY, SHIPPED_LEGACY_CELL_ID,
} from '@tangleai/memory/policy';

const thresholds = policyThresholds(); // selected default: all three thresholds are 2
console.log(DEFAULT_MEMORY_POLICY.retrieval); // { k: 10, minScore: 0 }
console.log(POLICY_PROVENANCE.reportId); // exact source report for the decision
```

`MEASURED_MEMORY_POLICIES[cellId]` contains measured alternatives with their original effective values and labels. `SHIPPED_LEGACY_POLICY` aliases the historical shipped cell (novelty 0.97, contradiction 0.8, crystallization 0.9, maxPairs 20, k 10, minScore 0, hash width 64). This is opt-in data, not a recommended provider profile. To reproduce its pipeline settings:

```ts
import { createMemoryUnitStore } from '@tangleai/memory';
import { createPipeline } from '@tangleai/pipeline';
import { createHashEmbedder } from '@tangleai/models/embed';

const store = createMemoryUnitStore();
const legacyPipeline = createPipeline({
  store,
  thresholds: policyThresholds(SHIPPED_LEGACY_POLICY),
  embedder: createHashEmbedder({ dims: SHIPPED_LEGACY_POLICY.embedding.dims }),
});
// Use SHIPPED_LEGACY_POLICY.retrieval explicitly when recalling its memories.
```

The [registered report](https://github.com/jklarenbeek/tangleai/blob/main/docs/LOCOMO_POLICY.md) selected inert: the challenger gained F1 0.000719 over 89 held-out questions, with 95% interval [-0.001464, 0.003216]. Its paired SD was 0.011458; the registered minimum detectable effect was 0.002380 (1.96 × standard error, a precision diagnostic rather than a powered equivalence test). Every clause except a positive overall interval passed. This does not prove equivalence or a general absence of benefit. The result is bounded to one dataset, model and sample; disabling resolution can leave conflicting observations retrievable.

`POLICY_PROVENANCE` carries report, registration, cell, source, challenger and transition identities, per-field measurement tiers, decision clauses and power. `POLICY_CONTRACT_REVISION` is the Jaren contract revision; JSON contracts are exported at `@tangleai/memory/schemas/policy.contract.json` and `@tangleai/memory/schemas/policy.schema.json`. Config profiles reference this owner rather than copy its values. Generation reads validated benchmark evidence only during development; runtime packages never import benchmark files.

From the repository root:

```sh
npm run policy:check
npm run policy:contract:check
npm run emit:policy -- --check
```

The drift check validates the immutable live evidence, regenerates the expected artifact in memory, checks the registry reference and probes the public runtime behavior. `npm run policy:generate` writes a default only from a complete eligible confirmation; regenerate declarations with `npm run emit:policy` after a contract change. Contract compatibility is checked against the committed v1 fixture.

## Contradictions resolved as one operation

`resolveContradictions` marks the older unit superseded and stores the judge's
synthesized resolution as one operation. A store that offers the optional
`mutate({ put, delete })` (the in-memory `createMemoryUnitStore` does) writes
both or neither; on any other store the resolution is written first and taken
back if the loser cannot be written. A loser already superseded, by this winner
in a replayed pass or by another earlier in the same pass or in a concurrent
one, is counted in `alreadyResolved` and never written again; `applicationSkips`
counts only a loser that was gone.

## Temporal memory

`@tangleai/memory/temporal` adds explicit occurrence and claim identity, cited
preparation, knowledge cutoffs, historical retrieval and deterministic calendar
answers over an injected transactional store. Equal-text occurrences retain
their own evidence; observation time, knowledge time and claim validity are
distinct. Unknown or conflicting evidence produces typed refusals.

The [temporal API guide](docs/TEMPORAL.md) documents contracts, supported time
operations, provider budgets, fallback, immutable projections and reopen replay.
Run `npm run temporal:smoke` from the checkout for the public SQLite example.
The lane remains opt-in/off: strict fixtures and full LongMemEval source
qualification pass, while live QA improvement and deployment cost remain
unmeasured. Ordinary recall and the selected policy above remain the default.

## Place memory

`@tangleai/memory/place` supplies immutable sourced point gazetteers, exact alias
matching with original citations, qualified location claims and explicit spatial
gates. `recallPlace` and `answerPlace` combine the declared semantic pool with
complete subject-qualified histories, native backward joins, validity checks and
geodesic movement. Nearby queries cover nine contiguous cells before distance
refinement; uncertainty, missing positions and exhausted budgets return coded
refusals. Geometry kernels stay in Jaren and evidence/time semantics stay in the
temporal owner.

The [API guide](docs/PLACE.md) documents source policy, query budgets and limits.
The [measured fixture](https://github.com/jklarenbeek/tangleai/blob/main/docs/PLACE_BENCHMARK.md)
retains paired losses, coverage, correct refusals and actual memory/Node/Bun
SQLite outcomes. Its registered sparse candidate sweep meets the target without
another index; complete adapter validation is outside that timing. Live
extraction is unmeasured and ordinary routing remains off. Run
`npm run place:smoke` for the [three-entry public example](https://github.com/jklarenbeek/tangleai/blob/main/examples/place.ts)
with SQLite reopen and zero-write replay.

## Outcome confidence

`applyOutcome(store, report, {options}?)` adjusts confidence once per cited entry
in that call: success +0.15, failure −0.25, partial +0.05 by default, starting at
0.5 when absent and clamping to [0.1, 1]. It preserves the legacy behavior:
duplicate citations apply repeatedly, repeated calls apply again, and `report.at`
replaces fact time. Its four-method store interface supplies no durable replay
receipt or atomic multi-memory guarantee; a failed later write can leave an
earlier write applied. A host-supplied report is not independently resolved by
this helper.

`projectOutcomeConfidence(unit, outcome, options?)` is the shared pure arithmetic
helper. It returns a detached unit and preserves all fields except confidence.
For independently evidenced scoring, sorted unique authorized citations,
preserved fact timestamps and atomic receipt-plus-memory updates, use
`@tangleai/outcomes` with its own memory store or `@tangleai/store`'s
`createOutcomeStore(db)`. Missing cited ids are terminal counted skips there;
a completed projection never reapplies after the id is restored. See the
[outcome adapter kit](../outcomes/docs/ADAPTERS.md).


## Immutable consolidation and routing

`@tangleai/memory/consolidation` supplies bounded deterministic topic previews, Jaren lexical routing, supported structured synthesis with durable recovery, host-driven triggers and Jaren contract operations, qualified source snapshots, immutable
artifacts, bounded pending admission, atomic activation and durable operation
receipts. Equal-text occurrences remain distinct and failed passes retain their
evidence. The [API guide](docs/CONSOLIDATION.md) documents identity, replay,
revision/generation rules and content-trust limits. These explicit storage APIs
start no background work and do not change the selected memory policy.
