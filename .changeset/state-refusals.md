---
"@tangleai/os": minor
---

`tangle_os_state` declares what a state server may refuse: `signed-out` (401), `forbidden` (403), `too-large` (413) and `full` (409, the person keeps as many documents as the server allows). Before, a server had no declared answer for these. A thrown error became a server failure (500), which a desktop tried again twice a minute for as long as the page was open. Only `conflict` stopped it, and `conflict` says the document moved, not that it will never be kept.

`serveDesktopState` answers each of these refusals as its declared code when `owner` or the repository throws `stateRefusal(code)`. That helper is exported from `@tangleai/os/state-server`, together with `STATE_CONTRACT` and `STATE_REFUSALS`, so a server imports the contract it serves without the desktop. A desktop whose save is refused with `retryable: false` (every declared refusal, and any answer the server marks so) keeps the value. It does not ask again by itself: the person's next change to that document, or their retry from the dock's notice, asks once. `stateStatus()` carries `refused`, the refusal's code, and `saving` no longer counts a refused save.

A host's whole desktop is 501,764 bytes (154,961 gzip) and its first load 597,819 bytes (186,639 gzip), up from 501,206 (154,758) and 597,261 (186,434).

**What a host does:**
- A host that serves the state over HTTP throws `stateRefusal('signed-out')` from `owner` instead of answering 401 itself.
- It throws `forbidden`, `too-large` or `full` from a wrapper around its repository, instead of answering `conflict`.
- A host that reads `stateStatus()` with an exact shape adds `refused`.

No text keys added, changed or removed.
