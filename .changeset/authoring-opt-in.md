---
"@tangleai/os": minor
---

Assistant-written applications are a host's choice, and a desktop without them is about 283 KB lighter. The kernel no longer imports `@tangleai/os/authoring` itself: a host that lets the assistant write applications passes `createKernel({ authoring: () => import('@tangleai/os/authoring') })`, and the kernel loads the module through it the first time the assistant uses it. Without it, `apps.crib`, `apps.check`, `apps.suggest` and `apps.revise` are not offered as tools and refuse with `OS0164`, `kernel.proposeApp` and `kernel.reviseApp` refuse the same way, and the host's bundle carries neither the module nor Jaren's application runtime (283 KB minified, 93 KB gzip, measured on a desktop's whole loadable closure). `apps.read` still lists the applications the person was given. **What a host does:** nothing, unless its assistant writes applications; then it passes the loader. No text keys added, changed or removed.
