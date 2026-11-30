# @tangleai/trading

Closed trading records, point-in-time providers, deterministic signals and
atomic simulated execution with corporate settlement and hard risk limits, plus
compiled prompts and a resumable analyst, research, trader, risk and fund-manager workflow. Importing the package performs no
filesystem, network or database work. Hosts supply market observations and a
store; the package has no live broker connection.

The schema at `@tangleai/trading/schemas/trading` owns the generated declarations
at `@tangleai/trading/contracts`. Every record has a content-derived hyphenated
`id` and canonical SHA-256 `revision`. `createTradingRecord(kind, body)` assigns
both and returns a frozen value. `validateTradingRecord(record)` verifies its
shape, temporal meaning and content identity. Outcomes are `{ valid: true,
value }` or `{ valid: false, issues }`; each issue has a stable `TTRD` code and
JSON Pointer.

```ts
import { admit, latestBarsAsOf, createMemoryTradingStore } from '@tangleai/trading';

const store = createMemoryTradingStore();
const admitted = await admit(observations, session.closeAt);
const latest = await latestBarsAsOf(bars, session.closeAt, manifest.assets);
```

The snippet assumes validated host records. Admission compares `availableAt`
numerically with the cutoff, including equivalent UTC offsets; it never uses
`eventAt` as a substitute. Future observations are counted `TTRD1003` refusals.
The backward as-of join retains every requested asset, with `bar: null` and an
incremented `missing` count where no bar was available. Inputs are detached
before asynchronous validation. `sessionIndex` verifies complete calendar
links and nonoverlapping intervals; interval lookup excludes the exact close,
while `cutoffFor` explicitly returns that close as the decision cutoff.

`createFixtureProviders` builds seven injected seams: calendar, market,
fundamentals, news, social, insiders and profiles. The host loads the corpus and
supplies its explicit `eventAt` and `availableAt` publication envelope. Those
times cover the captured provider revision; each observation still has its own
publication time. Neither timestamp substitutes for the other. The factory
returns `{ providers, snapshots, bindings }`, where each immutable snapshot is
content addressed and each binding selects one provider snapshot.

`createReplayProviders({ manifestId, snapshots, bindings })` verifies that exact
capture. A missing bound snapshot returns `TTRD1007 unavailable`; a snapshot
revision or observation published after the cutoff is counted in `refused`.
There is no live fallback. All seven methods receive the cutoff, including the
calendar, whose revised session schedule must also have been published.

```ts
import { createFixtureProviders, buildSnapshot } from '@tangleai/trading';

const captured = await createFixtureProviders({
  manifestId: manifest.id, eventAt: captureEventAt, availableAt: captureAvailableAt,
  sessions, observations,
});
if (captured.valid) {
  const result = await buildSnapshot({
    manifest, asset, session, portfolio, providers: captured.value.providers,
  });
  if (result.valid) {
    const { snapshot, observations: admitted, sessions: calendar } = result.value;
    // Retain calendar and admitted observations before storing this snapshot.
  }
}
```

`buildSnapshot` returns the immutable snapshot plus its admitted observations
and calendar so a host can persist its references. It independently validates
injected provider responses, rechecks observation identities and publication
times, and sorts citations by `(availableAt, id)`. Partial provider failures
remain in `providerErrors`; an unavailable calendar refuses the whole snapshot.
`staleness` is the number of linked trading sessions since the latest admitted
daily bar, or null when none is available. Daily bars must use their session's
close event. The store recomputes staleness from retained evidence; missing
calendar links and forged ages are refused. Snapshot construction does not
mark a portfolio or execute trades.

`tradingArtifacts` and `@tangleai/trading/artifacts` expose twelve immutable
GMPL-compiled prompts. `npm run trading:artifacts -- --check` verifies the build.
The four research prompts use GMPL's structured-debate contract; the other roles
use the domain-trading namespace. Output schemas are closed and model text is
normalized through MAS once, with at most one repair on the shared budget.

`buildAnalystRegion({ catalog, profile, limits })` returns canonical MAS nodes,
messages, entry/exit bindings and schemas. Each fundamentals, sentiment, news
and technical lane has a prepare task, agent and report checker. The region
requires concurrency and fan-out capacity for all four lanes. Hosts compose it
into an immutable workflow and execute it with their MAS store and clients.

