---
"@tangleai/os": minor
---

A desktop that is closing now hands its store every unsaved change at once, through the store's new optional `saveNow(saves)`. Before, a second change to a document made while its first save was still on its way was not sent as the page went: it waited for that save's answer, which the closing page does not stay for.

What the stores do with it:
- `webStorageStore` writes each save before the page goes.
- `contractStore(client, { send })` sends each one without waiting, through `send(op, input)`. Over HTTP, `send` is a `fetch` with `keepalive: true` to `<base>/state.save` with the JSON input, which the browser completes after the page is gone.

The newer value goes on the revision its earlier save makes. It is kept when that save arrived. When the page took that save's request with it, both values are lost, as before. A save still on its way is sent again too; when it arrived, the second copy is refused as moved and nothing is stored twice. A page the browser keeps and shows again (`pageshow` with `persisted`) sends whatever is still waiting.

The shell calls the new `kernel.leaveState()` on `pagehide` in place of `flushState()`. Without `saveNow`, `leaveState()` only starts the saves, as `flushState()` did.

Together with the declared state refusals, a host's whole desktop is 502,397 bytes (155,181 gzip) and its first load 598,577 bytes (186,893 gzip), up from 501,206 (154,758) and 597,261 (186,434).

**What a host does:** a host whose desktop keeps its state on its server passes `send` to `contractStore`, for example:

```ts
contractStore(client, { send: (op, input) => void fetch(base + '/' + op, {
  method: 'POST', keepalive: true, credentials: 'include',
  headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
}) });
```

Nothing changes for a host on the browser's storage. No text keys added, changed or removed.
