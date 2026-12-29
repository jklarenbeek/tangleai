---
"@tangleai/os": minor
---

Let a host gather the sections of Settings in named groups that open one at a time. `settingsModule({ groups, groupsFrom })` takes the groups in their order, each with a title and the ids of its sections (an application's as `module:<id>`). The group of the section shown opens by itself, a search goes through every group, a group without a section the person has is not shown, and a section no group names stays below them. With fewer sections than `groupsFrom` the list stays plain. `SettingsGroup` is exported from `@tangleai/os/settings`.

**What a host does:** Nothing, unless it wants groups: pass `groups`, and load the updated desktop stylesheet with the matching package.
