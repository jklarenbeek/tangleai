---
"@tangleai/os": patch
"@tangleai/store": patch
---

Use JarenJS 0.276.0 for desktop diagrams and database access. This adds Git graphs, improves nested diagram layout and preserves PostgreSQL namespace rules across migrations.

**Store changes**

No Tangle model changes. Existing PostgreSQL installations with misnamed generated database rules need a reviewed migration before adoption. Keep the prior software and an independent backup until that check passes.

**Host action**

Update the pinned JarenJS archives together with Tangle. No text keys added, changed or removed.
