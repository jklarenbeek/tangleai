---
"@tangleai/os": minor
---

A host opens a running singleton at an address and it hears the screen (`desktop.open(module, screen)`), the Settings pane says which module's section it shows (`data-module`, as a window's root does) so a host scopes an application's stylesheet there too, and text fields, selects and text areas draw their edge in a new `--control-border` token, set at 3:1 or more in every shipped theme and scheme.

A host shows its own notices over the desktop with `hostNotices(node)` from the new opt-in entry `@tangleai/os/notices`: quiet or urgent, with up to two actions and a Dismiss, stacked with the desktop's own notices in one column, which now sits in the lower corner above the dock's strip, so no notice covers a window's title bar or the dock.
