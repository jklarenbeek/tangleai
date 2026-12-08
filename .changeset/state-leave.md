---
"@tangleai/os": minor
---

A desktop that is closing now hands its store every unsaved change at once, through the store's new optional `saveNow(saves)`. Before, a second change to a document made while its first save was still on its way was not sent as the page went: it waited for that save's answer, which the closing page does not stay for.

What the stores do with it:
- `webStorageStore` writes each save before the page goes.
- `contractStore(client, { send })` sends each one without waiting, through `send(op, input)`. Over HTTP, `send` is a `fetch` with `keepalive: true` to `<base>/state.save` with the JSON input, which the browser completes after the page is gone.

A save still on its way is sent again, since the page may take its request with it. The newer value behind it is sent twice, each copy compare-and-set:
- on the revision that earlier save started from: kept when that save never lands, or lands after it;
- on the revision that save makes: kept when it landed first.

Of the orders in which the three can land, one still loses the newer value: the second copy, then the earlier save, then the first copy. A copy that comes too late is refused as moved, and at most one extra revision stores the same value again. A page the browser keeps and shows again (`pageshow` with `persisted`) sends whatever is still waiting.

The shell calls the new `kernel.leaveState()` on `pagehide` in place of `flushState()`. Without `saveNow`, `leaveState()` only starts the saves, as `flushState()` did.

Together with the declared state refusals, a host's whole desktop is 502,491 bytes (155,207 gzip) and its first load 598,671 bytes (186,927 gzip), up from 501,206 (154,758) and 597,261 (186,434).

**What a host does:** a host whose desktop keeps its state on its server passes `send` to `contractStore`, for example:

```ts
contractStore(client, { send: (op, input) => { fetch(base + '/' + op, {
  method: 'POST', keepalive: true, credentials: 'include',
  headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
}).catch(() => {}); } });
```

A browser sends a page's `keepalive` requests only while their bodies stay under 64 KiB together (the Fetch standard), so a large document is not covered as the page goes. The copies go in the order they are most likely to be kept: the newer value on the revision the earlier save makes first, then on the revision it started from, then the saves still on their way.

Nothing changes for a host on the browser's storage. No text keys added, changed or removed.
