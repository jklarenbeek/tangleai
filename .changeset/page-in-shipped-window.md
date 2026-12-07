---
"@tangleai/os": patch
---

A page a shipped module puts in its own window (an `<iframe>` of an existing web app, without `connectToOs`) is part of the window. A same-origin frame needs nothing: once it loads, a press or focus in it brings the window to the front and Ctrl/⌘+K goes to the dock. A cross-origin frame posts the messages a framed module's page does (`tangle-os.focus`, `tangle-os.key`), which the desktop now takes from any frame in a window, not only its own. Before, such a window stayed behind the one in front when the person used its page. **What a host does:** nothing; a shipped module that mounts a same-origin page can drop any focus forwarding of its own. No text keys added, changed or removed.
