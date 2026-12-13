---
"@tangleai/ops": patch
"@tangleai/os": patch
---

Restore a missing `not-repeated` history entry when a worker stopped after recording a lost single-send attempt. Preserve the time of the loss and never dispatch a job during repair. Keep a maximized desktop's title bar visible when a long list scrolls above a folded dock.

**What a host does:** Nothing is required. The job registry repairs its own retained history when it starts or checks its heartbeat. Load the updated desktop stylesheet with the matching package.
