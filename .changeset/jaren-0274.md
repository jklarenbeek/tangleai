---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.274.0. On PostgreSQL a store now queues every waiting call, each for at most `queueTimeout`, where it refused the 65th with `JD2091`; a busy open still refuses `JD2091`. A row larger than the read window (1 MiB) is read on PostgreSQL and on the worker, pool and process drivers, and a read by key on PostgreSQL is one statement. A migration on PostgreSQL may prove its chain inside the store's own schema without a `shadowDriver`; Tangle's graph-vector migration names one, so it runs as before. Jaren 0.273.0's migration notice (`notice: { everyMs }`) is opt-in: Tangle neither gives nor heeds it, and `openTangleDb` passes it through for a host that does. Every store test answers as on 0.272.0, on SQLite and PostgreSQL.

**Store:** nothing on disk changes shape. A migration fence table appears only when a host runs a migration with `notice`.

**What a host does:** nothing; a host that relied on PostgreSQL refusing a store's 65th waiting call with `JD2091` bounds the wait with `queueTimeout` instead, and a host that runs migrations with `notice` opens Tangle's store with the same `notice`. No text keys added, changed or removed.