`createTradingHostBindings({ catalog, manifest, snapshot, providers, portfolio,
provenance })` returns the registry document, task handlers, read tool bindings,
message adapters, immutable projections and a tool audit. `snapshot` is the
complete `buildSnapshot` bundle. The manifest pins the catalog revision; the
host's `provenance(role)` supplies the actual model identity and observed spend
of the settled agent attempt. Scripted fixtures use explicitly recorded zero
monetary cost. Runtime bindings do not resolve providers or model credentials.

Fundamentals sees facts and profiles, sentiment sees social and insider records,
news sees news records, and technical sees admitted bars, corporate actions,
deterministic signals and numeric ADX, CCI, cumulative VWAP, volume ratio and KDJ.
The numeric view declares its parameters, window endpoints, publication time and
null warm-up values. ADX uses fourteen sessions, CCI and volume ratio twenty,
and KDJ nine/three. Historical bar revisions are selected before computing
indicators and signals, using the same causal OHLC normalization. The prompt view carries each evidence id and digest once, with its
observation data and publication times; the checker retains the complete source
records. Portfolio context contains cash and positions, excluding raw close
marks and equity that might not yet have been published.

The read tools `bars-window`, `fundamentals-facts`, `news-items`, `social-items`
and `insider-events` are restricted by the invoking role. Their closures bind
asset, cutoff and retained evidence. Arguments may narrow `limit`, `since` and
`cutoffAt`; another asset or a wider range returns a counted `TTRD1003` error.
Provider output is revalidated against the exact role projection. Invented,
hidden or changed citations fail with `TTRD1004`. An evidence-free report must
abstain explicitly. Citation resolution establishes provenance, not entailment.

`createTradingReadTools` also accepts host-owned `rolesByInvocation` capabilities
for an explicitly combined role. Each declared native invocation receives only
the union of its named analyst projections and tool permissions. Model arguments
cannot grant capabilities or change the invocation identity. Undeclared callers,
unknown roles and duplicate declarations are refused.

Completed reports retain the normalized analysis, claims, limitations, horizon,
confidence, prompt revision, model identity and spend in their content address.
Analyst tasks cannot create orders or change a portfolio.

`reportsToEvidence(reports)` projects the four immutable analyst reports in a
fixed role order. Each finding becomes a native GMPL evidence unit named
`<report id>:f<ordinal>`; its digest binds the finding text and cited observation
ids. `researchInput({ manifest, asset, session, reports })` binds that projection
to the decision scope. Researchers receive these report units and permitted
round history; they do not receive raw observations or a data tool.

`tradingResearchDomain(catalog)` binds the compiled trading prompts to GMPL's
structured debate. `materializeResearch({ host, manifest, catalog })` returns
the native template instance, validated workflow, plan, registry, CONFIG catalog
and content bindings. The manifest declares every research role's profile; the
native pattern uses the selected host profile for those roles. Its two
participants and maximum rounds come from the manifest. Native ceilings, host
caps and manifest caps can only narrow execution. Materialization preserves
native GMPL/MAS diagnostics; trading content refusals retain the `TTRD` codes.

`buildResearchAndTraderRegion({ materialized, catalog, profile })` embeds that
native child and adds preparation, verdict reconstruction and trader checks.
Composition and host binding check the compiled catalog and native policy;
host binding also checks the manifest's round count, profiles and limits.
It returns the region and the merged registry document. It does not replace
any native task handler or round controller. The trader profile is independent
of the research profile. `createTradingResearchHostBindings({ manifest,
snapshot, portfolio, catalog, materialized, trace, provenance })` supplies the
content bindings. The injected `trace()` reads the active MAS run;
`provenance(attempt)` supplies the observed model identity and spend. Calls,
tokens, tool usage and active time must agree with the durable attempt.

