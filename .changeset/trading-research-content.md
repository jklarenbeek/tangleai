---
"@tangleai/trading": patch
---

Trading research composes its research catalog, domain and recipe once per admitted prompt catalog and round count, instead of composing and validating them again at every materialization, composition check and verdict. It remembers them for the catalog document GMPL admitted, which GMPL deep-froze, so they hold while that document lives; nothing is stored. A catalog document GMPL did not admit itself, an equal copy included, is composed and validated in full on every call as before. Every result is the same as before. **What a host does:** nothing.
