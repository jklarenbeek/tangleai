---
"@tangleai/os": minor
---

Let the host draw a preview of an inbox item. `kernel.previewProposal(module, kind, render)` and `kernel.previewNotice(module, render)` register trusted host code that draws what a proposal would change, or what a standing notice is about, into a container under the item's text; the mail panel shows it in a disclosure labelled Preview, open until the person folds it. A render may answer later (a promise), and one that throws, rejects or draws nothing leaves the item as it was. The desktop's own items are not previewed by a host. The `mail/preview` sentence is new in every catalogue.

**What a host does:** Nothing, unless it wants previews: register a render per module and kind (or per module for its notice) and release it when the host goes. A host that passes its own message catalogue adds `mail/preview`.