`researchVerdict(...)` reconstructs attributed position/rebuttal artifacts,
including their prompt revision, model, spend, round, phase, native idempotency
key, attempt number and prior visible turns. These semantic keys keep artifact
identities stable when recovery allocates additional database sequence numbers.
The verdict retains the exact native result, raw judge output, effective
gate action, terminal disposition and unresolved findings. A supported
contradiction can overrule an `accept`; the original judgment remains visible.
The final permitted round explicitly yields `no-consensus`. SQLite recovery
retains completed attempts without repeating model calls; restored nodes and
replay events remain separate native counters.

`checkTradeProposal(...)` accepts buy, sell or hold, next-open timing, a horizon,
an assumed portfolio and citations to the visible reports or verdict. Buy/sell
requires either a quantity or a target weight. Numeric sell quantities above
the position are retained with `exceedsPosition: true`; the hard policy gate owns
execution eligibility and weight conversion. The proposal can neither place
an order nor change cash or positions. Raw close marks stay out of its portfolio
view. `tradingWorkflowIssue(run)` maps native budget exhaustion to `TTRD1009`
while retaining the native cause; an incomplete workflow produces no proposal.

`materializeTradingRisk({ host, manifest, catalog })` authors and validates a
native MAS round for risky, neutral and conservative personas, followed by a
distinct facilitator. `buildRiskRound` and `buildRiskPattern` expose the same
builders. Personas receive identical proposals, cash/positions, immutable
policy, artifact evidence and prior turns. Their claim ids are qualified by
round and persona; turns are retained in declaration order. The facilitator
receives the current finding ledger, may disposition only delivered claim ids,
and must retain supported findings through GMPL's evidence validator and merge.
Raw judgments, advisory recommendations and stable native attempt keys remain
in the verdict. Stops are recommendations. An unfinished final round explicitly
returns `no-consensus` with the original proposal marked `unadjusted`.

`buildRiskAndDecisionRegion({ riskMaterialized, catalog, profile })` adds the
fund manager and deterministic `order-validate` task. The accompanying
`createTradingRiskDecisionHostBindings(...)` uses injected trace/provenance
readers and immutable snapshot content. The manager may cite only the exact
proposal and risk verdict; `checkFundManagerDecision` preserves those identities
and observed model spend. Only its checked output reaches order admission.

`toOrderIntent({ manifest, snapshot, portfolio, proposal, riskVerdict, decision,
valuationObservations? })` returns an uncommitted financial decision, an intent
or null, violations and counted adjustments. It reads policy from the manifest.
Hold and rejection yield no order. Approval cannot broaden the trader or risk
intent; modification may only reduce size, using the same affine sizing and
broker economics as execution. Non-null intents cite the exact proposal, risk
verdict, fund-manager artifact and price evidence. Target weights are converted
against the admitted marked portfolio, then whole-share policy applies.

Admission values held assets with published bars at the decision cutoff;
`valuationObservations` supplies admitted evidence for other held instruments.
It never uses the next open or unreported close marks. Missing quotes, a missing
next session, or a corporate action after the latest published bar produce a
counted `TTRD1007` abstention. A fresh post-action bar is required rather than
assuming an unobserved market repricing. These quotations do not execute or
persist fills. Actual next-open execution still rechecks hard limits against
its retained execution bar and current cash/positions.

The five signal policies `buyAndHold`, `macdCross`, `kdjRsi`,
`zeroMeanReversion` and `smaCross` take identity-verified bars and explicit
`TradingSignalParameters`. Retain those parameters as `manifest.signalParameters`
when running a strategy. Inputs require one chronological revision per asset
and session, admitted before they reach the policy. Each result is an aligned
array with null warm-up and long/flat targets, observation citations and a
publication time no earlier than any input it used. Historical restatements
must be selected at the decision cutoff before constructing the window.

`TRADING_SIGNAL_DEFAULTS` declares causal adjusted OHLC, MACD 12/26/9, KDJ 9/3
with RSI 14 and J/RSI entry thresholds 20/30 and exit thresholds 80/70,
mean reversion over 20 sessions at one sample standard deviation, and SMA 5/20.
Mean reversion enters below mean minus that deviation and exits above the mean.
These are declared comparison settings, not claims of optimal performance.

