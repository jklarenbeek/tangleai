---
"@tangleai/os": patch
---

Keep unchanged window chrome and dock nodes during desktop interactions. Moving or resizing one window no longer rewrites its neighbours, and changing focus does not rebuild a dock whose contents are unchanged. Window events and mounted module lifetimes retain their existing behavior.

**What a host does:** nothing; the public desktop API is unchanged.
