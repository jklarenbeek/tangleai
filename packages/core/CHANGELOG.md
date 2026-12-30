# @tangleai/core

## 0.101.0

### Patch Changes

- @tangleai/context@0.101.0

## 0.100.1

### Patch Changes

- @tangleai/context@0.100.1

## 0.100.0

### Patch Changes

- @tangleai/context@0.100.0

## 0.99.3

### Patch Changes

- @tangleai/context@0.99.3

## 0.99.2

### Patch Changes

- @tangleai/context@0.99.2

## 0.99.1

### Patch Changes

- @tangleai/context@0.99.1

## 0.99.0

### Patch Changes

- @tangleai/context@0.99.0

## 0.98.1

### Patch Changes

- @tangleai/context@0.98.1

## 0.98.0

### Patch Changes

- @tangleai/context@0.98.0

## 0.97.2

### Patch Changes

- @tangleai/context@0.97.2

## 0.97.1

### Patch Changes

- @tangleai/context@0.97.1

## 0.97.0

### Patch Changes

- @tangleai/context@0.97.0

## 0.96.1

### Patch Changes

- @tangleai/context@0.96.1

## 0.96.0

### Patch Changes

- @tangleai/context@0.96.0

## 0.95.1

### Patch Changes

- @tangleai/context@0.95.1

## 0.95.0

### Patch Changes

- @tangleai/context@0.95.0

## 0.94.0

### Patch Changes

- @tangleai/context@0.94.0

## 0.93.1

### Patch Changes

- @tangleai/context@0.93.1

## 0.93.0

### Patch Changes

- @tangleai/context@0.93.0

## 0.92.0

### Patch Changes

- @tangleai/context@0.92.0

## 0.91.0

### Patch Changes

- @tangleai/context@0.91.0

## 0.90.0

### Patch Changes

- @tangleai/context@0.90.0

## 0.89.0

### Patch Changes

- @tangleai/context@0.89.0

## 0.88.0

### Patch Changes

- @tangleai/context@0.88.0

## 0.87.0

### Patch Changes

- @tangleai/context@0.87.0

## 0.86.0

### Minor Changes

