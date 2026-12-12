# Refactoring

Use the tidy part of [the health pass](HEALTH.md) and the verification
rules in [the conventions](CONVENTIONS.md). Compare implementations by
behavior and dependency direction. Look for an equivalent primitive in
the pinned Jaren packages before consolidating one in TangleAI.

Preserve observable results, serialized data, package exports and browser
boundaries. Check the packed consumer and bundle measurements when a module
moves across a package boundary. If the behavior needs correction, use
[defect reproduction](QUIRKS.md). Record the finding once in the health
pass or active campaign.
