---
"@tangleai/os": minor
---

A notice takes the person where it is about. `kernel.notify(module, { title, body, screen })`, `context.notify` and a framed page's `connection.notify` accept an optional `screen` (up to 200 characters, the module's own address, as `desktop.open(module, screen)` takes it): the notice's Open button opens the module at that screen, or brings its running window to the front and shows it the screen. A host sets one for a closed module, so a request waiting in an application opens straight at it. **What a host does:** nothing; a notice without `screen` opens the module as before. The `notice.give` operation's input accepts `screen`. No text keys added, changed or removed.
