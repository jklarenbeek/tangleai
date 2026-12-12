---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.275.2. Two stores sharing one SQLite file in a process can wait for each other's commit without blocking the event loop. When both promote the same graph vector corpus, the first commits and the second replays the receipt. Previously the second could block for five seconds and fail with `JD2005`. Migrations keep separate reference schemas for each namespace in the file. A host can opt into cross-process live queries with `store.refreshLive()` or `live: { pollMs }`. Tangle leaves polling off. Jaren shortens PostgreSQL index names that exceed 63 bytes.

**Store:** nothing on disk changes shape.

**What a host does:** on PostgreSQL, a host that opens Tangle in a namespace of its own keeps that name within 36 bytes, since a longer one is now refused (`JD0004`) before anything is created; every other host does nothing. No text keys added, changed or removed.
