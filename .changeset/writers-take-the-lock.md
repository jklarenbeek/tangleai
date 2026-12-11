---
"@tangleai/store": patch
"@tangleai/desktop": patch
---

The MAS run store and the desktop's feedback notes take SQLite's write lock when their transaction begins, as every other Tangle store does. Both began as readers and asked for the lock at their first write, which two stores of one process on one file could meet by waiting on each other for five seconds and refusing one of them. **What a host does:** nothing.
