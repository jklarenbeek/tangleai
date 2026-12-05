---
"@tangleai/ops": minor
---

A registry's retention and counts are its own. On Jaren 0.261.0's per-kind job API, a runtime sweeps only its registry's kinds and its own fire kind, so a registry sharing a store with another no longer removes the other's settled jobs before that registry's own `keepDays` (before, the sweep covered the whole store). A registry's job counts (`productJobs`, or `jobQueueProvider` with `{ only: 'registry' }`) are one grouped read of its kinds: 8.5 ms over 20,000 kept jobs, against 112 ms counted row by row. **What a host does:** nothing; registries on one store may now keep different `keepDays`. No text keys added, changed or removed.
