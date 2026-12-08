---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.267.0. The outcome index `by_scope_sequence` (a scope's outcomes in sequence order) now declares `doubleOrder`, so on PostgreSQL a page of one scope's outcomes reads its order from an index instead of sorting them. On SQLite the stored schema is unchanged.

`graphVectorMigrationOptions` is typed with Jaren's new `BorrowedMigrateOptions`, which says the same thing as before: the options set no migration owner, so they pass to a borrowed connection too. Jaren 0.267.0 also lets a PostgreSQL store move into a namespace and drop one. Tangle uses neither.

With this release's desktop-state changes, a host's whole desktop is 502,521 bytes (155,214 gzip) and its first load 598,701 bytes (186,943 gzip), up from 501,206 (154,758) and 597,261 (186,434).

**Store:** on PostgreSQL, an outcome store this release creates carries a second index beside `by_scope_sequence` (Jaren names it `<index>$double`). An earlier Tangle release refuses such a store (`JD0002`). The way back is the SQL in Jaren's POSTGRESQL.md (drop the `$double` index and key the plain one again). A PostgreSQL store an earlier release created opens as before and sorts as before, until a host runs Jaren's `planColumnUpgrade` on it. SQLite stores are unchanged in both directions.

**What a host does:** nothing. A host on PostgreSQL that wants the index on a store it already has runs `planColumnUpgrade`. No text keys added, changed or removed.