`adx`, `cci`, `vwap`, `volumeRatio` and `kdj` are direct exports of the native
Jaren kernels. ADX uses TA-Lib seeding and returns `plusDI`, `minusDI`, `adx`;
VWAP accepts aligned reset flags; volume ratio divides current volume by the
preceding period's mean, excluding the current sample. Native KDJ defaults to
14/3 and returns stochastic K/D with J = 3K − 2D; the signal policy explicitly
passes 9/3. Arrays and Float64Array are qualified against pinned Python/ta/TA-Lib
reference vectors, including identical null warm-up and zero-volume gaps.

The injected `TradingStore` has eleven record tables. Retain the manifest and
sessions, put observations, then call `initializePortfolio` with the declared
cash and zero positions. Snapshots reference a retained portfolio and admitted
evidence for their asset and session. `stageArtifact` binds one immutable
artifact to a decision-stage key. Citations and structural predecessor references
must name admitted observations or already retained artifacts in that same
manifest, asset, session and snapshot. Retain reports before turns, turns before
the verdict, and the verdict before its proposal; immutable predecessor order
prevents a circular evidence chain.

`commitDecision` is the sole financial write boundary. Its input carries
`expectedPortfolioId`, a decision key, decision, optional intent, fills,
double-entry ledger postings, the resulting portfolio and bound `markBarIds`/`actionIds`. Its `mode` is `trade`, `settlement` or `valuation`, with the reserved key stages `broker`, `corporate-action` and `valuation`. The shared planner
checks scope, next-session execution, the predecessor, balanced postings and
the exact cash, quantity, cost-basis and valuation transition. Fills name a retained `sourceBarId`; admission recomputes its next-open price, commission and slippage under the immutable manifest and rechecks every risk limit. Corporate actions must settle before their asset trades; a close valuation seals that session. Whole-share,
long-only market fills cannot overspend cash. An immutable commit marker binds
the complete input and ordered record references. Exact replay verifies those
records and writes zero rows; conflicting bytes or stale predecessors return
`TTRD1006`. Concurrent identical commits apply once.

```ts
import { openTangleDb, createTradingStore } from '@tangleai/store';

const db = await openTangleDb({ path: 'simulation.db' });
const store = createTradingStore(db);
try {
  const result = await store.commitDecision(plan);
  // Inspect result.valid before treating the decision as committed.
} finally {
  await db.close();
}
```

The SQLite adapter and memory store share the same validator and planner. One
immediate database transaction retains the decision marker, intent, fills,
postings and portfolio together; a failure at any write rolls them all back.
Reads return detached records. `TradingPersistence` permits another host
adapter, which must provide equally atomic, serialized transactions.

| Code | Boundary |
|---|---|
| `TTRD1001` | Shape, finite JSON or invalid time |
| `TTRD1002` | Content identity or missing run reference |
| `TTRD1003` | Calendar, availability or future state |
| `TTRD1004` | Evidence or artifact reference |
| `TTRD1005` | Unsupported execution, cash/position refusal or hard risk limit |
| `TTRD1006` | Conflicting replay, ledger or portfolio transition |
| `TTRD1007` | Provider failure or unavailability |
| `TTRD1008` | Stage protocol violation |
| `TTRD1009` | Budget or execution eligibility |

The registered [trading instrument](../../docs/TRADING_BENCHMARK.md) derives
controls from an original synthetic fixture. Its privileged oracle is an
accounting control, not a feasible trading result. The instrument measures
indicator vectors and baseline signal crossings separately from simulated execution
returns. All five baselines and the complete scripted model workflow execute
through the public engine. Their financial results retain separate manifests
and the same execution conventions.

`planFill({ manifest, portfolio, intent, session, bar })` plans one complete
market fill at the next linked session's raw open, including adverse slippage,
commission, balanced postings and a new portfolio. Missing bars return
`TTRD1007`; stops, limits, oversells and overspending return `TTRD1005`.
`markPortfolio` derives session-close marks and reports missing assets; a missing
bar preserves the prior mark. `applyCorporateActions` adjusts split quantities
and cost basis, or credits opening-holder dividends. Pure plans write nothing;
only `commitDecision` can apply them, and each corporate action identity settles
once even when a split has no cash posting. Execution inputs must select one
revision of each economic action and publish it by its known ex-session open;
late or out-of-calendar action inputs refuse before the run writes anything. Positions retain per-asset cash flow
and realized P/L for exact attribution.

