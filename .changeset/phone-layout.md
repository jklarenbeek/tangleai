---
"@tangleai/os": patch
---

On a phone, Settings and the Web app stay within the screen in every language. A long word (Tamil, Hungarian, Russian, Turkish) or a model id in the providers table used to widen the pane's single column past the window, so the whole pane scrolled sideways; the column now takes the window's width and the content wraps inside it (`.tos-settings-pane` and `.tos-web` declare `grid-template-columns: minmax(0, 1fr)`). **What a host does:** nothing. No text keys added, changed or removed.
