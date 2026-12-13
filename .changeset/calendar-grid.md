---
"@tangleai/os": patch
---

Move the calendar selection in the direction of the arrow key in right-to-left layouts. Format month days and numeric placeholders in calendar text templates in the host's locale. Keep numeric arguments for plural rules and preserve stored dates.

**What a host does:** Nothing is required. A window with its own header can call `calendarMount(options)(node, context)` with just `locale`, `setHeader`, `onHeader` and `fail`.
