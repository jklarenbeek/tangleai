---
"@tangleai/gmpl": patch
---

`createGmplCatalog` answers again with the same catalog when it is given a catalog document it admitted itself, which is what a host passes back as `catalog.document` on every step. `validateGmplPromptArtifact` likewise answers again for a prompt artifact it admitted, or one inside an admitted catalog, without re-validating it. Such documents are deep-frozen JSON, so their admission cannot change. Any other value, including an equal copy, is validated in full as before, and every refusal is unchanged. The returned value is now that same frozen object rather than a fresh frozen copy of it. A profiled trading report build spent about 15 % of its time re-validating one catalog. **What a host does:** nothing; code that compared the returned catalog or prompt to its input by identity now finds them the same object. No text keys added, changed or removed.
