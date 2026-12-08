---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.266.0. On PostgreSQL an index member that is a number may now declare `doubleOrder`, so a page of one group ordered by that number reads the index instead of sorting; Tangle's outcome index does not declare it yet, because SQLite refuses the option on an integer member. A PostgreSQL connection that fails no longer names the server's address in its error. `graphVectorMigrationOptions` now says in its type that it sets no migration owner, so its options pass to a borrowed connection too. Nothing Tangle stores changes, and the desktop's size is unchanged (a host's whole desktop 501,206 bytes, 154,758 gzip; its first load 597,261 bytes, 186,434 gzip). **What a host does:** nothing. No text keys added, changed or removed.
