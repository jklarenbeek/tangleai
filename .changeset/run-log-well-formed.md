---
"@tangleai/store": patch
---

The run log keeps a lone surrogate as U+FFFD on every store, as `String.prototype.toWellFormed` writes it. A lone surrogate is half of a UTF-16 pair, which no encoding can carry. Before, SQLite kept one and PostgreSQL refused the frame, so the same run was written on one store and not on the other. This applies to frames and to a finished run's summary. A whole pair is kept. A frame's byte bound is measured on the stored text, where a lone surrogate counts as the 3 bytes of U+FFFD and no longer as the 6 bytes of its JSON escape. `wellFormedBody(value)` is exported. **What a host does:** a producer that cuts text into frames cuts it by code point; a pair split across two frames becomes two U+FFFD. No text keys added, changed or removed.