`checkRiskPolicy` recomputes ratios from cash, quantities and marks. Its named
limits cover gross/net exposure, single-name concentration, cash floor in portfolio
currency, observed-volume participation, loss against initial capital, instruments
and order kinds. `sizeToPolicy` intersects the permitted quantity interval and
verifies the result using the actual fill planner. It can reduce a proposal or
return `hold`; it never increases it. Whole shares require safe integers. An
explicit fractional-share manifest uses representable floating quantities, with
strict boundary verification. Risk at execution uses the filled asset's raw open
and other retained marks. Later market moves can breach a holding limit without
an admitted order doing so; close valuations retain that result.

`runStrategy({ manifest, sessions, bars, actions, observations, signals, store })`
is the chronological execution loop. The manifest binds an `executionPolicy`
with `strategyId`, `kind` and `entryQuantity`. `signals` is an injected callback
returning a target, publication time and observation citations, or null. Its
frozen context includes admitted observations, one latest eligible bar revision
per historical session, cash and positions. It excludes ex-post marks and equity.
Every asset receives the same close-time financial state before the loop commits
any next-open fill. Long targets enter only when flat; flat targets exit the
held quantity. The hard gate may reduce the request. The first session has no
fill, and the final session has no forced liquidation.

Kinds `oracle` and `leaky` are restricted to fixture mode: oracle explicitly uses
the next session's close as a privileged analytic control, while leaky callback
citations still pass ordinary publication admission and are refused when early.
`do-nothing` holds cash. The result retains daily records, closing portfolios,
fills, costs, rejected orders, refused observation/cutoff pairs and stale marks.
An identical full run writes zero rows. `equityCurve(store, manifestId)` reads
initial cash and committed close valuations. Annualized performance belongs to
the benchmark's native-finance convention layer, not this package.

## Resumable decisions and backtests

`buildTradingDecisionWorkflow({ catalog, manifest, researchMaterialized,
riskMaterialized, profile })` composes the existing regions into one native MAS
workflow. The constructor validates the manifest's role profiles, round counts,
catalog and limits against its child materializations. Host bindings reconstruct
the declared topology before exposing read-only tools. Each decision names its
manifest, asset, session, snapshot and frozen close portfolio.

`createTradingDecisionHostBindings` binds the provider snapshot, portfolio,
compiled catalog and durable attempt provenance. A completed output contains
the checked order admission and the ordered immutable artifact chain. Model
nodes cannot write a fill or change the financial policy. The full plan, including
its nested research and risk regions, is available through `projectMasPlan`.

`createDecisionRunner({ materialized, masStore, segments, hostFor, spendFor })`
derives the run identity from the immutable workflow and decision key. The store
package supplies `createMasSegmentDriver(db, masStore, { owner, leaseMs })`, a
bounded adapter over existing native job claims and segment handlers. A host
supplies its own clients, clock, usage attribution and abort signal; there is no
scheduler or timer in trading. The runner verifies durable spend and the original
input before using a retained result. A terminal run's queue job must also be
complete before its output can enter accounting. Narrower budgets, including a
zero-call ceiling, retain native budget failures; ceilings cannot be widened.

`runBacktest({ manifest, sessions, bars, actions, observations, providers, store,
decide })` requires the manifest's `agent` execution policy and reuses the
existing strategy loop. Every asset decides against the same close portfolio.
The next open rechecks policy against actual prices and current cash through the
shared fill and atomic commit path. A stored decision receipt binds its native
run, snapshot, valuation evidence, artifact chain and independently reconstructed
order admission. A second backtest reuses those receipts without model calls or
financial writes. Hosts can use the optional `afterDecision` hook to test the
boundary between native completion and receipt persistence.

Provider gaps, invalid output, cancellation and budget exhaustion remain counted
failed decisions with retained spend. Marking and corporate settlement continue;
a failed model cannot create an order. The final calendar close is recorded by a
money-neutral terminal commit after its valuation, with no invented future fill
and no extra interval in the equity curve. Recovery qualification checks durable
node completions, loop state, segment completion and the financial boundary.
The scripted benchmark demonstrates this mechanism on fictional data. It does
not measure live model quality or investment performance.

