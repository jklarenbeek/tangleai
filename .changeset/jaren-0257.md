---
"@tangleai/os": minor
---

Build on Jaren 0.257.0 and compile the desktop's contracts with `@jarenjs/contract/core`, the contract compiler on the core validator, so a contract that spells `$query` is refused when it is compiled. The desktop's first load stays where it was (940,774 bytes minified, 299,054 gzip, against 940,812 and 299,228 on 0.256.0) until Jaren's HTTP contract client takes the core validator too: it still brings the query engine in.
