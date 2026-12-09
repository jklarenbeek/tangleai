---
"@tangleai/os": patch
"@tangleai/store": patch
---

Build on Jaren 0.270.0. Jaren 0.270.0 adds an opt-in owner lease per store namespace (`owner: { id, scope: 'namespace' }`, with `liveLeases`), and `transferStore` between namespaces (`namespace: { from, to }`). Tangle calls none of these yet and takes no namespace lease. On PostgreSQL a list holding both strings and numbers over a member of one type now seeks the member's index. On SQLite a typed member compared with a value of the other kind now answers as the engine does, on a store opened without a schema check, which is how Tangle opens its database; Tangle's own layers check what they write, and every store test answers as on 0.269.0. A host's first desktop load stays 598,701 bytes (186,943 gzip).

**Store:** nothing on disk changes shape, on SQLite or PostgreSQL. A namespace lease table appears only when a store opens with `scope: 'namespace'`, which Tangle does not do.

**What a host does:** nothing; a host that opens the same file from several processes moves every one of them to 0.270.0 before any takes a namespace lease. No text keys added, changed or removed.
