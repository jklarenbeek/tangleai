---
"@tangleai/store": patch
---

The MAS store's trace byte budget reads the run's trace without cloning every row, and it reads nothing more for a run without a `traceBytes` limit. The check still reads the trace inside the write's own transaction and measures the same serialization. So it refuses at exactly the same byte, and it still counts rows another program wrote to the same file. `readTrace` still returns a detached copy. A profiled trading report build spent about 7 % of its time in this check, much of it cloning rows it only measured. **What a host does:** nothing. No text keys added, changed or removed.
