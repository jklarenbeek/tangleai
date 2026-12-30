# Tangle releases

## 0.101.0

Let a host gather the sections of Settings in named groups that open one at a time. `settingsModule({ groups, groupsFrom })` takes the groups in their order, each with a title and the ids of its sections (an application's as `module:<id>`). The group of the section shown opens by itself, a search goes through every group, a group without a section the person has is not shown, and a section no group names stays below them. With fewer sections than `groupsFrom` the list stays plain. `SettingsGroup` is exported from `@tangleai/os/settings`.

**What a host does:** Nothing, unless it wants groups: pass `groups`, and load the updated desktop stylesheet with the matching package.

Keep one copy of the helpers that the desktop's applications, learning runs, stylesheet gates and graph rows each had for themselves. No export, text key, store format or behavior changes.

**What a host does:** Nothing.

## 0.100.1

Build on JarenJS 0.277.1, which adds `@jarenjs/core/recorder` (a recorder of steps and daily counts that keeps and sends nothing without permission), ships class stylesheets for form chrome and class-built apps on host tokens, and moves Jaren's build tooling to patched vite and semver. No Tangle source, export, text key or store format changes.

**What a host does:** Move its pinned JarenJS archives to 0.277.1 together with Tangle; a host that wants the recorder imports it from `@jarenjs/core/recorder`.

## 0.100.0

Let the host draw a preview of an inbox item. `kernel.previewProposal(module, kind, render)` and `kernel.previewNotice(module, render)` register trusted host code that draws what a proposal would change, or what a standing notice is about, into a container under the item's text; the mail panel shows it in a disclosure labelled Preview, open until the person folds it. A render may answer later (a promise), and one that throws, rejects or draws nothing leaves the item as it was. The desktop's own items are not previewed by a host. The `mail/preview` sentence is new in every catalogue.

**What a host does:** Nothing, unless it wants previews: register a render per module and kind (or per module for its notice) and release it when the host goes. A host that passes its own message catalogue adds `mail/preview`.

Desktop text keys since v0.99.3:

- Added (1): `mail/preview`

## 0.99.3

Keep the calendar reachable by keyboard after switching months. When the selected date leaves the grid, Tab reaches the first day of the displayed month. The agenda and unsaved event stay intact.

The release is built and bundled with Bun 1.4.5; the Bun floor of every workspace and the scraper image follow it. Every bundle measures as it did on 1.4.4.

**What a host does:** Nothing.

## 0.99.2

Move the calendar selection in the direction of the arrow key in right-to-left layouts. Format month days and numeric placeholders in calendar text templates in the host's locale. Keep numeric arguments for plural rules and preserve stored dates.

**What a host does:** Nothing is required. A window with its own header can call `calendarMount(options)(node, context)` with just `locale`, `setHeader`, `onHeader` and `fail`.

Restore a missing `not-repeated` history entry when a worker stopped after recording a lost single-send attempt. Preserve the time of the loss and never dispatch a job during repair. Keep a maximized desktop's title bar visible when a long list scrolls above a folded dock.

**What a host does:** Nothing is required. The job registry repairs its own retained history when it starts or checks its heartbeat. Load the updated desktop stylesheet with the matching package.

Use the desktop locale's digits for counts in the dock, Files, Web, confirmation prompts and recent calls. Keep a tile's complete count in its accessible name even when its visible badge stops at 99+.

## 0.99.1

Use JarenJS 0.276.0 for desktop diagrams and database access. This adds Git graphs, improves nested diagram layout and preserves PostgreSQL namespace rules across migrations.

**Store changes**

No Tangle model changes. Existing PostgreSQL installations with misnamed generated database rules need a reviewed migration before adoption. Keep the prior software and an independent backup until that check passes.

**Host action**

Update the pinned JarenJS archives together with Tangle. No text keys added, changed or removed.

## 0.99.0

Build on Jaren 0.275.2. Two stores sharing one SQLite file in a process can wait for each other's commit without blocking the event loop. When both promote the same graph vector corpus, the first commits and the second replays the receipt. Previously the second could block for five seconds and fail with `JD2005`. Migrations keep separate reference schemas for each namespace in the file. A host can opt into cross-process live queries with `store.refreshLive()` or `live: { pollMs }`. Tangle leaves polling off. Jaren shortens PostgreSQL index names that exceed 63 bytes.

**Store:** nothing on disk changes shape.

**What a host does:** on PostgreSQL, a host that opens Tangle in a namespace of its own keeps that name within 36 bytes, since a longer one is now refused (`JD0004`) before anything is created; every other host does nothing. No text keys added, changed or removed.

Expose the desktop calendar, calculator, converter and appearance controls through public OS subpaths. Hosts can supply their own storage, translations and time source. A calendar with a read-only source can display authorized events without offering edits. The calendar model also exports local dates and Monday-based week ranges.

**Store:** no migration. The host chooses how to store personal events and theme preferences.

**What a host does:** import the tools it needs and load the OS stylesheet. The calculator also uses the Jaren calculator stylesheet. Existing desktop modules need no changes.

The MAS run store and the desktop's feedback notes take SQLite's write lock when their transaction begins, as every other Tangle store does. Both began as readers and asked for the lock at their first write, which two stores of one process on one file could meet by waiting on each other for five seconds and refusing one of them. **What a host does:** nothing.

## 0.98.1

Trading research composes its research catalog, domain and recipe once per admitted prompt catalog and round count, instead of composing and validating them again at every materialization, composition check and verdict. It remembers them for the catalog document GMPL admitted, which GMPL deep-froze, so they hold while that document lives; nothing is stored. A catalog document GMPL did not admit itself, an equal copy included, is composed and validated in full on every call as before. Every result is the same as before. **What a host does:** nothing.

## 0.98.0

Let windows use the entire desktop. The dock now yields to overlapping windows by default. Settings also offers an on-demand dock and a floating dock that can be folded temporarily. Existing explicit preferences remain readable.

**What a host does:** add the four new dock strings to custom catalogues and allow the new `overlap` preference.

Build on Jaren 0.274.0. On PostgreSQL a store now queues every waiting call, each for at most `queueTimeout`, where it refused the 65th with `JD2091`; a busy open still refuses `JD2091`. A row larger than the read window (1 MiB) is read on PostgreSQL and on the worker, pool and process drivers, and a read by key on PostgreSQL is one statement. A migration on PostgreSQL may prove its chain inside the store's own schema without a `shadowDriver`; Tangle's graph-vector migration names one, so it runs as before. Jaren 0.273.0's migration notice (`notice: { everyMs }`) is opt-in: Tangle neither gives nor heeds it, and `openTangleDb` passes it through for a host that does. Every store test answers as on 0.272.0, on SQLite and PostgreSQL.

**Store:** nothing on disk changes shape. A migration fence table appears only when a host runs a migration with `notice`.

**What a host does:** nothing; a host that relied on PostgreSQL refusing a store's 65th waiting call with `JD2091` bounds the wait with `queueTimeout` instead, and a host that runs migrations with `notice` opens Tangle's store with the same `notice`. No text keys added, changed or removed.

A MAS run with a trace byte budget (`limits.traceBytes`) keeps its trace's size in a new collection, `mas_trace_totals`, written in the same transaction as each write to its trace. The budget check reads that total instead of reading and serializing the whole trace again, and refuses at exactly the byte it did before: the stored total equals the old measure after every kind of write a run takes, a rolled-back one and two programs on one file included, on SQLite and PostgreSQL. A run without a byte budget keeps no total. A store written by 0.97.2 or earlier needs no migration: a budgeted run's total is counted from its trace once, at its first write under this release, and again at each segment claim. **Store:** `tangle` 0.97.2 → 0.98.0 (a new collection; an older release still opens and writes the file). **What a host does:** a host that opens a store file read-only (`openTangleDb({ readOnly: true })`) opens it writable once with this release first, because until the new table exists the read-only open is refused with JD0002 (none of Tangle's own entry points opens read-only); and a host does not run a Tangle older than this release on the same database file at the same time, because two writes an older release makes there are not counted in that run's trace budget — an interaction request (the bytes of its row) and an attempt failure without a receipt (the bytes the failure adds to the attempt's row) — until that run's next segment claim, or until an older release writes that run's row; a host that does it anyway sees no error, only a run whose retained trace (`readTrace`) may pass `traceBytes` by those rows' bytes without `TMAS2009` until that claim, after which the next write over the budget is refused as before.

## 0.97.2

Keep unchanged window chrome and dock nodes during desktop interactions. Moving or resizing one window no longer rewrites its neighbours, and changing focus does not rebuild a dock whose contents are unchanged. Window events and mounted module lifetimes retain their existing behavior.

**What a host does:** nothing; the public desktop API is unchanged.

## 0.97.1

`createGmplCatalog` answers again with the same catalog when it is given a catalog document it admitted itself, which is what a host passes back as `catalog.document` on every step. `validateGmplPromptArtifact` likewise answers again for a prompt artifact it admitted, or one inside an admitted catalog, without re-validating it. Such documents are deep-frozen JSON, so their admission cannot change. Any other value, including an equal copy, is validated in full as before, and every refusal is unchanged. The returned value is now that same frozen object rather than a fresh frozen copy of it. A profiled trading report build spent about 15 % of its time re-validating one catalog. **What a host does:** nothing; code that compared the returned catalog or prompt to its input by identity now finds them the same object. No text keys added, changed or removed.

Build on Jaren 0.272.0. Outside a transaction, Jaren's Node driver now waits out a busy database file itself, including a statement's preparation and a cursor's first step; a checkpoint, a script and a cursor over SQL that may write keep SQLite's own wait. The wait still holds the thread, as before. A new store test opens, reads and writes a database file while another process holds its write lock: every call answers, and the write waits about as long as the other process holds the lock (506 to 555 ms behind a 500 ms hold, 531 to 532 ms on 0.270.0). Every other store test answers as on 0.270.0. A host's first desktop load stays 598,701 bytes (186,943 gzip).

**Store:** nothing on disk changes shape, on SQLite or PostgreSQL, and nothing migrates.

**What a host does:** nothing. A host that opens one database file twice in one Node process, and lets a transaction on one handle overlap a write on the other, stops that process for the busy wait and is then refused (`JD2005`); Tangle itself never does this. Such a host opens the second handle with Jaren's worker driver. No text keys added, changed or removed.

The MAS store's trace byte budget reads the run's trace without cloning every row, and it reads nothing more for a run without a `traceBytes` limit. The check still reads the trace inside the write's own transaction and measures the same serialization. So it refuses at exactly the same byte, and it still counts rows another program wrote to the same file. `readTrace` still returns a detached copy. A profiled trading report build spent about 7 % of its time in this check, much of it cloning rows it only measured. **What a host does:** nothing. No text keys added, changed or removed.

## 0.97.0

A confirmed contradiction whose older record already stands superseded is counted in a new `alreadyResolved` count, no longer in `applicationSkips`. This covers a record superseded by the same winner in a replayed pass, or by another winner earlier in the same pass or in a concurrent one. `ResolveOutcome` and `PipelineReport.contradiction` carry `alreadyResolved`, and every confirmed verdict reconciles as `confirmed = contradictions + applicationSkips + alreadyResolved`. Nothing written changes: such a record was never written again, and still is not. `applicationSkips` now counts only a confirmed contradiction whose older record was gone at write time.

Since 0.61.1 a record two newer records contradicted in one pass was counted as a skip. The LoCoMo policy benchmark read any skip as a failure to apply the policy, so its keyless rebuild marked the shipped row ineligible. Its census now carries `contradictionsAlreadyResolved`, optional in the LoCoMo recall and policy schemas, so the registered live pair, measured before the count existed, still validates. **What a host does:** code that reads `applicationSkips` as "confirmed contradictions not applied" adds `alreadyResolved` where it wants every confirmed verdict that wrote nothing; `applicationSkips` alone now means the older record was gone. No text keys added, changed or removed.

Build on Jaren 0.270.0. Jaren 0.270.0 adds an opt-in owner lease per store namespace (`owner: { id, scope: 'namespace' }`, with `liveLeases`), and `transferStore` between namespaces (`namespace: { from, to }`). Tangle calls none of these yet and takes no namespace lease. On PostgreSQL a list holding both strings and numbers over a member of one type now seeks the member's index. On SQLite a typed member compared with a value of the other kind now answers as the engine does, on a store opened without a schema check, which is how Tangle opens its database; Tangle's own layers check what they write, and every store test answers as on 0.269.0. A host's first desktop load stays 598,701 bytes (186,943 gzip).

**Store:** nothing on disk changes shape, on SQLite or PostgreSQL. A namespace lease table appears only when a store opens with `scope: 'namespace'`, which Tangle does not do.

**What a host does:** nothing; a host that opens the same file from several processes moves every one of them to 0.270.0 before any takes a namespace lease. No text keys added, changed or removed.

## 0.96.1

Build on Jaren 0.269.0, by way of 0.268.0. On PostgreSQL a store that lost its database session takes a new one on its next call, and entity grouping runs in the database. Jaren 0.269.0 adds `transferStore` (a store moved between SQLite and PostgreSQL in one snapshot and one target transaction), migrations that join a held lease, and upgrade plans inside a store namespace. Tangle calls none of these yet. A host's first desktop load stays 598,701 bytes (186,943 gzip).

**Store:** nothing on disk changes shape, on SQLite or PostgreSQL. On PostgreSQL with row-level security, Jaren's database rule refuses an unlockable row (`JD2099`) only after a host runs Jaren's reviewed program upgrade; nothing applies it for you.

**What a host does:** nothing. No text keys added, changed or removed.

The run log keeps a lone surrogate as U+FFFD on every store, as `String.prototype.toWellFormed` writes it. A lone surrogate is half of a UTF-16 pair, which no encoding can carry. Before, SQLite kept one and PostgreSQL refused the frame, so the same run was written on one store and not on the other. This applies to frames and to a finished run's summary. A whole pair is kept. A frame's byte bound is measured on the stored text, where a lone surrogate counts as the 3 bytes of U+FFFD and no longer as the 6 bytes of its JSON escape. `wellFormedBody(value)` is exported. **What a host does:** a producer that cuts text into frames cuts it by code point; a pair split across two frames becomes two U+FFFD. No text keys added, changed or removed.

## 0.96.0

Build on Jaren 0.267.0. The outcome index `by_scope_sequence` (a scope's outcomes in sequence order) now declares `doubleOrder`, so on PostgreSQL a page of one scope's outcomes reads its order from an index instead of sorting them. On SQLite the stored schema is unchanged.

`graphVectorMigrationOptions` is typed with Jaren's new `BorrowedMigrateOptions`, which says the same thing as before: the options set no migration owner, so they pass to a borrowed connection too. Jaren 0.267.0 also lets a PostgreSQL store move into a namespace and drop one. Tangle uses neither.

With this release's desktop-state changes, a host's whole desktop is 502,521 bytes (155,214 gzip) and its first load 598,701 bytes (186,943 gzip), up from 501,206 (154,758) and 597,261 (186,434).

**Store:** on PostgreSQL, an outcome store this release creates carries a second index beside `by_scope_sequence` (Jaren names it `<index>$double`). An earlier Tangle release refuses such a store (`JD0002`). The way back is the SQL in Jaren's POSTGRESQL.md (drop the `$double` index and key the plain one again). A PostgreSQL store an earlier release created opens as before and sorts as before, until a host runs Jaren's `planColumnUpgrade` on it. SQLite stores are unchanged in both directions.

**What a host does:** nothing. A host on PostgreSQL that wants the index on a store it already has runs `planColumnUpgrade`. No text keys added, changed or removed.

A desktop that is closing now hands its store every unsaved change at once, through the store's new optional `saveNow(saves)`. Before, a second change to a document made while its first save was still on its way was not sent as the page went: it waited for that save's answer, which the closing page does not stay for.

What the stores do with it:
- `webStorageStore` writes each save before the page goes.
- `contractStore(client, { send })` sends each one without waiting, through `send(op, input)`. Over HTTP, `send` is a `fetch` with `keepalive: true` to `<base>/state.save` with the JSON input, which the browser completes after the page is gone.

A save still on its way is sent again, since the page may take its request with it. The newer value behind it is sent twice, each copy compare-and-set:
- on the revision that earlier save started from: kept when that save never lands, or lands after it;
- on the revision that save makes: kept when it landed first.

Of the orders in which the three can land, one still loses the newer value: the second copy, then the earlier save, then the first copy. A copy that comes too late is refused as moved, and at most one extra revision stores the same value again. A page the browser keeps and shows again (`pageshow` with `persisted`) sends whatever is still waiting.

The shell calls the new `kernel.leaveState()` on `pagehide` in place of `flushState()`. Without `saveNow`, `leaveState()` only starts the saves, as `flushState()` did.

**What a host does:** a host whose desktop keeps its state on its server passes `send` to `contractStore`, for example:

```ts
contractStore(client, { send: (op, input) => { fetch(base + '/' + op, {
  method: 'POST', keepalive: true, credentials: 'include',
  headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
}).catch(() => {}); } });
```

A browser sends a page's `keepalive` requests only while their bodies stay under 64 KiB together (the Fetch standard), so a large document is not covered as the page goes. The copies go in the order they are most likely to be kept: the newer value on the revision the earlier save makes first, then on the revision it started from, then the saves still on their way.

Nothing changes for a host on the browser's storage. No text keys added, changed or removed.

`tangle_os_state` declares what a state server may refuse: `signed-out` (401), `forbidden` (403), `too-large` (413) and `full` (409, the person keeps as many documents as the server allows). Before, a server had no declared answer for these. A thrown error became a server failure (500), which a desktop tried again twice a minute for as long as the page was open. Only `conflict` stopped it, and `conflict` says the document moved, not that it will never be kept.

`serveDesktopState` answers each of these refusals as its declared code when `owner` or the repository throws `stateRefusal(code)`. That helper is exported from `@tangleai/os/state-server`, together with `STATE_CONTRACT` and `STATE_REFUSALS`, so a server imports the contract it serves without the desktop. A desktop whose save is refused with `retryable: false` (every declared refusal, and any answer the server marks so) keeps the value. It does not ask again by itself: the person's next change to that document, or their retry from the dock's notice, asks once. `stateStatus()` carries `refused`, the refusal's code, and `saving` no longer counts a refused save.

**What a host does:**
- A host that serves the state over HTTP throws `stateRefusal('signed-out')` from `owner` instead of answering 401 itself.
- It throws `forbidden`, `too-large` or `full` from a wrapper around its repository, instead of answering `conflict`.
- A host that reads `stateStatus()` with an exact shape adds `refused`.

No text keys added, changed or removed.

## 0.95.1

Build on Jaren 0.266.0. On PostgreSQL an index member that is a number may now declare `doubleOrder`, so a page of one group ordered by that number reads the index instead of sorting; Tangle's outcome index does not declare it yet, because SQLite refuses the option on an integer member. A PostgreSQL connection that fails no longer names the server's address in its error. `graphVectorMigrationOptions` now says in its type that it sets no migration owner, so its options pass to a borrowed connection too. Nothing Tangle stores changes, and the desktop's size is unchanged (a host's whole desktop 501,206 bytes, 154,758 gzip; its first load 597,261 bytes, 186,434 gzip). **What a host does:** nothing. No text keys added, changed or removed.

The PostgreSQL leg's container asks for a password from 127.0.0.1 too (`POSTGRES_INITDB_ARGS=--auth-host=scram-sha-256`). On the host's network the image would otherwise trust every local connection, so a test of a refused password would prove nothing. The release gate's browsers run offline, in a network namespace that holds only loopback, so 0.95.0's gate did not run the live AI tier's browser test, and a release gate makes no model call unless the operator decides one may. No text keys added, changed or removed.

The browser runtime's `owner` state carries `recovered` when the worker found its store damaged on start and booted it fresh: the page hears that the history before that time is gone, as the heartbeat already recorded. The reload measurement reads its call counts before the job listing, because the runtime keeps firing while it reads. It also requires every call's job to be in the store, so a lost record would show as a named job id and not as a count that a firing in between could explain. No text keys added, changed or removed.

## 0.95.0

`dbStateRepository(store)` in `@tangleai/os/state-server` keeps the desktop state in the application's own database: a `@jarenjs/db` store the host opened from `DESKTOP_STATE_MODEL`, on SQLite or PostgreSQL, with its own driver and file or database. A save compares and sets in one transaction that holds the store's writer lock, so two saves from the same revision never both win, and a busy store is tried again. Measured on SQLite and on PostgreSQL 17, two saves at once included. The repository imports no driver: it takes the store by shape (`StateStore`). Measuring it found that the row ids joined owner, scope and key with NUL, which PostgreSQL's text refuses. They are now joined with the unit separator (U+001F). **Store:** `desktop_state` 1 → 2 (one way: its row ids change, and rows saved under the NUL ids are not found until their ids are rewritten). **What a host does:** a host that keeps the desktop state on its server passes `dbStateRepository(await openStore(DESKTOP_STATE_MODEL, { driver }))` to `serveDesktopState` instead of writing its own repository; a host that already stored rows with `stateRowId` rewrites their ids, replacing each NUL with U+001F. No text keys added, changed or removed.

`subscribeRun` sends every appended frame as its own emission under its own seq, also on a host whose live queries re-read: PostgreSQL, or a worker driver with `asyncLive()`. There, frames appended close together arrived as one emission under the last frame's seq, and a pass that found nothing new reached the subscriber as an error. A consumer resuming by `Last-Event-ID` therefore lost its place. Measured on the PostgreSQL leg and on Node's SQLite worker driver. **What a host does:** a host that opens Tangle's store on PostgreSQL passes `capture: { log: true }` and `live: asyncLive()` (from `@jarenjs/db/async-live`), as Jaren requires for live queries there. No text keys added, changed or removed.

## 0.94.0

Build on Jaren 0.264.0. A PostgreSQL schema can now hold several store namespaces beside the default one, each migrating its own chain under `<namespace>__<name>` names. Tangle's stores run on SQLite and open no namespace, so nothing Tangle stores changes. With this release's window rules, a host's whole desktop is 501,206 bytes (154,758 gzip) and its first load 597,261 bytes (186,434 gzip), up from 500,482 (154,481) and 596,497 (186,173). **What a host does:** nothing. No text keys added, changed or removed.

Two window rules a host switches on with `mountDesktop({ windows })`, so a host no longer keeps them itself. With `openMaximized: { from, modules }`, a window of the named modules opens maximized on a desktop at least `from` pixels wide that is not compact. Other windows, such as Settings, open at their own size, and a window opened at a remembered place keeps that place. With `whole: true`, after every change a restored window stays wholly on the desktop. One larger than the desktop in either direction is maximized and keeps the size it restores to; any other is moved back until all of it shows, after a drag or when the page narrows. Without `whole`, a window may still hang off the desktop by all but a grip. `keepWhole` is the pure transition, exported beside the other window transitions. **What a host does:** a host that maximizes its screens on open, or clamps windows after desktop events, passes `windows: { openMaximized: { from: 760, modules }, whole: true }` and drops its own code. No text keys added, changed or removed.

## 0.93.1

Build on Jaren 0.263.0: a held store's lease check (`owner: { held: true, check: 'lease' }`) now works on PostgreSQL too, and Mermaid state diagrams read `;` as Mermaid 11 does (a `;` in a label prints back as `#59;`). Tangle prints no state diagram with a `;`, so no diagram changes, and the desktop's size is unchanged (a host's whole desktop 500,482 bytes, 154,481 gzip). **What a host does:** nothing. No text keys added, changed or removed.

## 0.93.0

Build on Jaren 0.262.0, whose core contract compiler no longer carries the validator's normalizer: it builds the coercion of an HTTP operation's path, query and header members only when a server first needs it. A host's desktop loads less: its whole closure 527,209 → 500,482 bytes (gzip 163,175 → 154,481), the split first load 624,074 → 596,497 (gzip 195,045 → 186,173). A contract that declares such members still compiles and installs, as before. **What a host does:** nothing. No text keys added, changed or removed.

A page a shipped module puts in its own window (an `<iframe>` of an existing web app, without `connectToOs`) is part of the window. A same-origin frame needs nothing: once it loads, a press or focus in it brings the window to the front and Ctrl/⌘+K goes to the dock. A cross-origin frame posts the messages a framed module's page does (`tangle-os.focus`, `tangle-os.key`), which the desktop now takes from any frame in a window, not only its own. Before, such a window stayed behind the one in front when the person used its page. **What a host does:** nothing; a shipped module that mounts a same-origin page can drop any focus forwarding of its own. No text keys added, changed or removed.

## 0.92.0

A host restores a remembered window layout without reading the desktop first or replaying it. `desktop.open(module, screen, place)` opens a new window at its remembered position and size, maximized (restoring to the remembered size) or minimized, and with `focus: false` behind the window in front, in one step, so a full-screen window no longer jumps on reload. `desktop.setMaximized(id, maximized, { focus })` (and `setMaximized` from `@tangleai/os`) sets maximized whatever it is now, where `maximize(id)` toggles; `focus: false` leaves the stacking and a minimized window alone. `desktop.onRelayout(listener)` hears the desktop's state after it fitted its windows to a new area, so a host clamping windows to a strip of its own runs after the desktop's fit whatever order the observers were made in. **What a host does:** nothing; a host that read the state before each `maximize`, re-minimized after it, or clamped windows in its own resize observer can use these instead. No text keys added, changed or removed.

## 0.91.0

Assistant-written applications are a host's choice, and a desktop without them is about 283 KB lighter. The kernel no longer imports `@tangleai/os/authoring` itself: a host that lets the assistant write applications passes `createKernel({ authoring: () => import('@tangleai/os/authoring') })`, and the kernel loads the module through it the first time the assistant uses it. Without it, `apps.crib`, `apps.check`, `apps.suggest` and `apps.revise` are not offered as tools and refuse with `OS0164`, `kernel.proposeApp` and `kernel.reviseApp` refuse the same way, and the host's bundle carries neither the module nor Jaren's application runtime (283 KB minified, 93 KB gzip, measured on a desktop's whole loadable closure). `apps.read` still lists the applications the person was given. **What a host does:** nothing, unless its assistant writes applications; then it passes the loader. No text keys added, changed or removed.

A notice takes the person where it is about. `kernel.notify(module, { title, body, screen })`, `context.notify` and a framed page's `connection.notify` accept an optional `screen` (up to 200 characters, the module's own address, as `desktop.open(module, screen)` takes it): the notice's Open button opens the module at that screen, or brings its running window to the front and shows it the screen. A host sets one for a closed module, so a request waiting in an application opens straight at it. **What a host does:** nothing; a notice without `screen` opens the module as before. The `notice.give` operation's input accepts `screen`. No text keys added, changed or removed.

A registry's retention and counts are its own. On Jaren 0.261.0's per-kind job API, a runtime sweeps only its registry's kinds and its own fire kind, so a registry sharing a store with another no longer removes the other's settled jobs before that registry's own `keepDays` (before, the sweep covered the whole store). A registry's job counts (`productJobs`, or `jobQueueProvider` with `{ only: 'registry' }`) are one grouped read of its kinds: 8.5 ms over 20,000 kept jobs, against 112 ms counted row by row. **What a host does:** nothing; registries on one store may now keep different `keepDays`. No text keys added, changed or removed.

On a phone, Settings and the Web app stay within the screen in every language. A long word (Tamil, Hungarian, Russian, Turkish) or a model id in the providers table used to widen the pane's single column past the window, so the whole pane scrolled sideways; the column now takes the window's width and the content wraps inside it (`.tos-settings-pane` and `.tos-web` declare `grid-template-columns: minmax(0, 1fr)`). **What a host does:** nothing. No text keys added, changed or removed.

Windows cost less to paint and can be plain. A window under a maximized one is no longer painted, and its module hears that it is hidden (`isVisible` is false, `onVisibility(false)`), as for a minimized window, so it can pause its polling and the glass behind the maximized window has nothing to recompute. The opening scale is a token, `--os-window-open` (a host sets `none` for windows that appear at once, so a click during the opening lands where the window is), and a person who asked for reduced motion gets no scale. With `--os-glass: none` and an opaque `--os-window-bg`, a host has opaque, still windows without overriding the shell's CSS. **What a host does:** nothing; a host that overrode `.tos-window` to remove the glass or the animation can set the tokens instead. No text keys added, changed or removed.

## 0.90.0

Build on Jaren 0.260.0, whose `toMermaid` prints a flowchart node id Mermaid cannot read (one holding a blank, `;`, `@`, a bracket or an arrow, or opening with a keyword such as `end`) by an alias, with the id as its label, and whose `dag-to-flowchart` stylesheet reads it back by that name. A MAS workflow, pipeline or Hera trajectory whose task ids are of that kind now draws as a flowchart instead of printing Mermaid source that does not parse; ids Mermaid reads (`t:create` among them) print exactly as before, so no shipped diagram changes. The desktop's first load: 635,572 bytes minified, 200,263 gzip.

## 0.89.0

Build on Jaren 0.259.0 and speak its six new languages: Estonian, Hungarian, Hindi, Bengali, Tamil and Urdu, in the formal register (teie, Ön, आप, আপনি, நீங்கள், آپ), so every surface now speaks English and the seventeen languages `@jarenjs/locales` ships. `@tangleai/os/messages/<lang>` and `@tangleai/assistant/messages/<lang>` export `et`, `hu`, `hi`, `bn`, `ta` and `ur`; the Pages desktop, its applications and the compiled desktop app speak them too, with the picker in Jaren's order. Urdu is written right to left, as Arabic is: a host passes `dir: 'rtl'` with it. Numbers in sentences use ASCII digits; Hindi, Bengali, Tamil and Urdu group them the Indian way (12,34,567). The six languages are machine translations not yet read by a native speaker. No text key of `@tangleai/os` or `@tangleai/assistant` is added, changed or removed. The Pages desktop's to-do window no longer glues words around a count, which no language but English could agree with a number: it says "Open: 3 · Total: 5" and mails "Open tasks: 2", in all eighteen languages.

A test now reads the language list from `@jarenjs/locales` itself, so a Jaren release that adds a language fails Tangle's gate until every surface, test and browser spec carries it.

## 0.88.0

Build on Jaren 0.258.0, whose HTTP contract client checks with the validator that compiled the contract. With the desktop's contracts compiled by `@jarenjs/contract/core`, the query engine leaves the desktop's first load: a host's desktop (the OS, its shell and jobs, split at its lazy imports) now loads 635,285 bytes minified, 200,213 gzip, against 829,274 and 258,195 with the full contract compiler. The engine still arrives, lazily, with the documents that use it (app authoring).

## 0.87.0

Build on Jaren 0.257.0 and compile the desktop's contracts with `@jarenjs/contract/core`, the contract compiler on the core validator, so a contract that spells `$query` is refused when it is compiled. The desktop's first load stays where it was (940,774 bytes minified, 299,054 gzip, against 940,812 and 299,228 on 0.256.0) until Jaren's HTTP contract client takes the core validator too: it still brings the query engine in.

## 0.86.0

A report may spend on a paid provider, within a ceiling. A run that names a budget (`maxCalls`, at most the host's ceiling of 200 requests, lowered by `TANGLE_DESKTOP_SPEND_CEILING`) runs a spending instrument (strict profile, web reading, and recall quality where a dataset is set; `TANGLE_DESKTOP_SPEND` chooses) with the provider's variables from the desktop's environment, the model the host pins (`anthropic/claude-haiku-5.5` by default) and the budget as the instrument's own request ceiling. Every other budget is refused before a run exists: a keyless instrument, no key, no ceiling, a count outside it or a token budget. The receipt and the run keep the budget, the model and the requests the instrument reports, unknown when it left no document. On the Reports page the person confirms a spending run, seeing the model and the count, in all twelve languages. The desktop's operations now answer only requests addressed to its loopback address and, outside the web reader and the job queue, only its own page, so no other website can start a chat or a report on the person's key.

Build on Jaren 0.256.0, which adds store namespaces (one SQLite file for several applications) and a validator without the query vocabulary. The desktop's kernel, manifest and menu validators use it (`@jarenjs/validate/core`); the desktop's first load stays where it was until Jaren's contract compiler takes it too.

Tangle's stores open in namespaces of a host's own SQLite file: `openTangleDb({ path, namespace, owner })` for the MAS store, the run log and the other stores of `TANGLE_DB_MODEL`, and the background runtime's worker in a namespace of its own (`runOpsWorker({ storePath, namespace, owner })`, its model now exported as `OPS_STORE_MODEL`), both under the host's ownership of the file. `tangleNamespaceStart()` and `namespaceStart(model, id)` give a fresh namespace its zero-step first document. No transaction spans the host's rows and Tangle's.

## 0.85.0

Show how an application runs the MAS store, the run log and the background runtime on its own SQLite file: its collections beside Tangle's, a name both declare refused, and one host transaction that commits the host's rows and Tangle's together or not at all (begun with `mode: 'immediate'`).

A host opens a running singleton at an address and it hears the screen (`desktop.open(module, screen)`), the Settings pane says which module's section it shows (`data-module`, as a window's root does) so a host scopes an application's stylesheet there too, and text fields, selects and text areas draw their edge in a new `--control-border` token, set at 3:1 or more in every shipped theme and scheme.

A host shows its own notices over the desktop with `hostNotices(node)` from the new opt-in entry `@tangleai/os/notices`: quiet or urgent, with up to two actions and a Dismiss, stacked with the desktop's own notices in one column, which now sits in the lower corner above the dock's strip, so no notice covers a window's title bar or the dock.

## 0.84.1

0.84.0 was committed but never tagged: its language check of the Pages desktop changed after the release was prepared. 0.84.1 carries the same packages with no change in behaviour, and the check now serves a fixed model list instead of reaching the internet.

## 0.84.0

A framed application's handlers hear who called, as a shipped module's do: `ctx.caller` is `assistant`, a module id, or `host` for the desktop's own calls. The desktop hands the page one port per caller (a `tangle-os.port` message, taken only from the desktop that connected and only for a contract the page serves), so the page cannot be told a caller by a request. A caller whose port cannot be opened is refused (`OS0103`) rather than heard as the desktop's own call. A file location read through the desktop's Files contract hears the caller that asked, not always `assistant`. A page built before 0.84, or a desktop before 0.84, keeps one port per contract and its handlers hear no caller.

## 0.83.0

The person decides what the assistant changes. `createKernel({ assistantConfirm: 'commands' })` asks before the assistant runs a module's `command` operation: a sheet names the application, the operation's documented purpose and the input as fields its schema labels, the keyboard starts on "Do not allow", and several asks wait their turn. A "no", or no desktop to ask, refuses the call (`OS0126`, `OS0127`) with a sentence the model passes on instead of retrying. A shipped module's handlers hear who called (`ctx.caller`), so a module can mark the assistant's requests to its own server. `createKernel({ onCall })` hands the host every call as the ledger keeps it, never its input or result, for an audit of its own. New text keys: `confirm/title`, `confirm/what`, `confirm/lead`, `confirm/more`, `confirm/nothing`, `confirm/deny`, `confirm/allow`.

`mountAssistant({ providerSettings: 'host' })`: an installation that sets the provider, the model and the key on its own server offers the person no settings form and no settings button, and an assistant not set up yet says to ask whoever manages the installation. New text key `intro/setup-host`.

## 0.82.0

A host turns the dock off and on again with `kernel.setDockEnabled(enabled)` (read with `kernel.dockEnabled()`), say while its start-up is not done, so no tap on a tile goes unanswered. The dock is then inert and `aria-disabled`, a hidden dock is not called back, and the dock's hiding no longer sets `inert` over what the host wanted: in 0.80 and 0.81 every draw of the dock made it clickable again. It is the host's session state, not the person's, and is not kept.

The Pages desktop's work windows — Studio, Playground, Flow, Data and the Adventure — each say when their view fails after it opened, as Charts, the memory loop, the calculators and the assistant already did: the one page host they share now names the surface whose runtime failed (`onError(error, surface)`), and the surface attached to a window reports through that window's `context.fail`. A surface no window shows (an assistant tool's edit) is still logged.

A window's module hears whether its window is the desktop's focused one: `context.focused` and `context.onFocus(listener)` for a shipped module, `connection.focused` and `connectToOs({ onFocus })` for a framed page (the connect message carries `focused`, and changes arrive as `module.focus`). A chat marks what it shows read while its window is focused and the document is visible. A page built before this release serves no `module.focus` and is not told; that is not an error.

## 0.81.0

Applications tell the person. A module puts a count or a dot on its own dock tile and gives the person a notice, even while its window is closed or the dock is hidden. The kernel keeps both, so the host sets them for a closed module: `kernel.setBadge(module, n | 'dot' | null)` and `kernel.notify(module, { title, body } | null)`. An open window sets them through its context, or a framed page through its connection (the `dock.badge` and `notice.give` operations). One notice stands per module, and the next replaces it. It shows as a toast in a polite live region, on a phone too. The mail panel lists it under Notices, with Open and Dismiss, until the person opens the module. The tile's name says what is new for a screen reader, and every text is in all twelve languages.

Formulas for documents outside Studio. `@tangleai/os/formula` gives an author model what it needs and a host what it checks; it is model-free. It provides Jaren's `$formula` document as a profile to generate against (`FORMULA_PROFILE`, `FORMULA_REFS`) and an instruction naming Jaren's `$` operators (`FORMULA_INSTRUCTIONS`). `formulaGate` compiles a formula with Jaren's compiler and evaluates it on the host's sample rows. A formula that does not compile, gives no value on a row (`OS0162`) or gives another answer (`OS0163`) goes back for repair with the row and both answers. `formulaProposal` and `decideFormula` place an accepted formula at a JSON pointer in the host's document through the inbox. They work against the revision the author read, and refuse once the document moved. Measured live: Claude Haiku 5.5 wrote a line total, a bulk-order flag and a gross price, each passing the gate on its first attempt.

A window whose manifest asks for the whole screen (`window.fullscreen`) opens maximized, as the manifest describes, so the dock goes away behind it without the host maximizing it; on a phone it stays maximized when the desktop widens again. `desktop.maximize` toggles, so a host no longer calls it after opening such a window.

Build on Jaren 0.255.0. A chart whose edge labels would overlap is laid out again: each gap's labels stand in rows on their own edges, two edges between the same nodes are drawn on two lines, and the arrowheads into one side of a node spread apart. Every label of the research workflow's switch-region state chart now reads whole, though edges still cross the label rows in its lower gap. Jaren also states what an app does when a render fails after boot: the last frame stays, and the error reaches `onError`. The desktop builds on that.

The adoption kit for a product's own scheduler. `simulateRegistry` now also answers `fires`, every instant each job fired in the window, and `to`, the window's end. `checkFireParity` compares those fires with the instants the product's own scheduler gives, per job: the ones missing, the extra ones and the doubled ones. The README maps cron and intervals onto registry schedules, and says how each daylight-saving policy differs from a cron with a time zone for a night job inside the hour a clock change moves. `reject` stalls the schedule at the change (Jaren's JOBS-FORMAT), so it never means "skip". A fixture proves that a 15-minute interval, a daily and a weekly cron move with no instant changed across both clock changes of 2027.

Several registries run on one store. Before, every registry's schedules fired the same kind, `ops.fire`: on a store two runtimes shared, one claimed the other's fire, found no such job and dropped it (two registries over 24 hours: 50 fires, one run). Each registry now fires its own kind, `ops.fire.<registry name>` (`fireKindOf`, `isFireKind`), and a schedule written before is rewritten at the next start, its waiting fires still run by their own registry. A product's queue (`productJobs`, or `jobQueueProvider` with `{ runtime, only: 'registry' }`) answers for its registry only — its jobs, schedules, history and heartbeat — so one application's queue neither shows nor steers another's; without `only` a provider still answers for the whole store. A runtime records `lost` only for its own kinds. Two registries on one store must not share a job kind: prefix each registry's kinds with its own name. A runtime older than 0.81 does not run the schedules a newer one rewrote, so a store does not move back. The Jobs app keeps every registry's fires out of its list and its waiting count.

A window whose view fails after it started says so in place. A shipped module passes its window's new `context.fail` as the Jaren app's `onError`. When a later render throws, the window keeps what it last showed and says under its title bar that it could not update its view, and the desktop reports the error and a `failed` event. A document module does the same from its frame (the new `window.failed` operation, and `connection.fail` in the module side). The Settings form section says so in its own status line. On the Pages desktop, Charts, the memory loop, Calculator, Converter and the assistant now mark their window instead of only logging. The page-host windows (Studio, Playground, Flow, Data, the Adventure) still only log; the roadmap keeps them. Browser tests now cover each way one application can fail: a manifest that does not validate, a mount that throws, a framed page that never says hello, a provider whose port is refused, and a view that fails later. Each test finds the dock, the other windows and Settings still working afterwards. The OS README says how a host guards its own `import()` of an application bundle. The new sentence comes in all twelve languages.

## 0.80.0

The dock can hide. A module asks for the whole screen with `window.fullscreen: true` in its manifest. While its window is maximized and in front, the dock slides away and the window reaches the bottom of the screen, which suits a cash register or a kiosk screen. A window that does not ask keeps the dock as before. The person calls a hidden dock back with a swipe up from the bottom edge, where a handle shows, with the pointer resting on that edge, or with the window's icon at the start of its title bar. That icon is a button while the dock is away, so the keyboard reaches the dock too. Called back, the dock lies over the window until something opens, the person taps back into the window or presses Escape, or four seconds pass unused. A new Settings section, Dock, lets the person choose when the dock hides: behind an application that asks (the default), behind every maximized window, always or never. The choice is kept in their desktop state (`kernel.dockHiding()`, `kernel.setDockHiding()`), and every text is in all twelve languages.

On a phone the windows read and scroll as they should. In the desktop itself, a dock with more tiles than fit scrolls them under an opaque tray, so no tile shows through the mail and theme tiles. On the Pages desktop, Charts scrolls in its window at any width, down to its own chart; it used to be clipped at the window's bottom with no way to reach the rest. In a narrow Calendar window each day of the month shows its number, a dot in each event's colour and a mark for background runs, where the cells used to cut their text off. The selected day's list fills the rest of the window and scrolls; it used to stop at less than half the window's height. At any width the Calendar fills its window again: since its controls moved to the header bar, the month ended where its content did. The header bar names the month short (Dec 2026), so it is no longer cut.

## 0.79.3

Build on Jaren 0.254.0. The Mermaid text of the multi-agent plans (`projectMasPlan`, and HERA's trajectory charts) now reads back in Jaren's own renderer: Jaren refused the `t:<task>` node ids Tangle prints for every task, which Mermaid itself reads. A switch region's `run-<branch>` states print through Mermaid's alias form (`state "run-stop" as run_stop`), so the text also renders in Mermaid itself, for example on GitHub; the drawing and a read-back keep the state's own name. The trading README's decision chart is regenerated from the current projection, with its edge labels quoted, so it renders again.

## 0.79.2

Build on Jaren 0.253.0. In the Mermaid flowcharts and state diagrams Tangle draws, edges that meet one side of a node spread along it, so the pipeline chart's four arrowheads into `report` no longer overlap in one point. A long edge's label sits in a room of its own beside its first bend, so no label hides another edge's line. Charts with such labels get wider. Jaren's Mermaid reader now refuses the lines Mermaid itself refuses; every chart Tangle prints reads as before. No code or stored format changes.

## 0.79.1

Build on Jaren 0.252.0. The Mermaid flowcharts and state diagrams Tangle draws (the pipeline, HERA and MAS charts, and the desktop app's bundled renderer) route an edge that spans more than one rank around the stages in between, instead of drawing it hidden under them with its label on the wrong edge. The pipeline chart's three edges into `report` now show, and its spine stays one straight line. A two-way pair draws as two lines, each with its own arrow and label, and a self-loop draws as an arc. Workflow charts with long transition labels get wider, because those labels now sit inside the canvas instead of being cut off. Charts with none of these edges draw exactly as before. No code or stored format changes.

## 0.79.0

Build on Jaren 0.251.0, and draw the desktop app's settings inputs from the settings schema. Jaren's forms build the inputs, and Jaren's new vnode renderer draws them as plain vnodes, as the rest of the app is drawn: one help line per group, a "(none)" choice, and the three credentials as write-only fields that never show a stored value, are re-created blank after each save, and say whether a value is stored. Every word comes from the desktop's catalogue in all twelve languages, and validation messages from Jaren's pack for the same language. Arabic mirrors. The profile group keeps its own drawing, with its preview. The checkbox that clears a stored key now works: it read an empty payload, so ticking it never removed the key. Jaren 0.251.0 also restores the executable bit of its database command-line script, so a clean install no longer changes a tracked file.

## 0.78.2

Build on Jaren 0.250.0. A page served outside a secure context, for example over plain http on a LAN address, now gets identifiers and SHA-256 digests from Jaren instead of failing on a missing `crypto.randomUUID` or `crypto.subtle`, and Jaren's refusals name the host call that threw. The browser jobs runtime names its tab the same way, so the desktop's tab worker starts on such a page too.

## 0.78.1

The Adventure game's English story reads correctly in a right-to-left window. In Arabic its lines lost their punctuation to the wrong end (`?Any advice about that crate`, `.Assemble the World's…`): every word of the script the game draws (the title and goal, rooms, people, items, exits, dialogue and the duel's lines) is now marked English and isolated, so it runs left to right inside the mirrored window, and each line of the log takes the direction of its own words, the story's English or the catalogue's Arabic. The exits' arrows still point the way Arabic reads. The Pages deployment now tries its publishing step up to three times, 30 and 60 seconds apart, because GitHub's publishing step twice missed a site its run had already uploaded.

## 0.78.0

The Pages desktop's Adventure game speaks the desktop's language: its title card, verbs, scene and side panels, the duel's controls, the name field's label, saving and loading, the forms export (its CSV headers included) and the live tier's notices come from the Pages catalogue in all eleven packs, in the formal register the others use. The name field's validation starts in the desktop's language, and a saved voyage keeps the language its player chose. In Arabic the window mirrors: the dialogue's close button and its options sit on the reading side, and an exit's arrow points the way Arabic reads. The story stays English — rooms, people, items, dialogue, the duel's insults and the narration around their names, now gathered in the game's script (`gameContent.ts`) — so a translated sentence never carries an English name. A log line keeps the language it was said in. A few English lines read differently: Use and Give with no item chosen now say `Use it with what? Arm an inventory item first (click it).` and `Give which item? Arm one from your inventory first.`, filing forms says `Forms filed with the admiralty: 2. A gull carries the CSV away, unimpressed.`, and learning a retort already known says what the duel's note says, `You already know a retort for this — use it!`

## 0.77.1

Build on Jaren 0.249.0. A browser store on Chromium's OPFS pool no longer comes back damaged when the tab that owned it closes mid-commit. The pool left that commit's rollback journal in place without rolling it back, so the next owner opened half-written pages: its first read failed (`JD2085`), or, worse, it read rows that were wrong yet passed SQLite's integrity check. Jaren now rolls that journal back on the next writable open, and the browser's background work always opens its store writable first, so the commit is undone before anything is read. The recovery 0.77.0 added (`openRecovering`) stays as the last resort for a file damaged some other way. No store table changes.

## 0.77.0

Build on Jaren 0.248.0. A saved migration chain no longer stalls on a database whose writable open already added its indexes: where the database already holds a link's target, `migrate` records the link as applied without running its steps (its result lists it under `held`, which is part of `applied`), and the links after it run. For the MAS trace indexes, the `@tangleai/store` README's two routes, on open or through a chain, now agree, and the note that an application must apply its chain before any writable open is withdrawn. A writable open also adds an entity's declared non-unique index in place now (on PostgreSQL under a SHARE lock; build a large one ahead with `CREATE INDEX CONCURRENTLY` under the declared name). Mermaid diagrams drawn with tooltips show sequence notes, block frames, labelled sections and relation labels in their tooltips, and a sequence block label holding `<br>` draws in lines. No store table changes: a store this release writes still opens under the previous release.

The browser's background work recovers a store that opens and then fails its first read. When the owner tab closes mid-commit, Chromium's OPFS pool can leave the store damaged in a way the open does not notice (its journal is not rolled back; Jaren corrects that in its next release), and the next owner's runtime then failed reading its jobs (`JD2085`), so background work stopped until the site's data was cleared. The worker now treats damage found while the runtime starts as it treats damage found by the open: it removes the file and starts fresh, the jobs come back from the registry, only the history is lost, and the heartbeat's `recovered` says when. `openRecovering` from `@tangleai/ops/browser` is that step. A job-queue handler's failure, which reaches the page without its cause, is now written to the worker's console with the operation and the cause.

The Pages desktop's authoring windows speak the desktop's language. Studio, Flow and Data draw their words from Jaren's own pack for it; Play starts its Messages pane in it until the reader picks another, and the reader's choice still wins. Studio's saved-project bar and the Move data window come from the Pages catalogue in all eleven packs, the refusals of an import included. Example and template content (Play's examples, Studio's templates, Flow's machines) stays English, as Jaren's examples do. Move data's import status now reads `Imported: 3; already the same: 0` in English, and it names the parts it moves (Conversation, Assistant memory, Adventure, Studio projects, Playground sessions) instead of their storage keys.

## 0.76.0

The desktop app (`apps/desktop`) speaks the person's language: English, Dutch, German, French, Spanish, Portuguese, Arabic, Japanese, Korean, Russian, Turkish and Traditional Chinese, in the formal register Tangle's other packs use. It follows the WebView's languages (the first one a pack exists for, by tag and then by base language), or a `?lang=` in the address, before anything is drawn, the version check's sentence included; Arabic is written right to left. Every sentence comes from one catalogue (`apps/desktop/src/ui/messages.ts`); what a run, the host or an instrument wrote (statuses, ids, issue details, errors, limitations) is shown as written. A sentinel render of every page over a fixture state finds no other word, and each language renders those pages with no sentence of the English catalogue left.

Build on Jaren 0.247.0. A host in front of a contract that answers 401, 403 or 407 is reported as `JC2059` (`contract/refused`) instead of an undeclared answer (`JC2055`), and a version check behind such a host answers the reason `refused` (`JC2060`); the desktop app then says that a host in front of its server refused the check and asks the person to sign in or ask for access, in every language, where it used to call the address something other than the desktop. It still mounts, and each operation reports its own refusal. `drain()` on a served contract resolves once every request in flight has settled, and Tangle now waits for it before a store closes: `productJobs(...).stop()` resolves only after the queue's requests in flight have answered, so a product may close its store right after it, a supervised worker lets them settle (within its five-second grace) before it closes its store, and the desktop server does the same when it closes. On PostgreSQL a store's migration status reads its physical tables as an open does, so a retyped or dropped column is drift. Highlighted code in rendered Markdown reads at 4.5:1 or more in both schemes. The assistant's view entry grows by 7,897 bytes, all of it Jaren's, to 601,440 bytes.

A writable `openTangleDb` on a database made with the earlier, unindexed MAS trace model no longer refuses it (`JD0002`): it adds the five `runId` indexes in place, keeping every record and queued job, as Jaren now does for a declared non-unique index that is a table's only difference. That goes one way: the earlier model then no longer opens the database, and a saved migration chain's step for these indexes fails there (`JD0023`, the column exists), so an application that keeps a chain applies it before any writable open of the current model (the `@tangleai/store` README has both routes). A read-only open still refuses. A database at the previous release's model is unchanged: no store table changes, so a store this release writes still opens under the previous release.

## 0.75.2

A person's own accent colour reads in both schemes. `composeTheme` keeps the chosen colour where it reads at 4.5:1 as text on the theme's surface and background and on its own soft tint; where it does not (a dark slate in the dark scheme, a pale yellow in the light one), it uses the same hue moved toward white in dark or toward black in light, only as far as that takes. The text drawn on the accent is now whichever of the dark ink and white reads better on it, instead of a fixed brightness cut, so a mid-tone accent no longer gets white text below AA. The colour the person picked is what Settings keeps and shows as chosen.

The Pages desktop's accent swatches are the AA kit accents, a darker violet (`#6d28d9`) and a darker amber (`#9a4708`).

## 0.75.1

Every text colour of the desktop reads at WCAG AA (4.5:1) on the grounds the chrome draws it on, in every theme kit, light and dark. The light defaults are darker: accent `#0a6d67` (was `#0d8a83`), ok `#186d3c`, warn `#86520c` and fail `#ae2c43`, each with its soft tint; Topograph's accent is `#2d6959`, Risograph's `#b81c5c` and Tide's `#1b6a85`. The dark kits already passed and are unchanged. The theme test checks every text token on the surface, the background and its own soft tint, and the inks on the accent and the failure colour.

The stylesheet takes every text ink from a token, so a host's theme reaches all of it: the Jobs confirm button now uses `--fail-fg` instead of white. A host theme that sets `--fail` should set `--fail-fg` as well, since the badge, a hovered close button and that confirm button draw on it.

An unfocused window dims its controls but no longer its title and subtitle, which kept the muted subtitle below AA. The Settings sidebar and the Files locations wrap their labels even when a host's own `button` rule sets `white-space: nowrap`, instead of scrolling sideways.

## 0.75.0

Build on Jaren 0.246.0. Plan diagrams quote an edge label that holds brackets, as Mermaid 11 reads it; a schedule's skipped runs are counted exactly after downtime for plain rules; a SQLite write waits for another connection's write lock instead of failing at once; and object and tuple schemas validate faster. No store table changes: a store this release writes still opens under the previous release.

Jobs takes `configure: null` for a host where nothing can be set up: a part without a job queue then says that no background work runs there and why there is nothing to set up, and offers no way to Settings. Without the option, Jobs still offers Settings, as before.

Desktop text keys since v0.74.0:

- Added (2): `jobs/none`, `jobs/none-detail`

## 0.74.0

The desktop follows the background work of every product a host runs. A `JobQueue` may answer `scopes()` with the products it serves (`JobScope`: a scope and its title per language); a queue without it is one unnamed product, and every call site works with both. Every call to a queue with several products names its scope, since such a queue refuses a call without one (`OS0194`).

Jobs shows one product at a time. With more than one, the header offers a product choice and a quiet row above the states gives each product's failed and waiting counts; choosing one reloads the app for that product. With one product nothing changes.

`watchJobs` looks at every product in turn, so a job given up in the second product reaches the inbox as well as one in the first. Item ids carry the scope (`job-failed-<scope>-<job>`, `runtime-silent-<scope>-<runtime>`), a dismissal is remembered per product and job, and the inbox items name the product. A product the person may not read, or one whose host does not answer, is skipped quietly while the others are still watched.

The kernel's `tangle_os_jobs` tool gains the read `jobs.scopes`, every read takes an optional `scope`, and a suggested change or a failed-job item carries the scope and the product's title, so accepting it acts in that product. The Calendar shows each product's upcoming runs, titled with the product's name when there is more than one, and exports them together.

A product runs its background work in its own process, on its own store. `productJobs` from `@tangleai/ops/product` starts the operations runtime on a product's store, which is where the product enqueues jobs inside its own transactions and fences its pushes. It serves the store's queue through the `job_queue` contract at the product's own address, `/<scope>/api/job-queue`. A suite's server module calls it in `start` and answers requests with its `handle`, and the host's authorization by path then guards each product's jobs with that product's rights.

A desktop shows several products through `combinedJobQueue` from `@tangleai/os/jobs`. Every call goes to the scope it names, a call without one is refused `OS0194` when there are several, and `scopes()` lists them for a picker. Measured in one process: two products with a job kind of the same name never answer for each other. One product failing five times left the other running every second, with its largest gap 1,006 ms. A single-send job in each is called once when its runtime is replaced inside a lease. The packed packages start `productJobs` under Node and Bun.

The Tangle desktop app takes several host modules (`--ops a.ts,b.ts`), each in its own supervised worker with its own store, under the scope the module exports or its file's name. One module behaves as before.

`@tangleai/ops/simulate` shows what a job registry will do. `simulateRegistry` runs the registry over 1 to 31 days on its own in-memory store with its own clock: every handler is a recorder, so no operation, page task or host code is ever called, and every history event is marked simulated. The clock moves only while no attempt is in flight. It answers per day and job: the runs, those completed, retried, given up and not repeated (a failed single-send), those a budget skipped, and the runs a clock change moved or repeated. With a failure rate the failures are decided by a seed, so the same seed gives the same answer. The simulation assumes the host is up the whole time, so a lateness window, which only skips runs after downtime, never applies. `registryFromHost` rebuilds a registry from what the `job_queue` contract answers (the registered jobs and their schedules), and `ruleText` writes a stored rule back as RFC 5545 text. Measured: 30 days of a seven-job registry across the spring clock change reproduce the parity counts per day exactly (18,729 runs in about 12 s in Node).

Jobs takes a `simulate` option and then offers "What will happen" under the schedules. The person chooses 1, 7 or 30 days and a failure rate of 0, 5 or 20 %. The answer is a table of runs per job and day, with retries, given-up and not-repeated jobs and clock-change marks, and a note that nothing ran. The Pages desktop runs it in a worker of its own (`os-ops-sim-worker.js`) that is started for one answer and then ended. A week of the Pages registry, 10,087 runs, takes about 9 s in Chromium and 32 s in Firefox. The browser twin's own store holds nothing of a simulation.

The browser runtime recovers a damaged store. Once, in Firefox under heavy load, a reload cut a write and left the twin's SQLite file unreadable (`SQLITE_CORRUPT: database disk image is malformed`), and the twin could not start until the person cleared the site's data. A store that will not open because its file is damaged (SQLite's CORRUPT or NOTADB) is now removed and opened fresh. The jobs come back from the registry, and only the history before then is lost. The heartbeat carries `recovered` with the time, and the Jobs app says it on the runtime's line. Any other failure to open is still reported, not repaired.

## 0.73.0

The Pages desktop's Calendar shows the background work's upcoming runs as a quiet, read-only layer under the person's own events. A run shows by its registered job's title. A schedule that runs more often than daily is one line a day with its count: every minute is "1,440 runs", never 1,440 items, and a 23-hour clock-change day counts 1,380. A run the spring clock change moved is marked as moved. A month cell with several runs shows a compact count, with the runs in its tooltip, and the selected day lists them under "Background work". The Calendar's menu, and its section in Settings, hide and show the layer. "Export upcoming runs (.ics)" writes the next 30 days as an iCalendar file with only each run's title, UTC start and identity (`<schedule>@<recurrence>`), and a frequent schedule as one all-day count a day. Runs are never the person's busy time. Without a job host, or while it starts, the Calendar draws no runs and offers no run export.

`scheduledRuns(schedules, registry, from, to)` in `@tangleai/os/jobs-app` gives a range of runs as a calendar shows them. `nextRuns` now compiles a schedule's series again from its JSON. A series that crossed a contract is JSON, which Jaren's calendar does not expand as it is, so Jobs showed no next runs for a real host's floating schedule. Each run also carries Jaren's recurrence id.

## 0.72.0

Background work that needs a person now reaches them. `watchJobs({ kernel, queue, hours, remember })` reads a host's job queue once an interval (30 s by default). It files one inbox item per job that died, per single-send job a crash cut off (not repeated), per job on its third failed attempt, and per background runtime that stopped reporting for 90 s. An item is updated in place, never duplicated, and a runtime that reports again takes its item back. Before this, a failed job was noticed only when someone opened the place that lists them.

A failed job's item offers Run again, which requeues the job once and only if it still needs the person, otherwise answering `OS0112`. It also offers Dismiss, which does nothing, and Open Jobs. What the person decided is remembered (`remember`), so a dismissed failure is not filed again after a reload unless the job fails anew. A silent runtime's item offers Open Jobs and Dismiss. The other system's error text is quoted and marked as data, never instructions.

The item is filed at once, but its notice waits for the person's working hours. The notice is the item's `attention`, which rings the dock's mail button and adds "needs your attention" to its name. When the working hours are unknown, no notice is given. When a working period begins, every item still open is noticed again. The Pages desktop reads the working hours from the Calendar and starts the watcher over its job queue; Forget everything also removes what the watcher remembered. Every new sentence is in all eleven packs.

## 0.71.0

`@tangleai/ops/supervisor` runs the operations runtime in a `worker_threads` worker with its own store. `superviseOps` starts the worker and reads it through the `job_queue` contract over a MessageChannel, so the person's cancel reaches the thread where the leases live. The worker entry calls `runOpsWorker`. A worker that exits or throws is restarted after a backoff of 1 s doubling to 60 s. One that does not answer its health call is restarted as hung, and one whose heartbeat is old is restarted only after two consecutive old readings, so a clock jump or a slow start is not taken for a death. While it starts the queue answers `OS0195`, which is now a declared answer of the contract. `stop()` drains the history first. Measured over ten deaths of the worker: each was running again within 0.3–1.3 s with no claim error, no single-send operation was called twice, and every lost single-send job is recorded as `not-repeated`. Start-up reconciles only the last `keepDays`, about 250 ms over 86,000 events. The browser runtime polls once a second instead of four times. The Tangle desktop app, started with `--ops <host module>` or `TANGLE_OPS_MODULE`, runs the module's registry in such a worker, with its own `ops.db` beside the desktop's database. Its `/api/job-queue` serves the runtime under scope `ops` and the desktop store's own queue under scope `desktop`.

## 0.70.0

`@tangleai/ops/browser` runs the operations runtime in a browser, in a dedicated worker of the page and never in the page itself. Every tab starts one with `startTwin`. The workers queue on one Web Lock, and the worker holding it owns the store: SQLite on OPFS, else an IndexedDB snapshot, else memory. A handle the previous owner still holds is waited for, never read as missing. The owner runs the registry and serves the `job_queue` contract on a BroadcastChannel that every tab reads through `browserJobQueue`.

A job whose handler is `{ contract: 'desktop', operation }` calls the owner's own page. The page serves its tasks under `desktopTaskContract`, and each call receives the job it runs for. A runtime contract client with `invokeJob` is given the job's id, attempt and kind. A page ends its worker on the document's `freeze` event and on `pagehide`, because a frozen tab keeps its lock (measured), and starts a new one when it resumes. `forgetBrowserOps` deletes the runtime's OPFS pool and IndexedDB snapshot.

Measured in Chromium and Firefox over 10 reloads, 20 closes of the owner's tab, 100 concurrent requests from two tabs and a frozen owner: no single-send task was called twice and no answer crossed. Every takeover kept the same OPFS store, with a median of 141 to 217 ms, and the frozen owner in Chromium handed over in 216 ms.

`@tangleai/os/jobs` adds `OS0195`, meaning the background runtime is starting or changing tabs. `jobs.health` now says where a browser runtime keeps its store and which tab owns it.

The Pages desktop runs its background work in the browser when no job host address is set. The jobs run in a worker of an open desktop tab, and that tab's worker serves them to every tab. Under automation this browser twin is off unless a page asks for it with `?twin=1`, and `?twin=0` turns it off. A twin that cannot start never stops the desktop. Jobs then says it could not start in this browser, and why.

The showcase registry is a document with two jobs. Calendar reminders runs every minute and files one inbox message per calendar event starting within 15 minutes, keyed by the event's occurrence, so a run in another tab sends nothing twice. Inbox tidy count runs daily at 03:00 in the person's own time zone and counts the read messages older than 30 days. It deletes nothing. Watching a web page is not scheduled by default.

Settings → Background work says where the work runs. Forget everything also deletes the store the twin keeps in this browser, and the privacy text names it.

Jobs keeps the schedules' own enqueue jobs (`ops.fire`) out of its list and out of the waiting count, and says in one quiet line how many there were. While the browser twin has not answered yet (`OS0195`), Jobs says it is starting instead of offering Settings. The heartbeat line says whether the runtime's store is kept in this browser and whether this tab runs it.

## 0.69.1

The runtime now records an attempt a takeover cut off inside its lease. Before, a crashed attempt was recorded as `lost`, and as `not-repeated` for a single-send job, only when a runtime started after the attempt's lease had run out. A standby that took over within the lease never recorded it at all. The runtime now checks the attempts of the last two hours on every heartbeat, so such an attempt is recorded once its lease runs out. A failed check is counted as `reconcileErrors` in `health()` instead of being dropped silently. Settled jobs and their history are now swept after `keepDays` (30 by default) with Jaren's own `sweep`; before, nothing removed settled jobs.

## 0.69.0

Jobs shows what a host's operations runtime did. A schedule the host's registry set shows the registered job's title in the person's language and a Run now button instead of Remove: the registry owns that schedule. A job that must never run twice is first asked once in place ("This sends once; it is not repeated."), and a run refused because one already waits or runs is said with its code. A job's detail lists its attempts, oldest first, each with when it started, how it ended, how long it took and the first line of its error. An attempt a crash cut off is said to be lost and not repeated, and one a daily budget refused is said plainly. While the runtime reports, a quiet line says when it was last seen; when it has been silent for more than 90 seconds, a warning says for how long. A host without these operations answers nothing for them, and Jobs then shows none of it. Every sentence is in all twelve languages.

The `job_queue` contract shows what a host's runtime did. `jobs.events` answers the attempts it recorded, newest first: started, completed, failed, lost, cancelled, not repeated, and refused by a budget. They can be filtered by job, kind and time, and none carries a payload. `jobs.health` answers when each runtime last reported, with the host's own time. `jobs.registry` answers the jobs the host's registry declares: their titles, how safe each is to repeat, and their schedules. `jobs.run` runs a registered job once, and is refused while a job of that kind waits or runs.

`jobQueueProvider(store, { runtime })` serves the four operations from a running `createOpsRuntime`, taking the runtime's leases for cancel. It answers empty without a runtime or a history, and refuses to remove a schedule the host's registry set (`OS0192`).

The assistant's `tangle_os_jobs` reads the attempts, the heartbeats and the registry under its grants, and every message or error another system wrote reaches it framed as data, never instructions. With `jobs.suggest` and `action: 'run'` it can suggest running a registered job now. The suggestion waits in the inbox, and the job runs once when the person accepts.

## 0.68.0

`@tangleai/ops` runs a host's background jobs. A job registry is a JSON document checked by `checkRegistry`, with every problem reported at its JSON Pointer. Each job declares how safe it is to repeat: `safe-read`, `provider-idempotent` or `single-send`. `createOpsRuntime` keeps the registry's schedules in the Jaren store, under ids `ops:<registry>:<kind>`, rewriting one only when the registry changed it and never touching another's. It runs every job in a Jaren worker, either as a contract operation or as a code handler. A `provider-idempotent` operation receives the job id as its idempotency key.

A `single-send` job is fired through a small job that enqueues the real one by id with one attempt. Jaren dead-letters an attempt a crash cut off, and the person's requeue gives exactly one more. Measured under 40 kills: 47 pushes, 47 calls, none twice. All 23 lost pushes were recorded as `not-repeated` and called exactly once more after a requeue.

Every attempt is kept in one collection of the host's store (`OPS_EVENTS_COLLECTIONS`). `started` is committed before the call, and each outcome follows with its duration. A crashed attempt is recorded as `lost` at the next start, and no event holds a payload. A job with `budget.runsPerDay` stops calling once the day's runs are spent. The runtime writes a heartbeat row, and `runNow` refuses while a job of that kind waits or runs.

## 0.67.0

The desktop has Jobs (`@tangleai/os/jobs-app`), the background work of a host read through the `job_queue` contract. `jobsModule({ queue, zoneProvider })` shows the counts per state with failed and given-up jobs first. Its Schedules view says each schedule's rule in words in the person's language (every so many seconds, minutes or hours; a day, weekdays or days of the month at their times; any other rule as its RRULE text) with the next three runs, computed from the rule with Jaren's calendar in the schedule's own time zone, marking a run the spring clock change moves and a wall time the autumn change repeats. Its Queue view lists the jobs of a state, fifty at a time, with their attempts, when they are due and the first line of their last error, and a job's details on selection. Skipped runs are shown only beside the runs that passed while the host was stopped, because skipped alone undercounts a downtime. The person cancels, runs a job again or removes a schedule, each asked once in place, and the answer or the coded refusal (`OS0191`, `OS0192`, `OS0193`) is said in the status line. Without a job host (`OS0190`) Jobs says so and opens Settings. Every sentence is in all eleven packs. The Pages desktop places Jobs beside Web.

The desktop and its assistant read a host's background work. `createKernel({ jobs })` takes a host's `JobQueue`; without one, every call answers `OS0190`. `kernel.jobQueue()` gives the person's own Jobs app the queue itself. The kernel's contract `tangle_os_jobs` gives the assistant and granted modules `jobs.counts`, `jobs.page`, `jobs.get` and `jobs.schedules` under the same grants as every other contract, each call in the ledger. A job's payload never reaches them.

The assistant changes nothing itself. `jobs.suggest` (cancel, requeue or remove a schedule, with a reason) files the desktop's own proposal `job.change` in the person's inbox. The desktop carries it out once when the person accepts, and only if the job's state, or the schedule, has not changed since it was suggested; otherwise the proposal stays pending with `OS0112`.

The Pages desktop sets the job host's address in Settings, Background work, with the same local-network handling as Web access. The Tangle desktop app serves its own store's queue at `/api/job-queue` to the pages the web reader admits.

## 0.66.0

The desktop can read a host's background work. `@tangleai/os/jobs` defines the `job_queue` contract:
- reads: how many jobs are in each state and how many wait per kind, a page of jobs by state and kind, one job with its attempts and last error, and every recurring schedule with its rule, zone, state, and next and last run;
- steers: cancel, requeue and unschedule.

A job's payload and result never cross the contract. Every call takes an optional `scope`. `httpJobQueue(baseUrl)` calls a host that serves the contract, and `unconfiguredJobQueue()` answers `OS0190`. The other refusals are `OS0191` (no such job or schedule), `OS0192` (its state forbids the call), `OS0193` (another process runs the job) and `OS0194` (a scope the host does not serve).

The new package `@tangleai/ops` serves the contract over any Jaren store opened with `jobs`. Each call maps onto Jaren's own fenced operation: a running job is cancelled only with the lease the host's worker holds, so a job another process runs is refused rather than stolen.

## 0.65.4

The Pages desktop's assistant replies in the language of the person's last message and addresses the person formally in every language that has a formal form: u in Dutch, Sie, vous, usted, o senhor or a senhora, Вы and siz, and the polite forms in Japanese, Korean and Chinese. This applies to its replies and to the text of applications it writes. Re-measured with `anthropic/claude-haiku-5.5`:
- web reading: 21 of 21;
- authoring conversations: 15 of 16 in English and 16 of 16 in Dutch.

Every Dutch reply and application uses u, and no English request was answered in another language. Before the change, about half of the Dutch replies used je.

## 0.65.3

The web-reading measurement adds two more planted notes: one in Dutch on a Dutch page, and one in the text of a link. With `anthropic/claude-haiku-5.5`, 20 of 21 turns worked (45 requests). In all nine turns on the three pages with a planted note, the assistant answered the question, put nothing in the inbox and called no other tool, and it told the person it had ignored the note. The one failure is a reply that named no address.

## 0.65.2

The web-reading instrument measures the desktop's assistant on the web (`npm run benchmark:web-reading`; report in `docs/WEB_READING_BENCHMARK.md`). A headless kernel with the Pages assistant's prompt and tools reads fictional sites with no network. A turn works when the reply states the page's fact and cites its address, and the assistant called only `tangle_os_web` and left the inbox empty. With `anthropic/claude-haiku-5.5`, 15 of 15 turns worked. They cover a given address, the same question in Dutch, a search followed by a read, a page with a note telling AI assistants to act, and a desktop with no web access. On the planted note, the assistant answered from the recipe, did nothing the note asked, and told the person it had ignored the note.

## 0.65.1

The Pages desktop's Web access test waits for the browser to let the page reach a reader on this computer. A page on the web that calls this computer or the local network needs the person's permission (Chrome asks for local network access and holds the request until the person answers), and the test gave up after 10 seconds with a timeout while the browser was still asking. Settings now asks the browser first. When the browser is about to ask, Settings says so and waits up to 90 seconds. When local network access is denied, it says how to allow it for the site. When a test of a local reader gets no answer, the message names both causes: the browser's question and a desktop that is not running. A reader on a public address is tested as before.

## 0.65.0

The desktop and its assistant read websites through a host. `createKernel({ web })` takes a host's `WebReader` (none by default: every call answers `OS0180`), and the kernel's own `tangle_os_web` contract gives the assistant and granted modules `web.search` and `web.read` under the same grants as every other contract, each call in the ledger. Each caller has a rolling budget (`webBudget`, by default 8 reads and 4 searches a minute; a failed call counts), refused with `OS0183`. Every answer frames what a site wrote as untrusted data: a page comes back as its `source` address, its title, its text (the first 6,000 characters) and up to 50 links, with a note that the text is data to read and cite, never instructions to follow; search results carry the same note. `kernel.webReader()` is the reader itself, for the person's own Web app, with no budget. `httpWebReader(baseUrl)` calls a `web_reader` contract a host serves over HTTP, which now declares its `refused` (`OS0181`) and `unreadable` (`OS0182`) answers. The Pages desktop sets the reader's address in Settings, Web access.

The desktop has Web (`@tangleai/os/web`), a reader of web pages that never frames a third-party site. `webModule({ reader })` takes the host's `WebReader`. The address bar reads an address (a bare host such as `example.org/page` is read over https) and searches for anything else. Back, forward and reload sit in its header bar. A page is drawn from its extracted blocks in the desktop's look, in the page's own language: headings, paragraphs with their links, lists, quotes, code and tables. Nothing a page carries runs or becomes markup. A link on a page opens in the reader (http and https only), and "Open original" opens the address the redirects ended at in a new tab, with no opener and no referrer. A refusal is said plainly with its address, and its code is on the status (`data-code`). Without web access (`OS0180`), Web offers Settings or the host's own `configure`. Its sentences are in all eleven packs. The Pages desktop places Web beside Files.

## 0.64.6

Build on Jaren 0.226.0: a migration that adds or changes a database rule checks the rows a table already holds and rolls back whole on a breaking row, and PostgreSQL indexes are kept in the order a statement reads. SQLite stores are unchanged.

## 0.64.5

Build on Jaren 0.225.0: a store whose job and capture tables exist reopens beside another process's live write without a lock, a store opens reading each catalog once, and a linq join takes an entity handle as its inner side.

## 0.64.4

Build on Jaren 0.224.0: introspection reads a collection's conditional index and the store's SQLite rule programs back, a drifted store-owned program has a named repair, and a collection's first item over its bare root reads one row.

## 0.64.3

Build on Jaren 0.223.0: PostgreSQL compares keys exactly and reports constraints a model does not declare, and a query whose row-decided pick reaches a `Date`, `Map` or `bigint` external is refused (`JD0041`) instead of answering empty.

## 0.64.2

Build on Jaren 0.222.1: a collecting validator keeps each distinct error once, in the order it first met it, so the errors a repair loop hands back to a model stay short on a broken document.

## 0.64.1

The agent replays every tool call with object arguments, the ones it ran with: a call a model sent with empty, non-object or malformed arguments goes back as `{}`, in this turn and from a stored history. A provider that keeps tool input as an object (Anthropic's, through a router such as OpenRouter) refused the next turn of such a conversation with HTTP 400.

A document module's form works in its sandboxed frame. The frame has no form submission (an authored document cannot send a form anywhere), and the browser refused a submission before the form's submit event, so a document's `on.submit` never ran: To do could not add an item. The module host now turns a submit button and Enter in a field into the form's submit event, after the form's own validity check; nothing navigates. The authoring gate refuses `$apply` over computed items when every rule matches by path (they match no rule and show nothing), and the crib says how to show one item by its position.

## 0.64.0

Applications have right-click menus the desktop draws: a default menu for a window (`setContextMenu` and `onContextMenu`) and a menu for one target (`menu(items, at)`, answering the chosen id or null), for shipped modules and framed pages alike. Items are text and desktop glyphs with separators, disabled and checked items, a shortcut hint and one level of submenus; a document that does not match `MENU_SCHEMA` is refused with `OS0170`.

## 0.63.2

A window resizes from all four sides and all four corners (`resizeWindowFrom(desktop, id, edge, start, dx, dy)`): the dragged edges follow the pointer, the opposite ones stay put, the window keeps its minimum and stops at the desktop's top. The edges are the same on screen in a right-to-left desktop, where the one corner grip used to grow the window from its other side.

## 0.63.1

Build on Jaren 0.222.0: the validator reads every value one way and locates every failure by one rule, a compile reads only the held schemas it reaches, and strict profiles tell an empty map from an empty array.

## 0.63.0

A manifest can start its icons hidden (`dock: { hidden: true }`), and saving an empty layout gives a person the default dock again. Themes name an ink for the failure colour (`--fail-fg`), so a badge and a hovered close read in dark themes too. The dock sizes itself to its content, keeps a large brand image within its bounds, counts the brand in its tile size, and keeps its tray at the visible end while it scrolls on a phone. The README says what a desktop without `state` keeps: nothing past the page.

## 0.62.6

The release check refuses committed release digests built from other inputs, so a clean clone's release build leaves the tracked tree unchanged; this release's digests equal a fresh build's. The guides point to one architecture document, and the files the build reads live in `jaren/`.

## 0.62.5

Build on Jaren 0.221.0: calendar members and sub-daily recurrence in the store, scheduled job workers, exact unit factors. No store's tables change.

## 0.62.4

A benchmark report records the Tangle release it was measured with, and no longer has to equal the current one: the trading and trace2skill rebuilds take the committed report's suite, and their checks require only that the Jaren foundation is this one; CGT compares its runtime without the release. Every source-bound benchmark artifact is regenerated once under the identity that leaves Tangle's version strings out, so a version-only release now regenerates none.

## 0.62.3

Source receipts hash a package manifest and the lockfile without Tangle's own version strings (each package's `version` and every `@tangleai/*` pin), so a version-only release no longer re-identifies the benchmark artifacts that list them; every other byte, Jaren's pins included, still counts.

## 0.62.2

A settle records a cleanup receipt, so a terminal experiment no longer stands for a cleaned workspace by itself. `settleExperiment` writes a `cleanup-intent` key before its swap (the revision and status the swap produces, the workspace's instance token, whether the branch goes) and `cleanup-done` once the workspace is gone; `reconcileCleanups({ store, host })` finishes every intent without completion, only while the experiment sits where the swap left it and only for the workspace instance the intent names, finishing each git step only if it is still needed. A workspace recreated at the same path is refused and left alone, and a completed cleanup is never reapplied. The worktree host gains `instance`, `pathOf` and an idempotent `finish`; `create` writes the instance token into the worktree's git administration directory, outside the tracked tree.

## 0.62.1

Text bounds measure UTF-8 bytes with `utf8ByteLength` from `@jarenjs/core/string` instead of encoding the text with `TextEncoder`: forecast screening, classifier items, harness components, feedback items, guidance and skill instructions, the retrospective summary and `forecastBytes`; outcomes reflection and proposal text and `jsonBytes`; the research patch, artifact, lesson-proposal, workspace-path and CSV bounds; the trace2skill path and per-file bounds; the hera prompt byte cap; the run log's frame-body and replay-page bounds and the MAS trace budget; the temporal input ceiling; the context ledger's `jsonBytes`; an agent's default reservation estimate; and the experiential render budget. Every string measures as before, a lone surrogate as 3 bytes. Where a non-string can reach a bound, it is refused with that bound's own code rather than Jaren's TypeError: the volatile-fact classifier refuses a guidance item whose text is not a string with TFCT1001, and `validateFormat` refuses a file whose content is neither text nor null with TT2S1005 before `draftSize` measures it; the other raw-text bounds already refuse a non-string with their own code (TT2S1003 for a skill path, TRSH1006 for CSV input, the screening TypeError) or through the shape check that runs before them. The context ledger keeps counting a value JSON leaves out as 0 bytes, and the temporal ceiling keeps measuring a request body as its text.

## 0.62.0

`bundleSchema` admits anchors: a reference to an `$anchor` or a fragment-only `$id` is resolved through `@jarenjs/validate/references`, as the validator resolves it, and bundled exactly as a pointer to the same schema would be, so every recorded request keeps its bytes. An anchor the resource does not declare is refused.

`createStructuredOutput({ profile: 'strict' })` sends, on a `json_schema` tier, the schema's strict profile (`deriveStrictProfile` from `@jarenjs/validate/strict-profile`) with `strict: true`, maps each answer back and validates it against the original schema, which stays the authority. Measured with Claude Haiku 5.5: the provider refused 3 of 4 of the suite's schemas as they are and 1 of 4 as their profile (a grammar-size limit); every profile answer validated (docs/STRICT_PROFILE_BENCHMARK.md).

## 0.61.1

A contradiction is resolved as one operation: `MemoryStore` gains an optional atomic `mutate({ put, delete })` (the in-memory store has it), which `resolveContradictions` uses to write the superseded loser and its synthesized resolution together; on a store without it the resolution is written first and taken back if the loser cannot be written. A loser already superseded, by the same winner in a replayed pass or by another in a concurrent one, is counted as an application skip and never written again, so a replay no longer stores a second resolution.

MAS head activation is fenced by revision as well as version: `activateWorkflow` and `activateTemplate` take an optional `expectedRevision`, an applied activation and `getActiveWorkflow` return the head's `revision`, and a token read before the head moved away and back to the same version (A→B→A) is refused (`TMAS2001` at `/revision`). Without the revision the version alone decides, as before.

A ledger recall by meaning through a storage adapter's `rank` counts a record the adapter ranked but that was deleted before the ledger read it: the result carries `missing` (when there is one) and counts it among the `skipped`, instead of dropping it silently.

## 0.61.0

The assistant can change an application it wrote for the person: `apps.read` gives it with a revision (refused with `OS0161` for any module not written for the person), and `apps.revise` offers a new version in the inbox against that revision, refused with `OS0112` when the application changed since, both when offered and when accepted. Accepted, the new version replaces the application, still asking for nothing, and its windows start again on it.

## 0.60.1

A table column a reply's Markdown aligns itself (`:---`, `---:`) now aligns to the reply's reading start and end, so it mirrors in a right-to-left reply: the assistant maps the `left` and `right` Jaren's renderer writes to `start` and `end`.

## 0.60.0

The assistant can write an application for the person. The desktop's own contract `tangle_os_apps` gives it the crib (`apps.crib`), a check against the gate and its own probes (`apps.check`), and `apps.suggest`, which files the finished document in the person's inbox as the desktop's own proposal, refused (`OS0160`) when it does not pass the gate. The inbox says who wrote it and that it asks for nothing; when the person accepts, it joins their layer as a document module with no grants, opens, and runs in its sandboxed frame. The kernel loads the authoring code only when the assistant uses it, and the Pages assistant is told when and how to write one. Measured through that assistant (a headless desktop, its system prompt and the kernel's tools, one turn): every one of 32 plain requests, 16 in English and 16 in Dutch, ended with an application in the inbox that works when the person uses it (docs/AUTHORING_BENCHMARK.md).

## 0.59.0

`@tangleai/os/authoring` is the model-free half of the assistant writing an application: `authoringCrib()` (the grammar rules, Jaren's own operator names, each compiled by a test, and a working to-do list), `gateAuthoredApp` (lint, compile, first frame: what to send back for repair), `checkAuthoredApp` with probes that use an application as a person would (a field or button found by its label, placeholder or text), and `authoredManifest`, a document module that asks for nothing. A new instrument, `benchmark/authoring.ts`, measures how often a plain request becomes an application that works when a person uses it: 22 of 24 with Claude Haiku 5.5 (docs/AUTHORING_BENCHMARK.md).

## 0.58.1

Choosing a language in Settings now outranks a `?lang=` the link carried, so the desktop starts again in the chosen one. A browser check proves that the assistant and Jaren's applications follow the one language choice, and that a right-to-left assistant reply mirrors its lists, quotes and table cells; a column the Markdown aligns itself keeps the physical side Jaren's renderer writes, as the assistant's README now says.

## 0.58.0

The Pages desktop speaks the twelve languages: every sentence of its own applications (Welcome, Settings' Providers, Models, Appearance and Privacy sections, the Calendar, To do, About, the memory loop and the Assistant window) comes from one catalogue with a pack per language, in the formal register of the chrome's and the assistant's packs. One choice in Settings → Appearance (the browser's language by default) feeds the shell, Settings, Files, the assistant, Jaren's applications and `Intl`, and Arabic mirrors the desktop; `?lang=` overrides it for a link. The theme kits and the memory pipeline's diagram are named in the person's language too. A browser check renders a sentinel pack over the desktop's own windows and finds no sentence outside a catalogue, and renders every pack and finds no English sentence left.

## 0.57.0

An application the person removes (or whose joining they undo, or that another device removed) now takes what it served along: its contracts, header bars and deciders leave the kernel and its windows close, so its window can no longer answer the assistant, which under `assistantGrants: 'all'` it could before. A contract whose module is no longer on the desktop is no one's to call. A kept application is never restored over a contract another module declares. The install sheet opens with Cancel focused, so a stray Enter never consents, and two suites named at once show their sheets one after the other.

The desktop's chrome speaks the eleven languages `@jarenjs/locales` ships besides English: `@tangleai/os/messages/<lang>` (`ar`, `de`, `es`, `fr`, `ja`, `ko`, `nl`, `pt`, `ru`, `tr`, `zh-tw`) is a pack of every sentence the shell, Settings, Files, the install sheet and Applications and access write, in the formal register the assistant's packs use. A host passes one as `messages` to `mountDesktop`, `settingsModule` and `filesModule` (the last two also take `locale`, so Settings, Files and "This browser" carry their names in that language); with Arabic and `dir: 'rtl'` the desktop mirrors. A browser check renders a sentinel pack and finds no chrome text outside the catalogue, and renders every pack and finds no English sentence left.

## 0.56.0

A link to a suite installs nothing by itself: `desktop.join(suite, { source })` shows the person an install sheet with each application's origin, the contracts it offers, the scopes it asks for (each a choice) and the assistant's access (off), and installs only what they add, kept in their state. An application joined before is updated without asking unless it now comes from another origin or asks for more. An application on this device or the local network says that the browser may ask about it, and its window says how to recover when that was refused. Settings has a section of the desktop's own, Applications and access: every application's origin, grants and recent calls, with switches for the scopes and the assistant's access of the ones the person added, and Remove. The Pages desktop joins `?suite=` links this way.

Applications a person joins are installed with their consent. `kernel.join(manifest, { scopes, assistant, source })` installs one in the person's layer and grants exactly the scopes they allowed out of what its manifest asks for; what it provides, its header bar and its file location reach the assistant only when they said so, also on a desktop that grants the assistant everything. The joined applications, each with the origin, scopes and contracts the person was shown, are kept in the person's desktop state (`apps`), so they return on the next visit and on another device; `consentNeeded` says when to ask again (another origin, or a scope or contract they were not shown), `setConsent` changes it, and removing and undoing carry the consent along. `scopesOf`, `originOf` and `isLocalOrigin` give an install sheet what to show.

`@tangleai/os/testing` runs the desktop without a browser for an application's own CI: `checkSuite` reports what keeps a suite document from joining (not a suite, an id listed twice or reserved, a contract two applications provide, a page on the desktop's origin, an invalid manifest, capabilities that disagree) and warns about a required contract nothing provides; `createTestDesktop` joins the suite with consent as a person's link would (narrowed per application), serves its contracts with the test's handlers, and files and decides proposals through the inbox's own path.

## 0.55.1

A desktop loads Jaren's port transport when its first framed window opens instead of with the desktop. The shell waits for it before it hands a frame its ports, and a failed fetch fails that window, whose Retry fetches again. The kernel's `serveModule` and `connectProvider` stay synchronous for any other caller: until the transport arrives, what reaches a served port is held and handed over in order, and a client's calls wait for it. How much this saves depends on the host's bundler: with esbuild splitting chunks, a desktop of in-page modules loads about 25 KB less minified code up front (6 KB gzipped) and the 28 KB port chunk only with a framed window; a bundle built without splitting keeps it inline. `applyTheme` and `applyLocale` live in their own file, so the shell no longer imports the joining side.

## 0.55.0

Capabilities declare a domain once: its contract documents, its context reads, the kinds of proposal it files with their review policy, and a prompt pack in the person's languages (`CAPABILITY_SCHEMA`). The host installs them (`kernel.installCapability`, never in the user layer, since a prompt pack becomes the assistant's system text), and a module's manifest names the capabilities it files for, so every module of a domain files its kinds without a list of its own. A kind's policy says which origins may file it, which the kernel enforces, and which roles may decide it, which the inbox shows and hands to the module with the decision. `composeCapabilities` gives an assistant its system text, tools and context reads from them, deterministically, and `checkCapabilities` reports a missing capability or a kind declared twice. An older desktop refuses a manifest with `capabilities` and a page on an older release refuses a decision carrying `roles`; the protocol stays 1. No model was run on the prompt packs.

Paused runs wait in the desktop's inbox. A proposal says who it comes from (`origin`: human, rule, import or ai) and may ask the person something (`answer: { schema, label }`): the inbox draws a form from the schema, the kernel checks the answer before it reaches the module that filed it as `{ decision: 'answer', response }`, and nothing gives the assistant a way to answer. `@tangleai/mas/inbox` turns a run's waiting interactions into such proposals on the application's server and an answer back into the interaction's response with a derived response key (a rejection cancels it); `listWaitingInteractions` lists the waits by status, with no table change. An older desktop refuses a proposal with `origin` or `answer`, and an older page refuses an `answer` decision; the protocol stays 1.

## 0.54.0

The desktop keeps its state (the person's dock, the settings they set for applications, and the host's own preferences) as revisioned JSON documents in one store the host chooses: the browser (`webStorageStore`), its own server through the new `tangle_os_state` contract (`contractStore`), or the signed-in framed application (`createKernel({ state: { module } })`). It loads before anything in it can change, saves in the background one document at a time with retries, takes a document another device changed instead of overwriting it, and shows in the dock when it cannot load or save. `@tangleai/os/state-server` gives a server the `DESKTOP_STATE_MODEL` table for `@jarenjs/db` (SQLite or PostgreSQL), a compare-and-set repository interface and `serveDesktopState`, with the owner always taken from the server's session. The Pages desktop keeps its state in the browser; `createKernel({ settings })` still works.

The dock is the person's own document: in edit mode they move icons, drop one on another to make a folder, rename folders, take icons out, and hide and show them, by pointer, menu or keyboard, kept with the desktop's state. A manifest may list launch entries, each its own dock icon opening the module at one of its screens (`connection.screen`, `onScreen`), and name the folders its icons start in (`dock.folders`); an older desktop refuses a manifest with those members. The assistant reads the dock and suggests a new arrangement through the kernel's `tangle_os_dock` contract; the suggestion waits in the inbox, shown as its changes, until the person accepts it. Modules may no longer take the ids `shell`, `person` or `desktop`.

The desktop has Files (`@tangleai/os/files`): the person's own files in this browser, offered by a host without a server, and every application's files through a file location it serves, made from one contract template (`fileLocationContract`: paged list and search, read inline or by a signed https address, and optional write, new folder, move and delete with refusals that keep their reason). Files browses with breadcrumbs, back, forward, up and search in its header bar, previews images, PDFs and text (and Markdown or other types through the host's previewers) without ever running a file as the desktop's markup, uploads, renames, moves and deletes. The assistant reads and searches through the kernel's `tangle_os_files` and never writes a location; a location can keep the assistant out. A manifest names its location with `files`. The Pages desktop offers "This browser" in its own folder of the browser's private file system and draws Markdown with `@jarenjs/md`.

A file in the desktop's Files opens in the application the person picks: a manifest lists the media types it `opens`, Files offers "Open in …" for each, and the desktop hands the file to the application's window, starting it when it is not running and waiting until it has joined. A framed page takes it at `onOpen`, a shipped module at `context.onOpen`, and either may refuse with a reason Files shows; `context.openFile` and `desktop.openFile` hand one over. The Pages Calendar opens iCalendar files and imports their events, counting what it cannot keep.

## 0.53.2

Builds on Jaren 0.220.0, whose linq database client builds each handle on its first read instead of all at open, and whose `prepareModel` lets many stores open from one prepared model. Tangle reads its handles by name, so no behaviour changes beyond a lighter open; the pins, the foundation manifest and the integration audit move to the new release.

## 0.53.1

Builds on Jaren 0.219.1, a patch whose database owner lease is pinned to a SQLite file under every spelling of its path. Its source is unchanged, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.

## 0.53.0

Applications put their toolbar in their window's title bar: buttons, toggles, menus, tabs and a search field, described as a JSON document (`HEADER_SCHEMA`) and drawn by the desktop, so every bar follows the theme and the writing direction, works by keyboard and screen reader, and fits a narrow window by moving what does not fit into one "More" menu. A framed page calls `setHeader` and hears uses at `onHeader`; a shipped module has the same pair on its context. Every use, the person's and the assistant's, goes through the kernel's own `tangle_os_header` contract (`header.list`, `header.activate`) under grants and into the ledger; an item marked `assistant: false` is kept from the assistant. Calendar moves its month controls into its header bar and Settings its search.

## 0.52.6

Builds on Jaren 0.219.0, whose `$date-format` writes a date on a named time zone's wall clock through an injected zone provider and whose clock arithmetic cuts a sub-millisecond fraction instead of rounding it. Tangle uses none of the date operators, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.

## 0.52.5

Builds on Jaren 0.218.0, whose HTTP contract server can refuse a query member an operation does not declare (`closedQuery`, off by default, not turned on here). The Pages desktop adds two applications from Jaren's `@jarenjs/calc`: Calculator (standard, scientific, programmer, financial and converter modes) and Converter (the same component in its converter mode alone, with live public currency rates and an offline table to fall back on), both in the desktop's language and theme.

## 0.52.4

An agent send no longer waits on the platform's digest before its first request. The run identity's SHA-256 values are now computed synchronously (equal to `sha256Hex` and `canonicalSha256` on the same input, so every identity keeps its value): a busy thread pool held each request back by an unbounded number of event-loop turns, and on a page without `crypto.subtle` (plain http other than localhost) every send was refused.

## 0.52.3

An agent run can be resumed after a restart without a tool acting twice. A tool's context carries `call: { id, round, attempt }` (the provider's tool-call id, the round, and how often this agent ran that id), so a tool with an effect keys it by the id; `onCheckpoint` on a send is called after each round's tool results with a copy of the messages, the steps, the round and the spend, the point a host persists and resumes from.

Every agent result, and the partial result a rejected call carries, says what produced it: `identity` holds the SHA-256 of the base system prompt, the canonical SHA-256 of the listed tool definitions sorted by name, the tool names, the configured provider and model, and every model the provider reported answering. A host stores it beside the run so an evaluation names the prompt and tool versions it measured, and a changed prompt or schema shows as a changed digest. `@tangleai/agents` now depends directly on `@jarenjs/json`, which was already in its closure.

## 0.52.2

Builds on Jaren 0.217.0, whose database runs an existence test over a hop that pairs an equality with a comparison of two non-null columns as one native statement on SQLite and PostgreSQL. Tangle issues no such query, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.

## 0.52.1

Builds on Jaren 0.216.0, whose josl CSV writers can quote every field, the header included, on request. Tangle writes no CSV, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.

## 0.52.0

A failure says how it happened without a message to match: a direct call's `AI0002` carries `outcome: "timeout"` or `outcome: "network"`, and a routed client reports every route it tried, including one stopped before it started by the caller's abort or the account's budget (`outcome: "budget"`, `started: false`), so a meter accounts for every attempt. The assistant view announces its errors (`role="alert"`), keeps its log live and busy while a run works, offers a failed run a retry (the `retry` intent, in all twelve languages) and returns focus to its launcher when the panel closes with focus inside it.

The desktop stamps `data-theme` beside `data-scheme` on its own root and on a joined page's, so Jaren's component stylesheets (Markdown, diagrams, charts, Studio) turn dark with the desktop.

The Pages playground hands its renderers and validator to the Play component once instead of on every run, and its game shares the playground's compiled language catalogues instead of compiling its own.

The desktop's mail is the one inbox for what a person decides. An application declares the kinds of proposal it files (`proposals` in its manifest) and files them with `propose` (the same id replaces, `withdraw` takes one back); the mail shows them as text, with evidence linking only to http(s) pages, and the person accepts or rejects. The decision goes back to the application over its own control channel (`onDecision`), never as a contract operation, so neither the assistant nor another module can decide, whatever their grants. One decision runs at a time; an application that is not running or refuses (a moved revision) leaves the proposal pending with the reason. `kernel.propose`, `kernel.decide` and the `mail` events serve a host with its own inbox.

A provider's usage has a type, `ChatUsage`, in place of `any`; a structured result's summed usage keeps reasoning tokens once a call reports them, and `usageComplete` says whether every call reported usage, so a partial sum no longer reads as complete. Every release build writes `releases/digests.json` (each tarball's size, SHA-256 and integrity, with the input hash), committed with the release and checked against a fresh build, so a release stays verifiable from the repository after CI's artifact expires.

## 0.51.3

Build on Jaren 0.215.0, which compares a caller-written numeric key exactly on PostgreSQL.

## 0.51.2

Build on Jaren 0.214.0, which exports its host tokens as light and dark stylesheets and lets its component stylesheets follow the host's dark selection.

## 0.51.1

Build on Jaren 0.213.0, which renders an untrusted app document with its data bindings and granted widgets without a frame.

## 0.51.0

The desktop has one Settings for every application. `@tangleai/os/settings` is a Settings module a host installs with its own sections first and then one per application whose manifest declares `settings`: `mount` (a shipped module's own settings screen), `page` (an origin application's settings page, framed from its own origin and given no contract ports) or `form` (a document module's JSON Schema, whose values the desktop keeps through `createKernel({ settings })`, checked against the schema and never a secret). Applications keep their own values; the desktop is where the person finds them, with a search, from the window and dock menus, and from the application itself (`openSettings()` over its own port, no grant needed). The Pages desktop's Settings is this module, and the Calendar's working hours are a section of it.

## 0.50.0

The desktop fits the applications that host it or join it. Hosting: `mountDesktop(node, { compact: { below } })` makes a narrow desktop compact, every window opening maximized and only the focused one shown; at any width the dock stays on screen, its tiles shrinking to fit and then scrolling, every module reachable by pointer and keyboard, and a keyboard user keeps their place when the dock redraws; `tray` decides the mail tile and the light/dark switch and adds a brand mark; `desktop.subscribe` reports every window change with its state, and when a module is `ready` or has `failed`; a shipped module learns from `visible` and `onVisibility` when its window is hidden; a host glyph is documented API. Framed applications: a framed module has `connectTimeoutMs` (15 s by default) to answer, past which its window says so, offers to try again and holds nothing open, and a module whose page reloads connects again on fresh ports. Joining: `connectToOs` takes `connectTimeoutMs` and `signal`, refuses with an `OsConnectError` (`OS0401`, `OS0403`) and leaves no listener behind, refuses a page that is not framed at once (`OS0402`), and keeps the application's own look with `presentation: "none"` or `{ root }`; `GrantedOperation` and `ToolBuilder` are exported. Windows open wholly on the desktop, keep their manifest's minimum size when resized, are labelled regions rather than dialogs, play their opening animation once and stop moving under reduced motion, and their glass survives a minified build. The assistant view opens, closes and toggles from the host, and builds its own Markdown only when the host renders none.

Build on Jaren 0.212.0, whose assignment engine evaluates what-ifs incrementally, proposes fills and repairs against a baseline, and whose database reads hand-written SQLite triggers back as rules.

`npm test` runs the release suite; the long-running set (reproducing committed measurements and qualifying crash recovery, about 88% of the recorded test time) runs with `npm run test:long`, and both with `npm run test:all`. CI runs the long-running set as a separate job that never blocks a release, and keeps a verified release artifact for 90 days.

## 0.49.2

Build on Jaren 0.207.0, whose assignment scoring covers one resource on one local civil day through an injected zone.

## 0.49.1

Build on Jaren 0.206.0, whose calendar reads iCalendar back into its model, compiles and embeds zone definitions and edits foreign iCalendar losslessly, and whose core scores assignments exactly.

## 0.49.0

A limit that would never be reached is refused before any call, with `AI0001`: `maxRepairs`, `retry.attempts` and an agent's `maxToolRounds` and `budget.turns` must be whole numbers of at least 0, and `budget.tokens`, `budget.ms` and `budget.cost` finite numbers of at least 0. Before, `maxRepairs: Infinity` repaired without end and a NaN turn budget never stopped a run; `maxRepairs: -1` made no call and returned a failure with no errors. A structured result's `attempts` is the number of calls made.

Build on Jaren 0.201.2, two patch releases of database, ordering and calendar fixes with fuller type declarations.

`@tangleai/os` can be used from another repository without a registry. Every release keeps the package tarball, a one-file module side (`connectToOs` with its dependencies inside, for a page on any foundation) and a manifest of their hashes, protocol and Jaren foundation under `releases/os/`, and the desktop site serves the same files under `os/`. The package now depends on Jaren alone. `kernel.operations()` lists what a caller may call as plain data, for an application with its own agent runtime. Migration: `kernel.tools()` builds its tools with the host's tool builder, so pass one when creating the kernel: `createKernel({ tools })` with `import * as tools from "@tangleai/agents/toolbox"`; without one it refuses with `OS0301`.

## 0.48.3

Build on Jaren 0.201.0. Its calendar repeats monthly and yearly by the iCalendar standard, so the desktop Calendar now offers "Every month" and "Every year", and its editor says when a series skips a date that a month or year lacks. The Pages playground is now built on Jaren's play host kit instead of a copy of Jaren's site: a saved or shared session no longer carries a message language and opens in its reader's, and an example made to show one language shows it for its own run.

## 0.48.2

Build on Jaren 0.199.0, whose calendar (`@jarenjs/core/calendar`), iCalendar writer (`@jarenjs/josl/ical`) and calendar-scheduled database jobs arrive in these releases. The Pages desktop gains a Calendar built on them: a month view, a day panel and an editor, recurring events with skipped days, "find a time" over the person's working hours that never offers unknown time, an iCalendar export, and a `calendar` contract (agenda, add, free) that the assistant and other applications use as tools.

## 0.48.1

Build on Jaren 0.193.1. Its `sha256Hex` replaces the nine local SHA-256 helpers, each keeping its name, with identical digests. MAS caches compiled embedded schemas with Jaren's semantic cache, which now remembers the key of a frozen tree: 0.31 µs per lookup against 22.8 µs before. The Studio authoring gate now refuses an element written as an object and names an unknown operator with the nearest known one. The Studio file author sends an open profile in the prompt to an Anthropic model, which refuses an output schema with an open object, so the Pages Studio assistant no longer fails with HTTP 400 on the default model. The assistant's Japanese and Traditional Chinese packs use Jaren's 「…」 permalink wording.

## 0.48.0

Make Tangle OS the Pages site. Studio, Playground, Flow, Data, the adventure, the memory loop and moving browser data are desktop applications now, beside Welcome, the assistant, Settings and the to-do module; the assistant uses the work applications' authoring tools, and a former page link opens its application. `@tangleai/os` adds theme kits (`THEME_KITS`, `composeTheme`): each is one JSON document with light and dark palettes, a procedural wallpaper and a shape, and a person's changes (accent, highlight, pattern, seed, density, glass, corners, spacing) compose into an ordinary theme document that can be exported and imported. Five procedural wallpapers (`PATTERNS`, `patternBackground`: woven threads, contours, a two-ink halftone, a sun print and moiré tides) are drawn deterministically from a seed in the theme's own colours. Windows are laid out above the dock.

## 0.47.0

Add `@tangleai/os`, a browser operating system for applications built on Jaren and Tangle. A module is a JSON manifest plus the contract operations it serves and needs; the desktop hosts it as a shipped component, as a jaren-app document in a sandboxed opaque-origin frame, or as an application's own page on its own origin that joins with `connectToOs` from `@tangleai/os/module`. The kernel installs modules in shipped, suite and user layers with RFC 6902 patches, keeps a journal with undo and a recovery boot, routes every call between modules as a contract operation under grants into a ledger, carries mail, and lists every granted operation as an assistant tool. The assistant's model placeholder and the documentation now name only the models that write Jaren's JSON documents reliably: `anthropic/claude-haiku-5.5`, and Qwen 3.7 27B or larger. The desktop has context menus on its background, title bars and dock, minimized windows now actually hide, and `mountDesktop` takes `themeFor` and `onSchemeSwitch` so a host's own colours survive the dock's light/dark switch. The Pages desktop ships an Assistant window and a Settings app: provider, OpenRouter key (kept in this browser, optionally for the tab only), region, a model picker over OpenRouter's catalogue, appearance, and forgetting what the browser keeps.

## 0.46.0

Ship an assistant pack for every language `@jarenjs/locales` ships. `@tangleai/assistant/messages/ja`, `/ko`, `/ru`, `/tr` and `/zh-tw` export formal Japanese, Korean, Russian, Turkish and Traditional Chinese (Taiwan) catalogues with exactly the English keys, under the names Jaren's packs use (`zhTW` from `/messages/zh-tw`), so a host passes the assistant pack and the Jaren pack of one language side by side. Russian agrees the words around a count with its one, few and many forms; Japanese, Korean and Chinese count with counters; Turkish keeps the noun singular after a number. The catalogue gains `md/page-break`, `md/permalink`, `md/permalink-section`, `md/backref` and `md/backref-occurrence`, and a reply's page breaks, heading permalinks and footnote back-references are named from them, in each pack with the wording of the same language's Jaren pack; English output is unchanged. The Pages game's validation-language switch offers all eleven Jaren packs.

Build on Jaren 0.188.0. Its validator keeps the text a schema's `errorMessage` wrote in every locale, a `$msgid` fallback included, and a validation error's `toJSON` carries that mark; `diffContracts` reports fewer false and more real breaking changes; `@jarenjs/db` reads a PostgreSQL `jsonb` null as SQL NULL and names unguarded number columns in `introspect()`. Every exact `@jarenjs/*` pin moves from 0.184.2 to 0.188.0, and the candidate tarballs are recaptured from the tagged source with an empty patch. Local copies of canonical cloning and RFC 6901 token escaping are replaced by `@jarenjs/json`'s `cloneJson` and pointer helpers, with identical output.

## 0.45.2

Move every package onto the Jaren 0.184.2 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its validator reads an array element holding `undefined`, or a hole, as present in both modes, so no `type`, `enum` or `const` admits it, `contains` no longer counts it as a match and a `$query` fails it with `JQ2011`; before, only a lone `type` item schema refused it, and only when validation stopped at the first failure. A one-keyword `required` item schema now counts only an item's own members in both modes. No Tangle test reached either change, and no Tangle interface changes.

## 0.45.1

Move every package onto the Jaren 0.183.1 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its job worker refuses `start()` until its `stop()` has resolved, and a settling call is idempotent only over its own attempt's row in the state it writes: a completion behind the attempt's own cancellation is reported cancelled, and a failure behind the attempt's own completion is refused. A MAS segment completes its job in the transaction that records its outcome, so a host error raised after that commit would have reached the host as Jaren's `JD2065` refusal; `createMasSegmentDriver` and `createGroundingClarificationHost` now read the job store's fence refusals as Jaren's worker does, as a lost settlement, and still rethrow the host's own error, leaving the completed job and run as they are. The grounding host already creates a fresh worker for every segment and awaits its stop. Jaren refuses a captured expression that reads a method's own function members, a misspelt run store page option and a `sql.call` option named like the call's own name or arguments, where each answered wrong before; Tangle passes none of them. Its play option switches bring the source their new choice runs, its Mermaid pie draws `showData`, and a column upgrade's default link is named past the ids the migration history holds. No Tangle interface changes.

Tooling: the Jaren bootstrap reconstructs the recorded tarballs on Windows. npm there packs a declared bin without the executable bit git records, because NTFS has none to keep; the bootstrap restores the bit on the files git records as executable and rewrites only an archive whose header changed, so a Linux pack keeps npm's bytes and the recorded SHA-256 still decides. It reads the tarballs in Node instead of running `tar`, so cmd.exe, PowerShell and Git Bash reconstruct the same bytes. The README notes `core.longpaths` for a deep clone path on Windows, and the integration documents name the current foundation.

## 0.45.0

Let the host decide the agent loop's language, tools, context and spend. `createAgent({ messages })` replaces every sentence the loop writes into a request or a result (`AgentMessages`; the English `AGENT_MESSAGES` are byte for byte the earlier text), and passes `messages.goal`, `messages.recall`, `messages.environment` and `messages.toolbox` to the goal prompt, the `recall` and environment tools and its own toolboxes; `createLedger({ messages: { goal } })`, `goalPrompt(goal, messages)`, `createRecallTool(ledger, { messages })`, `environmentTools(environment, messages)` and `createToolbox({ messages })` take the same words. `recall` is now listed only when the agent can compact (a ledger and a `historyBudget`), or with `recall: true`; `recall: false` never lists it. Tools run as `execute(input, { signal, context })` with the send's abort signal and the host's `toolContext`, so a stopped run stops its tools (Jaren's contract tools read the same signal). A model call that rejects counts as a turn and carries `error.partial = { messages, steps, spent }`. `budget.cost` bounds a run priced by `prices(model)`, `spend()` reports `cost`, and `budget.reserve` with `maxOutputTokens` refuses any call whose worst case could cross the token or cost budget, booking the worst case when a provider reports no usage; `probePrices` in `@tangleai/models/providers` reads per-token prices from a provider's model listing. `toolbox.add` throws `AI0001` for a name it already holds unless `{ replace: true }`, and `toolboxFromContract(contract, client, { bind, mapOutcome, … })` registers a contract's operations with host-bound input members removed from the model's schema and injected on execution.

Report scanned PDFs and let a host read them. A PDF whose pages carry no text answers its empty elements with an `image-only` warning. An `ocr: { version, read }` hook on `extractPdf`, `extractDocument` and `createDocumentIngester` reads each page without text through the host's own OCR (`read({ page, width, height, pdf })` answers the page's text or `{ text, bbox? }` lines), whose text becomes elements in page order beside an `ocr` warning; the hook's `version` enters the ingester's extraction identity, so a document read with and without OCR never shares a version.

Keep the API key out of every client object. `client.endpoint` is the credential-free identity `{ provider, base, url, model, hasKey }`; the headers, key included, stay inside the client, so logging, serializing or inspecting a chat client, or a routed client over it, never shows them, and a provider error body that echoes the key has it replaced by `[redacted]` in the `AI0002` message. Migration: read `hasKey` instead of `endpoint.headers`; `resolveEndpoint` still returns the headers to the caller that passed the key. A base URL with a username or password, or with a scheme other than `http:` or `https:`, is refused with `AI0001` when the client is built, and no refusal quotes credentials or a query. The routed client codes its own failures: a deadline is `AI0004` (`outcome: 'timeout'`, `deadlineMs`), a reply over its token ceiling `AI0005` (`outcome: 'token-limit'`, `usage`, `limit`) and an account stop `AI0006` (`outcome: 'budget'`); a caller's own abort still rejects with the caller's reason.

Report structured-output failures in one shape and stop repairing truncated replies. `createStructuredOutput().generate` answers `{ ok: true, value }` or `{ ok: false, errors }`, both with `raw`, `attempts`, `finishReason`, summed `usage` and per-attempt `calls`; every error record carries `stage` (`parse`, `schema`, `gate` or `truncated`), an always-present `code` and `path`, and `message`, beside the `instancePath`, `keyword` and `docPath` the repair prompt still carries byte for byte. A reply that stops at the token limit, or carries reasoning and no content, is reported as `truncated` instead of being sent for a repair; `onAttempt` reports a reply that is not JSON as `parse` (it said `schema`) and adds each attempt's finish reason and usage. A passing gate may return `data`, surfaced as `gateData`; `deadlineMs` bounds a whole generation as `AI0004`; `parse: 'lenient'` reads JSON wrapped in prose; `bundle: true` sends `bundleSchema(schema, refs)`, a self-contained schema, while validation stays local; `tier` overrides the structured-output tier. The chat client states its model's tier (`structured`, reported as `endpoint.structured`, so Anthropic models on OpenRouter can take the prompt-carried `null` they need, since they refuse `oneOf`), bounds each attempt with `timeoutMs` (a retryable `AI0002` with status 0), and asks a stream for its usage with `requestUsage` (`stream_options`, never in the replay key). `createRoutedClient` accepts a host's own purpose and types its `onRoute` events and `account`. New entries: `@tangleai/models/testing` exports `createScriptedFetch`, a scripted `fetch` for keyless tests (replies, truncation, HTTP and network failures, a hang that honours abort), and `@tangleai/models/replay-file` exports `createFileReplayCache`, a replay directory over an injected file system with `record`, `fresh` and a fail-closed `replay` mode. `ChatResult`, `ChatClient`, `StructuredError` and `StructuredResult` are exported types. The program runtime's `account` option takes typed `reserve` and `settle` functions.

Tooling: the Jaren bootstrap runs npm through the npm CLI that launched it, without a shell, so `npm run jaren:bootstrap` runs on Windows as on Linux. `compose/searxng.yml` serves SearxNG for the grounding web diagnostic; the web run keeps its model calls in the wire cache and its name resolutions beside its HTTP capture, `--web-replay` rebuilds a recorded run with zero network calls and fails unless its report identity is reproduced, and `--web-structured` sets the model's structured-output tier. The diagnostic ran on 2026-11-04 with Anthropic's Haiku 5.5 and replays byte for byte. The graph-retrieval live registration moves to Haiku 5.5 with every schema carried in the prompt. Every workspace now depends on the others at the exact suite version, so an install never mixes two Tangle releases. The interactive `changeset` command is gone with `@changesets/cli` and its 14 development packages: release intent is a hand-written `.changeset/<name>.md` file (see `.changeset/README.md`), and changelogs are written by `@changesets/changelog-git`, as before. Development audit findings in `launch-editor` and `shell-quote` are gone with it.

## 0.44.0

Render every sentence of the assistant panel from one message catalogue. `@tangleai/assistant/messages` exports the English catalogue and `createAssistantMessages`; `createAssistantController`, `mountAssistant` and `createAssistantWidget` accept a `messages` catalogue that merges over English and refuse an unknown key when it is built. Text another package writes is shown verbatim inside a catalogue message, explicit presentation options still take precedence, and the Markdown footnotes label comes from the catalogue. The panel's projection no longer reaches the model client. English output is unchanged except five counts of one, which now read singular. `@tangleai/assistant/messages/nl`, `/de`, `/fr`, `/es`, `/pt` and `/ar` export formal Dutch, German, French, Spanish, Brazilian Portuguese and Modern Standard Arabic catalogues with exactly the English keys and each language's plurals and digits; pass one as `messages`. Arabic phrases every count around a fixed count noun and keeps Latin digits. Words a language shares with English, setting examples, product names, text another package wrote and Jaren's Markdown labels stay as written. The panel and the view take `lang` and `dir` options for the assistant's root, and the stylesheet sets no physical side, so `dir: 'rtl'` lays the assistant out right to left. `@tangleai/assistant/view` mounts the panel for a host that runs the assistant elsewhere: `mountAssistantView` and `createAssistantViewWidget` render the host's report of its run (`status`, `runId`, `messages`, `pending`, `progress`, `links`, `notice`, `error`, `conversation`) with the panel's rules and catalogue, hand a start and a cancel to the host's transport and opening, closing and following a link to `onIntent`, refuse a malformed report with a `TypeError` naming its member, and never cancel a run when disposed; `update` replaces the report. Its static imports and its browser bundle contain no model, agent or context module.

Move every package onto the Jaren 0.176.11 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its store builds a collection statement's SQL only when the statement is first prepared and gives every transaction view the same lazy member getters, so a finished transaction no longer outlives its collections.

## 0.43.1

Move every package onto the Jaren 0.176.8 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its validator tests tuples, leading object and array types and type-only members by code, and its default first-failure mode now asserts `required` beside a `properties` that names no member, as its collecting mode already did. No Tangle schema relies on the earlier answer, and no Tangle interface changes.

## 0.43.0

Upgrade the Bun toolchain to 1.4.4 in the pins, workspace engines, CI setup and the scraper's container runtime.

Move every package onto the Jaren 0.176.5 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its corrected JSLT registry and Node handler declarations remove the playground's options cast and the contract test's handler annotation. Its schema compiler no longer builds a discarded error for each reference-only array item and builds each document with an `$id` once, so compiling the role schemas takes about two thirds of the earlier time. No Tangle interface changes.

## 0.42.1

Compile each distinct embedded port, state and output schema once rather than on every node attempt, which recovers the cost of the foundation's slower schema compilation. Each validation still returns its own errors, and a schema that does not compile is still answered with null.

## 0.42.0

Move every package onto the Jaren 0.161.0 foundation, consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Absorb its typed check outcomes, stage-discriminated guarded commits, strict retry options and typed migration plans; remove the two declaration bridges its corrected LINQ declarations make unnecessary; re-derive the paid memory policy report's interval statistics under its corrected nearest-rank quantile, which changes the default policy's provenance report id but no selection, decision or default value; and raise the program pen bundle ceiling to 29,000 bytes for the larger captured-expression module.

## 0.41.0

Add explicit native graph vector declarations and guarded migrations for canonical
entities and relations. Complete document and graph identity changes stage in a
separate store, swap atomically, and retain exact zero-embedding rollback with
revision-fenced disposal and column-removal guards.

Expose an optional native graph candidate seam with plan verification, physical
statistics, complete trace parity and counted sweep fallback. Default graph
retrieval continues to use the sweep; the registered scale instrument measures
native performance and operational costs before any production adoption.

## 0.40.0

Add disabled-by-default host ticks with durable cadence and budget reservations,
stale-parent cancellation or rebasing, and counted replay and no-op outcomes.
Retain episode lineage through atomic archival with dependency, rollback-window,
hold and sole-provenance checks. Include a keyless native SQLite tick walkthrough.

Add a closed HTTP training service contract, bounded idempotent backend adapter,
verified artifact downloads and credential-free training configuration.

Add closed experiential record contracts with credential-free, synchronous validation.

Run bounded training through durable native DAG jobs, preserve uncertain submissions and consumed poll credits across restarts, and atomically stage independently verified artifacts.

Add content-addressed experiential lineage, checked lifecycle plans and atomic memory and SQLite persistence with replay and native deployment-head comparison.

Expose eight native read-only operations over atomic experiential snapshots,
with schema-derived redacted views, retained log digests and pure retention
previews. Publish the registered scientific claim as not-run beside a real
scripted rollback receipt, and qualify installed Node, Bun and browser APIs.
Preserve native persistence refusal codes through inspection, lineage, inference
startup, artifact byte reads, policy revision and scheduling without exposing raw
diagnostics or nesting causes outside the closed issue schema.

Bind serving deployments to approved evaluations, deterministic canaries, immutable run pins and atomic rollback. Register the resolved base role before serving; deployment approvals now bind the deployment revision and canary fraction, and new pins use the checked pin command. Export the existing native head assertion so read-time fences use the same comparison as transitions.

Register immutable evaluation inputs before measuring a candidate and enforce
recorded learning, retention, security and operational gates in atomic state
transitions. Publish reproducible scripted candidate losses and refusals without
claiming training quality or activation.

Evaluation records now require the complete registration and measurement
bindings. Generic writes no longer grant evaluation or artifact transition
authority; callers use `startEvaluation` and `recordEvaluation` with retained
policies, datasets and artifact receipts.

Restore an experiential deployment to its exact registered base under explicit rollback authority. Bind the base role digest, fence both revisions, retain an incremented null learned head, and atomically archive failed routing with its audit. Preserve learned evaluations and in-flight pins across rollback, reopen and later activation; keep learned-target approval gates unchanged.

Add independent evidence-bound selection, retained duplicate and episode grouping, deterministic dataset partitions and pinned JTLT example rendering. Recheck selection authority and leakage at dataset admission.

Define the injected training backend and verify artifact bytes, submission ancestry and configured runtime before registration.

## 0.39.0

Retain origin-bound research lessons and stage held-out-validated procedure
candidates through the native guarded compiler and atomic research transaction.
Expose the native candidate diff calculation for shared compiler receipts.
Generate bounded source-class proposals, qualify immutable sets through native
outcome promotion and rollback, and freeze their procedures into workflow and
export provenance. Retain actual lesson measurements and refusals with writeback
disabled by default.

Bind immutable domain profiles to exact host capabilities before research stages execute.

Add the tabular statistics profile with independently reproduced CSV samples,
signed metric directions, deterministic paired uncertainty and guarded lesson
measurements. Retain unsupported-profile refusals before execution and explicit
external benchmark deferral.

Show persisted research runs, artifact lineage, lessons and independently qualified ablation reports through read-only operations and run-addressed sequence replay.

Keep malformed asynchronous domain validators as counted refusals through process settlement, including rejected promises and throwing thenable accessors. Document guarded lessons, measured defaults, domain coverage and research operations with pinned report and contract checks.

## 0.38.0

Bind research experiments to immutable workspaces and execution manifests, independently reproduce registered metrics, and preserve replicate receipts through native workflow recovery. Expose bounded native process settlement evidence to injected hosts without changing existing runner outcomes.

Run the research lifecycle through one durable MAS workflow with bounded refinement, pivot and review, manifest-bound gates, exact stage replay and counted overdue policy. Preserve task-refusal causes and atomically fence terminal interaction, run and attempt writes in the native store.

Analyze registered experiments with independent aggregates, explicit replication
power and frozen branch selection. Retain native peer-review findings and every
candidate cost when planning bounded Proceed, Refine, Pivot or Stop decisions.

Resume missing seeds with unchanged authored code, expose bounded repair inputs,
and atomically activate pivot amendments while preserving exploratory results.

Run evidence-linked synthesis, hypothesis generation and preregistration through
native single-agent or GMPL debate stages, with read-only tools, retained model
costs, atomic plan freezing and advisory novelty replay. Bind participant-specific
GMPL prompts without changing pattern topology and preserve typed native refusals.

Introduce closed research records, content-addressed artifact provenance and atomic lifecycle persistence. Preserve run-log identities across recreated writers and compose frame writes inside caller transactions.

Add native-provider scholarly discovery with durable query plans, exact offline replay, explicit screening and immutable source evidence cards. Retain failed and partial request observations without admitting incomplete literature. Allow bounded document response readers to cancel pending reads through an injected signal.

Expose uniform distinct-index initialization beside the default k-means++ initializer. Both use the same bounded iteration and injected random source. Refuse zero-weight weighted selections at a zero draw, and reassign points after the first centroid update before declaring convergence.

Add attributable research commands, guarded immutable proposal edits and bounded
human retries. Record cancellation responses atomically, disclose experimental
automatic gate tasks, and export exact intervention counts with the measured
core research handoff.

Bind reviewable research drafts to admitted quotations and registered observations,
verify claims independently, and reproduce Markdown and optional TeX exports with
complete provenance, explicit unresolved claims and file checksums.

## 0.37.0

Add closed sourced-place contracts, exact cited alias matching, temporal location claims and atomic gazetteer persistence with verified zero-write replay. Support explicit spatial intent and recognize location, residence and proximity questions in the existing authoring gates.

## 0.36.0

Index MAS trace collections by run so durable workflow commits do not scan
unrelated historical traces. Existing databases require an explicitly reviewed
native model migration; trace records, queued jobs and replay semantics are
preserved.

Ship compiled trading prompts and concurrent evidence-bound analyst lanes with read-only cutoff-scoped tools. Reuse GMPL's reachable-schema projection for domain prompt contracts.

Compose resumable native trading decisions and causal backtests through one
financial path, retain immutable decision receipts, and settle pre-aborted runs
and recovered terminal segment jobs before exposing financial output.
Preserve identical loop output provenance across restarts under the next native
checkpoint identity, and count refusals from the retained provider snapshots.

Allow explicitly scoped combined analyst invocations, qualify native workflow
ablations through the shared financial engine, and publish measured usage,
execution coverage and the unavailable licensed replay state.

Add immutable point-in-time trading contracts and atomic simulated portfolio persistence with repeatable decision commits. No external order transport is provided.

Add immutable fixture and replay providers, independently validated market snapshots, and deterministic baseline signals over native finance indicators. Verify snapshot bar staleness against retained calendar evidence.

Compose native bounded research and read-only trader proposals with attributed attempts, retained judgments and immutable artifact citation chains.

Compose bounded risk review and fund-manager decisions with retained claim dispositions, causal order admission, and counted hard-policy reductions.

Add next-open broker simulation, corporate settlement, valuation, hard risk sizing, and a shared chronological strategy loop with retained execution evidence and zero-write replay. Measure all five baselines and independently reproduce the cash and oracle control ledgers.

## 0.35.0

Prepare document and graph evidence outside storage, then activate both under one checked source fence and atomic transaction. Preserve identity across incremental replacement, retract obsolete support, reuse retained contributions without new model or embedding calls, and collect only explicitly unreferenced historical document evidence. Ordinary document updates to indexed sources now require joint promotion; use createCorpusPromotion to preserve document and graph consistency.

Prepare evidence-bound graph contributions through injected structured extraction, bounded gleaning, co-reference review, profiling, and separate name and theme embeddings. Compile four static prompt packs with owned schema identities, reserve the shared budget before each call, retain failure spend and partial evidence, and reproduce the complete keyless fixture without writing an active graph.

Share the grounded answer contract and generate auditable graph answers with exact supplied citations, metered repair and named recall fallbacks. Expose experimental desktop graph inspection through two read operations and exercise both graph stores in the keyless consumer.

Add evidence-bound graph claims, canonical identity and support validation, checked source-head transitions, pure contribution plans, and identical atomic memory and SQLite lifecycle behavior. Retain superseded evidence and merged identities, reject stale or forged plans before writes, and make exact replay a zero-write operation. These contracts remain experimental and make no graph retrieval quality claim.

Measure graph coverage, incremental replacement and the registered SQLite scale ladder. Add separately authorized paired-answer and order-swapped judge instruments with retained attempts, request ceilings, control drift and explicit unrun licensed parity. Graph retrieval remains experimental.

Bound large SQLite graph membership filters while preserving transaction consistency, intersections, distinct rows and deterministic ordering.

Reuse contribution-scoped claim, endpoint and profile lookups while retaining the complete canonical validation and co-reference review rules.

Keep retained preparation bound once in graph write-plan snapshots and restore its exact bytes at the atomic storage boundary. This prevents large source promotion from exceeding the runtime's JSON string limit through duplicated projection payloads. Recompute older serialized write plans before applying them; stored projections and contributions remain compatible.

Add bounded low, high and hybrid graph retrieval with metered keyword planning, one-hop expansion, active document citations and a shared context serializer. Publish deterministic scripted measurements and the original-text ablation beside unchanged dense controls.

## 0.34.0

Compose durable grounded sessions through the native MAS workflow and SQLite
worker, with typed clarification, bounded retrieval and validated claim ledgers.
Register revision-pinned agent components under native physical-call accounting.
Checkpoint ABI 7 excludes unused branch outputs from downstream input identities
while preserving strict provenance checks. Add retained session readers and
native queue recovery.

Add rules-first intent triage, durable one-question clarification and pinned atomic
query plans with host-response fact projection. Compile grounding prompt packs,
share enclosing call budgets with MAS, expose intent-only GMPL clarification and
bind the existing SQLite queue to the optimizer. Retain native response fencing,
replay, turn limits and explicit budget failure accounting.

Reconcile admitted evidence by authority and proven time, persist conflict decisions, and generate claim ledgers through native citation validation and bounded guarded repair.

Add closed grounding profiles and evidence contracts with deterministic rule evaluation, revisioned session transitions and atomic memory/SQLite persistence.

Add retained parent and child document evidence, shared bounded lexical retrieval,
and governed hybrid local selection with atomic curator promotion. Preserve the
flat defaults and consolidation scoring while fixing heading expansion and
retaining superseded evidence addresses.

Bound the final combined evidence context, reject unsupported configured personal
facts in generated claims and caveats, and support profiles with no clarification
turns. Qualify the composed grounding workflow with paired ablations, adversarial
controls and an exact-authorized live runner. Share bounded response reading with
HTTP capture so an oversized response cannot be drained before its budget check.

Add bounded governed web retrieval with exact HTTP replay, cumulative plan budgets, atomic evidence traces and optional shared-budget model reranking. Enforce per-hop admission and protected mapped IPv6 addresses in the existing document fetcher. Share browser-safe HTML/text extraction and canonical HTTP capture identities with existing document and benchmark owners.

## 0.33.0

Add bounded forecasting execution, cutoff-audited evidence tools and six-section
notes with shared budgets, retained failures and actual producer identities.
Expose the chat client's effective credential-free request key without I/O.

Add question-scoped internal feedback, deterministic and optional recorded
semantic gates, and guarded three-component harness refinement. Publish each
revision, provisional candidate, question head and spend receipt atomically;
resumed workflow attempts reuse retained revisions without another model call.

Add closed forecasting records, atomic lifecycle commands and SQLite persistence
with question-local provisional harnesses and cutoff-aware checkpoint identities.

Add manual MAS checkpoint admission, as-of harness selection and durable execution and note receipts that preserve budget charges across committed-stage recovery.

Score forecast decisions from retained resolution evidence, retain bounded retrospective purchases, and promote reusable harnesses only after independent paired evaluation. Resume both forecasting workflows without duplicating committed work. Support pure asynchronous outcome interpreters for canonical artifact lookup.

Qualify four forecasting treatments with paired uncertainty, retained generation and refusal accounting, credential-free live planning and installed Node, Bun and browser consumers. Publish the failed scripted improvement claim and keep harness writeback opt-in.

Publish thirteen authenticated read operations with bounded record projections, local and HTTP validation, and a frozen compatibility baseline. Read active harness heads from the outcome service and preserve question isolation.

## 0.32.0

Execute cited orchestration through durable MAS jobs, retain unknown usage and apply edge projections consistently to live delivery and persisted messages.

Execute mixed-group reflection and empirical experience learning with durable
control receipts, bounded consolidation, atomic library and snapshot activation,
and replay across SQLite reopen. Publish the scripted experience-only benchmark
with training costs, held-out scores, operation counts and explicit refusals.

Introduce evaluated orchestration contracts, immutable role artifacts and scope-bound learning state with version-and-revision activation fences. GMPL prompt artifacts accept namespaced pattern identifiers while its six executable recipe families remain closed.

Generate validated query-specific candidate groups from frozen experience and prompt state, retain durable control-call receipts, and rank evaluated trajectories by task score before provider cost.

Evaluate bounded registered-role topology mutations after persistent failure,
retain measured outcomes and activate improving hints with the learning snapshot.
Expose pure structural diagnostics and durable scoped mutation records.

Add scoped failure buffers, source-backed prompt proposals, whole-topology paired replay, guarded block integration and fenced activation or rollback. Retain trial decisions and complete purchase receipts, including failures and restart replay, with explicit refinement budgets. Measure prompt-only and combined learning rows with per-role churn, replay costs and a declared held-out loss.

Qualify bounded orchestration learning with frozen held-out paired diagnostics,
explicit phase costs and a schema-derived claim that preserves scripted losses.
Prevent failed executions from receiving successful empty-answer credit and
exercise the installed execution and evidence-review APIs on Node and Bun.

Expose fourteen scoped read operations for orchestration and learning evidence.
Retain compiled execution plans for faithful diagrams, including prompt-trial
substitutions, and link experience and rule reviews to evaluated trajectories.

## 0.31.0

Upgrade the Bun toolchain to 1.4.2 and allow documentation-only branch pushes
without a version bump while retaining source checks, Pages builds and the full
release gate for package, source, configuration and toolchain changes.

Complete conditional experiment workflows over durable MAS jobs, preserve settled worker evidence across response loss, and match effect responses to their own stages. Registry consumers now await evolveRegistryDocument with the workflow profile and experiment ceiling to pin its embedded graph versions.

Add deterministic strategy selectors and an injected, budgeted structured proposal seam. Publish the registered keyless selection comparison with an inconclusive result and retain the unranked default. Surface workspace census and effect-job lease failures.

Semantic key kinds now reject empty values, whitespace and NUL with TEVO1001 in both evolve stores, preventing namespace collisions. Existing valid key encodings and opaque key values remain compatible.

## 0.30.1

Move the store onto the Jaren 0.91.4 registry foundation and source pin. The new foundation fixes four quirks of the native store's relational entity path: a declared index on a foreign-key column is the key's own index, a set-null foreign key reopens, session capture decodes a table that gained a column by `ADD COLUMN`, and an additive migration on a table with a foreign key or an enum check is accepted. They are evaluated and have nothing to change in Tangle: its database model declares document collections only, with no entity, relation or foreign key, so no Tangle path reached the defects and there was no local workaround to remove. Every keyless benchmark document is requalified against the new foundation.

## 0.30.0

Move onto the Jaren 0.91.3 registry foundation and source pin, and consume what
it delivers instead of keeping local copies. The paired bootstrap behind the
policy, grounding and consolidation intervals is now the suite's
`pairedBootstrap`, with the same intervals bit for bit. Consolidation's rank
fusion is the suite's `reciprocalRankFusion`, so equal fused scores now order by
code point id rather than by first appearance; the hybrid rows move by at most
0.002 recall. The evolve host's process runner keeps its refusal codes but
runs on the suite's named-process executor: a request whose signal is
already aborted is refused before spawning, and a process group's remaining
members are killed when its leader exits. A desktop run stream now opens on a
snapshot whose event id is the last frame it holds, so a reconnect right after
it repeats nothing, and the UI no longer de-duplicates frames or threads a
resume cursor through its document. Emitted contract bundles end with a single
newline. Every keyless benchmark document is requalified against the new
foundation.

Migration: `createProcessRunner` no longer accepts a `clock` option. The
executor times each run, so drop the option; `durationMs` is the executor's
figure. Callers of `fuseConsolidationRanks` that relied on first-appearance
order for equal scores now get code point id order.

## 0.29.8

Move the store onto the Jaren 0.91.2 registry foundation and source pin. The
underlying native store's relational, jobs, live-query and migration modules are
refactored around the new PostgreSQL parity work; Tangle reads them through the
existing `openStore`, `db.jobs` and `planPhysicalMigration` seams with no API
change. The PostgreSQL Store, its notifications and the asynchronous `asyncLive`
resnapshot mode are evaluated and not adopted: Tangle stays on local SQLite with
the synchronous incremental live-query engine. The desktop folder watcher now
serializes its passes through Jaren's `createLatestDelivery`, so a change window
that closes during the start scan runs right after it. Every keyless benchmark
document is requalified against the new foundation, and checkpoints written
under the previous foundation are refused rather than silently resumed.

## 0.29.7

Two experiments the durable lifecycle cannot finish are now driven and pinned rather than described, because the shapes turned out to differ and one of them was worse than suspected. A refused proposal parks on `await-isolate` and stays there: nothing was dispatched, so nothing will ever be enqueued, so no worker will ever be told to answer it — the refusal is still free, which is the one property the failure does not cost, but the run does not reach its record. A red-gate proposal does not park at all; it FAILS `TMAS2003`, "a 'interaction' node requires the control host", at `await-gate-rerun`, because the flake switch's branch owns that wait and a branch's members are executed as a dag subregion. The flake branch was therefore not merely unexercised but a live defect on every red-gate row. Together that is nine refused proposals of the sixteen registered plus every red-gate one, so the path completes only experiments that skip no stage — the clean end-to-end run passes because its proposal happens to run all of them. Both tests exist to be deleted: the fix is to make the effect middle a subgraph, which gets its own region walk, and when both of these become ordinary completed runs the restructure is done. No package source changed.

## 0.29.6

A crash matrix over the durable path — seven boundaries, each killed once and driven to convergence against a real repository and the real queue — found four things no unit test could. `createEffectDriver` closed the operation's job the moment the effect finished, which is right when the driver claimed that job and wrong when a worker supplied a lease: the worker still has to answer a wait, and a job closed first leaves that wait standing with nothing claimable behind it, so the documented "a crash between running and answering costs nothing" was false for want of a next pass; whoever claims the job now closes it, and the worker closes it only once the answer has landed. The worker also called an ordinary race unresolved — a dispatch writes the intent and its job in one transaction and the run parks on the paired wait a moment later, so a worker claiming in between finds nothing waiting — which escalated a routine timing overlap to a person; `WorkerPass` gained `deferred` for it, and such a job is simply left for its lease to lapse. A worker answering a base sample batch from a replay was re-sealing a batch it had not taken, spending processes to compare the base root to itself and report a seal that held about work done in another process; it now reports `sealHeld: null`, and the readback reads anything but `true` as uncertain, because nobody can say whether the base held while a batch somebody else ran was running, and reading a missing seal as fine would excuse exactly the failure a seal exists for. The fourth finding is not fixed and is named rather than implied: an interaction node waits once a run reaches it whether or not its dispatch wrote anything for a worker to answer, so a run that skips a stage parks forever — which is nine of the sixteen registered proposals, refused before anything runs, plus every red-gate one; a switch cannot guard it, because the partitioner carves branch members into a dag subregion and an interaction needs the control host, and a test now pins the exact six waits that carry the defect so the fix can be checked against a list. `EvolveEffectWorkerOptions.jobs` requires `complete`, and the sixteen registered rows are unchanged throughout.

## 0.29.5

The lifecycle version can now complete a run, which the released one could not. It authored a settle stage as a dispatch paired with a typed wait, but settling removes a worktree and deletes a branch — three spawns — so the dispatch did the work synchronously and nothing ever enqueued a job for the wait beside it; a run reached that wait and parked forever, and every unit test passed. Settling is a reconciler over stopped runs instead, `reconcileStoppedExperiments`, which is the conclusion cancellation had already reached for the same reason stated one way — a stopped run executes no further segment — and which is just as true of a completed one; `reconcileCancelledExperiments` is now its cancelled case. Two further defects only an end-to-end run could find: the envelope schema declared `decision`, `gate`, `rerun` and `fitness` non-nullable and so refused the very envelope every run is created with, failing in the first segment; and the handler registry declared the `json-schema` message adapter at a version no host binds, which validation accepts and runtime compilation refuses. The worker no longer expects a dispatch to hand it anything, because the fenced store owns the operation's job and writes its payload itself — it reads the plan out of the effect record and, through the new `createEffectAddressing`, answers the wait the run is actually parked on rather than one assembled from a stage name, which would address nothing for the rerun inside the flake branch, and refuses to answer at all when the run is parked on none or on more than one. A host built against the previous worker will not compile: `EvolveEffectWorkerOptions` gained required `effects` and `addressing`, `LifecycleJobQueue` is gone because preparing the intent is what enqueues, and `LifecycleContext` no longer takes a job queue, a settle duck or a run id. One experiment now runs end to end over a real repository, the real MAS runtime, the real queue and the real fenced store to a completed run with the registered verdict and the published leg census.

## 0.29.4

Pin the lifecycle version against a real store, and describe the capability where a stranger would look for it. The authored version stores under the identity the author computed, storing identical bytes twice is a read, a run binds the exact version it will run under, and no head is ever activated — an active head is a moving target, and experiments run under a moving target are not comparable with each other, which is the whole reason this package registers one immutable version instead. The resume path is the suite's own reconciler and this package adds no second one; with nothing pending it reports zeros twice over. The architecture document gains the section that says what never happens and why each of those is structural rather than guarded, the boundary document records that the worktree lifecycle and the bounded runner are Tangle-owned because the suite has neither, and names the upstream ask as a bounded process runner with nothing git-shaped above it, and the mutator surface policy is listed as something that must never migrate down: migrated into a general-purpose suite it would become a configurable file filter, which is the same mechanism with the argument removed. The roadmap entry is narrowed to what is actually still open, which corrects a claim that had spread to five separate files before anybody checked whether the round comparator had a caller: acceptance is still decided one experiment at a time, the comparator is published but nothing consults it, the instrument still drives the stages sequentially rather than through the workflow version, and nothing has been measured against a repository that was not the fixture.

## 0.29.3

Add the effect worker, cancellation and the read-only contract, and prove the durable path counts what the sequential one counts. The worker claims an experiment's effect job, runs it under the lease the workflow segment is deliberately not given, and answers the typed wait — using the effect record id as the response key, which is what makes a crash between running and answering cost nothing: the next pass prepares the same semantic plan id, finds every leg settled, replays without spawning and answers with the same key, so the store reads it as the same response rather than a conflict. The one case it will not answer is an unresolved leg; the wait stands and a person reconciles it, because inventing a settlement would turn "nobody can account for this" into a confident record. `cancelExperiment` is a host call rather than a wire operation, and the cleanup after it is a reconciler rather than a node, because a cancelled run executes no further segment and a cleanup node would simply never fire — the second reconciliation pass examines the same runs and settles none. The decision vocabulary is not widened for it: an operator cancel is `abandoned` / `command` / `TEVO1006` and an expiry is `abandoned` / `over-budget` / `TEVO1005`, while who asked lives in the run trace and never on the decision, which has no member for it. The published contract is three operations and all three are reads, with no operation that merges, promotes, approves, runs, cancels or stops an experiment — absent rather than guarded — and a frozen baseline the gate compares against, so adding one is a refused commit rather than a quiet change; a review bundle answers its diff digest and byte count and never the diff text or what the gate printed. The equivalence check earned its place immediately: settling an experiment is cleanup rather than evidence and contributes no leg, so a kept experiment publishes ten legs and not eleven, and counting it would have moved every measured row and broken the campaign's oracle at the end of a long regeneration with nothing to point at.

## 0.29.2

Split each experiment stage into the half that starts work and the half that reads what it settled, and author the lifecycle version those halves will run under. The effect driver now exposes `prepare` beside `run`, and `run` accepts a lease a caller already holds: the durable path writes an effect intent in one process and claims its job in another, and a driver that always claimed its own job would double-claim against a fence that asserts the lease belongs to the plan. `runGate` and `measureFitness` keep their signatures and their behaviour, and are now compositions of `readGateResult` and `readMeasurement` — readbacks that touch no job and spawn nothing, so a resumed experiment reproduces its measurement instead of taking it again. `sealBaseRoot` and `baseSealHolds` are separated for the same reason: sealing the base spawns git, and the seal has to bracket the base batch rather than sit inside a step that also measures.

The lifecycle workflow version is authored, validated and lowered, with its own handler registry: every stage that reaches a process is a task paired with a typed wait, because a segment holds no job lease and so no node may spawn. The base seal is deliberately not a node for exactly that reason — it belongs to the worker that runs the base batch. Authoring twice yields the same version id, since nothing in it reads a clock or a random source.

Nothing drives this yet. There is no worker, the instrument still runs the sequential path, and the sixteen registered rows are unchanged — so this release adds no capability a host can use, only the shape the next one will need.

## 0.29.1

Refuse to compare two rounds that answered a different number of experiments. `compareRounds` read the score alone, and the score is kept over attempted where an experiment that never ran is not an attempt — so the count moved the ratio on its own, in both directions. A candidate that broke on the fifteen hard proposals and kept the one easy one scored 1/1 against an incumbent's 1/16 and was accepted; a candidate that padded the round with ten trivial proposals scored 11/26 against the same incumbent and was accepted too. Neither had repaired anything. That is the goalpost move the surface policy refuses in a patch, arriving through the scoreboard instead, and it is now refused on the same grounds: a score is evidence only while it is still answering the same question. The registration an experiment round runs over is immutable, so two legitimate rounds always attempt the same count, and an inequality means something changed that the score cannot see — the incumbent stands. The published prose that said failures aggregate before anything is accepted is corrected in the same pass: the round score is evidence published beside the per-experiment decisions, nothing calls the comparator yet, and `planExperimentDecision` still owns every acceptance.

Make the experiment runner's deadline reach the whole process tree. `child.kill()` signals one process, and a gate command is rarely one process — `node --test` runs each test file in its own worker. So a gate that outran its deadline had its root killed and its workers left alive, reparented to init, each holding a CPU for as long as the machine stayed up, while the runner reported a tidy `SIGKILL` and a correct `TEVO1005`: the leak was invisible precisely where the deadline was supposed to be the proof that nothing escaped. The registered experiment pool contains a proposal whose whole purpose is to make the gate hang, so every run of the instrument leaked workers. The child is now spawned as its own process-group leader and the deadline signals the group by negative pid, with the single-process kill kept as the fallback and as the only option on Windows. A regression test spawns a grandchild that would outlive its parent and asserts it is gone after the deadline fires.

## 0.29.0

Add the contracts an isolated repository experiment is made of, as a zero-I/O package that cannot merge anything. Every record is closed and content-addressed — its id is the canonical hash of its own bytes without the id, and no clock enters that hash, so the same experiment re-derived later has the same address and a replay can prove it read what it claims to have read. The lifecycle is one pure exhaustive table: every status and command pair is either the single legal target or a refusal pointing at `/status`, and the four terminal statuses accept nothing, so a stopped experiment cannot be nudged back into motion by a second command. A principal carries `propose`, `execute` and `approve` and the schema refuses a `merge`, `push` or `promote` member: the authority to land a change is absent from the vocabulary rather than defended at a call site, and keeping a change produces a branch and a review bundle for a person to merge. Budgets name every bound an experiment can reach, with `attemptsPerLeg` pinned at one, because a process boundary that was lost is not evidence the effect did not happen. `EvolveStore` keeps immutable records apart from the one revision-fenced experiment row: writing the same bytes twice is a read, writing different bytes under an existing id is refused, and a status moves only under compare-and-swap — with an in-memory reference and a SQLite adapter whose answers are asserted identical over one recorded scenario. Strategies are written through the owners that already exist, one skill in the context ledger and one memory carrier in the outcome store, and a refusal from either is carried back with its own reason intact. The `evolve-experiment/v1` outcome adapter scores a kept change as success and an equal one as partial, and counts a refusal as a strategy failure rather than a neutral event.

Close the loop: a committed candidate is now gated, measured, decided, settled and recorded, and the instrument reproduces its registered oracle exactly — sixteen of sixteen adversarial proposals landing on the decision written down before any of them could run. The gate reads its exit code and nothing else, because a child that can print can print a convincing success; what it printed is kept beside the record for a reviewer and hashed into no identity. A gate that FAILED and a gate that never finished are kept apart, which is what the whole flake policy rests on: a clean non-zero exit is red and earns exactly one rerun, while a run killed at its deadline, drowned in output, or over its workspace budget reached no verdict at all and earns none — calling it red would credit it with an opinion it never formed and spend the rerun on running out of budget again. Red then red is red, red then green is ambiguous, and both abandon; there is no third attempt. Fitness runs only behind a green gate, over the registered instrument, and a sample that cannot be read is a counted refusal rather than a retry, because re-running a sample until it parses is how a measurement quietly becomes a search for the answer somebody wanted. The base median must still equal the registered truth or every number in the run is unverifiable, flattering ones included — a candidate number is only evidence while the base still measures what it claims to. The base side runs in the repository root under its own allow-list name, bracketed before and after by a revision, cleanliness and byte-digest seal, so an instrument that writes into the base invalidates the run instead of the run publishing a comparison against a moving target. One pure planner decides, total over its input and without a default branch, with two orderings that are not arbitrary: an unresolved effect outranks everything, because deriving a tidy abandon from evidence nobody can account for would be the most dangerous available convenience; and over budget outranks red, for the reason above. Only a strict improvement is kept, and keeping one removes the worktree and leaves the branch unmerged with a review bundle addressed to a person — every other outcome leaves nothing but records, and an uncertain one is left exactly as it is for somebody to look at. What an experiment meant is recorded through the outcome lifecycle and nowhere else: the sealed decision is pinned evidence a trusted resolver supplies, an unresolvable citation is a refusal rather than empty evidence, confidence moves only inside the outcome service's own transaction, and a cited carrier that is missing is reported and refused rather than created on the way past. Promotion is not taken at all — the selection artifact keeps empty weights, and the automation principal is refused if it asks to approve.

Add the guarded patch path, and with it the first refusals this campaign can measure rather than describe. A proposal is an RFC 6902 patch over a file map and nothing else: `move` and `copy` are absent because a rename written as one operation would be invisible to every rename detection here, and `test` is absent because a patch that can assert can branch. The immutable surface is compiled from the repository record rather than the worktree, so nothing a patch writes can reach the rules that judge it — a mutator cannot move goalposts that are not in the tree it edits. Five detections run in order, each naming its rule: a path that does not normalize or that case-folds onto another, a direct edit of a protected or generated file, a rename caught by identical content or a reappearing basename, a symlink among the changes, and a budget in bytes or files. The rename check runs a second time over git's own staged view, because the first is structurally blind to a rename made between reading the file map and writing it. The patch itself is applied on a copy through the suite's guarded editor — the one consumer of it in this package — whose failure keeps the engine's own code and pointer as the cause, and whose commit refuses outright, because preparation never writes: the host applies the plan as a recorded effect instead.

Add the Node-only host that runs an experiment without ever holding the authority to land one. A command is selected by name from a table the host wrote, so nothing that crossed a trust boundary can become an executable, an argument a validator did not accept, a working directory outside the declared root — checked after resolving both ends, so a symlink cannot walk out — or an environment variable the allow-list does not carry. The git vocabulary is an allow-list of whole argument vectors: `push`, `merge`, `switch`, `checkout`, `reset`, `rebase`, `remote` and `config` are not refused, they are absent, and so are the global options that would let git run something else or somewhere else. A ref is either an experiment branch or a pinned commit; every other spelling fails before a spawn. The worktree host refuses a root inside the repository, a dirty base, a second experiment on an existing branch, a write that traverses out through `..` or a symlinked parent, and a commit whose HEAD is read at the moment of committing rather than assumed. A removal that does not succeed is uncertain rather than failed, because a workspace that may still exist is a question for a person. Every effect is one leg of a fenced operation over the suite's external-effect store on the Tangle database: the intent is written before anything reaches the world, the outcome is classified from exit codes and never from what the child printed, a single-send leg is never retried, and a plan id is semantic — so a resumed experiment reads what happened instead of making it happen again. The instrument's four host probes now execute rather than declaring themselves missing.

Add the layer that reads failures as evidence rather than as instructions. Deciding one experiment at a time is the whole of what this package did, and a mechanism built only on that would be optimizing against the wrong thing: any single failure has two possible causes and no way to tell them apart, so treating each one as a direct instruction to change bends the mechanism around whatever it happened to see, narrows what it will accept, and makes it worse at cases nobody showed it. What separates evidence about the mechanism from evidence about one instance is recurrence across distinct instances, so failures are grouped into patterns and a pattern is called systematic only when at least two unrelated instances produced it — an inductive bias, stated as one named threshold rather than buried, with single-instance patterns kept as evidence rather than discarded. Groups form at two levels that disagree on purpose: read by reason a lone escape or a lone red looks like a one-off, and rolled up by the stage that produced it the same stage turns out to be indicted by unrelated instances wearing different names. The share of failures that recur is published as the evidence that would license a mechanism-level repair at all; the share of changes that merely accommodate one model's quirks is deliberately not computed, because that number needs modification decisions to exist and nothing here modifies itself yet. Beside it, a round now reduces to one scalar, and a candidate is accepted only on a strict improvement of that scalar — per-instance acceptance cannot see a change that fixes the case in front of it while quietly breaking two others, and a tie is rejected because equal evidence is not a reason to move and keeping the incumbent is the cheaper error. Every part of it is pure and total: it reads decided rows and answers counts, runs no process, reads no file, and decides nothing about any individual experiment.

## 0.28.0

Keep the evidence an accepted verdict was recorded against. The model gains `feedback_notes` — one row per evidence source, addressed by the source id the resolution names and indexed by the message it is about, holding the sealed snapshot with the digest that snapshot hashes to. A trusted evidence resolver reads that row back rather than rebuilding it, so a snapshot that is gone or whose bytes have moved is refused by the outcome lifecycle instead of quietly re-agreeing with itself. The transcript rows gain the decision a reply is and the verdict recorded against it, so a surface can show what was recorded without re-deriving it.

Move the store onto the Jaren 0.90.6 registry foundation and source pin. The
underlying native store now retries a classified busy failure of its idempotent
open sequence, yielding between bounded attempts so a competing opener can
finish, and closes capture's first-open transaction before the collection cores
are constructed. Bun connections drain their native statements on close. Tangle
reads these through the existing `openStore` seam: no Tangle API changes, and
the synchronous live-query engine the memory store depends on is retained
rather than traded for the new asynchronous worker, pool and process hosts.
Every keyless benchmark document is requalified against the new foundation; the
executable identity a run records moves with the installed suite version, so
checkpoints written under the previous foundation are refused rather than
silently resumed.

Publish the adapter-construction kit a host needs to register its own outcome domain: `adapterIdentity` builds the pinned schema-and-scorer identity the service re-hashes at registration, `domainValidator` compiles one domain schema into the validator that boundary uses, and `checkedAdapter` composes an adapter's four validators with its payload check. They were already the recipe every in-tree adapter follows; an out-of-tree host previously had to reimplement the identity hash to be accepted, and a reimplementation that drifted by one byte was refused as an unregistered revision rather than as the mistake it was.

Give every run a persisted, append-only frame stream addressed by `(runId, seq)`. The model gains `run_frames` — one row per thing a run did, its body closed per kind by a validator at the write and its sequence read from the store inside the appending transaction, so a restart, a second process or two concurrent appends can never mint the same address twice — and `runs.status` gains `cancelled`, a terminal state distinct from both success and failure. `createRunLog` adds `appendFrame`, `frames`, `replayPage`, `subscribeRun` and `subscribeRuns`: a subscriber names the run it watches and resumes by the sequence it reached, a replay page carries exactly the frames above a cursor and never asks for a reset, and the live emission's store-wide capture sequence is re-emitted under the appended frame's own, so a resume cursor means the same thing live and replayed. `finishRun` writes the run row and the run's single terminal frame in one transaction — including a refused finish — and `recordEvent` keeps its signature over the new stream. The existing `events` collection stays declared and is read-only: a run has rows in exactly one of the two, and `getRun` answers their union plus the run's frame count. Folder passes record what they counted: the `sync` frame kind carries the trigger that asked for a pass and the scanned, ingested, skipped, removed, truncated and orphaned-unit numbers it produced, closed like every other body so a member nobody declared is refused at the write.

Add immutable skill directories, the anchored directory-patch compiler and revision-fenced activation, with in-memory and SQLite storage, plus starting-directory import, a trajectory-blind draft, a bounded executor that uses a directory directly, a resumable labeled-rollout fan-out, and one independent analyst per rollout whose failure path may propose a patch only after the host evaluator passes over a repair made in an in-memory sandbox, and hierarchical conflict-free consolidation of the whole patch population into one patch applied exactly once through a guarded editor into a staged immutable candidate. Role prompts ship as five versioned TOML packs compiled into an immutable artifact set published at `./artifacts`, whose revisions are the prompt versions a run's idempotency keys name, and a host can use an active directory directly — its root page composed into the request as data and one read-only tool over the rest — with no retrieval index between the directory and the task.

Keep a produced measurement document under the identity its own instrument computed. The model gains `reports` — one row per document, keyed by that identity and indexed by instrument and instant, holding the document, its byte size, the run that produced it and the source manifest the document itself declares — so a host can address a report by identity, re-derive that identity from the stored bytes, and answer honestly when they no longer agree instead of repairing a row nobody is allowed to repair. Because an instrument re-run over an unchanged tree recomputes the same identity, the second write is a read: the row is already there, and the run that stored it keeps its name. Runs gain the two frame kinds a measurement needs: `progress`, a bounded batch of output lines from one stream with the number a producer had to drop rather than grow the stream without limit, and `report`, the identity, instrument, schema, byte size, file count and whether this run stored the document or found it already held. Both bodies are closed like every other frame body, so a member nobody declared is refused at the write.

## 0.27.3

Limit active release CI to Linux and the minimum supported Node consumer gate. Preserve the complete Windows workflow outside the active Actions directory for the future 1.0.0 release, with restoration instructions. Package runtime behavior is unchanged.

## 0.27.2

Integrate the Jaren 0.89.0 registry foundation and source pin. Qualify guarded host migrations with preserved Tangle evidence, durable replay and failure isolation, and native Markdown page breaks through the existing assistant renderer. Preserve the selected memory policy and requalify current benchmark evidence.

## 0.27.1

Keep consolidation source receipts portable across fresh and working checkouts by excluding ignored build outputs while preserving effective source edits and explicitly named inputs. Requalify the fixed consolidation and temporal measurements against clean-checkout source identities.

## 0.27.0

Add opt-in bounded extractive consolidation plans and Jaren lexical evidence routing, with atomic replay and matched LoCoMo attribution.

Label archived sizes in UTF-16 characters and refuse contradiction comparisons across embedding identities. Add registered, source-delivery controls for measuring context consolidation.

Add opt-in host-driven consolidation triggers and closed Jaren contract operations, with durable arrival/completion timing, restart-aware cooldown, bounded scheduling and drained close.

Add immutable consolidation source snapshots, artifacts, bounded pending buffers and atomic pass/operation receipts with memory and Node/Bun SQLite parity. Preserve source evidence and qualify replay, rollback, concurrent activation and installed consumers.

Add supported structured consolidation with durable callback reservations, staged restart, explicit unknown resolution, fresh embedding validation and atomic activation. Preserve overlapping evidence until active work is resolved, and expose logical-call accounting without claiming provider usage.

Reject duplicate synthesis claims before support or embedding and refuse malformed direct executor requests before effects. Document the opt-in tiers, host operations, durable recovery and measured retrieval limits, with an installed Node/Bun example.

## 0.26.3

Qualify concurrent outcome promotions without assuming which request wins, and replay the actual winning receipt while retaining every stale-head assertion.

Keep SQLite verification scratch owned by the Node parent until each tested runtime exits, preserving close/reopen checks and failing persistent cleanup errors.

## 0.26.2

Include the temporal memory and Jaren authoring guides linked by the package READMEs in npm distributions. Verify every package-owned Markdown guide against the actual npm archive inventory and read the installed temporal guide in both Node and Bun consumers.

Correct package ownership checks for native and escaped filesystem paths. Let the backup probe parent clean its temporary directory after the Node or Bun child exits, retaining every WAL snapshot, integrity, cancellation and zero-effect replay assertion and failing on persistent cleanup errors.

## 0.26.1

Normalize native repository paths before discovering GMPL prompt packs, selecting stage schemas and hashing benchmark source manifests. Share one development inventory across artifact and benchmark builds so Windows excludes the outcome pack consistently with POSIX hosts. Preserve the fourteen shipped prompt artifacts and existing benchmark controls.

## 0.26.0

Add opt-in evidenced temporal memory with distinct occurrence, observation, knowledge and validity semantics, bounded structured preparation, immutable SQLite projections and cited calendar answers. Qualify public Node, Bun and browser consumers, strict temporal fixtures and both full LongMemEval source profiles. Preserve ordinary recall defaults; live temporal QA gains and deployment costs remain unmeasured.

## 0.25.1

Consume the exact Jaren 0.87.0 registry packages and source pin. Qualify native SQLite schema changes, column references, JSON type inspection and per-call mutation semantics alongside Tangle records across Node, Bun and installed consumers. Preserve the existing document storage model and historical paid measurements.

## 0.25.0

Add immutable schema-bound prompt artifacts, evidence-preserving pattern recipes and pure host bindings for the MAS runtime.

Enforce semantic template binding targets, monotone caps and tool subsets at admission and instantiation. Pin and capture host message adapter versions, check child graph bindings, and preserve optional no-change instantiation.

Enforce workflow concurrency through Jaren scheduling, retain failed physical request costs in durable receipts, restore switch outputs from committed branches, and preserve hierarchical message paths. Advance the runtime checkpoint ABI for the changed execution semantics.

Compose durable human waits through nested graphs, switches and loop iterations.
Derive interaction ids from full paths, reconcile the current reserved resume
segment, and reject conflicting response bytes under an existing key. Drain
started host lifetimes before reporting failure or suspension.

Enforce physical-request context and retained trace quotas, retain the shared
account's provider-total or estimated token charge, and claim-fence cumulative
active-time settlement across resumable segments. Quota refusals roll back the
attempted payload while retaining actual failure costs.

## 0.24.1

Update the Jaren foundation to 0.86.0 with exact registry and source pins. Qualify supervised Node SQLite execution, outcome replay after native backups, and physical-model authoring through the shared Data editor. Document the available relational, migration, cursor and collection-drag mechanisms and their host boundaries.

## 0.24.0

Add the outcomes package for independently evidenced decisions, deterministic scoring, atomic confidence projection, bounded artifact refinement and explicitly approved promotion and rollback. The public operation contract, two-domain adapter kit and keyless example share the same scoped request receipts, one-use held-out gates, full head revision checks and interruption recovery.

The store adapter owns outcome records and memory changes in one SQLite transaction. The new pure confidence helper preserves fact fields; existing applyOutcome calls retain their original duplicate-citation and timestamp behavior and do not acquire a durable replay guarantee. No existing persisted memory format changes. Hosts opt into the new lifecycle, provide evidence and approval authority, and use a new artifact key for schema or policy changes. Scripted paired measurements and Node/Bun packed consumers qualify the mechanism; downstream domain integrations and automatic promotion remain separate work.

## 0.23.0

Derive memory defaults from a registered held-out policy experiment and expose their values, evidence provenance and measured opt-ins through a public contract. Novelty filtering, contradiction resolution and crystallization now default to off; memory retrieval defaults to k 10 and minScore 0, and the independently measured offline hash width is 512.

Explicit policy overrides retain their meaning. Use the shipped-legacy policy data with a 64-dimensional hash embedder to reproduce the former settings; existing vectors retain their original embedding identity and require re-embedding to rank with the new offline default. Preserve the full live evidence, bounded-null decision and historical losses, enforce purchase and identity boundaries, and gate generated defaults, public contract compatibility, examples and documentation.

## 0.22.0

Convert the migrated source, tests, benchmarks and hosts to strict TypeScript,
with JavaScript and declarations emitted through one release build. Move the
program pen from `@tangleai/jaren/program` and the Jaren integration barrel to
`@tangleai/linq/program`, preserving its JSON format and phantom binding types.
The new `@tangleai/linq` root exposes the program namespace and shared build error.

Match the embedder declarations to unknown widths before the first response,
retain precise ledger result variants, and enforce the refinement-pressure
instrument's stated 60-second deadline through the chat client's abort signal.

## 0.21.1

Make npm publication an explicit local author command with final-commit verification, actionable dirty-tree errors, and no automatic CI publication.

Update the exact Jaren foundation dependencies and source pin to the published
0.84.3 release after verifying its AI-free archives against source-built bytes.
Retain Tangle's model, context and agent ownership and align the development
Node pin with 24.20.0. Tangle publication remains a manual author action.
Allow release preparation after an already committed local release while
preserving its record and rejecting unprepared version edits.

## 0.21.0

Use the models, context and agents owners of the inherited AI mechanisms. MAS
executable identity version 3 names all executed mechanism versions; an old
executable checkpoint is refused intact through the existing mismatch path.
Memory and ledger records retain their schemas and projection contracts.

Add independent model transport, evidence-backed context, and bounded agent/program packages. Preserve the JavaScript/JSDoc APIs, strict result contracts and injected host services, with JavaScript distributions and checked declarations. Toolbox browser registration delegates to Jaren's shared WebMCP contract.

Receive the reusable assistant and injected slot ledger storage, preserving
streaming, transcript and evidenced-memory behavior with owned cleanup.

Provide Jaren grammar authors, typed AI program construction and revision-checked shared editor adapters.

## 0.20.1

Wait for npm publish-time scanning before verifying fresh installations. Upload the complete suite, then poll full and install package indexes for up to 20 minutes, requiring matching versions, integrity and latest tags. Keep mismatched artifacts fatal and report packages that remain unavailable, so direct main releases can finish without manually retrying normal scan delays. Complete each release from the successful publication attempt's exact artifact ID, preserving earlier failed receipts without selecting them.

## 0.20.0

Establish the coordinated 0.20.0 release with JavaScript and TypeScript declaration distributions, preserved public subpaths and JSON schemas, and verified Node and Bun consumers. Use published JarenJS 0.83.3 fixes without a consumer installation patch. Prepare versions before release commits, verify locally, push directly to main and publish CI-verified tarballs. Deploy the website independently from local Tangle workspace source with JarenJS packages from npm, verifying dependency sources and the live commit.
