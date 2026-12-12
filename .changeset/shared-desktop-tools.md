---
"@tangleai/os": minor
---

Expose the desktop calendar, calculator, converter and appearance controls through public OS subpaths. Hosts can supply their own storage, translations and time source. A calendar with a read-only source can display authorized events without offering edits. The calendar model also exports local dates and Monday-based week ranges.

**Store:** no migration. The host chooses how to store personal events and theme preferences.

**What a host does:** import the tools it needs and load the OS stylesheet. The calculator also uses the Jaren calculator stylesheet. Existing desktop modules need no changes.
