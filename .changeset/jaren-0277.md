---
"@tangleai/jaren": patch
"@tangleai/os": patch
---

Build on JarenJS 0.277.1, which adds `@jarenjs/core/recorder` (a recorder of steps and daily counts that keeps and sends nothing without permission), ships class stylesheets for form chrome and class-built apps on host tokens, and moves Jaren's build tooling to patched vite and semver. No Tangle source, export, text key or store format changes.

**What a host does:** Move its pinned JarenJS archives to 0.277.1 together with Tangle; a host that wants the recorder imports it from `@jarenjs/core/recorder`.
