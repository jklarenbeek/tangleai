---
"@tangleai/memory": minor
"@tangleai/pipeline": minor
---

A confirmed contradiction whose older record already stands superseded is counted in a new `alreadyResolved` count, no longer in `applicationSkips`. This covers a record superseded by the same winner in a replayed pass, or by another winner earlier in the same pass or in a concurrent one. `ResolveOutcome` and `PipelineReport.contradiction` carry `alreadyResolved`, and every confirmed verdict reconciles as `confirmed = contradictions + applicationSkips + alreadyResolved`. Nothing written changes: such a record was never written again, and still is not. `applicationSkips` now counts only a confirmed contradiction whose older record was gone at write time.

Since 0.61.1 a record two newer records contradicted in one pass was counted as a skip. The LoCoMo policy benchmark read any skip as a failure to apply the policy, so its keyless rebuild marked the shipped row ineligible. Its census now carries `contradictionsAlreadyResolved`, optional in the LoCoMo recall and policy schemas, so the registered live pair, measured before the count existed, still validates. **What a host does:** code that reads `applicationSkips` as "confirmed contradictions not applied" adds `alreadyResolved` where it wants every confirmed verdict that wrote nothing; `applicationSkips` alone now means the older record was gone. No text keys added, changed or removed.
