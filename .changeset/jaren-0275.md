---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.275.0. Two stores of one process on one SQLite file now wait for each other's commit without holding up the program: promoting a graph vector corpus from both at once commits on the first and replays its receipt on the second, where the second froze the program for five seconds and was refused with `JD2005`. A live query can see another process's commits, which a host turns on (`store.refreshLive()`, or `live: { pollMs }`); Tangle does not. On PostgreSQL an index name past 63 bytes is shortened instead of refused. Every store test answers as on 0.274.0 apart from the one that held the five-second refusal.

**Store:** nothing on disk changes shape.

**What a host does:** on PostgreSQL, a host that opens Tangle in a namespace of its own keeps that name within 36 bytes, since a longer one is now refused (`JD0004`) before anything is created; every other host does nothing. No text keys added, changed or removed.
