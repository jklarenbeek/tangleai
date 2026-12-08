---
"@tangleai/ops": patch
---

The browser runtime's `owner` state carries `recovered` when the worker found its store damaged on start and booted it fresh: the page hears that the history before that time is gone, as the heartbeat already recorded. The reload measurement reads its call counts before the job listing, because the runtime keeps firing while it reads. It also requires every call's job to be in the store, so a lost record would show as a named job id and not as a count that a firing in between could explain. No text keys added, changed or removed.
