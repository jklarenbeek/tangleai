---
"@tangleai/store": minor
"@tangleai/ops": minor
---

Tangle's stores open in namespaces of a host's own SQLite file: `openTangleDb({ path, namespace, owner })` for the MAS store, the run log and the other stores of `TANGLE_DB_MODEL`, and the background runtime's worker in a namespace of its own (`runOpsWorker({ storePath, namespace, owner })`, its model now exported as `OPS_STORE_MODEL`), both under the host's ownership of the file. `tangleNamespaceStart()` and `namespaceStart(model, id)` give a fresh namespace its zero-step first document. No transaction spans the host's rows and Tangle's.