The registered comparison instrument executes the full workflow, a single
combined model role, a workflow without research debate, and a workflow without
the risk team on four fixed fixture sessions. They share one execution manifest,
starting portfolio, observations, scripted model, tools and ceilings. Omitted
stages have explicit zero-spend analytical provenance; every variant still uses
the same fund-manager authority and financial policy checker. Signed call, token,
cost and return differences are eligible only with equal resources and completed
decision coverage. Later snapshot identities can differ with the retained causal
portfolio and artifacts.

The paper replay registration has no licensed corpus. `--profile paper` retains
seven unavailable rows with null metrics; it never relabels fictional data as
historical evidence. `--live` prints a frozen credential-free plan with zero
eligible requests, and exact authorization is checked even for this skipped
state. The delivered tier is mechanism parity for the scripted agent and
experimental fixture measurements for baselines. Historical experimental and
operational parity remain unmeasured.

<details>
<summary>Decision topology projected from the native plan</summary>

```mermaid
flowchart TD
scope([scope])
t:snapshot-project[[t:snapshot-project]]
t:prepare-analyst-fundamentals[[t:prepare-analyst-fundamentals]]
t:analyst-fundamentals[[t:analyst-fundamentals]]
t:check-analyst-fundamentals[[t:check-analyst-fundamentals]]
t:prepare-analyst-sentiment[[t:prepare-analyst-sentiment]]
t:analyst-sentiment[[t:analyst-sentiment]]
t:check-analyst-sentiment[[t:check-analyst-sentiment]]
t:prepare-analyst-news[[t:prepare-analyst-news]]
t:analyst-news[[t:analyst-news]]
t:check-analyst-news[[t:check-analyst-news]]
t:prepare-analyst-technical[[t:prepare-analyst-technical]]
t:analyst-technical[[t:analyst-technical]]
t:check-analyst-technical[[t:check-analyst-technical]]
t:evidence-project[[t:evidence-project]]
t:prepare-research[[t:prepare-research]]
t:research[[t:research]]
t:check-research[[t:check-research]]
t:prepare-trader[[t:prepare-trader]]
t:trader[[t:trader]]
t:check-trader[[t:check-trader]]
t:assemble-risk[[t:assemble-risk]]
t:prepare-risk[[t:prepare-risk]]
t:risk[[t:risk]]
t:prepare-fund-manager[[t:prepare-fund-manager]]
t:fund-manager[[t:fund-manager]]
t:check-fund-manager[[t:check-fund-manager]]
t:order-validate[[t:order-validate]]
t:decision-output[[t:decision-output]]
expose(((expose)))
scope -->|"request · $.input['request']"| t:snapshot-project
t:snapshot-project -->|snapshot-project| expose
t:snapshot-project -->|"snapshot · $['snapshot']"| t:prepare-analyst-fundamentals
t:prepare-analyst-fundamentals -->|prepare-analyst-fundamentals| expose
t:prepare-analyst-fundamentals -->|"variables · $['variables']"| t:analyst-fundamentals
t:analyst-fundamentals -->|analyst-fundamentals| expose
t:prepare-analyst-fundamentals -->|"variables · $['variables']"| t:check-analyst-fundamentals
t:analyst-fundamentals -->|"out · $['out']"| t:check-analyst-fundamentals
t:check-analyst-fundamentals -->|check-analyst-fundamentals| expose
t:snapshot-project -->|"snapshot · $['snapshot']"| t:prepare-analyst-sentiment
t:prepare-analyst-sentiment -->|prepare-analyst-sentiment| expose
t:prepare-analyst-sentiment -->|"variables · $['variables']"| t:analyst-sentiment
t:analyst-sentiment -->|analyst-sentiment| expose
t:prepare-analyst-sentiment -->|"variables · $['variables']"| t:check-analyst-sentiment
t:analyst-sentiment -->|"out · $['out']"| t:check-analyst-sentiment
t:check-analyst-sentiment -->|check-analyst-sentiment| expose
t:snapshot-project -->|"snapshot · $['snapshot']"| t:prepare-analyst-news
t:prepare-analyst-news -->|prepare-analyst-news| expose
t:prepare-analyst-news -->|"variables · $['variables']"| t:analyst-news
t:analyst-news -->|analyst-news| expose
t:prepare-analyst-news -->|"variables · $['variables']"| t:check-analyst-news
t:analyst-news -->|"out · $['out']"| t:check-analyst-news
t:check-analyst-news -->|check-analyst-news| expose
t:snapshot-project -->|"snapshot · $['snapshot']"| t:prepare-analyst-technical
t:prepare-analyst-technical -->|prepare-analyst-technical| expose
t:prepare-analyst-technical -->|"variables · $['variables']"| t:analyst-technical
t:analyst-technical -->|analyst-technical| expose
t:prepare-analyst-technical -->|"variables · $['variables']"| t:check-analyst-technical
t:analyst-technical -->|"out · $['out']"| t:check-analyst-technical
t:check-analyst-technical -->|check-analyst-technical| expose
t:check-analyst-fundamentals -->|"fundamentals · $['report']"| t:evidence-project
t:check-analyst-sentiment -->|"sentiment · $['report']"| t:evidence-project
t:check-analyst-news -->|"news · $['report']"| t:evidence-project
t:check-analyst-technical -->|"technical · $['report']"| t:evidence-project
t:evidence-project -->|evidence-project| expose
t:evidence-project -->|"reports · $['reports']"| t:prepare-research
t:prepare-research -->|prepare-research| expose
t:prepare-research -->|"input · $['input']"| t:research
t:research -->|research| expose
t:prepare-research -->|"reports · $['reports']"| t:check-research
t:research -->|"result · $['result']"| t:check-research
t:check-research -->|check-research| expose
t:prepare-research -->|"reports · $['reports']"| t:prepare-trader
t:check-research -->|"verdict · $['verdict']"| t:prepare-trader
t:prepare-trader -->|prepare-trader| expose
t:prepare-trader -->|"variables · $['variables']"| t:trader
t:trader -->|trader| expose
t:prepare-trader -->|"variables · $['variables']"| t:check-trader
t:trader -->|"out · $['out']"| t:check-trader
t:check-trader -->|check-trader| expose
t:evidence-project -->|"reports · $['reports']"| t:assemble-risk
t:check-research -->|"verdict · $['verdict']"| t:assemble-risk
t:check-trader -->|"proposal · $['proposal']"| t:assemble-risk
t:assemble-risk -->|assemble-risk| expose
t:assemble-risk -->|"input · $['input']"| t:prepare-risk
t:prepare-risk -->|prepare-risk| expose
t:prepare-risk -->|"input · $['input']"| t:risk
t:risk -->|risk| expose
t:prepare-risk -->|"proposal · $['proposal']"| t:prepare-fund-manager
t:risk -->|"verdict · $['verdict']"| t:prepare-fund-manager
t:prepare-fund-manager -->|prepare-fund-manager| expose
t:prepare-fund-manager -->|"variables · $['variables']"| t:fund-manager
t:fund-manager -->|fund-manager| expose
t:prepare-fund-manager -->|"variables · $['variables']"| t:check-fund-manager
t:fund-manager -->|"out · $['out']"| t:check-fund-manager
t:check-fund-manager -->|check-fund-manager| expose
t:prepare-risk -->|"proposal · $['proposal']"| t:order-validate
t:risk -->|"verdict · $['verdict']"| t:order-validate
t:check-fund-manager -->|"decision · $['decision']"| t:order-validate
t:order-validate -->|order-validate| expose
t:evidence-project -->|"reports · $['reports']"| t:decision-output
t:check-research -->|"research-verdict · $['verdict']"| t:decision-output
t:check-research -->|"debate-turns · $['turns']"| t:decision-output
t:check-trader -->|"proposal · $['proposal']"| t:decision-output
t:risk -->|"risk-verdict · $['verdict']"| t:decision-output
t:risk -->|"risk-turns · $['turns']"| t:decision-output
t:check-fund-manager -->|"decision · $['decision']"| t:decision-output
t:order-validate -->|"admission · $['admission']"| t:decision-output
t:decision-output -->|decision-output| expose
```

</details>
