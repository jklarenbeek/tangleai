---
"@tangleai/store": patch
---

`subscribeRun` sends every appended frame as its own emission under its own seq, also on a host whose live queries re-read: PostgreSQL, or a worker driver with `asyncLive()`. There, frames appended close together arrived as one emission under the last frame's seq, and a pass that found nothing new reached the subscriber as an error. A consumer resuming by `Last-Event-ID` therefore lost its place. Measured on the PostgreSQL leg and on Node's SQLite worker driver. **What a host does:** a host that opens Tangle's store on PostgreSQL passes `capture: { log: true }` and `live: asyncLive()` (from `@jarenjs/db/async-live`), as Jaren requires for live queries there. No text keys added, changed or removed.