- 62e9517: A report may spend on a paid provider, within a ceiling. A run that names a budget (`maxCalls`, at most the host's ceiling of 200 requests, lowered by `TANGLE_DESKTOP_SPEND_CEILING`) runs a spending instrument (strict profile, web reading, and recall quality where a dataset is set; `TANGLE_DESKTOP_SPEND` chooses) with the provider's variables from the desktop's environment, the model the host pins (`anthropic/claude-haiku-5.5` by default) and the budget as the instrument's own request ceiling. Every other budget is refused before a run exists: a keyless instrument, no key, no ceiling, a count outside it or a token budget. The receipt and the run keep the budget, the model and the requests the instrument reports, unknown when it left no document. On the Reports page the person confirms a spending run, seeing the model and the count, in all twelve languages. The desktop's operations now answer only requests addressed to its loopback address and, outside the web reader and the job queue, only its own page, so no other website can start a chat or a report on the person's key.

### Patch Changes

- @tangleai/context@0.86.0

## 0.85.0

### Patch Changes

- @tangleai/context@0.85.0

## 0.84.1

### Patch Changes

- @tangleai/context@0.84.1

## 0.84.0

### Patch Changes

- @tangleai/context@0.84.0

## 0.83.0

### Patch Changes

- @tangleai/context@0.83.0

## 0.82.0

### Patch Changes

- @tangleai/context@0.82.0

## 0.81.0

### Patch Changes

- Build on Jaren 0.255.0. A chart whose edge labels would overlap is laid out again: each gap's labels stand in rows on their own edges, two edges between the same nodes are drawn on two lines, and the arrowheads into one side of a node spread apart. Every label of the research workflow's switch-region state chart now reads whole, though edges still cross the label rows in its lower gap. Jaren also states what an app does when a render fails after boot: the last frame stays, and the error reaches `onError`. The desktop builds on that.
- @tangleai/context@0.81.0

## 0.80.0

### Patch Changes

- @tangleai/context@0.80.0

## 0.79.3

### Patch Changes

- Build on Jaren 0.254.0. The Mermaid text of the multi-agent plans (`projectMasPlan`, and HERA's trajectory charts) now reads back in Jaren's own renderer: Jaren refused the `t:<task>` node ids Tangle prints for every task, which Mermaid itself reads. A switch region's `run-<branch>` states print through Mermaid's alias form (`state "run-stop" as run_stop`), so the text also renders in Mermaid itself, for example on GitHub; the drawing and a read-back keep the state's own name. The trading README's decision chart is regenerated from the current projection, with its edge labels quoted, so it renders again.
- @tangleai/context@0.79.3

## 0.79.2

### Patch Changes

- Build on Jaren 0.253.0. In the Mermaid flowcharts and state diagrams Tangle draws, edges that meet one side of a node spread along it, so the pipeline chart's four arrowheads into `report` no longer overlap in one point. A long edge's label sits in a room of its own beside its first bend, so no label hides another edge's line. Charts with such labels get wider. Jaren's Mermaid reader now refuses the lines Mermaid itself refuses; every chart Tangle prints reads as before. No code or stored format changes.
- @tangleai/context@0.79.2

## 0.79.1

### Patch Changes

- Build on Jaren 0.252.0. The Mermaid flowcharts and state diagrams Tangle draws (the pipeline, HERA and MAS charts, and the desktop app's bundled renderer) route an edge that spans more than one rank around the stages in between, instead of drawing it hidden under them with its label on the wrong edge. The pipeline chart's three edges into `report` now show, and its spine stays one straight line. A two-way pair draws as two lines, each with its own arrow and label, and a self-loop draws as an arc. Workflow charts with long transition labels get wider, because those labels now sit inside the canvas instead of being cut off. Charts with none of these edges draw exactly as before. No code or stored format changes.
- @tangleai/context@0.79.1

## 0.79.0

### Minor Changes

- Build on Jaren 0.251.0, and draw the desktop app's settings inputs from the settings schema. Jaren's forms build the inputs, and Jaren's new vnode renderer draws them as plain vnodes, as the rest of the app is drawn: one help line per group, a "(none)" choice, and the three credentials as write-only fields that never show a stored value, are re-created blank after each save, and say whether a value is stored. Every word comes from the desktop's catalogue in all twelve languages, and validation messages from Jaren's pack for the same language. Arabic mirrors. The profile group keeps its own drawing, with its preview. The checkbox that clears a stored key now works: it read an empty payload, so ticking it never removed the key. Jaren 0.251.0 also restores the executable bit of its database command-line script, so a clean install no longer changes a tracked file.

### Patch Changes

- @tangleai/context@0.79.0

## 0.78.2

### Patch Changes

- Build on Jaren 0.250.0. A page served outside a secure context, for example over plain http on a LAN address, now gets identifiers and SHA-256 digests from Jaren instead of failing on a missing `crypto.randomUUID` or `crypto.subtle`, and Jaren's refusals name the host call that threw. The browser jobs runtime names its tab the same way, so the desktop's tab worker starts on such a page too.
- @tangleai/context@0.78.2

## 0.78.1

### Patch Changes

- The Adventure game's English story reads correctly in a right-to-left window. In Arabic its lines lost their punctuation to the wrong end (`?Any advice about that crate`, `.Assemble the World's…`): every word of the script the game draws (the title and goal, rooms, people, items, exits, dialogue and the duel's lines) is now marked English and isolated, so it runs left to right inside the mirrored window, and each line of the log takes the direction of its own words, the story's English or the catalogue's Arabic. The exits' arrows still point the way Arabic reads. The Pages deployment now tries its publishing step up to three times, 30 and 60 seconds apart, because GitHub's publishing step twice missed a site its run had already uploaded.
- @tangleai/context@0.78.1

## 0.78.0

### Minor Changes

- The Pages desktop's Adventure game speaks the desktop's language: its title card, verbs, scene and side panels, the duel's controls, the name field's label, saving and loading, the forms export (its CSV headers included) and the live tier's notices come from the Pages catalogue in all eleven packs, in the formal register the others use. The name field's validation starts in the desktop's language, and a saved voyage keeps the language its player chose. In Arabic the window mirrors: the dialogue's close button and its options sit on the reading side, and an exit's arrow points the way Arabic reads. The story stays English — rooms, people, items, dialogue, the duel's insults and the narration around their names, now gathered in the game's script (`gameContent.ts`) — so a translated sentence never carries an English name. A log line keeps the language it was said in. A few English lines read differently: Use and Give with no item chosen now say `Use it with what? Arm an inventory item first (click it).` and `Give which item? Arm one from your inventory first.`, filing forms says `Forms filed with the admiralty: 2. A gull carries the CSV away, unimpressed.`, and learning a retort already known says what the duel's note says, `You already know a retort for this — use it!`

### Patch Changes

- @tangleai/context@0.78.0

## 0.77.1

### Patch Changes

- Build on Jaren 0.249.0. A browser store on Chromium's OPFS pool no longer comes back damaged when the tab that owned it closes mid-commit. The pool left that commit's rollback journal in place without rolling it back, so the next owner opened half-written pages: its first read failed (`JD2085`), or, worse, it read rows that were wrong yet passed SQLite's integrity check. Jaren now rolls that journal back on the next writable open, and the browser's background work always opens its store writable first, so the commit is undone before anything is read. The recovery 0.77.0 added (`openRecovering`) stays as the last resort for a file damaged some other way. No store table changes.
- @tangleai/context@0.77.1

## 0.77.0

### Minor Changes

- The Pages desktop's authoring windows speak the desktop's language. Studio, Flow and Data draw their words from Jaren's own pack for it; Play starts its Messages pane in it until the reader picks another, and the reader's choice still wins. Studio's saved-project bar and the Move data window come from the Pages catalogue in all eleven packs, the refusals of an import included. Example and template content (Play's examples, Studio's templates, Flow's machines) stays English, as Jaren's examples do. Move data's import status now reads `Imported: 3; already the same: 0` in English, and it names the parts it moves (Conversation, Assistant memory, Adventure, Studio projects, Playground sessions) instead of their storage keys.

### Patch Changes

- Build on Jaren 0.248.0. A saved migration chain no longer stalls on a database whose writable open already added its indexes: where the database already holds a link's target, `migrate` records the link as applied without running its steps (its result lists it under `held`, which is part of `applied`), and the links after it run. For the MAS trace indexes, the `@tangleai/store` README's two routes, on open or through a chain, now agree, and the note that an application must apply its chain before any writable open is withdrawn. A writable open also adds an entity's declared non-unique index in place now (on PostgreSQL under a SHARE lock; build a large one ahead with `CREATE INDEX CONCURRENTLY` under the declared name). Mermaid diagrams drawn with tooltips show sequence notes, block frames, labelled sections and relation labels in their tooltips, and a sequence block label holding `<br>` draws in lines. No store table changes: a store this release writes still opens under the previous release.
- @tangleai/context@0.77.0

## 0.76.0

### Minor Changes

- ee3a156: The desktop app (`apps/desktop`) speaks the person's language: English, Dutch, German, French, Spanish, Portuguese, Arabic, Japanese, Korean, Russian, Turkish and Traditional Chinese, in the formal register Tangle's other packs use. It follows the WebView's languages (the first one a pack exists for, by tag and then by base language), or a `?lang=` in the address, before anything is drawn, the version check's sentence included; Arabic is written right to left. Every sentence comes from one catalogue (`apps/desktop/src/ui/messages.ts`); what a run, the host or an instrument wrote (statuses, ids, issue details, errors, limitations) is shown as written. A sentinel render of every page over a fixture state finds no other word, and each language renders those pages with no sentence of the English catalogue left.

### Patch Changes

- Build on Jaren 0.247.0. A host in front of a contract that answers 401, 403 or 407 is reported as `JC2059` (`contract/refused`) instead of an undeclared answer (`JC2055`), and a version check behind such a host answers the reason `refused` (`JC2060`); the desktop app then says that a host in front of its server refused the check and asks the person to sign in or ask for access, in every language, where it used to call the address something other than the desktop. It still mounts, and each operation reports its own refusal. `drain()` on a served contract resolves once every request in flight has settled, and Tangle now waits for it before a store closes: `productJobs(...).stop()` resolves only after the queue's requests in flight have answered, so a product may close its store right after it, a supervised worker lets them settle (within its five-second grace) before it closes its store, and the desktop server does the same when it closes. On PostgreSQL a store's migration status reads its physical tables as an open does, so a retyped or dropped column is drift. Highlighted code in rendered Markdown reads at 4.5:1 or more in both schemes. The assistant's view entry grows by 7,897 bytes, all of it Jaren's, to 601,440 bytes.

  A writable `openTangleDb` on a database made with the earlier, unindexed MAS trace model no longer refuses it (`JD0002`): it adds the five `runId` indexes in place, keeping every record and queued job, as Jaren now does for a declared non-unique index that is a table's only difference. That goes one way: the earlier model then no longer opens the database, and a saved migration chain's step for these indexes fails there (`JD0023`, the column exists), so an application that keeps a chain applies it before any writable open of the current model (the `@tangleai/store` README has both routes). A read-only open still refuses. A database at the previous release's model is unchanged: no store table changes, so a store this release writes still opens under the previous release.
- @tangleai/context@0.76.0

## 0.75.2

### Patch Changes

- @tangleai/context@0.75.2

## 0.75.1

### Patch Changes

- @tangleai/context@0.75.1

## 0.75.0

### Patch Changes

- Build on Jaren 0.246.0. Plan diagrams quote an edge label that holds brackets, as Mermaid 11 reads it; a schedule's skipped runs are counted exactly after downtime for plain rules; a SQLite write waits for another connection's write lock instead of failing at once; and object and tuple schemas validate faster. No store table changes: a store this release writes still opens under the previous release.
- @tangleai/context@0.75.0

## 0.74.0

### Patch Changes

- @tangleai/context@0.74.0

## 0.73.0

### Patch Changes

- @tangleai/context@0.73.0

## 0.72.0

### Patch Changes

- @tangleai/context@0.72.0

## 0.71.0

### Patch Changes

- @tangleai/context@0.71.0

## 0.70.0

### Patch Changes

- @tangleai/context@0.70.0

## 0.69.1

### Patch Changes

- @tangleai/context@0.69.1

## 0.69.0

### Patch Changes

- @tangleai/context@0.69.0

## 0.68.0

### Patch Changes

- @tangleai/context@0.68.0

## 0.67.0

### Patch Changes

- @tangleai/context@0.67.0

## 0.66.0

### Patch Changes

- @tangleai/context@0.66.0

## 0.65.4

### Patch Changes

- @tangleai/context@0.65.4

## 0.65.3

### Patch Changes

- @tangleai/context@0.65.3

## 0.65.2

### Patch Changes

- @tangleai/context@0.65.2

## 0.65.1

### Patch Changes

- @tangleai/context@0.65.1

## 0.65.0

### Patch Changes

- @tangleai/context@0.65.0

## 0.64.6

### Patch Changes

- Build on Jaren 0.226.0: a migration that adds or changes a database rule checks the rows a table already holds and rolls back whole on a breaking row, and PostgreSQL indexes are kept in the order a statement reads. SQLite stores are unchanged.
- @tangleai/context@0.64.6

## 0.64.5

### Patch Changes

- Build on Jaren 0.225.0: a store whose job and capture tables exist reopens beside another process's live write without a lock, a store opens reading each catalog once, and a linq join takes an entity handle as its inner side.
- @tangleai/context@0.64.5

## 0.64.4

### Patch Changes

- Build on Jaren 0.224.0: introspection reads a collection's conditional index and the store's SQLite rule programs back, a drifted store-owned program has a named repair, and a collection's first item over its bare root reads one row.
- @tangleai/context@0.64.4

## 0.64.3

### Patch Changes

- Build on Jaren 0.223.0: PostgreSQL compares keys exactly and reports constraints a model does not declare, and a query whose row-decided pick reaches a `Date`, `Map` or `bigint` external is refused (`JD0041`) instead of answering empty.
- @tangleai/context@0.64.3

## 0.64.2

### Patch Changes

- Build on Jaren 0.222.1: a collecting validator keeps each distinct error once, in the order it first met it, so the errors a repair loop hands back to a model stay short on a broken document.
- @tangleai/context@0.64.2

## 0.64.1

### Patch Changes

- @tangleai/context@0.64.1

## 0.64.0

### Patch Changes

- @tangleai/context@0.64.0

## 0.63.2

### Patch Changes

- @tangleai/context@0.63.2

## 0.63.1

### Patch Changes

- Build on Jaren 0.222.0: the validator reads every value one way and locates every failure by one rule, a compile reads only the held schemas it reaches, and strict profiles tell an empty map from an empty array.
- @tangleai/context@0.63.1

## 0.63.0

### Patch Changes

- @tangleai/context@0.63.0

## 0.62.6

### Patch Changes

- Updated dependencies
  - @tangleai/context@0.62.6

## 0.62.5

### Patch Changes

- Build on Jaren 0.221.0: calendar members and sub-daily recurrence in the store, scheduled job workers, exact unit factors. No store's tables change.
- @tangleai/context@0.62.5

## 0.62.4

### Patch Changes

- a285816: A benchmark report records the Tangle release it was measured with, and no longer has to equal the current one: the trading and trace2skill rebuilds take the committed report's suite, and their checks require only that the Jaren foundation is this one; CGT compares its runtime without the release. Every source-bound benchmark artifact is regenerated once under the identity that leaves Tangle's version strings out, so a version-only release now regenerates none.
- Updated dependencies [a285816]
  - @tangleai/context@0.62.4

## 0.62.3

### Patch Changes

- b4acfd5: Source receipts hash a package manifest and the lockfile without Tangle's own version strings (each package's `version` and every `@tangleai/*` pin), so a version-only release no longer re-identifies the benchmark artifacts that list them; every other byte, Jaren's pins included, still counts.
- Updated dependencies [b4acfd5]
  - @tangleai/context@0.62.3

## 0.62.2

### Patch Changes

- 0548b16: A settle records a cleanup receipt, so a terminal experiment no longer stands for a cleaned workspace by itself. `settleExperiment` writes a `cleanup-intent` key before its swap (the revision and status the swap produces, the workspace's instance token, whether the branch goes) and `cleanup-done` once the workspace is gone; `reconcileCleanups({ store, host })` finishes every intent without completion, only while the experiment sits where the swap left it and only for the workspace instance the intent names, finishing each git step only if it is still needed. A workspace recreated at the same path is refused and left alone, and a completed cleanup is never reapplied. The worktree host gains `instance`, `pathOf` and an idempotent `finish`; `create` writes the instance token into the worktree's git administration directory, outside the tracked tree.
- Updated dependencies [0548b16]
  - @tangleai/context@0.62.2

## 0.62.1

### Patch Changes

- 28b5d3c: Text bounds measure UTF-8 bytes with `utf8ByteLength` from `@jarenjs/core/string` instead of encoding the text with `TextEncoder`: forecast screening, classifier items, harness components, feedback items, guidance and skill instructions, the retrospective summary and `forecastBytes`; outcomes reflection and proposal text and `jsonBytes`; the research patch, artifact, lesson-proposal, workspace-path and CSV bounds; the trace2skill path and per-file bounds; the hera prompt byte cap; the run log's frame-body and replay-page bounds and the MAS trace budget; the temporal input ceiling; the context ledger's `jsonBytes`; an agent's default reservation estimate; and the experiential render budget. Every string measures as before, a lone surrogate as 3 bytes. Where a non-string can reach a bound, it is refused with that bound's own code rather than Jaren's TypeError: the volatile-fact classifier refuses a guidance item whose text is not a string with TFCT1001, and `validateFormat` refuses a file whose content is neither text nor null with TT2S1005 before `draftSize` measures it; the other raw-text bounds already refuse a non-string with their own code (TT2S1003 for a skill path, TRSH1006 for CSV input, the screening TypeError) or through the shape check that runs before them. The context ledger keeps counting a value JSON leaves out as 0 bytes, and the temporal ceiling keeps measuring a request body as its text.
- Updated dependencies [28b5d3c]
  - @tangleai/context@0.62.1

## 0.62.0

### Minor Changes

- 59ee39c: `createStructuredOutput({ profile: 'strict' })` sends, on a `json_schema` tier, the schema's strict profile (`deriveStrictProfile` from `@jarenjs/validate/strict-profile`) with `strict: true`, maps each answer back and validates it against the original schema, which stays the authority. Measured with Claude Haiku 5.5: the provider refused 3 of 4 of the suite's schemas as they are and 1 of 4 as their profile (a grammar-size limit); every profile answer validated (docs/STRICT_PROFILE_BENCHMARK.md).

### Patch Changes

- 726d1ef: `bundleSchema` admits anchors: a reference to an `$anchor` or a fragment-only `$id` is resolved through `@jarenjs/validate/references`, as the validator resolves it, and bundled exactly as a pointer to the same schema would be, so every recorded request keeps its bytes. An anchor the resource does not declare is refused.
- Updated dependencies [726d1ef]
- Updated dependencies [59ee39c]
  - @tangleai/context@0.62.0

## 0.61.1

### Patch Changes

- 0542a6b: A contradiction is resolved as one operation: `MemoryStore` gains an optional atomic `mutate({ put, delete })` (the in-memory store has it), which `resolveContradictions` uses to write the superseded loser and its synthesized resolution together; on a store without it the resolution is written first and taken back if the loser cannot be written. A loser already superseded, by the same winner in a replayed pass or by another in a concurrent one, is counted as an application skip and never written again, so a replay no longer stores a second resolution.
- a9a39ff: MAS head activation is fenced by revision as well as version: `activateWorkflow` and `activateTemplate` take an optional `expectedRevision`, an applied activation and `getActiveWorkflow` return the head's `revision`, and a token read before the head moved away and back to the same version (A→B→A) is refused (`TMAS2001` at `/revision`). Without the revision the version alone decides, as before.
- f92314c: A ledger recall by meaning through a storage adapter's `rank` counts a record the adapter ranked but that was deleted before the ledger read it: the result carries `missing` (when there is one) and counts it among the `skipped`, instead of dropping it silently.
- Updated dependencies [0542a6b]
- Updated dependencies [a9a39ff]
- Updated dependencies [f92314c]
  - @tangleai/context@0.61.1

## 0.61.0

### Minor Changes

- d4629ba: The assistant can change an application it wrote for the person: `apps.read` gives it with a revision (refused with `OS0161` for any module not written for the person), and `apps.revise` offers a new version in the inbox against that revision, refused with `OS0112` when the application changed since, both when offered and when accepted. Accepted, the new version replaces the application, still asking for nothing, and its windows start again on it.

### Patch Changes

- Updated dependencies [d4629ba]
  - @tangleai/context@0.61.0

## 0.60.1

### Patch Changes

- 248bf42: A table column a reply's Markdown aligns itself (`:---`, `---:`) now aligns to the reply's reading start and end, so it mirrors in a right-to-left reply: the assistant maps the `left` and `right` Jaren's renderer writes to `start` and `end`.
- Updated dependencies [248bf42]
  - @tangleai/context@0.60.1

## 0.60.0

### Minor Changes

- 7f5cf01: The assistant can write an application for the person. The desktop's own contract `tangle_os_apps` gives it the crib (`apps.crib`), a check against the gate and its own probes (`apps.check`), and `apps.suggest`, which files the finished document in the person's inbox as the desktop's own proposal, refused (`OS0160`) when it does not pass the gate. The inbox says who wrote it and that it asks for nothing; when the person accepts, it joins their layer as a document module with no grants, opens, and runs in its sandboxed frame. The kernel loads the authoring code only when the assistant uses it, and the Pages assistant is told when and how to write one. Measured through that assistant (a headless desktop, its system prompt and the kernel's tools, one turn): every one of 32 plain requests, 16 in English and 16 in Dutch, ended with an application in the inbox that works when the person uses it (docs/AUTHORING_BENCHMARK.md).

### Patch Changes

- Updated dependencies [7f5cf01]
  - @tangleai/context@0.60.0

## 0.59.0

### Minor Changes

- e36af9d: `@tangleai/os/authoring` is the model-free half of the assistant writing an application: `authoringCrib()` (the grammar rules, Jaren's own operator names, each compiled by a test, and a working to-do list), `gateAuthoredApp` (lint, compile, first frame: what to send back for repair), `checkAuthoredApp` with probes that use an application as a person would (a field or button found by its label, placeholder or text), and `authoredManifest`, a document module that asks for nothing. A new instrument, `benchmark/authoring.ts`, measures how often a plain request becomes an application that works when a person uses it: 22 of 24 with Claude Haiku 5.5 (docs/AUTHORING_BENCHMARK.md).

### Patch Changes

- Updated dependencies [e36af9d]
  - @tangleai/context@0.59.0

## 0.58.1

### Patch Changes

- bdf7736: Choosing a language in Settings now outranks a `?lang=` the link carried, so the desktop starts again in the chosen one. A browser check proves that the assistant and Jaren's applications follow the one language choice, and that a right-to-left assistant reply mirrors its lists, quotes and table cells; a column the Markdown aligns itself keeps the physical side Jaren's renderer writes, as the assistant's README now says.
- Updated dependencies [bdf7736]
  - @tangleai/context@0.58.1

## 0.58.0

### Minor Changes

- 2beaaeb: The Pages desktop speaks the twelve languages: every sentence of its own applications (Welcome, Settings' Providers, Models, Appearance and Privacy sections, the Calendar, To do, About, the memory loop and the Assistant window) comes from one catalogue with a pack per language, in the formal register of the chrome's and the assistant's packs. One choice in Settings → Appearance (the browser's language by default) feeds the shell, Settings, Files, the assistant, Jaren's applications and `Intl`, and Arabic mirrors the desktop; `?lang=` overrides it for a link. The theme kits and the memory pipeline's diagram are named in the person's language too. A browser check renders a sentinel pack over the desktop's own windows and finds no sentence outside a catalogue, and renders every pack and finds no English sentence left.

### Patch Changes

- Updated dependencies [2beaaeb]
  - @tangleai/context@0.58.0

## 0.57.0

### Minor Changes

- ea954a3: The desktop's chrome speaks the eleven languages `@jarenjs/locales` ships besides English: `@tangleai/os/messages/<lang>` (`ar`, `de`, `es`, `fr`, `ja`, `ko`, `nl`, `pt`, `ru`, `tr`, `zh-tw`) is a pack of every sentence the shell, Settings, Files, the install sheet and Applications and access write, in the formal register the assistant's packs use. A host passes one as `messages` to `mountDesktop`, `settingsModule` and `filesModule` (the last two also take `locale`, so Settings, Files and "This browser" carry their names in that language); with Arabic and `dir: 'rtl'` the desktop mirrors. A browser check renders a sentinel pack and finds no chrome text outside the catalogue, and renders every pack and finds no English sentence left.

### Patch Changes

- 27d5ccd: An application the person removes (or whose joining they undo, or that another device removed) now takes what it served along: its contracts, header bars and deciders leave the kernel and its windows close, so its window can no longer answer the assistant, which under `assistantGrants: 'all'` it could before. A contract whose module is no longer on the desktop is no one's to call. A kept application is never restored over a contract another module declares. The install sheet opens with Cancel focused, so a stray Enter never consents, and two suites named at once show their sheets one after the other.
- Updated dependencies [27d5ccd]
- Updated dependencies [ea954a3]
  - @tangleai/context@0.57.0

## 0.56.0

### Minor Changes

- 5b7d8ee: A link to a suite installs nothing by itself: `desktop.join(suite, { source })` shows the person an install sheet with each application's origin, the contracts it offers, the scopes it asks for (each a choice) and the assistant's access (off), and installs only what they add, kept in their state. An application joined before is updated without asking unless it now comes from another origin or asks for more. An application on this device or the local network says that the browser may ask about it, and its window says how to recover when that was refused. Settings has a section of the desktop's own, Applications and access: every application's origin, grants and recent calls, with switches for the scopes and the assistant's access of the ones the person added, and Remove. The Pages desktop joins `?suite=` links this way.
- 42ec33b: Applications a person joins are installed with their consent. `kernel.join(manifest, { scopes, assistant, source })` installs one in the person's layer and grants exactly the scopes they allowed out of what its manifest asks for; what it provides, its header bar and its file location reach the assistant only when they said so, also on a desktop that grants the assistant everything. The joined applications, each with the origin, scopes and contracts the person was shown, are kept in the person's desktop state (`apps`), so they return on the next visit and on another device; `consentNeeded` says when to ask again (another origin, or a scope or contract they were not shown), `setConsent` changes it, and removing and undoing carry the consent along. `scopesOf`, `originOf` and `isLocalOrigin` give an install sheet what to show.
- 5b7d8ee: `@tangleai/os/testing` runs the desktop without a browser for an application's own CI: `checkSuite` reports what keeps a suite document from joining (not a suite, an id listed twice or reserved, a contract two applications provide, a page on the desktop's origin, an invalid manifest, capabilities that disagree) and warns about a required contract nothing provides; `createTestDesktop` joins the suite with consent as a person's link would (narrowed per application), serves its contracts with the test's handlers, and files and decides proposals through the inbox's own path.

### Patch Changes

- Updated dependencies [5b7d8ee]
- Updated dependencies [42ec33b]
- Updated dependencies [5b7d8ee]
  - @tangleai/context@0.56.0

## 0.55.1

### Patch Changes

- 89f116e: A desktop loads Jaren's port transport when its first framed window opens instead of with the desktop. The shell waits for it before it hands a frame its ports, and a failed fetch fails that window, whose Retry fetches again. The kernel's `serveModule` and `connectProvider` stay synchronous for any other caller: until the transport arrives, what reaches a served port is held and handed over in order, and a client's calls wait for it. How much this saves depends on the host's bundler: with esbuild splitting chunks, a desktop of in-page modules loads about 25 KB less minified code up front (6 KB gzipped) and the 28 KB port chunk only with a framed window; a bundle built without splitting keeps it inline. `applyTheme` and `applyLocale` live in their own file, so the shell no longer imports the joining side.
- Updated dependencies [89f116e]
  - @tangleai/context@0.55.1

## 0.55.0

### Minor Changes

- d2ee7f0: Capabilities declare a domain once: its contract documents, its context reads, the kinds of proposal it files with their review policy, and a prompt pack in the person's languages (`CAPABILITY_SCHEMA`). The host installs them (`kernel.installCapability`, never in the user layer, since a prompt pack becomes the assistant's system text), and a module's manifest names the capabilities it files for, so every module of a domain files its kinds without a list of its own. A kind's policy says which origins may file it, which the kernel enforces, and which roles may decide it, which the inbox shows and hands to the module with the decision. `composeCapabilities` gives an assistant its system text, tools and context reads from them, deterministically, and `checkCapabilities` reports a missing capability or a kind declared twice. An older desktop refuses a manifest with `capabilities` and a page on an older release refuses a decision carrying `roles`; the protocol stays 1. No model was run on the prompt packs.
- a92d85b: Paused runs wait in the desktop's inbox. A proposal says who it comes from (`origin`: human, rule, import or ai) and may ask the person something (`answer: { schema, label }`): the inbox draws a form from the schema, the kernel checks the answer before it reaches the module that filed it as `{ decision: 'answer', response }`, and nothing gives the assistant a way to answer. `@tangleai/mas/inbox` turns a run's waiting interactions into such proposals on the application's server and an answer back into the interaction's response with a derived response key (a rejection cancels it); `listWaitingInteractions` lists the waits by status, with no table change. An older desktop refuses a proposal with `origin` or `answer`, and an older page refuses an `answer` decision; the protocol stays 1.

### Patch Changes

- Updated dependencies [d2ee7f0]
- Updated dependencies [a92d85b]
  - @tangleai/context@0.55.0

## 0.54.0

### Minor Changes

- 29a4004: The desktop keeps its state (the person's dock, the settings they set for applications, and the host's own preferences) as revisioned JSON documents in one store the host chooses: the browser (`webStorageStore`), its own server through the new `tangle_os_state` contract (`contractStore`), or the signed-in framed application (`createKernel({ state: { module } })`). It loads before anything in it can change, saves in the background one document at a time with retries, takes a document another device changed instead of overwriting it, and shows in the dock when it cannot load or save. `@tangleai/os/state-server` gives a server the `DESKTOP_STATE_MODEL` table for `@jarenjs/db` (SQLite or PostgreSQL), a compare-and-set repository interface and `serveDesktopState`, with the owner always taken from the server's session. The Pages desktop keeps its state in the browser; `createKernel({ settings })` still works.
- 29156a5: The dock is the person's own document: in edit mode they move icons, drop one on another to make a folder, rename folders, take icons out, and hide and show them, by pointer, menu or keyboard, kept with the desktop's state. A manifest may list launch entries, each its own dock icon opening the module at one of its screens (`connection.screen`, `onScreen`), and name the folders its icons start in (`dock.folders`); an older desktop refuses a manifest with those members. The assistant reads the dock and suggests a new arrangement through the kernel's `tangle_os_dock` contract; the suggestion waits in the inbox, shown as its changes, until the person accepts it. Modules may no longer take the ids `shell`, `person` or `desktop`.
- a59de21: The desktop has Files (`@tangleai/os/files`): the person's own files in this browser, offered by a host without a server, and every application's files through a file location it serves, made from one contract template (`fileLocationContract`: paged list and search, read inline or by a signed https address, and optional write, new folder, move and delete with refusals that keep their reason). Files browses with breadcrumbs, back, forward, up and search in its header bar, previews images, PDFs and text (and Markdown or other types through the host's previewers) without ever running a file as the desktop's markup, uploads, renames, moves and deletes. The assistant reads and searches through the kernel's `tangle_os_files` and never writes a location; a location can keep the assistant out. A manifest names its location with `files`. The Pages desktop offers "This browser" in its own folder of the browser's private file system and draws Markdown with `@jarenjs/md`.
- e99f017: A file in the desktop's Files opens in the application the person picks: a manifest lists the media types it `opens`, Files offers "Open in …" for each, and the desktop hands the file to the application's window, starting it when it is not running and waiting until it has joined. A framed page takes it at `onOpen`, a shipped module at `context.onOpen`, and either may refuse with a reason Files shows; `context.openFile` and `desktop.openFile` hand one over. The Pages Calendar opens iCalendar files and imports their events, counting what it cannot keep.

### Patch Changes

- Updated dependencies [29a4004]
- Updated dependencies [29156a5]
- Updated dependencies [a59de21]
- Updated dependencies [e99f017]
  - @tangleai/context@0.54.0

## 0.53.2

### Patch Changes

- Builds on Jaren 0.220.0, whose linq database client builds each handle on its first read instead of all at open, and whose `prepareModel` lets many stores open from one prepared model. Tangle reads its handles by name, so no behaviour changes beyond a lighter open; the pins, the foundation manifest and the integration audit move to the new release.
- Updated dependencies
  - @tangleai/context@0.53.2

## 0.53.1

### Patch Changes

- Builds on Jaren 0.219.1, a patch whose database owner lease is pinned to a SQLite file under every spelling of its path. Its source is unchanged, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.
- Updated dependencies
  - @tangleai/context@0.53.1

## 0.53.0

### Minor Changes

- f4868f0: Applications put their toolbar in their window's title bar: buttons, toggles, menus, tabs and a search field, described as a JSON document (`HEADER_SCHEMA`) and drawn by the desktop, so every bar follows the theme and the writing direction, works by keyboard and screen reader, and fits a narrow window by moving what does not fit into one "More" menu. A framed page calls `setHeader` and hears uses at `onHeader`; a shipped module has the same pair on its context. Every use, the person's and the assistant's, goes through the kernel's own `tangle_os_header` contract (`header.list`, `header.activate`) under grants and into the ledger; an item marked `assistant: false` is kept from the assistant. Calendar moves its month controls into its header bar and Settings its search.

### Patch Changes

- Updated dependencies [f4868f0]
  - @tangleai/context@0.53.0

## 0.52.6

### Patch Changes

- Builds on Jaren 0.219.0, whose `$date-format` writes a date on a named time zone's wall clock through an injected zone provider and whose clock arithmetic cuts a sub-millisecond fraction instead of rounding it. Tangle uses none of the date operators, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.
- Updated dependencies
  - @tangleai/context@0.52.6

## 0.52.5

### Patch Changes

- Builds on Jaren 0.218.0, whose HTTP contract server can refuse a query member an operation does not declare (`closedQuery`, off by default, not turned on here). The Pages desktop adds two applications from Jaren's `@jarenjs/calc`: Calculator (standard, scientific, programmer, financial and converter modes) and Converter (the same component in its converter mode alone, with live public currency rates and an offline table to fall back on), both in the desktop's language and theme.
- Updated dependencies
  - @tangleai/context@0.52.5

## 0.52.4

### Patch Changes

- An agent send no longer waits on the platform's digest before its first request. The run identity's SHA-256 values are now computed synchronously (equal to `sha256Hex` and `canonicalSha256` on the same input, so every identity keeps its value): a busy thread pool held each request back by an unbounded number of event-loop turns, and on a page without `crypto.subtle` (plain http other than localhost) every send was refused.
- Updated dependencies
  - @tangleai/context@0.52.4

## 0.52.3

### Patch Changes

- 5593e2d: An agent run can be resumed after a restart without a tool acting twice. A tool's context carries `call: { id, round, attempt }` (the provider's tool-call id, the round, and how often this agent ran that id), so a tool with an effect keys it by the id; `onCheckpoint` on a send is called after each round's tool results with a copy of the messages, the steps, the round and the spend, the point a host persists and resumes from.
- b351c19: Every agent result, and the partial result a rejected call carries, says what produced it: `identity` holds the SHA-256 of the base system prompt, the canonical SHA-256 of the listed tool definitions sorted by name, the tool names, the configured provider and model, and every model the provider reported answering. A host stores it beside the run so an evaluation names the prompt and tool versions it measured, and a changed prompt or schema shows as a changed digest. `@tangleai/agents` now depends directly on `@jarenjs/json`, which was already in its closure.
- Updated dependencies [5593e2d]
- Updated dependencies [b351c19]
  - @tangleai/context@0.52.3

## 0.52.2

### Patch Changes

- Builds on Jaren 0.217.0, whose database runs an existence test over a hop that pairs an equality with a comparison of two non-null columns as one native statement on SQLite and PostgreSQL. Tangle issues no such query, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.
- Updated dependencies
  - @tangleai/context@0.52.2

## 0.52.1

### Patch Changes

- Builds on Jaren 0.216.0, whose josl CSV writers can quote every field, the header included, on request. Tangle writes no CSV, so no behaviour changes; the pins, the foundation manifest and the integration audit move to the new release.
- Updated dependencies
  - @tangleai/context@0.52.1

## 0.52.0

### Patch Changes

- e5d7435: A failure says how it happened without a message to match: a direct call's `AI0002` carries `outcome: "timeout"` or `outcome: "network"`, and a routed client reports every route it tried, including one stopped before it started by the caller's abort or the account's budget (`outcome: "budget"`, `started: false`), so a meter accounts for every attempt. The assistant view announces its errors (`role="alert"`), keeps its log live and busy while a run works, offers a failed run a retry (the `retry` intent, in all twelve languages) and returns focus to its launcher when the panel closes with focus inside it.
- fd8be60: The desktop stamps `data-theme` beside `data-scheme` on its own root and on a joined page's, so Jaren's component stylesheets (Markdown, diagrams, charts, Studio) turn dark with the desktop.
- e5d7435: The Pages playground hands its renderers and validator to the Play component once instead of on every run, and its game shares the playground's compiled language catalogues instead of compiling its own.
- e5d7435: The desktop's mail is the one inbox for what a person decides. An application declares the kinds of proposal it files (`proposals` in its manifest) and files them with `propose` (the same id replaces, `withdraw` takes one back); the mail shows them as text, with evidence linking only to http(s) pages, and the person accepts or rejects. The decision goes back to the application over its own control channel (`onDecision`), never as a contract operation, so neither the assistant nor another module can decide, whatever their grants. One decision runs at a time; an application that is not running or refuses (a moved revision) leaves the proposal pending with the reason. `kernel.propose`, `kernel.decide` and the `mail` events serve a host with its own inbox.
- 552b27e: A provider's usage has a type, `ChatUsage`, in place of `any`; a structured result's summed usage keeps reasoning tokens once a call reports them, and `usageComplete` says whether every call reported usage, so a partial sum no longer reads as complete. Every release build writes `releases/digests.json` (each tarball's size, SHA-256 and integrity, with the input hash), committed with the release and checked against a fresh build, so a release stays verifiable from the repository after CI's artifact expires.
- Updated dependencies [e5d7435]
- Updated dependencies [fd8be60]
- Updated dependencies [e5d7435]
- Updated dependencies [e5d7435]
- Updated dependencies [552b27e]
  - @tangleai/context@0.52.0

## 0.51.3

### Patch Changes

- Build on Jaren 0.215.0, which compares a caller-written numeric key exactly on PostgreSQL.
- Updated dependencies
  - @tangleai/context@0.51.3

## 0.51.2

### Patch Changes

- Build on Jaren 0.214.0, which exports its host tokens as light and dark stylesheets and lets its component stylesheets follow the host's dark selection.
- Updated dependencies
  - @tangleai/context@0.51.2

## 0.51.1

### Patch Changes

- Build on Jaren 0.213.0, which renders an untrusted app document with its data bindings and granted widgets without a frame.
- Updated dependencies
  - @tangleai/context@0.51.1

## 0.51.0

### Patch Changes

- The desktop has one Settings for every application. `@tangleai/os/settings` is a Settings module a host installs with its own sections first and then one per application whose manifest declares `settings`: `mount` (a shipped module's own settings screen), `page` (an origin application's settings page, framed from its own origin and given no contract ports) or `form` (a document module's JSON Schema, whose values the desktop keeps through `createKernel({ settings })`, checked against the schema and never a secret). Applications keep their own values; the desktop is where the person finds them, with a search, from the window and dock menus, and from the application itself (`openSettings()` over its own port, no grant needed). The Pages desktop's Settings is this module, and the Calendar's working hours are a section of it.
- Updated dependencies
  - @tangleai/context@0.51.0

## 0.50.0

### Patch Changes

- The desktop fits the applications that host it or join it. Hosting: `mountDesktop(node, { compact: { below } })` makes a narrow desktop compact, every window opening maximized and only the focused one shown; at any width the dock stays on screen, its tiles shrinking to fit and then scrolling, every module reachable by pointer and keyboard, and a keyboard user keeps their place when the dock redraws; `tray` decides the mail tile and the light/dark switch and adds a brand mark; `desktop.subscribe` reports every window change with its state, and when a module is `ready` or has `failed`; a shipped module learns from `visible` and `onVisibility` when its window is hidden; a host glyph is documented API. Framed applications: a framed module has `connectTimeoutMs` (15 s by default) to answer, past which its window says so, offers to try again and holds nothing open, and a module whose page reloads connects again on fresh ports. Joining: `connectToOs` takes `connectTimeoutMs` and `signal`, refuses with an `OsConnectError` (`OS0401`, `OS0403`) and leaves no listener behind, refuses a page that is not framed at once (`OS0402`), and keeps the application's own look with `presentation: "none"` or `{ root }`; `GrantedOperation` and `ToolBuilder` are exported. Windows open wholly on the desktop, keep their manifest's minimum size when resized, are labelled regions rather than dialogs, play their opening animation once and stop moving under reduced motion, and their glass survives a minified build. The assistant view opens, closes and toggles from the host, and builds its own Markdown only when the host renders none.
- Build on Jaren 0.212.0, whose assignment engine evaluates what-ifs incrementally, proposes fills and repairs against a baseline, and whose database reads hand-written SQLite triggers back as rules.
- `npm test` runs the release suite; the long-running set (reproducing committed measurements and qualifying crash recovery, about 88% of the recorded test time) runs with `npm run test:long`, and both with `npm run test:all`. CI runs the long-running set as a separate job that never blocks a release, and keeps a verified release artifact for 90 days.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @tangleai/context@0.50.0

## 0.49.2

### Patch Changes

- Build on Jaren 0.207.0, whose assignment scoring covers one resource on one local civil day through an injected zone.
- Updated dependencies
  - @tangleai/context@0.49.2

## 0.49.1

### Patch Changes

- Build on Jaren 0.206.0, whose calendar reads iCalendar back into its model, compiles and embeds zone definitions and edits foreign iCalendar losslessly, and whose core scores assignments exactly.
- Updated dependencies
  - @tangleai/context@0.49.1

## 0.49.0

### Patch Changes

- A limit that would never be reached is refused before any call, with `AI0001`: `maxRepairs`, `retry.attempts` and an agent's `maxToolRounds` and `budget.turns` must be whole numbers of at least 0, and `budget.tokens`, `budget.ms` and `budget.cost` finite numbers of at least 0. Before, `maxRepairs: Infinity` repaired without end and a NaN turn budget never stopped a run; `maxRepairs: -1` made no call and returned a failure with no errors. A structured result's `attempts` is the number of calls made.
- Build on Jaren 0.201.2, two patch releases of database, ordering and calendar fixes with fuller type declarations.
- `@tangleai/os` can be used from another repository without a registry. Every release keeps the package tarball, a one-file module side (`connectToOs` with its dependencies inside, for a page on any foundation) and a manifest of their hashes, protocol and Jaren foundation under `releases/os/`, and the desktop site serves the same files under `os/`. The package now depends on Jaren alone. `kernel.operations()` lists what a caller may call as plain data, for an application with its own agent runtime. Migration: `kernel.tools()` builds its tools with the host's tool builder, so pass one when creating the kernel: `createKernel({ tools })` with `import * as tools from "@tangleai/agents/toolbox"`; without one it refuses with `OS0301`.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @tangleai/context@0.49.0

## 0.48.3

### Patch Changes

- Build on Jaren 0.201.0. Its calendar repeats monthly and yearly by the iCalendar standard, so the desktop Calendar now offers "Every month" and "Every year", and its editor says when a series skips a date that a month or year lacks. The Pages playground is now built on Jaren's play host kit instead of a copy of Jaren's site: a saved or shared session no longer carries a message language and opens in its reader's, and an example made to show one language shows it for its own run.
- Updated dependencies
  - @tangleai/context@0.48.3

## 0.48.2

### Patch Changes

- Build on Jaren 0.199.0, whose calendar (`@jarenjs/core/calendar`), iCalendar writer (`@jarenjs/josl/ical`) and calendar-scheduled database jobs arrive in these releases. The Pages desktop gains a Calendar built on them: a month view, a day panel and an editor, recurring events with skipped days, "find a time" over the person's working hours that never offers unknown time, an iCalendar export, and a `calendar` contract (agenda, add, free) that the assistant and other applications use as tools.
- Updated dependencies
  - @tangleai/context@0.48.2

## 0.48.1

### Patch Changes

- Build on Jaren 0.193.1. Its `sha256Hex` replaces the nine local SHA-256 helpers, each keeping its name, with identical digests. MAS caches compiled embedded schemas with Jaren's semantic cache, which now remembers the key of a frozen tree: 0.31 µs per lookup against 22.8 µs before. The Studio authoring gate now refuses an element written as an object and names an unknown operator with the nearest known one. The Studio file author sends an open profile in the prompt to an Anthropic model, which refuses an output schema with an open object, so the Pages Studio assistant no longer fails with HTTP 400 on the default model. The assistant's Japanese and Traditional Chinese packs use Jaren's 「…」 permalink wording.
- Updated dependencies
  - @tangleai/context@0.48.1

## 0.48.0

### Minor Changes

- Make Tangle OS the Pages site. Studio, Playground, Flow, Data, the adventure, the memory loop and moving browser data are desktop applications now, beside Welcome, the assistant, Settings and the to-do module; the assistant uses the work applications' authoring tools, and a former page link opens its application. `@tangleai/os` adds theme kits (`THEME_KITS`, `composeTheme`): each is one JSON document with light and dark palettes, a procedural wallpaper and a shape, and a person's changes (accent, highlight, pattern, seed, density, glass, corners, spacing) compose into an ordinary theme document that can be exported and imported. Five procedural wallpapers (`PATTERNS`, `patternBackground`: woven threads, contours, a two-ink halftone, a sun print and moiré tides) are drawn deterministically from a seed in the theme's own colours. Windows are laid out above the dock.

### Patch Changes

- Updated dependencies
  - @tangleai/context@0.48.0

## 0.47.0

### Minor Changes

- Add `@tangleai/os`, a browser operating system for applications built on Jaren and Tangle. A module is a JSON manifest plus the contract operations it serves and needs; the desktop hosts it as a shipped component, as a jaren-app document in a sandboxed opaque-origin frame, or as an application's own page on its own origin that joins with `connectToOs` from `@tangleai/os/module`. The kernel installs modules in shipped, suite and user layers with RFC 6902 patches, keeps a journal with undo and a recovery boot, routes every call between modules as a contract operation under grants into a ledger, carries mail, and lists every granted operation as an assistant tool. The assistant's model placeholder and the documentation now name only the models that write Jaren's JSON documents reliably: `anthropic/claude-haiku-5.5`, and Qwen 3.7 27B or larger. The desktop has context menus on its background, title bars and dock, minimized windows now actually hide, and `mountDesktop` takes `themeFor` and `onSchemeSwitch` so a host's own colours survive the dock's light/dark switch. The Pages desktop ships an Assistant window and a Settings app: provider, OpenRouter key (kept in this browser, optionally for the tab only), region, a model picker over OpenRouter's catalogue, appearance, and forgetting what the browser keeps.

### Patch Changes

- Updated dependencies
  - @tangleai/context@0.47.0

## 0.46.0

### Patch Changes

- Build on Jaren 0.188.0. Its validator keeps the text a schema's `errorMessage` wrote in every locale, a `$msgid` fallback included, and a validation error's `toJSON` carries that mark; `diffContracts` reports fewer false and more real breaking changes; `@jarenjs/db` reads a PostgreSQL `jsonb` null as SQL NULL and names unguarded number columns in `introspect()`. Every exact `@jarenjs/*` pin moves from 0.184.2 to 0.188.0, and the candidate tarballs are recaptured from the tagged source with an empty patch. Local copies of canonical cloning and RFC 6901 token escaping are replaced by `@jarenjs/json`'s `cloneJson` and pointer helpers, with identical output.
- Updated dependencies
  - @tangleai/context@0.46.0

## 0.45.2

### Patch Changes

- Move every package onto the Jaren 0.184.2 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its validator reads an array element holding `undefined`, or a hole, as present in both modes, so no `type`, `enum` or `const` admits it, `contains` no longer counts it as a match and a `$query` fails it with `JQ2011`; before, only a lone `type` item schema refused it, and only when validation stopped at the first failure. A one-keyword `required` item schema now counts only an item's own members in both modes. No Tangle test reached either change, and no Tangle interface changes.
- @tangleai/context@0.45.2

## 0.45.1

### Patch Changes

- Move every package onto the Jaren 0.183.1 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its job worker refuses `start()` until its `stop()` has resolved, and a settling call is idempotent only over its own attempt's row in the state it writes: a completion behind the attempt's own cancellation is reported cancelled, and a failure behind the attempt's own completion is refused. A MAS segment completes its job in the transaction that records its outcome, so a host error raised after that commit would have reached the host as Jaren's `JD2065` refusal; `createMasSegmentDriver` and `createGroundingClarificationHost` now read the job store's fence refusals as Jaren's worker does, as a lost settlement, and still rethrow the host's own error, leaving the completed job and run as they are. The grounding host already creates a fresh worker for every segment and awaits its stop. Jaren refuses a captured expression that reads a method's own function members, a misspelt run store page option and a `sql.call` option named like the call's own name or arguments, where each answered wrong before; Tangle passes none of them. Its play option switches bring the source their new choice runs, its Mermaid pie draws `showData`, and a column upgrade's default link is named past the ids the migration history holds. No Tangle interface changes.

  Tooling: the Jaren bootstrap reconstructs the recorded tarballs on Windows. npm there packs a declared bin without the executable bit git records, because NTFS has none to keep; the bootstrap restores the bit on the files git records as executable and rewrites only an archive whose header changed, so a Linux pack keeps npm's bytes and the recorded SHA-256 still decides. It reads the tarballs in Node instead of running `tar`, so cmd.exe, PowerShell and Git Bash reconstruct the same bytes. The README notes `core.longpaths` for a deep clone path on Windows, and the integration documents name the current foundation.
- @tangleai/context@0.45.1

## 0.45.0

### Patch Changes

- Tooling: the Jaren bootstrap runs npm through the npm CLI that launched it, without a shell, so `npm run jaren:bootstrap` runs on Windows as on Linux. `compose/searxng.yml` serves SearxNG for the grounding web diagnostic; the web run keeps its model calls in the wire cache and its name resolutions beside its HTTP capture, `--web-replay` rebuilds a recorded run with zero network calls and fails unless its report identity is reproduced, and `--web-structured` sets the model's structured-output tier. The diagnostic ran on 2026-11-04 with Anthropic's Haiku 5.5 and replays byte for byte. The graph-retrieval live registration moves to Haiku 5.5 with every schema carried in the prompt. Every workspace now depends on the others at the exact suite version, so an install never mixes two Tangle releases. The interactive `changeset` command is gone with `@changesets/cli` and its 14 development packages: release intent is a hand-written `.changeset/<name>.md` file (see `.changeset/README.md`), and changelogs are written by `@changesets/changelog-git`, as before. Development audit findings in `launch-editor` and `shell-quote` are gone with it.
- Updated dependencies
  - @tangleai/context@0.45.0

## 0.44.0

### Patch Changes

- Move every package onto the Jaren 0.176.11 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its store builds a collection statement's SQL only when the statement is first prepared and gives every transaction view the same lazy member getters, so a finished transaction no longer outlives its collections.
- @tangleai/context@0.44.0

## 0.43.1

### Patch Changes

- Move every package onto the Jaren 0.176.8 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its validator tests tuples, leading object and array types and type-only members by code, and its default first-failure mode now asserts `required` beside a `properties` that names no member, as its collecting mode already did. No Tangle schema relies on the earlier answer, and no Tangle interface changes.
- @tangleai/context@0.43.1

## 0.43.0

### Minor Changes

- Move every package onto the Jaren 0.176.5 foundation, still consumed as candidate tarballs rebuilt byte for byte from the pinned source because npm does not serve that release. Its corrected JSLT registry and Node handler declarations remove the playground's options cast and the contract test's handler annotation. Its schema compiler no longer builds a discarded error for each reference-only array item and builds each document with an `$id` once, so compiling the role schemas takes about two thirds of the earlier time. No Tangle interface changes.

### Patch Changes

- @tangleai/context@0.43.0

## 0.42.1

### Patch Changes

- @tangleai/context@0.42.1

## 0.42.0

### Patch Changes

- @tangleai/context@0.42.0

## 0.41.0

### Patch Changes

- @tangleai/context@0.41.0

## 0.40.0

### Patch Changes

- @tangleai/context@0.40.0

## 0.39.0

### Patch Changes

- @tangleai/context@0.39.0

## 0.38.0

### Minor Changes

- e229e63: Expose uniform distinct-index initialization beside the default k-means++ initializer. Both use the same bounded iteration and injected random source. Refuse zero-weight weighted selections at a zero draw, and reassign points after the first centroid update before declaring convergence.

### Patch Changes

- @tangleai/context@0.38.0

## 0.37.0

### Minor Changes

- 364b336: Add closed sourced-place contracts, exact cited alias matching, temporal location claims and atomic gazetteer persistence with verified zero-write replay. Support explicit spatial intent and recognize location, residence and proximity questions in the existing authoring gates.

### Patch Changes

- @tangleai/context@0.37.0

## 0.36.0

### Patch Changes

- @tangleai/context@0.36.0

## 0.35.0

### Patch Changes

- @tangleai/context@0.35.0

## 0.34.0

### Patch Changes

- 2dce4bd: Add retained parent and child document evidence, shared bounded lexical retrieval,
  and governed hybrid local selection with atomic curator promotion. Preserve the
  flat defaults and consolidation scoring while fixing heading expansion and
  retaining superseded evidence addresses.
- a542379: Add bounded governed web retrieval with exact HTTP replay, cumulative plan budgets, atomic evidence traces and optional shared-budget model reranking. Enforce per-hop admission and protected mapped IPv6 addresses in the existing document fetcher. Share browser-safe HTML/text extraction and canonical HTTP capture identities with existing document and benchmark owners.
- @tangleai/context@0.34.0

## 0.33.0

### Patch Changes

- @tangleai/context@0.33.0

## 0.32.0

### Patch Changes

- @tangleai/context@0.32.0

## 0.31.0

### Patch Changes

- @tangleai/context@0.31.0

## 0.30.1

### Patch Changes

- @tangleai/context@0.30.1

## 0.30.0

### Patch Changes

- @tangleai/context@0.30.0

## 0.29.8

### Patch Changes

- @tangleai/context@0.29.8

## 0.29.7

### Patch Changes

- @tangleai/context@0.29.7

## 0.29.6

### Patch Changes

- @tangleai/context@0.29.6

## 0.29.5

### Patch Changes

- @tangleai/context@0.29.5

## 0.29.4

### Patch Changes

- @tangleai/context@0.29.4

## 0.29.3

### Patch Changes

- @tangleai/context@0.29.3

## 0.29.2

### Patch Changes

- @tangleai/context@0.29.2

## 0.29.1

### Patch Changes

- @tangleai/context@0.29.1

## 0.29.0

### Patch Changes

- @tangleai/context@0.29.0

## 0.28.0

### Patch Changes

- @tangleai/context@0.28.0

## 0.27.3

### Patch Changes

- 9f7d8c8: Limit active release CI to Linux and the minimum supported Node consumer gate. Preserve the complete Windows workflow outside the active Actions directory for the future 1.0.0 release, with restoration instructions. Package runtime behavior is unchanged.
- @tangleai/context@0.27.3

## 0.27.2

### Patch Changes

- @tangleai/context@0.27.2

## 0.27.1

### Patch Changes

- @tangleai/context@0.27.1

## 0.27.0

### Minor Changes

- a6fa7f3: Add opt-in host-driven consolidation triggers and closed Jaren contract operations, with durable arrival/completion timing, restart-aware cooldown, bounded scheduling and drained close.
- d4d8d0b: Add immutable consolidation source snapshots, artifacts, bounded pending buffers and atomic pass/operation receipts with memory and Node/Bun SQLite parity. Preserve source evidence and qualify replay, rollback, concurrent activation and installed consumers.
- 63504f3: Add supported structured consolidation with durable callback reservations, staged restart, explicit unknown resolution, fresh embedding validation and atomic activation. Preserve overlapping evidence until active work is resolved, and expose logical-call accounting without claiming provider usage.

### Patch Changes

- 7f2e26f: Reject duplicate synthesis claims before support or embedding and refuse malformed direct executor requests before effects. Document the opt-in tiers, host operations, durable recovery and measured retrieval limits, with an installed Node/Bun example.
- Updated dependencies [6dcfde9]
  - @tangleai/context@0.27.0

## 0.26.3

### Patch Changes

- @tangleai/context@0.26.3

## 0.26.2

### Patch Changes

- @tangleai/context@0.26.2

## 0.26.1

### Patch Changes

- @tangleai/context@0.26.1

## 0.26.0

### Minor Changes

- 6e0f5be: Add opt-in evidenced temporal memory with distinct occurrence, observation, knowledge and validity semantics, bounded structured preparation, immutable SQLite projections and cited calendar answers. Qualify public Node, Bun and browser consumers, strict temporal fixtures and both full LongMemEval source profiles. Preserve ordinary recall defaults; live temporal QA gains and deployment costs remain unmeasured.

### Patch Changes

- @tangleai/context@0.26.0

## 0.25.1

### Patch Changes

- Consume the exact Jaren 0.87.0 registry packages and source pin. Qualify native SQLite schema changes, column references, JSON type inspection and per-call mutation semantics alongside Tangle records across Node, Bun and installed consumers. Preserve the existing document storage model and historical paid measurements.
- Updated dependencies
  - @tangleai/context@0.25.1

## 0.25.0

### Patch Changes

- @tangleai/context@0.25.0

## 0.24.1

### Patch Changes

- @tangleai/context@0.24.1

## 0.24.0

### Patch Changes

- @tangleai/context@0.24.0

## 0.23.0

### Patch Changes

- @tangleai/context@0.23.0

## 0.22.0

### Patch Changes

- Updated dependencies
  - @tangleai/context@0.22.0

## 0.21.1

### Patch Changes

- Update the exact Jaren foundation dependencies and source pin to the published
  0.84.3 release after verifying its AI-free archives against source-built bytes.
  Retain Tangle's model, context and agent ownership and align the development
  Node pin with 24.20.0. Tangle publication remains a manual author action.
  Allow release preparation after an already committed local release while
  preserving its record and rejecting unprepared version edits.
- Updated dependencies
  - @tangleai/context@0.21.1

## 0.21.0

### Minor Changes

- Use the models, context and agents owners of the inherited AI mechanisms. MAS
  executable identity version 3 names all executed mechanism versions; an old
  executable checkpoint is refused intact through the existing mismatch path.
  Memory and ledger records retain their schemas and projection contracts.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @tangleai/context@0.21.0

## 0.20.1

### Patch Changes

- Wait for npm publish-time scanning before verifying fresh installations. Upload the complete suite, then poll full and install package indexes for up to 20 minutes, requiring matching versions, integrity and latest tags. Keep mismatched artifacts fatal and report packages that remain unavailable, so direct main releases can finish without manually retrying normal scan delays. Complete each release from the successful publication attempt's exact artifact ID, preserving earlier failed receipts without selecting them.

## 0.20.0

### Minor Changes

- Establish the coordinated 0.20.0 release with JavaScript and TypeScript declaration distributions, preserved public subpaths and JSON schemas, and verified Node and Bun consumers. Use published JarenJS 0.83.3 fixes without a consumer installation patch. Prepare versions before release commits, verify locally, push directly to main and publish CI-verified tarballs. Deploy the website independently from local Tangle workspace source with JarenJS packages from npm, verifying dependency sources and the live commit.
